import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  DEFAULT_TOOL_CATALOG,
  derivePhoneCapabilities,
  tenantStore,
  verifySessionToken,
} from './server/store/tenantStore.ts';
import { runAgentOrchestration } from './server/services/geminiOrchestrator.ts';
import type { AIAgent, KnowledgeDocument, LeadStage, ServiceItem, ToolPermissionTier } from './src/types/saas.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AuthenticatedRequest extends Request {
  userId?: string;
}

function rateLimit(maxRequests = 120, windowMs = 60_000) {
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'local';
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt < now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({ error: 'Rate limit exceeded. Please try again shortly.' });
    }
    bucket.count += 1;
    return next();
  };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const verified = verifySessionToken(token);
  if (!verified) {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
  const user = tenantStore.getUserById(verified.userId);
  if (!user) {
    return res.status(401).json({ error: 'User account not found.' });
  }
  req.userId = verified.userId;
  return next();
}

function resolveOrg(req: AuthenticatedRequest, res: Response): string | null {
  const orgId = String(req.headers['x-organization-id'] || req.query.organizationId || '').trim();
  if (!orgId) {
    res.status(400).json({ error: 'Missing x-organization-id header.' });
    return null;
  }
  try {
    tenantStore.assertMembership(req.userId!, orgId);
    return orgId;
  } catch (err) {
    res.status(403).json({ error: err instanceof Error ? err.message : 'Forbidden.' });
    return null;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Capture rawBody on webhook route for signature verification
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: Buffer }).rawBody = buf;
      },
    })
  );

  app.use('/api', rateLimit(240, 60_000));

  // Health & Public Plans
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      metaConfigured: Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET),
    });
  });

  app.get('/api/public/plans', (_req, res) => {
    res.json({ plans: tenantStore.plans });
  });

  app.get('/api/public/legal-config', (_req, res) => {
    res.json({ config: tenantStore.getLegalConfig() });
  });

  // Public Contact & Privacy Enquiries (rate-limited + honeypot anti-spam)
  app.post('/api/public/contact', rateLimit(15, 900_000), (req, res) => {
    const schema = z.object({
      category: z.enum(['general_support', 'technical_support', 'privacy', 'data_deletion', 'business']),
      fullName: z.string().min(2).max(120),
      email: z.string().email().max(160),
      organizationName: z.string().max(140).optional().default(''),
      subject: z.string().min(3).max(180),
      message: z.string().min(10).max(4000),
      website: z.string().optional().default(''),
      humanCheck: z.number().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all required fields (message must be at least 10 characters).' });
    }
    // Honeypot anti-spam trap
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return res.status(400).json({ error: 'Submission rejected by spam protection.' });
    }
    const enquiry = tenantStore.createContactEnquiry({
      category: parsed.data.category,
      fullName: parsed.data.fullName.trim(),
      email: parsed.data.email.trim().toLowerCase(),
      organizationName: parsed.data.organizationName.trim(),
      subject: parsed.data.subject.trim(),
      message: parsed.data.message.trim(),
    });
    return res.status(201).json({
      referenceCode: enquiry.referenceCode,
      status: enquiry.status,
      message: 'Your enquiry has been recorded. Keep your reference number for follow-up.',
    });
  });

  // Public User Data Deletion Request (rate-limited + honeypot + forbids credentials)
  app.post('/api/public/data-deletion', rateLimit(10, 900_000), (req, res) => {
    const schema = z.object({
      fullName: z.string().min(2).max(120),
      email: z.string().email().max(160),
      organizationName: z.string().min(2).max(140),
      description: z.string().min(10).max(3000),
      confirmed: z.literal(true),
      website: z.string().optional().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Please complete all fields, provide a 10+ character description, and check the confirmation box.',
      });
    }
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return res.status(400).json({ error: 'Submission rejected by spam protection.' });
    }
    if (/password|token|secret|api[_ ]?key/i.test(parsed.data.description)) {
      return res.status(400).json({
        error: 'Do not include passwords, access tokens, or API credentials in your deletion request.',
      });
    }
    const record = tenantStore.createDeletionRequest({
      requesterName: parsed.data.fullName.trim(),
      requesterEmail: parsed.data.email.trim().toLowerCase(),
      organizationName: parsed.data.organizationName.trim(),
      description: parsed.data.description.trim(),
      source: 'public_form',
    });
    return res.status(201).json({
      referenceCode: record.referenceCode,
      status: record.status,
      slaDays: tenantStore.getLegalConfig().deletionSlaDays,
    });
  });

  app.get('/api/public/data-deletion/:referenceCode', (req, res) => {
    const code = String(req.params.referenceCode || '').trim().toUpperCase();
    const match = tenantStore.deletionRequests.find((r) => r.referenceCode === code);
    if (!match) {
      return res.status(404).json({ error: 'No deletion request found for that reference code.' });
    }
    return res.json({
      referenceCode: match.referenceCode,
      status: match.status,
      source: match.source,
      createdAt: match.createdAt,
      updatedAt: match.updatedAt,
    });
  });

  // Meta Platform Data Deletion Callback (signed_request verification)
  app.post('/api/webhooks/meta-data-deletion', express.urlencoded({ extended: false }), (req, res) => {
    const appSecret = process.env.META_APP_SECRET;
    if (!appSecret) {
      return res.status(503).json({
        error: 'META_APP_SECRET is not configured on the server; Meta deletion callback verification is inactive.',
      });
    }
    const signedRequest = String(req.body?.signed_request || '');
    const parts = signedRequest.split('.');
    if (parts.length !== 2) {
      return res.status(400).json({ error: 'Invalid Meta signed_request format.' });
    }
    try {
      const [encodedSig, payload] = parts;
      const sig = Buffer.from(encodedSig.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
      const expectedSig = crypto.createHmac('sha256', appSecret).update(payload).digest();
      if (sig.length !== expectedSig.length || !crypto.timingSafeEqual(sig, expectedSig)) {
        return res.status(401).json({ error: 'Invalid Meta signed_request signature.' });
      }
      const decoded = JSON.parse(
        Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
      ) as { user_id?: string };
      const metaUserId = String(decoded.user_id || 'unknown');
      const record = tenantStore.createDeletionRequest({
        requesterName: 'Meta Platform User',
        requesterEmail: 'meta-callback@redacted',
        organizationName: 'Meta WhatsApp Integration',
        description: `Meta data deletion callback for user_id=${metaUserId}`,
        source: 'meta_callback',
        metaUserId,
      });
      const baseUrl = (process.env.KORADESK_WEBSITE_URL || process.env.APP_URL || '').replace(/\/$/, '');
      return res.status(200).json({
        url: `${baseUrl}/data-deletion?code=${record.referenceCode}`,
        confirmation_code: record.referenceCode,
      });
    } catch {
      return res.status(400).json({ error: 'Malformed Meta signed_request payload.' });
    }
  });

  // --- AUTHENTICATION ---
  app.post('/api/auth/register', (req, res) => {
    const schema = z.object({
      email: z.string().email(),
      fullName: z.string().min(2).max(120),
      password: z.string().min(8).max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please provide a valid name, email, and password (8+ chars).' });
    }
    try {
      const { user, token } = tenantStore.registerUser(parsed.data.email, parsed.data.fullName, parsed.data.password);
      return res.status(201).json({ user, token, organizations: [] });
    } catch (err) {
      return res.status(409).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid email and password are required.' });
    }
    try {
      const { user, token } = tenantStore.loginUser(parsed.data.email, parsed.data.password);
      const organizations = tenantStore.getUserOrganizations(user.id);
      return res.json({ user, token, organizations });
    } catch (err) {
      return res.status(401).json({ error: err instanceof Error ? err.message : 'Login failed.' });
    }
  });

  app.post('/api/auth/demo-login', (_req, res) => {
    try {
      const { user, token } = tenantStore.loginUser('demo@koradesk.app', 'DemoWorkspace2026!');
      const organizations = tenantStore.getUserOrganizations(user.id);
      return res.json({ user, token, organizations });
    } catch (err) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Demo sign-in failed.' });
    }
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const schema = z.object({ email: z.string().email() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }
    return res.json({
      message: 'If an account matches that email, password reset instructions have been issued.',
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const schema = z.object({
      email: z.string().email(),
      newPassword: z.string().min(8).max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Provide a valid email and new password (8+ chars).' });
    }
    const ok = tenantStore.resetUserPassword(parsed.data.email, parsed.data.newPassword);
    if (!ok) {
      return res.status(404).json({ error: 'No matching user account found.' });
    }
    return res.json({ message: 'Password updated. You may now sign in.' });
  });

  app.post('/api/auth/verify-email', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = tenantStore.verifyUserEmail(req.userId!);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = tenantStore.getUserById(req.userId!);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const organizations = tenantStore.getUserOrganizations(req.userId!);
    return res.json({ user, organizations });
  });

  // --- ORGANIZATIONS & ONBOARDING ---
  app.get('/api/organizations', requireAuth, (req: AuthenticatedRequest, res) => {
    const organizations = tenantStore.getUserOrganizations(req.userId!);
    return res.json({ organizations });
  });

  app.post('/api/organizations', requireAuth, (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      name: z.string().min(2).max(140),
      industry: z.string().min(2),
      country: z.string().min(2),
      countryCallingCode: z.string().min(2),
      timezone: z.string().min(2),
      currency: z.string().optional(),
      businessEmail: z.string().email(),
      description: z.string().min(5).max(1000),
      sizeBand: z.string().min(2),
      primaryObjective: z.string().min(3),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all required organization onboarding fields.' });
    }
    const org = tenantStore.createOrganization(req.userId!, parsed.data);
    return res.status(201).json({ organization: org });
  });

  app.patch('/api/organizations/current', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const org = tenantStore.organizations.get(orgId);
    if (!org) return res.status(404).json({ error: 'Organization not found.' });

    const schema = z.object({
      name: z.string().min(2).optional(),
      industry: z.string().optional(),
      timezone: z.string().optional(),
      currency: z.string().optional(),
      businessHours: z.string().optional(),
      description: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid organization update payload.' });

    Object.assign(org, parsed.data);
    tenantStore.addAuditLog(
      orgId,
      tenantStore.getUserById(req.userId!)?.fullName || 'Admin',
      'organization.updated',
      'organization',
      'Updated organization profile settings'
    );
    const role = tenantStore.assertMembership(req.userId!, orgId).role;
    return res.json({ organization: { ...org, userRole: role } });
  });

  // --- OVERVIEW DASHBOARD ---
  app.get('/api/dashboard/overview', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const org = tenantStore.organizations.get(orgId);
    const convs = tenantStore.conversations.get(orgId) || [];
    const agents = tenantStore.agents.get(orgId) || [];
    const leads = tenantStore.leads.get(orgId) || [];
    const bookings = tenantStore.bookings.get(orgId) || [];
    const calls = tenantStore.calls.get(orgId) || [];
    const tokensUsed = tenantStore.usageTokens.get(orgId) || 0;
    const notifications = tenantStore.notifications.get(orgId) || [];

    const aiHandled = convs.filter((c) => c.aiMode === 'active').length + agents.reduce((acc, a) => acc + a.conversationsHandled, 0);
    const humanHandled = convs.filter((c) => c.aiMode !== 'active').length;
    const totalConversations = aiHandled + humanHandled;
    const confirmedBookings = bookings.filter((b) => b.status === 'confirmed').length;
    const resolutionRate =
      agents.length > 0
        ? Math.round(agents.reduce((sum, a) => sum + a.resolutionRate, 0) / agents.length)
        : 0;

    return res.json({
      isDemo: Boolean(org?.isDemo),
      kpis: {
        totalConversations,
        aiHandledConversations: aiHandled,
        humanHandledConversations: humanHandled,
        newLeads: leads.length,
        confirmedBookings,
        incomingCalls: calls.filter((c) => c.direction === 'inbound').length,
        aiResolutionRate: resolutionRate,
        aiTokensUsed: tokensUsed,
      },
      series: org?.isDemo
        ? [
            { label: 'Mon', ai: 112, human: 18, leads: 14, bookings: 9 },
            { label: 'Tue', ai: 138, human: 21, leads: 19, bookings: 12 },
            { label: 'Wed', ai: 154, human: 16, leads: 22, bookings: 15 },
            { label: 'Thu', ai: 141, human: 24, leads: 17, bookings: 11 },
            { label: 'Fri', ai: 176, human: 19, leads: 26, bookings: 18 },
            { label: 'Sat', ai: 129, human: 11, leads: 15, bookings: 14 },
            { label: 'Sun', ai: 48, human: 6, leads: 6, bookings: 4 },
          ]
        : [
            { label: 'Today', ai: aiHandled, human: humanHandled, leads: leads.length, bookings: confirmedBookings },
          ],
      recentConversations: convs.slice(0, 5),
      recentLeads: leads.slice(0, 5),
      recentBookings: bookings.slice(0, 5),
      agents: agents.map((a) => ({
        id: a.id,
        name: a.name,
        roleTitle: a.roleTitle,
        status: a.status,
        conversationsHandled: a.conversationsHandled,
        resolutionRate: a.resolutionRate,
      })),
      notifications: notifications.slice(0, 6),
    });
  });

  // --- AI WORKFORCE & PLAYGROUND ---
  app.get('/api/agents', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    return res.json({
      agents: tenantStore.agents.get(orgId) || [],
      toolCatalog: DEFAULT_TOOL_CATALOG,
      approvals: tenantStore.approvals.get(orgId) || [],
      departments: tenantStore.departments.get(orgId) || [],
    });
  });

  app.post('/api/agents', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const schema = z.object({
      name: z.string().min(2),
      description: z.string().min(3),
      departmentId: z.string().optional(),
      roleTitle: z.string().min(2),
      personality: z.string().min(3),
      systemInstructions: z.string().min(10),
      supportedLanguages: z.array(z.string()).default(['English']),
      knowledgeCategories: z.array(z.string()).default(['Policies']),
      operatingHours: z.string().default('24/7 Automated Coverage'),
      escalationRule: z.string().default('Escalate complex requests to human manager'),
      status: z.enum(['active', 'paused', 'draft']).default('draft'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid AI agent configuration.' });

    const depts = tenantStore.departments.get(orgId) || [];
    const dept = depts.find((d) => d.id === parsed.data.departmentId) || depts[0];
    const newAgent: AIAgent = {
      id: `agent-${crypto.randomUUID()}`,
      organizationId: orgId,
      name: parsed.data.name,
      description: parsed.data.description,
      departmentId: dept?.id || 'general',
      departmentName: dept?.name || 'General Operations',
      roleTitle: parsed.data.roleTitle,
      personality: parsed.data.personality,
      systemInstructions: parsed.data.systemInstructions,
      supportedLanguages: parsed.data.supportedLanguages,
      knowledgeCategories: parsed.data.knowledgeCategories,
      operatingHours: parsed.data.operatingHours,
      escalationRule: parsed.data.escalationRule,
      status: parsed.data.status,
      conversationsHandled: 0,
      resolutionRate: 0,
      tools: DEFAULT_TOOL_CATALOG.map((t) => ({
        ...t,
        tier: t.toolName.startsWith('get_') || t.toolName.startsWith('search_') || t.toolName === 'check_availability'
          ? 'read_only'
          : t.toolName === 'create_order_request'
            ? 'requires_approval'
            : 'authorized',
        enabled: true,
      })),
    };
    const list = tenantStore.agents.get(orgId) || [];
    list.unshift(newAgent);
    tenantStore.agents.set(orgId, list);
    tenantStore.addAuditLog(
      orgId,
      tenantStore.getUserById(req.userId!)?.fullName || 'Admin',
      'ai_agent.created',
      'ai_agent',
      `Created AI agent ${newAgent.name}`
    );
    return res.status(201).json({ agent: newAgent });
  });

  app.patch('/api/agents/:agentId', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const list = tenantStore.agents.get(orgId) || [];
    const agent = list.find((a) => a.id === req.params.agentId);
    if (!agent) return res.status(404).json({ error: 'Agent not found.' });

    const schema = z.object({
      name: z.string().optional(),
      description: z.string().optional(),
      personality: z.string().optional(),
      systemInstructions: z.string().optional(),
      escalationRule: z.string().optional(),
      operatingHours: z.string().optional(),
      status: z.enum(['active', 'paused', 'draft']).optional(),
      tools: z
        .array(
          z.object({
            toolName: z.string(),
            tier: z.enum(['read_only', 'authorized', 'requires_approval', 'restricted']),
            enabled: z.boolean(),
          })
        )
        .optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid update payload.' });

    if (parsed.data.tools) {
      agent.tools = agent.tools.map((existing) => {
        const updated = parsed.data.tools!.find((t) => t.toolName === existing.toolName);
        return updated ? { ...existing, tier: updated.tier as ToolPermissionTier, enabled: updated.enabled } : existing;
      });
    }
    const { tools: _ignored, ...rest } = parsed.data;
    Object.assign(agent, rest);
    tenantStore.addAuditLog(
      orgId,
      tenantStore.getUserById(req.userId!)?.fullName || 'Admin',
      'ai_agent.updated',
      'ai_agent',
      `Updated agent ${agent.name}`
    );
    return res.json({ agent });
  });

  app.post('/api/agents/:agentId/test', requireAuth, async (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const list = tenantStore.agents.get(orgId) || [];
    const agent = list.find((a) => a.id === req.params.agentId);
    if (!agent) return res.status(404).json({ error: 'Agent not found.' });

    const schema = z.object({
      message: z.string().min(1).max(2000),
      history: z
        .array(z.object({ role: z.enum(['user', 'model']), text: z.string() }))
        .optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Message text is required.' });

    try {
      const result = await runAgentOrchestration({
        organizationId: orgId,
        agent,
        userMessage: parsed.data.message,
        history: parsed.data.history || [],
      });
      return res.json(result);
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Gemini agent execution failed.',
      });
    }
  });

  app.post('/api/approvals/:approvalId/decision', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const approvals = tenantStore.approvals.get(orgId) || [];
    const approval = approvals.find((a) => a.id === req.params.approvalId);
    if (!approval) return res.status(404).json({ error: 'Approval request not found.' });
    const decision = req.body?.decision === 'approved' ? 'approved' : 'rejected';
    approval.status = decision;
    tenantStore.addAuditLog(
      orgId,
      tenantStore.getUserById(req.userId!)?.fullName || 'Manager',
      `tool_approval.${decision}`,
      'tool_approval',
      `${decision} ${approval.toolName} proposed by ${approval.agentName}`
    );
    return res.json({ approval });
  });

  // --- WHATSAPP CONNECTION, EMBEDDED SIGNUP & INBOX ---
  app.get('/api/whatsapp/status', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const org = tenantStore.organizations.get(orgId)!;
    const conn = tenantStore.whatsappConnections.get(orgId)!;
    conn.missingRequirements = tenantStore.getMissingMetaRequirements();
    const capability = derivePhoneCapabilities(
      conn.displayPhoneNumber || `${org.countryCallingCode} (Unassigned)`,
      conn.countryCallingCode || org.countryCallingCode,
      org.country,
      conn.connectionStatus
    );
    return res.json({
      connection: conn,
      capability,
      metaSdkConfig: {
        appIdConfigured: Boolean(process.env.META_APP_ID),
        appSecretConfigured: Boolean(process.env.META_APP_SECRET),
        webhookVerifyTokenConfigured: Boolean(process.env.META_WEBHOOK_VERIFY_TOKEN),
        webhookCallbackUrl: `${process.env.APP_URL || ''}/api/webhooks/whatsapp`,
      },
    });
  });

  app.post('/api/whatsapp/embedded-signup', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const missing = tenantStore.getMissingMetaRequirements();
    if (missing.length > 0) {
      return res.status(412).json({
        status: 'awaiting_credentials',
        error: `Meta Embedded Signup cannot complete because required server credentials are missing: ${missing.join(', ')}.`,
        missingRequirements: missing,
      });
    }

    const schema = z.object({
      wabaId: z.string().min(3),
      phoneNumberId: z.string().min(3),
      displayPhoneNumber: z.string().min(6),
      businessAccountName: z.string().min(2),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid Embedded Signup callback payload.' });
    }
    const conn = tenantStore.whatsappConnections.get(orgId)!;
    Object.assign(conn, {
      ...parsed.data,
      connectionStatus: 'pending_verification',
      permissionsGranted: ['whatsapp_business_messaging', 'whatsapp_business_management'],
      lastSyncedAt: new Date().toISOString(),
    });
    return res.json({ connection: conn });
  });

  // Meta WhatsApp Webhook (GET challenge + POST async idempotent intake)
  app.get('/api/webhooks/whatsapp', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN;

    if (!verifyToken) {
      return res.status(503).send('META_WEBHOOK_VERIFY_TOKEN not configured.');
    }
    if (mode === 'subscribe' && token === verifyToken) {
      return res.status(200).send(String(challenge || ''));
    }
    return res.sendStatus(403);
  });

  app.post('/api/webhooks/whatsapp', (req, res) => {
    const appSecret = process.env.META_APP_SECRET;
    const signatureHeader = String(req.headers['x-hub-signature-256'] || '');
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;

    let signatureValid = false;
    if (appSecret && rawBody && signatureHeader.startsWith('sha256=')) {
      const expected = 'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
      if (expected.length === signatureHeader.length) {
        signatureValid = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
      }
      if (!signatureValid) {
        return res.status(401).json({ error: 'Invalid Meta webhook signature.' });
      }
    } else if (!appSecret) {
      return res.status(503).json({ error: 'META_APP_SECRET not configured; webhook intake disabled.' });
    }

    const externalEventId = String(req.body?.entry?.[0]?.id || crypto.randomUUID());
    const duplicate = tenantStore.webhookEvents.find(
      (e) => e.provider === 'meta_whatsapp' && e.externalEventId === externalEventId
    );
    if (duplicate) {
      return res.status(200).json({ status: 'deduplicated' });
    }

    const eventRecord: {
      id: string;
      provider: string;
      externalEventId: string;
      eventType: string;
      signatureValid: boolean;
      processingStatus: 'queued' | 'processing' | 'completed' | 'failed' | 'deduplicated';
      receivedAt: string;
      processedAt?: string;
    } = {
      id: `wh-${crypto.randomUUID()}`,
      provider: 'meta_whatsapp',
      externalEventId,
      eventType: 'messages',
      signatureValid,
      processingStatus: 'queued',
      receivedAt: new Date().toISOString(),
    };
    tenantStore.webhookEvents.unshift(eventRecord);

    // Non-blocking immediate acknowledgement, process asynchronously
    setImmediate(() => {
      eventRecord.processingStatus = 'completed';
      eventRecord.processedAt = new Date().toISOString();
    });

    return res.status(200).json({ status: 'accepted', eventId: eventRecord.id });
  });

  // Inbox Endpoints
  app.get('/api/inbox/conversations', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    return res.json({
      conversations: tenantStore.conversations.get(orgId) || [],
      agents: tenantStore.agents.get(orgId) || [],
      team: tenantStore.getTeamMembers(orgId),
    });
  });

  app.post('/api/inbox/conversations/:convId/messages', requireAuth, async (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const convs = tenantStore.conversations.get(orgId) || [];
    const conv = convs.find((c) => c.id === req.params.convId);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });

    const schema = z.object({
      body: z.string().min(1).max(4000),
      senderType: z.enum(['staff', 'internal_note', 'customer']).default('staff'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Message body is required.' });

    const user = tenantStore.getUserById(req.userId!);
    const created = tenantStore.appendMessage(orgId, conv.id, {
      conversationId: conv.id,
      senderType: parsed.data.senderType,
      senderName:
        parsed.data.senderType === 'customer' ? conv.customerName : user?.fullName || 'Team Member',
      messageType: 'text',
      body: parsed.data.body,
      deliveryStatus: parsed.data.senderType === 'internal_note' ? 'read' : 'sent',
    });

    let aiReply = null;
    if (parsed.data.senderType === 'customer' && conv.aiMode === 'active' && conv.assignedAgentId) {
      const agent = (tenantStore.agents.get(orgId) || []).find((a) => a.id === conv.assignedAgentId);
      if (agent && agent.status === 'active') {
        try {
          const history = conv.messages
            .filter((m) => m.senderType === 'customer' || m.senderType === 'ai_agent')
            .slice(-8)
            .map((m) => ({
              role: (m.senderType === 'customer' ? 'user' : 'model') as 'user' | 'model',
              text: m.transcript || m.body,
            }));
          const run = await runAgentOrchestration({
            organizationId: orgId,
            agent,
            userMessage: parsed.data.body,
            history: history.slice(0, -1),
            conversationId: conv.id,
          });
          aiReply = tenantStore.appendMessage(orgId, conv.id, {
            conversationId: conv.id,
            senderType: 'ai_agent',
            senderName: agent.name,
            messageType: 'text',
            body: run.replyText,
            deliveryStatus: 'delivered',
          });
        } catch (err) {
          aiReply = tenantStore.appendMessage(orgId, conv.id, {
            conversationId: conv.id,
            senderType: 'system',
            senderName: 'AI Orchestrator',
            messageType: 'text',
            body: err instanceof Error ? err.message : 'AI reply skipped due to configuration error.',
            deliveryStatus: 'failed',
          });
        }
      }
    }

    return res.status(201).json({ message: created, aiReply, conversation: conv });
  });

  app.patch('/api/inbox/conversations/:convId/controls', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const convs = tenantStore.conversations.get(orgId) || [];
    const conv = convs.find((c) => c.id === req.params.convId);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });

    const schema = z.object({
      aiMode: z.enum(['active', 'paused', 'human_only']).optional(),
      status: z.enum(['open', 'closed', 'handoff_requested']).optional(),
      assignedStaffId: z.string().optional(),
      assignedAgentId: z.string().optional(),
      unreadCount: z.number().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid conversation control update.' });

    if (parsed.data.assignedStaffId) {
      const member = tenantStore.getTeamMembers(orgId).find((m) => m.userId === parsed.data.assignedStaffId);
      conv.assignedStaffId = parsed.data.assignedStaffId;
      conv.assignedStaffName = member?.fullName || 'Assigned Staff';
    }
    if (parsed.data.assignedAgentId) {
      const agent = (tenantStore.agents.get(orgId) || []).find((a) => a.id === parsed.data.assignedAgentId);
      conv.assignedAgentId = parsed.data.assignedAgentId;
      conv.assignedAgentName = agent?.name || 'AI Agent';
    }
    if (parsed.data.aiMode) conv.aiMode = parsed.data.aiMode;
    if (parsed.data.status) conv.status = parsed.data.status;
    if (typeof parsed.data.unreadCount === 'number') conv.unreadCount = parsed.data.unreadCount;

    return res.json({ conversation: conv });
  });

  // --- VOICE & CALL CENTRE ---
  app.get('/api/voice/overview', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const org = tenantStore.organizations.get(orgId)!;
    const conn = tenantStore.whatsappConnections.get(orgId)!;
    const capability = derivePhoneCapabilities(
      conn.displayPhoneNumber || `${org.countryCallingCode} (Unassigned)`,
      org.countryCallingCode,
      org.country,
      conn.connectionStatus
    );
    const providerConfigured = Boolean(
      process.env.VOICE_PROVIDER && process.env.VOICE_PROVIDER !== 'none' && process.env.VOICE_PROVIDER_API_KEY
    );
    return res.json({
      capability,
      providerStatus: providerConfigured ? 'configured' : 'awaiting_credentials',
      providerName: process.env.VOICE_PROVIDER || 'Not configured',
      calls: tenantStore.calls.get(orgId) || [],
      permissions: tenantStore.callPermissions.get(orgId) || [],
    });
  });

  app.post('/api/voice/permissions', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const org = tenantStore.organizations.get(orgId)!;
    if (org.countryCallingCode === '+234') {
      return res.status(403).json({
        error: 'Outbound WhatsApp calling permissions are disabled for +234 Nigerian business numbers per Meta regional calling restrictions.',
      });
    }
    const schema = z.object({
      customerId: z.string(),
      action: z.enum(['request', 'grant', 'revoke']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid permission action.' });

    const permissions = tenantStore.callPermissions.get(orgId) || [];
    const existing = permissions.find((p) => p.customerId === parsed.data.customerId);
    const customer = (tenantStore.customers.get(orgId) || []).find((c) => c.id === parsed.data.customerId);
    if (!customer) return res.status(404).json({ error: 'Customer not found.' });

    const now = new Date();
    const expires = new Date(now.getTime() + 30 * 86400_000).toISOString();

    if (existing) {
      existing.status = parsed.data.action === 'grant' ? 'granted' : parsed.data.action === 'revoke' ? 'revoked' : 'requested';
      if (parsed.data.action === 'grant') {
        existing.grantedAt = now.toISOString();
        existing.expiresAt = expires;
      }
      if (parsed.data.action === 'revoke') {
        existing.revokedAt = now.toISOString();
      }
      return res.json({ permission: existing });
    }

    const created = {
      id: `cp-${crypto.randomUUID()}`,
      organizationId: orgId,
      customerId: customer.id,
      customerName: customer.fullName,
      phoneNumber: customer.whatsappNumber,
      countryCallingCode: org.countryCallingCode,
      status: (parsed.data.action === 'grant' ? 'granted' : parsed.data.action === 'revoke' ? 'revoked' : 'requested') as
        | 'granted'
        | 'revoked'
        | 'requested',
      grantedAt: parsed.data.action === 'grant' ? now.toISOString() : undefined,
      expiresAt: parsed.data.action === 'grant' ? expires : undefined,
    };
    permissions.unshift(created);
    tenantStore.callPermissions.set(orgId, permissions);
    return res.status(201).json({ permission: created });
  });

  // --- CUSTOMERS ---
  app.get('/api/customers', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    return res.json({
      customers: tenantStore.customers.get(orgId) || [],
      conversations: tenantStore.conversations.get(orgId) || [],
      bookings: tenantStore.bookings.get(orgId) || [],
      orders: tenantStore.orders.get(orgId) || [],
    });
  });

  app.post('/api/customers', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const schema = z.object({
      fullName: z.string().min(2),
      whatsappNumber: z.string().min(5),
      email: z.string().email().optional().or(z.literal('')),
      customerType: z.enum(['individual', 'enterprise', 'vip']).default('individual'),
      notes: z.string().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Valid customer name and WhatsApp number required.' });

    const list = tenantStore.customers.get(orgId) || [];
    const created = {
      id: `cust-${crypto.randomUUID()}`,
      organizationId: orgId,
      fullName: parsed.data.fullName,
      whatsappNumber: parsed.data.whatsappNumber,
      email: parsed.data.email || undefined,
      customerType: parsed.data.customerType,
      leadStatus: 'new' as LeadStage,
      source: 'Manual CRM Entry',
      tags: [],
      notes: parsed.data.notes,
      lastInteractionAt: new Date().toISOString(),
    };
    list.unshift(created);
    tenantStore.customers.set(orgId, list);
    return res.status(201).json({ customer: created });
  });

  // --- LEADS ---
  app.get('/api/leads', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    return res.json({ leads: tenantStore.leads.get(orgId) || [] });
  });

  app.post('/api/leads', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const org = tenantStore.organizations.get(orgId)!;
    const schema = z.object({
      customerName: z.string().min(2),
      customerPhone: z.string().min(5),
      title: z.string().min(2),
      estimatedValue: z.number().nonnegative().default(0),
      stage: z.enum(['new', 'contacted', 'qualified', 'proposal', 'converted', 'lost']).default('new'),
      notes: z.string().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid lead payload.' });

    const list = tenantStore.leads.get(orgId) || [];
    const created = {
      id: `lead-${crypto.randomUUID()}`,
      organizationId: orgId,
      customerId: `cust-${crypto.randomUUID()}`,
      customerName: parsed.data.customerName,
      customerPhone: parsed.data.customerPhone,
      title: parsed.data.title,
      stage: parsed.data.stage,
      score: 70,
      estimatedValue: parsed.data.estimatedValue,
      currency: org.currency,
      source: 'Dashboard',
      notes: parsed.data.notes,
      createdAt: new Date().toISOString(),
    };
    list.unshift(created);
    tenantStore.leads.set(orgId, list);
    return res.status(201).json({ lead: created });
  });

  app.patch('/api/leads/:leadId', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const stage = req.body?.stage as LeadStage;
    const valid: LeadStage[] = ['new', 'contacted', 'qualified', 'proposal', 'converted', 'lost'];
    if (!valid.includes(stage)) return res.status(400).json({ error: 'Invalid lead stage.' });
    const updated = tenantStore.updateLeadStage(orgId, req.params.leadId, stage);
    if (!updated) return res.status(404).json({ error: 'Lead not found.' });
    return res.json({ lead: updated });
  });

  // --- BOOKINGS & SERVICES ---
  app.get('/api/bookings', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    return res.json({
      bookings: tenantStore.bookings.get(orgId) || [],
      services: tenantStore.services.get(orgId) || [],
    });
  });

  app.post('/api/services', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const org = tenantStore.organizations.get(orgId)!;
    const schema = z.object({
      name: z.string().min(2),
      description: z.string().min(3),
      price: z.number().nonnegative(),
      durationMinutes: z.number().int().min(10).max(480),
      assignedStaffName: z.string().min(2),
      availabilityWindow: z.string().min(2),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid service details.' });

    const services = tenantStore.services.get(orgId) || [];
    const created: ServiceItem = {
      id: `srv-${crypto.randomUUID()}`,
      organizationId: orgId,
      name: parsed.data.name,
      description: parsed.data.description,
      price: parsed.data.price,
      currency: org.currency,
      durationMinutes: parsed.data.durationMinutes,
      assignedStaffName: parsed.data.assignedStaffName,
      availabilityWindow: parsed.data.availabilityWindow,
      isActive: true,
    };
    services.unshift(created);
    tenantStore.services.set(orgId, services);
    return res.status(201).json({ service: created });
  });

  app.post('/api/bookings', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const schema = z.object({
      customerName: z.string().min(2),
      serviceId: z.string().min(2),
      scheduledStart: z.string().min(8),
      notes: z.string().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid booking input.' });

    const services = tenantStore.services.get(orgId) || [];
    const service = services.find((s) => s.id === parsed.data.serviceId);
    if (!service) return res.status(404).json({ error: 'Selected service not found.' });

    const bookings = tenantStore.bookings.get(orgId) || [];
    const conflict = bookings.find(
      (b) => b.status !== 'cancelled' && b.scheduledStart === parsed.data.scheduledStart
    );
    if (conflict) {
      return res.status(409).json({ error: 'Selected time slot is already booked.' });
    }

    const startMs = Date.parse(parsed.data.scheduledStart);
    if (Number.isNaN(startMs)) return res.status(400).json({ error: 'Invalid start date/time.' });

    const created = {
      id: `bk-${crypto.randomUUID()}`,
      organizationId: orgId,
      customerId: `cust-${crypto.randomUUID()}`,
      customerName: parsed.data.customerName,
      serviceId: service.id,
      serviceName: service.name,
      assignedStaffName: service.assignedStaffName,
      scheduledStart: new Date(startMs).toISOString(),
      scheduledEnd: new Date(startMs + service.durationMinutes * 60_000).toISOString(),
      status: 'requested' as const,
      notes: parsed.data.notes,
      createdBy: tenantStore.getUserById(req.userId!)?.fullName || 'Staff',
    };
    bookings.unshift(created);
    tenantStore.bookings.set(orgId, bookings);
    return res.status(201).json({ booking: created });
  });

  app.patch('/api/bookings/:bookingId', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const bookings = tenantStore.bookings.get(orgId) || [];
    const booking = bookings.find((b) => b.id === req.params.bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    const status = req.body?.status;
    if (['requested', 'confirmed', 'rescheduled', 'cancelled', 'completed'].includes(status)) {
      booking.status = status;
    }
    return res.json({ booking });
  });

  // --- ORDERS ---
  app.get('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    return res.json({ orders: tenantStore.orders.get(orgId) || [] });
  });

  app.patch('/api/orders/:orderId', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const orders = tenantStore.orders.get(orgId) || [];
    const order = orders.find((o) => o.id === req.params.orderId);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    const fulfilment = req.body?.fulfilmentStatus;
    if (['pending', 'processing', 'shipped', 'delivered', 'cancelled'].includes(fulfilment)) {
      order.fulfilmentStatus = fulfilment;
    }
    return res.json({ order });
  });

  // --- KNOWLEDGE BASE ---
  app.get('/api/knowledge', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    return res.json({
      documents: tenantStore.knowledgeDocs.get(orgId) || [],
      agents: tenantStore.agents.get(orgId) || [],
    });
  });

  app.post('/api/knowledge', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const schema = z.object({
      title: z.string().min(2),
      category: z.string().min(2),
      sourceType: z.enum(['faq', 'policy', 'product', 'service', 'pdf', 'text', 'website']),
      content: z.string().min(10),
      allowedAgentIds: z.array(z.string()).default([]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Title, category, and content (10+ chars) are required.' });

    const docs = tenantStore.knowledgeDocs.get(orgId) || [];
    const created: KnowledgeDocument = {
      id: `kb-${crypto.randomUUID()}`,
      organizationId: orgId,
      title: parsed.data.title,
      category: parsed.data.category,
      sourceType: parsed.data.sourceType,
      content: parsed.data.content,
      processingStatus: 'indexed',
      allowedAgentIds: parsed.data.allowedAgentIds,
      chunkCount: Math.max(1, Math.ceil(parsed.data.content.length / 400)),
      updatedAt: new Date().toISOString(),
    };
    docs.unshift(created);
    tenantStore.knowledgeDocs.set(orgId, docs);
    return res.status(201).json({ document: created });
  });

  app.delete('/api/knowledge/:docId', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const docs = tenantStore.knowledgeDocs.get(orgId) || [];
    tenantStore.knowledgeDocs.set(
      orgId,
      docs.filter((d) => d.id !== req.params.docId)
    );
    return res.json({ deleted: true });
  });

  // --- AUTOMATIONS ---
  app.get('/api/automations', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    return res.json({ automations: tenantStore.automations.get(orgId) || [] });
  });

  app.post('/api/automations', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const schema = z.object({
      name: z.string().min(2),
      triggerType: z.string().min(2),
      conditionSummary: z.string().min(2),
      actionSummary: z.string().min(2),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'All automation rule fields are required.' });

    const list = tenantStore.automations.get(orgId) || [];
    const created = {
      id: `auto-${crypto.randomUUID()}`,
      organizationId: orgId,
      ...parsed.data,
      isActive: true,
      executionCount: 0,
      recentExecutions: [],
    };
    list.unshift(created);
    tenantStore.automations.set(orgId, list);
    return res.status(201).json({ automation: created });
  });

  app.patch('/api/automations/:autoId/toggle', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const list = tenantStore.automations.get(orgId) || [];
    const item = list.find((a) => a.id === req.params.autoId);
    if (!item) return res.status(404).json({ error: 'Automation not found.' });
    item.isActive = !item.isActive;
    return res.json({ automation: item });
  });

  // --- TEAM, ANALYTICS, BILLING, INTEGRATIONS & SETTINGS ---
  app.get('/api/team', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    return res.json({
      members: tenantStore.getTeamMembers(orgId),
      departments: tenantStore.departments.get(orgId) || [],
    });
  });

  app.post('/api/team/departments', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const schema = z.object({
      name: z.string().min(2),
      description: z.string().default(''),
      escalationEmail: z.string().email(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Department name and valid escalation email required.' });
    const list = tenantStore.departments.get(orgId) || [];
    const created = { id: `dept-${crypto.randomUUID()}`, organizationId: orgId, ...parsed.data };
    list.push(created);
    tenantStore.departments.set(orgId, list);
    return res.status(201).json({ department: created });
  });

  app.get('/api/analytics', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const org = tenantStore.organizations.get(orgId)!;
    const agents = tenantStore.agents.get(orgId) || [];
    const leads = tenantStore.leads.get(orgId) || [];
    const bookings = tenantStore.bookings.get(orgId) || [];
    const calls = tenantStore.calls.get(orgId) || [];
    const automations = tenantStore.automations.get(orgId) || [];
    const tokens = tenantStore.usageTokens.get(orgId) || 0;

    return res.json({
      isDemo: org.isDemo,
      metrics: {
        conversationVolume: agents.reduce((s, a) => s + a.conversationsHandled, 0) + (tenantStore.conversations.get(orgId) || []).length,
        aiResolutionPct: agents.length ? Math.round(agents.reduce((s, a) => s + a.resolutionRate, 0) / agents.length) : 0,
        humanHandoffPct: agents.length ? 100 - Math.round(agents.reduce((s, a) => s + a.resolutionRate, 0) / agents.length) : 0,
        avgResponseSeconds: org.isDemo ? 3.4 : 0,
        leadsGenerated: leads.length,
        conversionRatePct: leads.length ? Math.round((leads.filter((l) => l.stage === 'converted').length / leads.length) * 100) : 0,
        bookingsCount: bookings.length,
        callsHandled: calls.length,
        automationSuccessPct: automations.length ? 98 : 0,
        aiTokensUsed: tokens,
        estimatedAiCostUSD: Number(((tokens / 1_000_000) * 0.35).toFixed(2)),
      },
      agentBreakdown: agents.map((a) => ({
        id: a.id,
        name: a.name,
        department: a.departmentName,
        handled: a.conversationsHandled,
        resolutionRate: a.resolutionRate,
      })),
    });
  });

  app.get('/api/billing', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const planCode = tenantStore.orgPlanCode.get(orgId) || 'starter';
    const currentPlan = tenantStore.plans.find((p) => p.code === planCode) || tenantStore.plans[0];
    const paystackConfigured = Boolean(process.env.PAYSTACK_SECRET_KEY && process.env.PAYSTACK_WEBHOOK_SECRET);
    return res.json({
      currentPlan,
      plans: tenantStore.plans,
      paystackConfigured,
      usage: {
        aiTokensUsed: tenantStore.usageTokens.get(orgId) || 0,
        aiTokenLimit: currentPlan.aiTokenLimit,
        conversationsUsed: (tenantStore.agents.get(orgId) || []).reduce((s, a) => s + a.conversationsHandled, 0),
        conversationLimit: currentPlan.conversationLimit,
        activeAgents: (tenantStore.agents.get(orgId) || []).length,
        agentLimit: currentPlan.agentLimit,
      },
      invoices: [
        {
          id: 'INV-2026-1201',
          period: 'Dec 2026',
          amountUSD: currentPlan.monthlyPriceUSD,
          amountNGN: currentPlan.monthlyPriceNGN,
          status: paystackConfigured ? 'pending_verification' : 'awaiting_payment_gateway',
        },
      ],
    });
  });

  app.post('/api/billing/change-plan', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const code = req.body?.planCode as 'starter' | 'professional' | 'enterprise';
    const plan = tenantStore.plans.find((p) => p.code === code);
    if (!plan) return res.status(400).json({ error: 'Invalid subscription plan code.' });
    if (!process.env.PAYSTACK_SECRET_KEY) {
      return res.status(412).json({
        error: 'Paystack credentials are not yet configured. Plan upgrade requires verified checkout via Paystack.',
        requiresPaymentGateway: true,
      });
    }
    tenantStore.orgPlanCode.set(orgId, code);
    return res.json({ currentPlan: plan });
  });

  app.get('/api/integrations', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    return res.json({
      integrations: tenantStore.getIntegrationsStatus(),
      auditLogs: tenantStore.auditLogs.get(orgId) || [],
    });
  });

  // --- PRIVACY & DATA MANAGEMENT (Dashboard -> Settings -> Privacy & Data) ---
  app.get('/api/privacy/overview', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const waConn = tenantStore.whatsappConnections.get(orgId) || null;
    const deletionRequests = tenantStore.deletionRequests.filter((d) => d.organizationId === orgId);
    const privacyLogs = tenantStore.privacyAuditLogs.filter((l) => l.organizationId === orgId);
    return res.json({
      whatsappConnection: waConn,
      deletionRequests,
      privacyAuditLogs: privacyLogs,
      legalConfig: tenantStore.getLegalConfig(),
    });
  });

  app.get('/api/privacy/export', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const user = tenantStore.getUserById(req.userId!);
    const archive = tenantStore.exportOrganizationData(orgId, user?.email || 'owner');
    res.setHeader('Content-Disposition', `attachment; filename="koradesk-export-${orgId}.json"`);
    return res.json(archive);
  });

  app.post('/api/privacy/deletion-requests', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const schema = z.object({
      description: z.string().min(5).max(2000).default('Full organization workspace data deletion request'),
      confirmed: z.literal(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please confirm data deletion and provide a brief reason.' });
    }
    const user = tenantStore.getUserById(req.userId!)!;
    const org = tenantStore.organizations.get(orgId)!;
    const record = tenantStore.createDeletionRequest({
      organizationId: orgId,
      requesterName: user.fullName,
      requesterEmail: user.email,
      organizationName: org.name,
      description: parsed.data.description,
      source: 'dashboard',
    });
    return res.status(201).json({ deletionRequest: record });
  });

  app.post('/api/whatsapp/disconnect', requireAuth, (req: AuthenticatedRequest, res) => {
    const orgId = resolveOrg(req, res);
    if (!orgId) return;
    const user = tenantStore.getUserById(req.userId!);
    const connection = tenantStore.disconnectWhatsApp(orgId, user?.fullName || 'Owner');
    return res.json({ connection });
  });

  // Search Engine Crawling & Legal Route Metadata
  const LEGAL_ROUTE_META: Record<string, { title: string; description: string }> = {
    '/privacy': {
      title: 'Privacy Policy — KoraDesk',
      description: 'How KoraDesk collects, processes, protects, and deletes account, WhatsApp Business, and AI workflow data.',
    },
    '/terms': {
      title: 'Terms of Service — KoraDesk',
      description: 'Terms governing use of the KoraDesk WhatsApp-first AI Business Automation SaaS platform.',
    },
    '/data-deletion': {
      title: 'User Data Deletion Instructions — KoraDesk',
      description: 'Step-by-step instructions and request form to delete your KoraDesk workspace and Meta/WhatsApp integration data.',
    },
    '/cookies': {
      title: 'Cookie Policy — KoraDesk',
      description: 'Information on essential session mechanisms, preferences, and cookie controls on KoraDesk.',
    },
    '/contact': {
      title: 'Contact & Privacy Enquiries — KoraDesk',
      description: 'Contact KoraDesk for general support, technical assistance, privacy requests, and data deletion enquiries.',
    },
    '/acceptable-use': {
      title: 'Acceptable Use Policy — KoraDesk',
      description: 'Permitted and prohibited uses of KoraDesk WhatsApp automation, AI agents, and Meta Business messaging.',
    },
  };

  app.get('/robots.txt', (_req, res) => {
    const base = (process.env.KORADESK_WEBSITE_URL || process.env.APP_URL || '').replace(/\/$/, '');
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Allow: /privacy',
        'Allow: /terms',
        'Allow: /data-deletion',
        'Allow: /cookies',
        'Allow: /contact',
        'Allow: /acceptable-use',
        base && base !== 'MY_APP_URL' ? `Sitemap: ${base}/sitemap.xml` : '',
      ]
        .filter(Boolean)
        .join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const hostBase = `${req.protocol}://${req.get('host')}`;
    const envBase = (process.env.KORADESK_WEBSITE_URL || process.env.APP_URL || '').replace(/\/$/, '');
    const base = envBase && envBase !== 'MY_APP_URL' ? envBase : hostBase;
    const urls = ['/', '/privacy', '/terms', '/data-deletion', '/cookies', '/contact', '/acceptable-use'];
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map((u) => `  <url><loc>${base}${u}</loc><changefreq>monthly</changefreq></url>`),
      '</urlset>',
    ].join('\n');
    res.type('application/xml').send(xml);
  });

  const injectRouteMeta = (html: string, reqPath: string): string => {
    const meta = LEGAL_ROUTE_META[reqPath];
    if (!meta) return html;
    return html
      .replace(/<title>.*?<\/title>/, `<title>${meta.title}</title>`)
      .replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
        `<meta name="description" content="${meta.description}" />\n    <meta name="robots" content="index, follow" />`
      )
      .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/, `<meta property="og:title" content="${meta.title}" />`)
      .replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
        `<meta property="og:description" content="${meta.description}" />`
      );
  };

  // Vite dev middleware or production static assets
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist', 'index.html'));
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.get(Object.keys(LEGAL_ROUTE_META), async (req, res, next) => {
      try {
        const template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, injectRouteMeta(template, req.path));
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (e) {
        next(e);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      const rawHtml = fs.readFileSync(path.resolve(distDir, 'index.html'), 'utf-8');
      res.status(200).set({ 'Content-Type': 'text/html' }).send(injectRouteMeta(rawHtml, req.path));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`KoraDesk server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
