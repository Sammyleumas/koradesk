import crypto from 'crypto';
import type {
  AIAgent,
  AgentToolConfig,
  AppNotification,
  AuditLog,
  AutomationDefinition,
  Booking,
  CallPermission,
  CallSession,
  ContactEnquiry,
  Conversation,
  Customer,
  DataDeletionRequest,
  Department,
  IntegrationStatus,
  KnowledgeDocument,
  Lead,
  LeadStage,
  LegalConfig,
  Message,
  Order,
  Organization,
  PhoneNumberCapability,
  PricingPlan,
  PrivacyAuditLog,
  ServiceItem,
  TeamMember,
  ToolApproval,
  ToolPermissionTier,
  UserProfile,
  UserRole,
  WhatsAppConnection,
} from '../../src/types/saas.ts';

interface StoredUser extends UserProfile {
  passwordHash: string;
  passwordSalt: string;
  resetTokenHash?: string;
}

interface OrgMembership {
  organizationId: string;
  userId: string;
  role: UserRole;
  departmentId: string;
  status: 'active' | 'invited' | 'suspended';
}

interface WebhookEventRecord {
  id: string;
  provider: string;
  externalEventId: string;
  organizationId?: string;
  eventType: string;
  signatureValid: boolean;
  processingStatus: 'queued' | 'processing' | 'completed' | 'failed' | 'deduplicated';
  receivedAt: string;
  processedAt?: string;
}

export const DEFAULT_TOOL_CATALOG: Omit<AgentToolConfig, 'tier' | 'enabled'>[] = [
  {
    toolName: 'get_business_profile',
    label: 'Get Business Profile',
    description: 'Read organization overview, hours, currency, and contact details.',
  },
  {
    toolName: 'get_services',
    label: 'Get Services Catalog',
    description: 'List active services, durations, and assigned staff.',
  },
  {
    toolName: 'get_pricing',
    label: 'Get Pricing & Plans',
    description: 'Retrieve verified service and product pricing from the organization catalog.',
  },
  {
    toolName: 'search_customer',
    label: 'Search Customer Record',
    description: 'Look up an existing customer by phone number or name.',
  },
  {
    toolName: 'create_customer',
    label: 'Create Customer Record',
    description: 'Register a new customer profile in the organization CRM.',
  },
  {
    toolName: 'create_lead',
    label: 'Create / Qualify Lead',
    description: 'Create or update a sales pipeline lead with qualification notes.',
  },
  {
    toolName: 'check_availability',
    label: 'Check Booking Availability',
    description: 'Verify open time slots before proposing or requesting a booking.',
  },
  {
    toolName: 'create_booking',
    label: 'Create Booking Request',
    description: 'Create a booking request for a verified available slot.',
  },
  {
    toolName: 'get_order_status',
    label: 'Get Order Status',
    description: 'Check payment and fulfilment status by order reference.',
  },
  {
    toolName: 'create_order_request',
    label: 'Create Order Request',
    description: 'Collect an order request without executing payment.',
  },
  {
    toolName: 'request_human_handoff',
    label: 'Request Human Handoff',
    description: 'Escalate the conversation to a department manager or staff member.',
  },
];

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(expectedHash, 'hex'));
}

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export function signSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): { userId: string } | null {
  try {
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    if (sig.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed.sub || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return { userId: parsed.sub };
  } catch {
    return null;
  }
}

export function derivePhoneCapabilities(
  phoneNumber: string,
  countryCallingCode: string,
  countryName: string,
  connectionStatus: WhatsAppConnection['connectionStatus']
): PhoneNumberCapability {
  const normalizedCode = countryCallingCode.startsWith('+') ? countryCallingCode : `+${countryCallingCode}`;
  const isNigeria = normalizedCode === '+234';
  const messagingReady = connectionStatus === 'connected';
  const voiceProviderConfigured = Boolean(process.env.VOICE_PROVIDER && process.env.VOICE_PROVIDER !== 'none');

  if (isNigeria) {
    return {
      phoneNumber,
      countryCallingCode: '+234',
      countryName: countryName || 'Nigeria',
      inboundMessagingEnabled: messagingReady,
      outboundMessagingEnabled: messagingReady,
      inboundCallingEligible: true,
      outboundCallingEligible: false,
      outboundRequiresPermission: true,
      restrictionReason: voiceProviderConfigured
        ? 'Business-initiated outbound WhatsApp calling is restricted by Meta for +234 Nigerian numbers. Inbound customer-initiated WhatsApp calls are eligible.'
        : 'Business-initiated outbound WhatsApp calling is restricted by Meta for +234 Nigerian numbers. Connect a compatible voice provider to activate inbound WhatsApp calling.',
    };
  }

  return {
    phoneNumber,
    countryCallingCode: normalizedCode,
    countryName: countryName || 'International',
    inboundMessagingEnabled: messagingReady,
    outboundMessagingEnabled: messagingReady,
    inboundCallingEligible: true,
    outboundCallingEligible: true,
    outboundRequiresPermission: true,
    restrictionReason: voiceProviderConfigured
      ? 'Outbound WhatsApp calling requires explicit, active customer call permission.'
      : 'Eligible for inbound and permissioned outbound WhatsApp calling once Meta WABA and a compatible voice provider are connected.',
  };
}

class TenantStore {
  users = new Map<string, StoredUser>();
  organizations = new Map<string, Omit<Organization, 'userRole'>>();
  memberships: OrgMembership[] = [];
  departments = new Map<string, Department[]>();
  whatsappConnections = new Map<string, WhatsAppConnection>();
  agents = new Map<string, AIAgent[]>();
  customers = new Map<string, Customer[]>();
  conversations = new Map<string, Conversation[]>();
  calls = new Map<string, CallSession[]>();
  callPermissions = new Map<string, CallPermission[]>();
  leads = new Map<string, Lead[]>();
  services = new Map<string, ServiceItem[]>();
  bookings = new Map<string, Booking[]>();
  orders = new Map<string, Order[]>();
  knowledgeDocs = new Map<string, KnowledgeDocument[]>();
  automations = new Map<string, AutomationDefinition[]>();
  approvals = new Map<string, ToolApproval[]>();
  auditLogs = new Map<string, AuditLog[]>();
  notifications = new Map<string, AppNotification[]>();
  deletionRequests: DataDeletionRequest[] = [];
  contactEnquiries: ContactEnquiry[] = [];
  privacyAuditLogs: PrivacyAuditLog[] = [];
  webhookEvents: WebhookEventRecord[] = [];
  usageTokens = new Map<string, number>();
  plans: PricingPlan[] = [
    {
      id: 'plan-starter',
      code: 'starter',
      name: 'Starter',
      audience: 'For small businesses launching WhatsApp automation',
      monthlyPriceUSD: 49,
      monthlyPriceNGN: 75000,
      conversationLimit: 1500,
      aiTokenLimit: 1500000,
      agentLimit: 2,
      features: [
        '1 connected WhatsApp Business number',
        'Up to 2 specialized AI agents',
        '1,500 monthly customer conversations',
        'Knowledge base RAG (up to 50 documents)',
        'Human handoff & three-column inbox',
      ],
    },
    {
      id: 'plan-professional',
      code: 'professional',
      name: 'Professional',
      audience: 'For growing teams automating sales, bookings, and support',
      monthlyPriceUSD: 149,
      monthlyPriceNGN: 225000,
      conversationLimit: 10000,
      aiTokenLimit: 10000000,
      agentLimit: 8,
      features: [
        'Up to 3 WhatsApp Business numbers',
        'Up to 8 department AI agents',
        '10,000 monthly customer conversations',
        'Voice note intelligence & Voice Centre eligibility',
        'Bookings, Orders, CRM & rule-based automations',
      ],
    },
    {
      id: 'plan-enterprise',
      code: 'enterprise',
      name: 'Enterprise',
      audience: 'For institutions, multi-branch operations, and high-volume organizations',
      monthlyPriceUSD: 449,
      monthlyPriceNGN: 680000,
      conversationLimit: 50000,
      aiTokenLimit: 60000000,
      agentLimit: 50,
      features: [
        'Unlimited departments & multi-branch routing',
        'Custom tool approval governance & RBAC',
        '50,000+ monthly conversations & custom quotas',
        'Dedicated voice provider & webhook SLA',
        'Full audit trail & Supabase RLS isolation',
      ],
    },
  ];
  orgPlanCode = new Map<string, PricingPlan['code']>();

  constructor() {
    this.seedDemoEnvironment();
  }

  private seedDemoEnvironment() {
    const demoUserId = 'user-demo-owner';
    const { hash, salt } = hashPassword('DemoWorkspace2026!');
    this.users.set(demoUserId, {
      id: demoUserId,
      email: 'demo@koradesk.app',
      fullName: 'Amara Okafor',
      avatarUrl: '/src/assets/images/avatar_operations_lead_1796298151146.jpg',
      emailVerified: true,
      isSuperAdmin: true,
      passwordHash: hash,
      passwordSalt: salt,
    });

    const staffUserId = 'user-demo-staff';
    const staffCreds = hashPassword('StaffDemo2026!');
    this.users.set(staffUserId, {
      id: staffUserId,
      email: 'tunde@lagoshorizon.ng',
      fullName: 'Tunde Adeyemi',
      avatarUrl: '/src/assets/images/avatar_solutions_architect_1796298151500.jpg',
      emailVerified: true,
      isSuperAdmin: false,
      passwordHash: staffCreds.hash,
      passwordSalt: staffCreds.salt,
    });

    // Demo Org 1: Nigeria (+234) Wellness & Medical Clinic
    const orgNgId = 'org-demo-lagos-horizon';
    this.organizations.set(orgNgId, {
      id: orgNgId,
      name: 'Lagos Horizon Wellness Clinic (Demo)',
      slug: 'lagos-horizon-demo',
      industry: 'Healthcare',
      country: 'Nigeria',
      countryCallingCode: '+234',
      timezone: 'Africa/Lagos',
      currency: 'NGN',
      businessEmail: 'care@lagoshorizon.example',
      description:
        'Multi-specialty wellness, diagnostics, and aesthetic clinic in Victoria Island, Lagos providing appointment booking, lab result enquiries, and post-care guidance over WhatsApp.',
      sizeBand: '11-50 employees',
      primaryObjective: 'Automate patient enquiries, consultation bookings, and order pickups',
      businessHours: 'Mon-Sat · 08:00 – 19:00 WAT',
      isDemo: true,
      createdAt: '2026-10-12T09:00:00Z',
    });

    this.orgPlanCode.set(orgNgId, 'professional');
    this.usageTokens.set(orgNgId, 1482500);

    const ngDepts: Department[] = [
      { id: 'dept-ng-sales', organizationId: orgNgId, name: 'Patient Relations & Intake', description: 'New patient enquiries and package qualification', escalationEmail: 'intake@lagoshorizon.example' },
      { id: 'dept-ng-booking', organizationId: orgNgId, name: 'Clinical Scheduling', description: 'Consultations, lab slots, and specialist calendars', escalationEmail: 'schedule@lagoshorizon.example' },
      { id: 'dept-ng-support', organizationId: orgNgId, name: 'Pharmacy & Support', description: 'Prescription orders, policies, and post-visit care', escalationEmail: 'support@lagoshorizon.example' },
    ];
    this.departments.set(orgNgId, ngDepts);

    this.memberships.push(
      { organizationId: orgNgId, userId: demoUserId, role: 'owner', departmentId: 'dept-ng-sales', status: 'active' },
      { organizationId: orgNgId, userId: staffUserId, role: 'manager', departmentId: 'dept-ng-booking', status: 'active' }
    );

    this.whatsappConnections.set(orgNgId, {
      id: 'waba-ng-1',
      organizationId: orgNgId,
      businessAccountName: 'Lagos Horizon Wellness (Demo Profile)',
      displayPhoneNumber: '+234 809 000 4120',
      countryCallingCode: '+234',
      connectionStatus: process.env.META_APP_ID && process.env.META_APP_SECRET ? 'pending_verification' : 'awaiting_credentials',
      webhookVerified: false,
      permissionsGranted: [],
      missingRequirements: this.getMissingMetaRequirements(),
    });

    const ngAgents: AIAgent[] = [
      {
        id: 'agent-ng-sales',
        organizationId: orgNgId,
        name: 'Kemi — Intake & Sales Assistant',
        avatarUrl: '/src/assets/images/avatar_operations_lead_1796298151146.jpg',
        description: 'Qualifies wellness package enquiries, explains pricing, and captures leads.',
        departmentId: 'dept-ng-sales',
        departmentName: 'Patient Relations & Intake',
        roleTitle: 'Sales Assistant',
        personality: 'Warm, articulate, medically respectful, concise.',
        systemInstructions:
          'Greet prospective clients warmly. Answer questions strictly from Lagos Horizon Wellness Clinic knowledge documents and service catalog. Qualify needs and create a lead when a visitor shows purchase intent. Never fabricate medical advice or unlisted prices.',
        supportedLanguages: ['English', 'Nigerian Pidgin'],
        knowledgeCategories: ['Services', 'Pricing', 'Policies'],
        operatingHours: '24/7 Automated Coverage',
        escalationRule: 'Escalate immediately if customer requests a clinician or reports urgent medical symptoms.',
        status: 'active',
        conversationsHandled: 418,
        resolutionRate: 88,
        tools: this.buildTools({
          get_business_profile: 'read_only',
          get_services: 'read_only',
          get_pricing: 'read_only',
          search_customer: 'read_only',
          create_customer: 'authorized',
          create_lead: 'authorized',
          check_availability: 'read_only',
          create_booking: 'requires_approval',
          get_order_status: 'read_only',
          create_order_request: 'restricted',
          request_human_handoff: 'authorized',
        }),
      },
      {
        id: 'agent-ng-booking',
        organizationId: orgNgId,
        name: 'Dara — Booking Coordinator',
        avatarUrl: '/src/assets/images/avatar_solutions_architect_1796298151500.jpg',
        description: 'Checks real calendar availability and submits verified booking requests.',
        departmentId: 'dept-ng-booking',
        departmentName: 'Clinical Scheduling',
        roleTitle: 'Booking Assistant',
        personality: 'Structured, punctual, clear on dates and preparation rules.',
        systemInstructions:
          'Always call check_availability before proposing any appointment slot. Never confirm an unavailable slot. Collect full name, service choice, and preferred time window before creating a booking request.',
        supportedLanguages: ['English'],
        knowledgeCategories: ['Services', 'Policies', 'Hours'],
        operatingHours: 'Mon-Sat · 07:00 – 21:00 WAT',
        escalationRule: 'Escalate specialist surgical reschedules to Clinical Scheduling manager.',
        status: 'active',
        conversationsHandled: 294,
        resolutionRate: 92,
        tools: this.buildTools({
          get_business_profile: 'read_only',
          get_services: 'read_only',
          get_pricing: 'read_only',
          search_customer: 'read_only',
          create_customer: 'authorized',
          create_lead: 'read_only',
          check_availability: 'read_only',
          create_booking: 'authorized',
          get_order_status: 'read_only',
          create_order_request: 'restricted',
          request_human_handoff: 'authorized',
        }),
      },
      {
        id: 'agent-ng-support',
        organizationId: orgNgId,
        name: 'Seyi — Support & Orders Agent',
        description: 'Checks supplement order statuses, explains clinic policies, and collects refill requests.',
        departmentId: 'dept-ng-support',
        departmentName: 'Pharmacy & Support',
        roleTitle: 'Customer Support Agent',
        personality: 'Reassuring, policy-accurate, methodical.',
        systemInstructions:
          'Look up order references using get_order_status. Explain clinic refund and preparation policies from the knowledge base. Never promise payment confirmation without verified checkout.',
        supportedLanguages: ['English'],
        knowledgeCategories: ['Policies', 'FAQ', 'Orders'],
        operatingHours: '24/7 Automated Coverage',
        escalationRule: 'Escalate refund disputes and adverse reaction reports to human support.',
        status: 'active',
        conversationsHandled: 186,
        resolutionRate: 84,
        tools: this.buildTools({
          get_business_profile: 'read_only',
          get_services: 'read_only',
          get_pricing: 'read_only',
          search_customer: 'read_only',
          create_customer: 'read_only',
          create_lead: 'read_only',
          check_availability: 'read_only',
          create_booking: 'restricted',
          get_order_status: 'read_only',
          create_order_request: 'requires_approval',
          request_human_handoff: 'authorized',
        }),
      },
    ];
    this.agents.set(orgNgId, ngAgents);

    const ngCustomers: Customer[] = [
      {
        id: 'cust-ng-1',
        organizationId: orgNgId,
        fullName: 'Chidinma Nwosu',
        whatsappNumber: '+234 803 441 8820',
        email: 'chidinma.n@example.com',
        customerType: 'vip',
        leadStatus: 'qualified',
        source: 'WhatsApp Inbound',
        assignedStaffId: staffUserId,
        assignedStaffName: 'Tunde Adeyemi',
        tags: ['Executive Screening', 'Victoria Island'],
        notes: 'Prefers morning appointments before 10:00 WAT.',
        lastInteractionAt: '2026-12-03T10:14:00Z',
      },
      {
        id: 'cust-ng-2',
        organizationId: orgNgId,
        fullName: 'Babatunde Balogun',
        whatsappNumber: '+234 812 990 1344',
        email: 'b.balogun@example.com',
        customerType: 'enterprise',
        leadStatus: 'proposal',
        source: 'WhatsApp Inbound',
        assignedStaffId: demoUserId,
        assignedStaffName: 'Amara Okafor',
        tags: ['Corporate Wellness', '15 Staff'],
        notes: 'Requested annual executive health screening proposal for 15 directors.',
        lastInteractionAt: '2026-12-03T09:40:00Z',
      },
      {
        id: 'cust-ng-3',
        organizationId: orgNgId,
        fullName: 'Zainab Ibrahim',
        whatsappNumber: '+234 706 512 9087',
        customerType: 'individual',
        leadStatus: 'converted',
        source: 'Voice Note',
        assignedStaffId: staffUserId,
        assignedStaffName: 'Tunde Adeyemi',
        tags: ['Pharmacy Refill'],
        notes: 'Order ORD-2041 scheduled for Lekki Phase 1 dispatch.',
        lastInteractionAt: '2026-12-02T16:22:00Z',
      },
    ];
    this.customers.set(orgNgId, ngCustomers);

    this.conversations.set(orgNgId, [
      {
        id: 'conv-ng-1',
        organizationId: orgNgId,
        customerId: 'cust-ng-1',
        customerName: 'Chidinma Nwosu',
        customerPhone: '+234 803 441 8820',
        leadStatus: 'qualified',
        assignedAgentId: 'agent-ng-booking',
        assignedAgentName: 'Dara — Booking Coordinator',
        assignedStaffId: staffUserId,
        assignedStaffName: 'Tunde Adeyemi',
        status: 'open',
        aiMode: 'active',
        unreadCount: 1,
        summary: 'Enquiring about Executive Health Screening availability for Friday morning.',
        lastMessagePreview: 'Friday at 09:00 WAT is open. Would you like me to reserve that slot?',
        lastMessageAt: '2026-12-03T10:14:00Z',
        messages: [
          {
            id: 'msg-ng-1',
            conversationId: 'conv-ng-1',
            senderType: 'customer',
            senderName: 'Chidinma Nwosu',
            messageType: 'voice_note',
            body: 'Voice note (0:14)',
            transcript: 'Good morning, I would like to book the Executive Health Screening for Friday morning around 9am if available.',
            audioDurationSeconds: 14,
            deliveryStatus: 'read',
            createdAt: '2026-12-03T10:12:00Z',
          },
          {
            id: 'msg-ng-2',
            conversationId: 'conv-ng-1',
            senderType: 'ai_agent',
            senderName: 'Dara — Booking Coordinator',
            messageType: 'text',
            body: 'Good morning Chidinma. I checked our Clinical Scheduling calendar and Friday at 09:00 WAT is open for the Executive Health Screening (NGN 185,000, 90 minutes). Please note a 10-hour overnight fast is required. Would you like me to submit your booking request?',
            deliveryStatus: 'delivered',
            createdAt: '2026-12-03T10:14:00Z',
          },
        ],
      },
      {
        id: 'conv-ng-2',
        organizationId: orgNgId,
        customerId: 'cust-ng-2',
        customerName: 'Babatunde Balogun',
        customerPhone: '+234 812 990 1344',
        leadStatus: 'proposal',
        assignedAgentId: 'agent-ng-sales',
        assignedAgentName: 'Kemi — Intake & Sales Assistant',
        assignedStaffId: demoUserId,
        assignedStaffName: 'Amara Okafor',
        status: 'handoff_requested',
        aiMode: 'paused',
        unreadCount: 2,
        summary: 'Corporate wellness onboarding for 15 executives; escalated for custom volume invoice.',
        lastMessagePreview: 'I have paused automated replies and notified Amara Okafor to share your corporate agreement.',
        lastMessageAt: '2026-12-03T09:40:00Z',
        messages: [
          {
            id: 'msg-ng-3',
            conversationId: 'conv-ng-2',
            senderType: 'customer',
            senderName: 'Babatunde Balogun',
            messageType: 'text',
            body: 'We need onboarding screening for 15 senior staff next Tuesday. Can you issue a corporate invoice with 10% group terms?',
            deliveryStatus: 'read',
            createdAt: '2026-12-03T09:38:00Z',
          },
          {
            id: 'msg-ng-4',
            conversationId: 'conv-ng-2',
            senderType: 'ai_agent',
            senderName: 'Kemi — Intake & Sales Assistant',
            messageType: 'text',
            body: 'Thank you, Mr. Balogun. Corporate volume agreements require manager approval. I have logged your 15-person requirement and handed this thread to Amara Okafor, who will respond shortly.',
            deliveryStatus: 'read',
            createdAt: '2026-12-03T09:40:00Z',
          },
          {
            id: 'msg-ng-5',
            conversationId: 'conv-ng-2',
            senderType: 'internal_note',
            senderName: 'System Escalation',
            messageType: 'text',
            body: 'Handoff triggered: Corporate discount request exceeds standard AI pricing authority.',
            deliveryStatus: 'read',
            createdAt: '2026-12-03T09:40:05Z',
          },
        ],
      },
      {
        id: 'conv-ng-3',
        organizationId: orgNgId,
        customerId: 'cust-ng-3',
        customerName: 'Zainab Ibrahim',
        customerPhone: '+234 706 512 9087',
        leadStatus: 'converted',
        assignedAgentId: 'agent-ng-support',
        assignedAgentName: 'Seyi — Support & Orders Agent',
        status: 'open',
        aiMode: 'active',
        unreadCount: 0,
        summary: 'Checked status of order ORD-2041.',
        lastMessagePreview: 'Your order ORD-2041 is out for delivery to Lekki Phase 1.',
        lastMessageAt: '2026-12-02T16:22:00Z',
        messages: [
          {
            id: 'msg-ng-6',
            conversationId: 'conv-ng-3',
            senderType: 'customer',
            senderName: 'Zainab Ibrahim',
            messageType: 'text',
            body: 'Hi, please what is the update on my order ORD-2041?',
            deliveryStatus: 'read',
            createdAt: '2026-12-02T16:20:00Z',
          },
          {
            id: 'msg-ng-7',
            conversationId: 'conv-ng-3',
            senderType: 'ai_agent',
            senderName: 'Seyi — Support & Orders Agent',
            messageType: 'text',
            body: 'Hello Zainab, order ORD-2041 (NGN 42,500 · Paid) is currently in transit via our Victoria Island courier to Lekki Phase 1.',
            deliveryStatus: 'read',
            createdAt: '2026-12-02T16:22:00Z',
          },
        ],
      },
    ]);

    this.calls.set(orgNgId, [
      {
        id: 'call-ng-1',
        organizationId: orgNgId,
        customerId: 'cust-ng-1',
        customerName: 'Chidinma Nwosu',
        phoneNumber: '+234 803 441 8820',
        direction: 'inbound',
        status: 'completed',
        handledBy: 'ai_agent',
        durationSeconds: 112,
        outcome: 'Confirmed fasting instructions and scheduled WhatsApp follow-up.',
        startedAt: '2026-12-03T08:45:00Z',
      },
      {
        id: 'call-ng-2',
        organizationId: orgNgId,
        customerName: 'Unknown Caller',
        phoneNumber: '+234 805 221 4409',
        direction: 'inbound',
        status: 'missed',
        handledBy: 'unanswered',
        durationSeconds: 0,
        outcome: 'Missed call fallback automation triggered WhatsApp greeting.',
        startedAt: '2026-12-03T07:18:00Z',
      },
    ]);

    this.callPermissions.set(orgNgId, [
      {
        id: 'cp-ng-1',
        organizationId: orgNgId,
        customerId: 'cust-ng-1',
        customerName: 'Chidinma Nwosu',
        phoneNumber: '+234 803 441 8820',
        countryCallingCode: '+234',
        status: 'ineligible',
      },
    ]);

    this.services.set(orgNgId, [
      {
        id: 'srv-ng-1',
        organizationId: orgNgId,
        name: 'Executive Health Screening',
        description: 'Comprehensive metabolic panel, ECG, lipid profile, and physician review.',
        price: 185000,
        currency: 'NGN',
        durationMinutes: 90,
        assignedStaffName: 'Dr. Femi Ogunleye',
        availabilityWindow: 'Mon-Sat · 08:00, 09:00, 11:00, 14:00 WAT',
        isActive: true,
      },
      {
        id: 'srv-ng-2',
        organizationId: orgNgId,
        name: 'Dermatology Consultation',
        description: '45-minute specialist skin assessment and personalized regimen plan.',
        price: 55000,
        currency: 'NGN',
        durationMinutes: 45,
        assignedStaffName: 'Dr. Ngozi Eze',
        availabilityWindow: 'Tue-Sat · 10:00, 12:30, 15:30 WAT',
        isActive: true,
      },
      {
        id: 'srv-ng-3',
        organizationId: orgNgId,
        name: 'IV Hydration & Recovery Drip',
        description: 'Clinician-supervised electrolyte and vitamin infusion therapy.',
        price: 68000,
        currency: 'NGN',
        durationMinutes: 60,
        assignedStaffName: 'Nurse Bola Kazeem',
        availabilityWindow: 'Daily · 09:00 – 17:00 WAT',
        isActive: true,
      },
    ]);

    this.leads.set(orgNgId, [
      {
        id: 'lead-ng-1',
        organizationId: orgNgId,
        customerId: 'cust-ng-1',
        customerName: 'Chidinma Nwosu',
        customerPhone: '+234 803 441 8820',
        title: 'Executive Health Screening Booking',
        stage: 'qualified',
        score: 86,
        estimatedValue: 185000,
        currency: 'NGN',
        source: 'WhatsApp Voice Note',
        assignedStaffName: 'Tunde Adeyemi',
        followUpAt: '2026-12-04T09:00:00Z',
        notes: 'Requested Friday 09:00 WAT slot.',
        createdAt: '2026-12-03T10:13:00Z',
      },
      {
        id: 'lead-ng-2',
        organizationId: orgNgId,
        customerId: 'cust-ng-2',
        customerName: 'Babatunde Balogun',
        customerPhone: '+234 812 990 1344',
        title: '15-Seat Corporate Wellness Package',
        stage: 'proposal',
        score: 94,
        estimatedValue: 2497500,
        currency: 'NGN',
        source: 'WhatsApp Inbound',
        assignedStaffName: 'Amara Okafor',
        followUpAt: '2026-12-03T14:00:00Z',
        notes: 'Awaiting bespoke invoice approval from Amara.',
        createdAt: '2026-12-03T09:40:00Z',
      },
    ]);

    this.bookings.set(orgNgId, [
      {
        id: 'bk-ng-1',
        organizationId: orgNgId,
        customerId: 'cust-ng-1',
        customerName: 'Chidinma Nwosu',
        serviceId: 'srv-ng-1',
        serviceName: 'Executive Health Screening',
        assignedStaffName: 'Dr. Femi Ogunleye',
        scheduledStart: '2026-12-05T09:00:00Z',
        scheduledEnd: '2026-12-05T10:30:00Z',
        status: 'requested',
        notes: '10-hour fasting advisory sent via WhatsApp.',
        createdBy: 'Dara — Booking Coordinator',
      },
      {
        id: 'bk-ng-2',
        organizationId: orgNgId,
        customerId: 'cust-ng-3',
        customerName: 'Zainab Ibrahim',
        serviceId: 'srv-ng-2',
        serviceName: 'Dermatology Consultation',
        assignedStaffName: 'Dr. Ngozi Eze',
        scheduledStart: '2026-12-04T12:30:00Z',
        scheduledEnd: '2026-12-04T13:15:00Z',
        status: 'confirmed',
        notes: 'Confirmed by clinical desk.',
        createdBy: 'Tunde Adeyemi',
      },
    ]);

    this.orders.set(orgNgId, [
      {
        id: 'ord-ng-1',
        organizationId: orgNgId,
        customerId: 'cust-ng-3',
        customerName: 'Zainab Ibrahim',
        orderReference: 'ORD-2041',
        items: [
          { itemName: 'Vitamin D3 + K2 Clinical Complex', quantity: 1, unitPrice: 24500, lineTotal: 24500 },
          { itemName: 'Barrier Repair Ceramide Serum', quantity: 1, unitPrice: 18000, lineTotal: 18000 },
        ],
        totalAmount: 42500,
        currency: 'NGN',
        paymentStatus: 'paid',
        fulfilmentStatus: 'shipped',
        deliveryDetails: '14 Admiralty Way, Lekki Phase 1, Lagos',
        createdAt: '2026-12-02T11:15:00Z',
      },
      {
        id: 'ord-ng-2',
        organizationId: orgNgId,
        customerId: 'cust-ng-1',
        customerName: 'Chidinma Nwosu',
        orderReference: 'ORD-2044',
        items: [
          { itemName: 'Omega-3 Ultra Pure 90ct', quantity: 2, unitPrice: 29000, lineTotal: 58000 },
        ],
        totalAmount: 58000,
        currency: 'NGN',
        paymentStatus: 'pending_verification',
        fulfilmentStatus: 'pending',
        deliveryDetails: 'Victoria Island Clinic Pickup',
        createdAt: '2026-12-03T08:20:00Z',
      },
    ]);

    this.knowledgeDocs.set(orgNgId, [
      {
        id: 'kb-ng-1',
        organizationId: orgNgId,
        title: 'Clinic Hours, Location & Parking',
        category: 'Hours',
        sourceType: 'policy',
        content:
          'Lagos Horizon Wellness Clinic is located at 28 Adeola Odeku Street, Victoria Island, Lagos. Operating hours are Monday to Saturday, 08:00 to 19:00 WAT. Valet patient parking is complimentary on-site.',
        processingStatus: 'indexed',
        allowedAgentIds: ['agent-ng-sales', 'agent-ng-booking', 'agent-ng-support'],
        chunkCount: 2,
        updatedAt: '2026-12-01T12:00:00Z',
      },
      {
        id: 'kb-ng-2',
        organizationId: orgNgId,
        title: 'Fasting & Pre-Screening Guidelines',
        category: 'Policies',
        sourceType: 'faq',
        content:
          'For Executive Health Screenings, patients must fast for 10 hours prior to their morning appointment (plain water is permitted). Morning medications should be brought along for clinician review.',
        processingStatus: 'indexed',
        allowedAgentIds: ['agent-ng-booking', 'agent-ng-support'],
        chunkCount: 3,
        updatedAt: '2026-12-01T14:30:00Z',
      },
      {
        id: 'kb-ng-3',
        organizationId: orgNgId,
        title: 'Refund & Rescheduling Policy',
        category: 'Policies',
        sourceType: 'policy',
        content:
          'Appointments may be rescheduled free of charge up to 12 hours before the scheduled slot. Pharmacy supplement orders are eligible for unopened return within 7 days of delivery.',
        processingStatus: 'indexed',
        allowedAgentIds: ['agent-ng-sales', 'agent-ng-booking', 'agent-ng-support'],
        chunkCount: 2,
        updatedAt: '2026-12-02T09:10:00Z',
      },
    ]);

    this.automations.set(orgNgId, [
      {
        id: 'auto-ng-1',
        organizationId: orgNgId,
        name: 'Missed Inbound Call WhatsApp Follow-Up',
        triggerType: 'Missed call',
        conditionSummary: 'Business hours = active AND Call status = missed',
        actionSummary: 'Send approved WhatsApp check-in template and assign Intake agent',
        isActive: true,
        executionCount: 34,
        lastRunAt: '2026-12-03T07:18:10Z',
        recentExecutions: [
          { id: 'exec-1', automationId: 'auto-ng-1', status: 'succeeded', retryCount: 0, detail: 'Queued greeting for +234 805 221 4409', executedAt: '2026-12-03T07:18:10Z' },
        ],
      },
      {
        id: 'auto-ng-2',
        organizationId: orgNgId,
        name: 'Enterprise Lead Escalation',
        triggerType: 'New lead',
        conditionSummary: 'Estimated value >= NGN 500,000',
        actionSummary: 'Notify Organization Owner & request human handoff',
        isActive: true,
        executionCount: 11,
        lastRunAt: '2026-12-03T09:40:02Z',
        recentExecutions: [
          { id: 'exec-2', automationId: 'auto-ng-2', status: 'succeeded', retryCount: 0, detail: 'Notified Amara Okafor for Babatunde Balogun', executedAt: '2026-12-03T09:40:02Z' },
        ],
      },
    ]);

    this.approvals.set(orgNgId, [
      {
        id: 'appr-ng-1',
        organizationId: orgNgId,
        agentId: 'agent-ng-support',
        agentName: 'Seyi — Support & Orders Agent',
        conversationId: 'conv-ng-3',
        toolName: 'create_order_request',
        proposedArgs: { customerName: 'Zainab Ibrahim', itemName: 'Vitamin D3 + K2 Clinical Complex', quantity: 1 },
        status: 'pending',
        createdAt: '2026-12-03T09:55:00Z',
      },
    ]);

    this.auditLogs.set(orgNgId, [
      {
        id: 'aud-ng-1',
        organizationId: orgNgId,
        actorName: 'Kemi — Intake & Sales Assistant',
        action: 'tool.request_human_handoff',
        resourceType: 'conversation',
        detail: 'Escalated conv-ng-2 (Babatunde Balogun) to Amara Okafor for custom corporate terms.',
        createdAt: '2026-12-03T09:40:05Z',
      },
      {
        id: 'aud-ng-2',
        organizationId: orgNgId,
        actorName: 'Amara Okafor',
        action: 'agent.permissions.updated',
        resourceType: 'ai_agent',
        detail: 'Set create_order_request to requires_approval on Seyi — Support & Orders Agent.',
        createdAt: '2026-12-02T17:12:00Z',
      },
    ]);

    this.notifications.set(orgNgId, [
      {
        id: 'notif-ng-1',
        organizationId: orgNgId,
        title: 'Human takeover requested',
        body: 'Babatunde Balogun requested a 15-seat corporate screening invoice.',
        category: 'handoff',
        isRead: false,
        createdAt: '2026-12-03T09:40:05Z',
      },
      {
        id: 'notif-ng-2',
        organizationId: orgNgId,
        title: 'Tool approval waiting',
        body: 'Seyi proposed create_order_request for Zainab Ibrahim.',
        category: 'approval',
        isRead: false,
        createdAt: '2026-12-03T09:55:00Z',
      },
    ]);

    // Demo Org 2: International (+44 UK Hospitality) to showcase multi-tenant & international calling eligibility
    const orgUkId = 'org-demo-alder-finch';
    this.organizations.set(orgUkId, {
      id: orgUkId,
      name: 'Alder & Finch Boutique Hotels (Demo)',
      slug: 'alder-finch-demo',
      industry: 'Hospitality',
      country: 'United Kingdom',
      countryCallingCode: '+44',
      timezone: 'Europe/London',
      currency: 'GBP',
      businessEmail: 'concierge@alderfinch.example',
      description: 'Boutique townhouse hotel group in London and Edinburgh using WhatsApp AI concierge for suite bookings, late check-ins, and guest dining.',
      sizeBand: '51-200 employees',
      primaryObjective: 'Automate guest concierge enquiries and suite reservations',
      businessHours: '24/7 Front Desk & AI Concierge',
      isDemo: true,
      createdAt: '2026-10-20T10:00:00Z',
    });
    this.orgPlanCode.set(orgUkId, 'enterprise');
    this.usageTokens.set(orgUkId, 3120400);
    this.departments.set(orgUkId, [
      { id: 'dept-uk-concierge', organizationId: orgUkId, name: 'Guest Concierge', description: 'Check-in, dining, and suite requests', escalationEmail: 'concierge@alderfinch.example' },
    ]);
    this.memberships.push({ organizationId: orgUkId, userId: demoUserId, role: 'owner', departmentId: 'dept-uk-concierge', status: 'active' });
    this.whatsappConnections.set(orgUkId, {
      id: 'waba-uk-1',
      organizationId: orgUkId,
      businessAccountName: 'Alder & Finch Concierge (Demo Profile)',
      displayPhoneNumber: '+44 20 7946 0821',
      countryCallingCode: '+44',
      connectionStatus: 'awaiting_credentials',
      webhookVerified: false,
      permissionsGranted: [],
      missingRequirements: this.getMissingMetaRequirements(),
    });
    this.agents.set(orgUkId, [
      {
        id: 'agent-uk-concierge',
        organizationId: orgUkId,
        name: 'Clara — Suite & Concierge Agent',
        avatarUrl: '/src/assets/images/avatar_solutions_architect_1796298151500.jpg',
        description: 'Handles suite availability, late check-ins, and restaurant tables.',
        departmentId: 'dept-uk-concierge',
        departmentName: 'Guest Concierge',
        roleTitle: 'Booking Assistant',
        personality: 'Polished, understated British hospitality tone.',
        systemInstructions: 'Verify suite availability using check_availability before creating a booking request. Ground all dining and check-in rules in the hotel knowledge base.',
        supportedLanguages: ['English', 'French'],
        knowledgeCategories: ['Services', 'Policies'],
        operatingHours: '24/7 Automated Coverage',
        escalationRule: 'Escalate VIP buyouts or billing adjustments to Duty Manager.',
        status: 'active',
        conversationsHandled: 612,
        resolutionRate: 91,
        tools: this.buildTools({
          get_business_profile: 'read_only',
          get_services: 'read_only',
          get_pricing: 'read_only',
          search_customer: 'read_only',
          create_customer: 'authorized',
          create_lead: 'authorized',
          check_availability: 'read_only',
          create_booking: 'authorized',
          get_order_status: 'read_only',
          create_order_request: 'requires_approval',
          request_human_handoff: 'authorized',
        }),
      },
    ]);
    this.customers.set(orgUkId, [
      {
        id: 'cust-uk-1',
        organizationId: orgUkId,
        fullName: 'Oliver Whitaker',
        whatsappNumber: '+44 7700 900412',
        email: 'o.whitaker@example.co.uk',
        customerType: 'vip',
        leadStatus: 'converted',
        source: 'WhatsApp Inbound',
        assignedStaffName: 'Amara Okafor',
        tags: ['Marylebone Suite'],
        notes: 'Granted outbound WhatsApp call permission for arrival coordination.',
        lastInteractionAt: '2026-12-03T08:05:00Z',
      },
    ]);
    this.conversations.set(orgUkId, [
      {
        id: 'conv-uk-1',
        organizationId: orgUkId,
        customerId: 'cust-uk-1',
        customerName: 'Oliver Whitaker',
        customerPhone: '+44 7700 900412',
        leadStatus: 'converted',
        assignedAgentId: 'agent-uk-concierge',
        assignedAgentName: 'Clara — Suite & Concierge Agent',
        status: 'open',
        aiMode: 'active',
        unreadCount: 0,
        summary: 'Late arrival check-in at 22:30 GMT.',
        lastMessagePreview: 'Your Marylebone Courtyard Suite keycard will be held at the night desk.',
        lastMessageAt: '2026-12-03T08:05:00Z',
        messages: [
          {
            id: 'msg-uk-1',
            conversationId: 'conv-uk-1',
            senderType: 'customer',
            senderName: 'Oliver Whitaker',
            messageType: 'text',
            body: 'My Eurostar arrives late tonight around 22:30. Can we arrange late check-in?',
            deliveryStatus: 'read',
            createdAt: '2026-12-03T08:03:00Z',
          },
          {
            id: 'msg-uk-2',
            conversationId: 'conv-uk-1',
            senderType: 'ai_agent',
            senderName: 'Clara — Suite & Concierge Agent',
            messageType: 'text',
            body: 'Certainly, Mr. Whitaker. Our night desk operates 24 hours, so your Marylebone Courtyard Suite check-in at 22:30 GMT is arranged.',
            deliveryStatus: 'read',
            createdAt: '2026-12-03T08:05:00Z',
          },
        ],
      },
    ]);
    this.callPermissions.set(orgUkId, [
      {
        id: 'cp-uk-1',
        organizationId: orgUkId,
        customerId: 'cust-uk-1',
        customerName: 'Oliver Whitaker',
        phoneNumber: '+44 7700 900412',
        countryCallingCode: '+44',
        status: 'granted',
        grantedAt: '2026-12-01T14:00:00Z',
        expiresAt: '2026-12-31T14:00:00Z',
      },
    ]);
    this.calls.set(orgUkId, [
      {
        id: 'call-uk-1',
        organizationId: orgUkId,
        customerId: 'cust-uk-1',
        customerName: 'Oliver Whitaker',
        phoneNumber: '+44 7700 900412',
        direction: 'outbound',
        status: 'completed',
        handledBy: 'human_staff',
        durationSeconds: 78,
        outcome: 'Confirmed airport transfer timing under active call permission.',
        startedAt: '2026-12-02T18:10:00Z',
      },
    ]);
    this.services.set(orgUkId, [
      {
        id: 'srv-uk-1',
        organizationId: orgUkId,
        name: 'Marylebone Courtyard Suite (Nightly)',
        description: 'King suite with private garden terrace and breakfast included.',
        price: 340,
        currency: 'GBP',
        durationMinutes: 60,
        assignedStaffName: 'Front Desk Team',
        availabilityWindow: 'Check-in 15:00 · Late check-in 24/7',
        isActive: true,
      },
    ]);
    this.leads.set(orgUkId, []);
    this.bookings.set(orgUkId, []);
    this.orders.set(orgUkId, []);
    this.knowledgeDocs.set(orgUkId, [
      {
        id: 'kb-uk-1',
        organizationId: orgUkId,
        title: 'Check-In & Concierge Hours',
        category: 'Policies',
        sourceType: 'policy',
        content: 'Standard check-in begins at 15:00 GMT and check-out is 11:00 GMT. Night concierge coverage runs 24/7 for late arrivals.',
        processingStatus: 'indexed',
        allowedAgentIds: ['agent-uk-concierge'],
        chunkCount: 1,
        updatedAt: '2026-12-01T08:00:00Z',
      },
    ]);
    this.automations.set(orgUkId, []);
    this.approvals.set(orgUkId, []);
    this.auditLogs.set(orgUkId, []);
    this.notifications.set(orgUkId, []);
  }

  private buildTools(tiers: Record<string, ToolPermissionTier>): AgentToolConfig[] {
    return DEFAULT_TOOL_CATALOG.map((item) => ({
      ...item,
      tier: tiers[item.toolName] || 'read_only',
      enabled: (tiers[item.toolName] || 'read_only') !== 'restricted',
    }));
  }

  getMissingMetaRequirements(): string[] {
    const missing: string[] = [];
    if (!process.env.META_APP_ID) missing.push('META_APP_ID');
    if (!process.env.META_APP_SECRET) missing.push('META_APP_SECRET');
    if (!process.env.META_WEBHOOK_VERIFY_TOKEN) missing.push('META_WEBHOOK_VERIFY_TOKEN');
    return missing;
  }

  registerUser(email: string, fullName: string, password: string): { user: UserProfile; token: string } {
    const normalized = email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === normalized) {
        throw new Error('An account with this email already exists.');
      }
    }
    const id = `user-${crypto.randomUUID()}`;
    const { hash, salt } = hashPassword(password);
    const stored: StoredUser = {
      id,
      email: normalized,
      fullName: fullName.trim(),
      emailVerified: false,
      isSuperAdmin: false,
      passwordHash: hash,
      passwordSalt: salt,
    };
    this.users.set(id, stored);
    return { user: this.sanitizeUser(stored), token: signSessionToken(id) };
  }

  loginUser(email: string, password: string): { user: UserProfile; token: string } {
    const normalized = email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === normalized) {
        if (!verifyPassword(password, u.passwordSalt, u.passwordHash)) {
          throw new Error('Invalid email or password.');
        }
        return { user: this.sanitizeUser(u), token: signSessionToken(u.id) };
      }
    }
    throw new Error('Invalid email or password.');
  }

  sanitizeUser(u: StoredUser): UserProfile {
    return {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      avatarUrl: u.avatarUrl,
      emailVerified: u.emailVerified,
      isSuperAdmin: u.isSuperAdmin,
    };
  }

  getUserById(userId: string): UserProfile | null {
    const u = this.users.get(userId);
    return u ? this.sanitizeUser(u) : null;
  }

  verifyUserEmail(userId: string): UserProfile | null {
    const u = this.users.get(userId);
    if (!u) return null;
    u.emailVerified = true;
    return this.sanitizeUser(u);
  }

  resetUserPassword(email: string, newPassword: string): boolean {
    const normalized = email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === normalized) {
        const { hash, salt } = hashPassword(newPassword);
        u.passwordHash = hash;
        u.passwordSalt = salt;
        return true;
      }
    }
    return false;
  }

  getUserOrganizations(userId: string): Organization[] {
    const result: Organization[] = [];
    for (const m of this.memberships) {
      if (m.userId === userId && m.status === 'active') {
        const org = this.organizations.get(m.organizationId);
        if (org) {
          result.push({ ...org, userRole: m.role });
        }
      }
    }
    return result;
  }

  assertMembership(userId: string, organizationId: string): OrgMembership {
    const found = this.memberships.find(
      (m) => m.userId === userId && m.organizationId === organizationId && m.status === 'active'
    );
    if (!found) {
      throw new Error('Forbidden: You do not have active membership in this organization.');
    }
    return found;
  }

  createOrganization(
    ownerUserId: string,
    input: {
      name: string;
      industry: string;
      country: string;
      countryCallingCode: string;
      timezone: string;
      currency?: string;
      businessEmail: string;
      description: string;
      sizeBand: string;
      primaryObjective: string;
    }
  ): Organization {
    const id = `org-${crypto.randomUUID()}`;
    const slug = `${input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${id.slice(-4)}`;
    const org: Omit<Organization, 'userRole'> = {
      id,
      name: input.name.trim(),
      slug,
      industry: input.industry,
      country: input.country,
      countryCallingCode: input.countryCallingCode.startsWith('+')
        ? input.countryCallingCode
        : `+${input.countryCallingCode}`,
      timezone: input.timezone || 'UTC',
      currency: input.currency || (input.countryCallingCode.includes('234') ? 'NGN' : 'USD'),
      businessEmail: input.businessEmail.trim(),
      description: input.description.trim(),
      sizeBand: input.sizeBand,
      primaryObjective: input.primaryObjective,
      businessHours: 'Mon-Fri · 09:00 – 17:00',
      isDemo: false,
      createdAt: new Date().toISOString(),
    };

    this.organizations.set(id, org);
    const defaultDeptId = `dept-${crypto.randomUUID()}`;
    this.departments.set(id, [
      {
        id: defaultDeptId,
        organizationId: id,
        name: 'General Operations',
        description: 'Primary customer service and intake queue',
        escalationEmail: org.businessEmail,
      },
    ]);
    this.memberships.push({
      organizationId: id,
      userId: ownerUserId,
      role: 'owner',
      departmentId: defaultDeptId,
      status: 'active',
    });

    this.orgPlanCode.set(id, 'starter');
    this.usageTokens.set(id, 0);
    this.whatsappConnections.set(id, {
      id: `waba-${crypto.randomUUID()}`,
      organizationId: id,
      countryCallingCode: org.countryCallingCode,
      connectionStatus: 'awaiting_credentials',
      webhookVerified: false,
      permissionsGranted: [],
      missingRequirements: this.getMissingMetaRequirements(),
    });
    this.agents.set(id, []);
    this.customers.set(id, []);
    this.conversations.set(id, []);
    this.calls.set(id, []);
    this.callPermissions.set(id, []);
    this.leads.set(id, []);
    this.services.set(id, []);
    this.bookings.set(id, []);
    this.orders.set(id, []);
    this.knowledgeDocs.set(id, [
      {
        id: `kb-${crypto.randomUUID()}`,
        organizationId: id,
        title: `${org.name} Overview`,
        category: 'Business Profile',
        sourceType: 'text',
        content: `${org.name} operates in ${org.industry} (${org.country}). Objective: ${org.primaryObjective}. Description: ${org.description}. Business hours: ${org.businessHours}.`,
        processingStatus: 'indexed',
        allowedAgentIds: [],
        chunkCount: 1,
        updatedAt: new Date().toISOString(),
      },
    ]);
    this.automations.set(id, []);
    this.approvals.set(id, []);
    this.auditLogs.set(id, [
      {
        id: `aud-${crypto.randomUUID()}`,
        organizationId: id,
        actorName: this.getUserById(ownerUserId)?.fullName || 'Owner',
        action: 'organization.created',
        resourceType: 'organization',
        detail: `Created workspace ${org.name}`,
        createdAt: new Date().toISOString(),
      },
    ]);
    this.notifications.set(id, []);
    return { ...org, userRole: 'owner' };
  }

  getIntegrationsStatus(): IntegrationStatus[] {
    return [
      {
        provider: 'meta_whatsapp',
        name: 'Meta WhatsApp Cloud API',
        category: 'Messaging & Embedded Signup',
        status:
          process.env.META_APP_ID && process.env.META_APP_SECRET && process.env.META_WEBHOOK_VERIFY_TOKEN
            ? 'configured'
            : 'awaiting_credentials',
        summary:
          process.env.META_APP_ID && process.env.META_APP_SECRET
            ? 'Server credentials detected. Ready for Meta Embedded Signup verification.'
            : 'Awaiting Meta App ID, App Secret, and Webhook Verify Token in environment variables.',
        requiredEnvVars: [
          { key: 'META_APP_ID', present: Boolean(process.env.META_APP_ID) },
          { key: 'META_APP_SECRET', present: Boolean(process.env.META_APP_SECRET) },
          { key: 'META_WEBHOOK_VERIFY_TOKEN', present: Boolean(process.env.META_WEBHOOK_VERIFY_TOKEN) },
        ],
      },
      {
        provider: 'gemini',
        name: 'Google Gemini AI Engine',
        category: 'LLM & Tool Orchestration',
        status: process.env.GEMINI_API_KEY ? 'connected' : 'awaiting_credentials',
        summary: process.env.GEMINI_API_KEY
          ? `Active server-side orchestration using ${process.env.GEMINI_DEFAULT_MODEL || 'gemini-4-hydrogen'}.`
          : 'Awaiting server-side GEMINI_API_KEY in runtime environment.',
        requiredEnvVars: [
          { key: 'GEMINI_API_KEY', present: Boolean(process.env.GEMINI_API_KEY) },
        ],
      },
      {
        provider: 'supabase',
        name: 'Supabase PostgreSQL & Storage',
        category: 'Multi-Tenant Database & RLS',
        status:
          process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
            ? 'configured'
            : 'awaiting_credentials',
        summary:
          process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
            ? 'Supabase project credentials configured. Migration SQL ready in /supabase/migrations.'
            : 'Migration schema ready; awaiting SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY for external persistence.',
        requiredEnvVars: [
          { key: 'SUPABASE_URL', present: Boolean(process.env.SUPABASE_URL) },
          { key: 'SUPABASE_ANON_KEY', present: Boolean(process.env.SUPABASE_ANON_KEY) },
          { key: 'SUPABASE_SERVICE_ROLE_KEY', present: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) },
        ],
      },
      {
        provider: 'paystack',
        name: 'Paystack Billing Gateway',
        category: 'Subscriptions & Checkout',
        status:
          process.env.PAYSTACK_SECRET_KEY && process.env.PAYSTACK_WEBHOOK_SECRET
            ? 'configured'
            : 'awaiting_credentials',
        summary:
          process.env.PAYSTACK_SECRET_KEY
            ? 'Paystack server verification keys loaded.'
            : 'Awaiting Paystack Secret Key and Webhook Secret. Invoices remain unpaid until verified by webhook.',
        requiredEnvVars: [
          { key: 'PAYSTACK_SECRET_KEY', present: Boolean(process.env.PAYSTACK_SECRET_KEY) },
          { key: 'PAYSTACK_WEBHOOK_SECRET', present: Boolean(process.env.PAYSTACK_WEBHOOK_SECRET) },
        ],
      },
      {
        provider: 'voice_provider',
        name: 'WhatsApp Voice Calling Provider',
        category: 'Inbound & Permissioned Outbound Voice',
        status:
          process.env.VOICE_PROVIDER && process.env.VOICE_PROVIDER !== 'none' && process.env.VOICE_PROVIDER_API_KEY
            ? 'configured'
            : 'awaiting_credentials',
        summary:
          process.env.VOICE_PROVIDER && process.env.VOICE_PROVIDER !== 'none'
            ? `Provider ${process.env.VOICE_PROVIDER} configured.`
            : 'Awaiting compatible SIP/WebRTC voice provider credentials. Country calling rules are actively enforced.',
        requiredEnvVars: [
          { key: 'VOICE_PROVIDER', present: Boolean(process.env.VOICE_PROVIDER && process.env.VOICE_PROVIDER !== 'none') },
          { key: 'VOICE_PROVIDER_API_KEY', present: Boolean(process.env.VOICE_PROVIDER_API_KEY) },
        ],
      },
      {
        provider: 'redis_queue',
        name: 'Redis / BullMQ Background Queue',
        category: 'Async Webhook & Retry Worker',
        status: process.env.REDIS_URL ? 'configured' : 'awaiting_credentials',
        summary: process.env.REDIS_URL
          ? 'Redis queue URL configured for distributed webhook workers.'
          : 'Using in-process async queue; connect REDIS_URL for distributed BullMQ worker scaling.',
        requiredEnvVars: [{ key: 'REDIS_URL', present: Boolean(process.env.REDIS_URL) }],
      },
    ];
  }

  getTeamMembers(organizationId: string): TeamMember[] {
    const depts = this.departments.get(organizationId) || [];
    return this.memberships
      .filter((m) => m.organizationId === organizationId)
      .map((m) => {
        const u = this.users.get(m.userId);
        const dept = depts.find((d) => d.id === m.departmentId);
        return {
          id: `${m.organizationId}-${m.userId}`,
          userId: m.userId,
          fullName: u?.fullName || 'Team Member',
          email: u?.email || '',
          role: m.role,
          departmentName: dept?.name || 'General Operations',
          status: m.status,
          avatarUrl: u?.avatarUrl,
          lastActiveAt: new Date().toISOString(),
        };
      });
  }

  addAuditLog(organizationId: string, actorName: string, action: string, resourceType: string, detail: string) {
    const list = this.auditLogs.get(organizationId) || [];
    list.unshift({
      id: `aud-${crypto.randomUUID()}`,
      organizationId,
      actorName,
      action,
      resourceType,
      detail,
      createdAt: new Date().toISOString(),
    });
    this.auditLogs.set(organizationId, list.slice(0, 100));
  }

  addNotification(
    organizationId: string,
    title: string,
    body: string,
    category: AppNotification['category']
  ) {
    const list = this.notifications.get(organizationId) || [];
    list.unshift({
      id: `notif-${crypto.randomUUID()}`,
      organizationId,
      title,
      body,
      category,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
    this.notifications.set(organizationId, list.slice(0, 50));
  }

  updateLeadStage(organizationId: string, leadId: string, stage: LeadStage): Lead | null {
    const list = this.leads.get(organizationId) || [];
    const lead = list.find((l) => l.id === leadId);
    if (!lead) return null;
    lead.stage = stage;
    return lead;
  }

  appendMessage(organizationId: string, conversationId: string, msg: Omit<Message, 'id' | 'createdAt'>): Message | null {
    const convs = this.conversations.get(organizationId) || [];
    const conv = convs.find((c) => c.id === conversationId);
    if (!conv) return null;
    const created: Message = {
      ...msg,
      id: `msg-${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
    };
    conv.messages.push(created);
    if (msg.senderType !== 'internal_note') {
      conv.lastMessagePreview = created.body;
      conv.lastMessageAt = created.createdAt;
    }
    return created;
  }

  getLegalConfig(): LegalConfig {
    const legalEntity = process.env.KORADESK_LEGAL_ENTITY?.trim();
    const businessAddress = process.env.KORADESK_BUSINESS_ADDRESS?.trim();
    const supportEmail = process.env.KORADESK_SUPPORT_EMAIL?.trim();
    const privacyEmail = process.env.KORADESK_PRIVACY_EMAIL?.trim();
    const legalCountry = process.env.KORADESK_LEGAL_COUNTRY?.trim();
    const websiteUrl = (process.env.KORADESK_WEBSITE_URL || process.env.APP_URL || '').trim();
    const slaRaw = Number(process.env.KORADESK_DELETION_SLA_DAYS || '30');

    return {
      legalEntity: legalEntity || '[KORADESK_LEGAL_ENTITY — Pending Configuration]',
      businessAddress: businessAddress || '[KORADESK_BUSINESS_ADDRESS — Pending Configuration]',
      supportEmail: supportEmail || '[KORADESK_SUPPORT_EMAIL — Pending Configuration]',
      privacyEmail: privacyEmail || '[KORADESK_PRIVACY_EMAIL — Pending Configuration]',
      legalCountry: legalCountry || 'Federal Republic of Nigeria (Pending Legal Review)',
      websiteUrl: websiteUrl && websiteUrl !== 'MY_APP_URL' ? websiteUrl : '[KORADESK_WEBSITE_URL — Pending Configuration]',
      deletionSlaDays: Number.isFinite(slaRaw) && slaRaw > 0 ? slaRaw : 30,
      lastUpdated: 'December 3, 2026',
      activeAnalyticsCookies: false,
      metaDeletionCallbackConfigured: Boolean(process.env.META_APP_SECRET),
      configuredFlags: {
        legalEntity: Boolean(legalEntity),
        businessAddress: Boolean(businessAddress),
        supportEmail: Boolean(supportEmail),
        privacyEmail: Boolean(privacyEmail),
        legalCountry: Boolean(legalCountry),
        websiteUrl: Boolean(websiteUrl && websiteUrl !== 'MY_APP_URL'),
      },
    };
  }

  createDeletionRequest(params: {
    organizationId?: string;
    requesterName: string;
    requesterEmail: string;
    organizationName: string;
    description: string;
    source: DataDeletionRequest['source'];
    metaUserId?: string;
  }): DataDeletionRequest {
    const now = new Date().toISOString();
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const prefix = params.source === 'meta_callback' ? 'DEL-META' : params.source === 'dashboard' ? 'DEL-ORG' : 'DEL-PUB';
    const referenceCode = `${prefix}-${suffix}`;
    const record: DataDeletionRequest = {
      id: `del-${crypto.randomUUID()}`,
      organizationId: params.organizationId,
      referenceCode,
      requesterName: params.requesterName,
      requesterEmail: params.requesterEmail,
      organizationName: params.organizationName,
      description: params.description,
      source: params.source,
      status: params.source === 'dashboard' ? 'verified' : 'pending_verification',
      createdAt: now,
      updatedAt: now,
    };
    this.deletionRequests.unshift(record);
    this.privacyAuditLogs.unshift({
      id: `paud-${crypto.randomUUID()}`,
      organizationId: params.organizationId,
      actorEmail: params.source === 'meta_callback' ? undefined : params.requesterEmail,
      action: `privacy.deletion_requested.${params.source}`,
      referenceCode,
      detail: `Created deletion tracking record (${record.status})`,
      createdAt: now,
    });
    if (params.organizationId) {
      this.addAuditLog(
        params.organizationId,
        params.requesterName,
        'privacy.deletion_requested',
        'organization',
        `Submitted data deletion request ${referenceCode}`
      );
      this.addNotification(
        params.organizationId,
        'Data deletion request recorded',
        `Reference ${referenceCode} has been logged for review.`,
        'system'
      );
    }
    return record;
  }

  createContactEnquiry(params: {
    category: ContactEnquiry['category'];
    fullName: string;
    email: string;
    organizationName: string;
    subject: string;
    message: string;
  }): ContactEnquiry {
    const now = new Date().toISOString();
    const referenceCode = `ENQ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const record: ContactEnquiry = {
      id: `enq-${crypto.randomUUID()}`,
      referenceCode,
      ...params,
      status: 'received',
      createdAt: now,
    };
    this.contactEnquiries.unshift(record);
    this.privacyAuditLogs.unshift({
      id: `paud-${crypto.randomUUID()}`,
      actorEmail: params.email,
      action: `contact.enquiry.${params.category}`,
      referenceCode,
      detail: `Public enquiry received (${params.category})`,
      createdAt: now,
    });
    return record;
  }

  exportOrganizationData(organizationId: string, actorEmail: string) {
    const org = this.organizations.get(organizationId);
    if (!org) throw new Error('Organization not found.');
    const now = new Date().toISOString();
    this.privacyAuditLogs.unshift({
      id: `paud-${crypto.randomUUID()}`,
      organizationId,
      actorEmail,
      action: 'privacy.data_exported',
      detail: 'Exported tenant JSON archive from Privacy & Data settings.',
      createdAt: now,
    });
    this.addAuditLog(organizationId, actorEmail, 'privacy.data_exported', 'organization', 'Downloaded tenant data export.');
    return {
      exportedAt: now,
      organization: org,
      departments: this.departments.get(organizationId) || [],
      agents: this.agents.get(organizationId) || [],
      customers: this.customers.get(organizationId) || [],
      conversations: this.conversations.get(organizationId) || [],
      leads: this.leads.get(organizationId) || [],
      bookings: this.bookings.get(organizationId) || [],
      orders: this.orders.get(organizationId) || [],
      knowledgeDocuments: this.knowledgeDocs.get(organizationId) || [],
      automations: this.automations.get(organizationId) || [],
      whatsappConnection: this.whatsappConnections.get(organizationId) || null,
    };
  }

  disconnectWhatsApp(organizationId: string, actorName: string): WhatsAppConnection {
    const conn = this.whatsappConnections.get(organizationId);
    if (!conn) throw new Error('WhatsApp connection record not found.');
    conn.connectionStatus = 'disconnected';
    conn.webhookVerified = false;
    conn.permissionsGranted = [];
    conn.wabaId = undefined;
    conn.phoneNumberId = undefined;
    conn.lastSyncedAt = new Date().toISOString();
    this.addAuditLog(
      organizationId,
      actorName,
      'whatsapp.disconnected',
      'whatsapp_connection',
      'Disconnected WhatsApp Business integration from Privacy & Data settings.'
    );
    this.privacyAuditLogs.unshift({
      id: `paud-${crypto.randomUUID()}`,
      organizationId,
      actorEmail: actorName,
      action: 'whatsapp.disconnected',
      detail: 'Disconnected WhatsApp integration and cleared permissions.',
      createdAt: new Date().toISOString(),
    });
    return conn;
  }
}

export const tenantStore = new TenantStore();
