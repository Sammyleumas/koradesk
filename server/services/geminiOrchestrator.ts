import crypto from 'crypto';
import { FunctionDeclaration, GoogleGenAI, Type, type Content } from '@google/genai';
import type { AIAgent, Booking, KnowledgeDocument, Order, ToolPermissionTier } from '../../src/types/saas.ts';
import { tenantStore } from '../store/tenantStore.ts';

export interface ExecutionTraceStep {
  stepIndex: number;
  stepType: 'rag_retrieval' | 'tool_call' | 'approval_gate' | 'response_generation';
  toolName?: string;
  tier?: ToolPermissionTier;
  summary: string;
  payload?: unknown;
}

export interface AgentRunResult {
  replyText: string;
  modelUsed: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  escalated: boolean;
  trace: ExecutionTraceStep[];
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured in the server environment. Configure it in Settings > Secrets to run AI agents.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function retrieveTenantKnowledge(
  organizationId: string,
  agent: AIAgent,
  query: string
): { snippets: string[]; docTitles: string[] } {
  const docs: KnowledgeDocument[] = tenantStore.knowledgeDocs.get(organizationId) || [];
  const permittedDocs = docs.filter(
    (d) =>
      d.processingStatus === 'indexed' &&
      (d.allowedAgentIds.length === 0 || d.allowedAgentIds.includes(agent.id))
  );

  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);

  const scored = permittedDocs
    .map((doc) => {
      const haystack = `${doc.title} ${doc.category} ${doc.content}`.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (haystack.includes(term)) score += 1;
      }
      if (agent.knowledgeCategories.includes(doc.category)) {
        score += 0.5;
      }
      return { doc, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  return {
    snippets: scored.map((s) => `[${s.doc.title} (${s.doc.category})]: ${s.doc.content}`),
    docTitles: scored.map((s) => s.doc.title),
  };
}

const TOOL_DECLARATIONS: Record<string, FunctionDeclaration> = {
  get_business_profile: {
    name: 'get_business_profile',
    description: 'Get the organization profile, industry, operating hours, currency, and contact email.',
    parameters: { type: Type.OBJECT, properties: { includeHours: { type: Type.BOOLEAN } } },
  },
  get_services: {
    name: 'get_services',
    description: 'List active services offered by this business, including durations and staff.',
    parameters: { type: Type.OBJECT, properties: { activeOnly: { type: Type.BOOLEAN } } },
  },
  get_pricing: {
    name: 'get_pricing',
    description: 'Retrieve verified service pricing for the organization.',
    parameters: { type: Type.OBJECT, properties: { serviceName: { type: Type.STRING } } },
  },
  search_customer: {
    name: 'search_customer',
    description: 'Search existing customers in the organization CRM by name or phone number.',
    parameters: {
      type: Type.OBJECT,
      properties: { query: { type: Type.STRING, description: 'Customer name or WhatsApp number' } },
      required: ['query'],
    },
  },
  create_customer: {
    name: 'create_customer',
    description: 'Create a new customer profile in the organization CRM.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        fullName: { type: Type.STRING },
        whatsappNumber: { type: Type.STRING },
        email: { type: Type.STRING },
      },
      required: ['fullName', 'whatsappNumber'],
    },
  },
  create_lead: {
    name: 'create_lead',
    description: 'Create a qualified sales lead in the organization pipeline.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: { type: Type.STRING },
        customerPhone: { type: Type.STRING },
        title: { type: Type.STRING },
        estimatedValue: { type: Type.NUMBER },
        notes: { type: Type.STRING },
      },
      required: ['customerName', 'title'],
    },
  },
  check_availability: {
    name: 'check_availability',
    description: 'Check real calendar availability for a service and requested date.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        serviceName: { type: Type.STRING },
        preferredDate: { type: Type.STRING, description: 'ISO date YYYY-MM-DD' },
      },
      required: ['serviceName'],
    },
  },
  create_booking: {
    name: 'create_booking',
    description: 'Submit a booking request for a verified available slot.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: { type: Type.STRING },
        serviceName: { type: Type.STRING },
        scheduledStart: { type: Type.STRING, description: 'ISO datetime string' },
        notes: { type: Type.STRING },
      },
      required: ['customerName', 'serviceName', 'scheduledStart'],
    },
  },
  get_order_status: {
    name: 'get_order_status',
    description: 'Look up an existing customer order by order reference (e.g., ORD-2041).',
    parameters: {
      type: Type.OBJECT,
      properties: { orderReference: { type: Type.STRING } },
      required: ['orderReference'],
    },
  },
  create_order_request: {
    name: 'create_order_request',
    description: 'Record a customer order request for staff/payment verification.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: { type: Type.STRING },
        itemName: { type: Type.STRING },
        quantity: { type: Type.INTEGER },
        deliveryDetails: { type: Type.STRING },
      },
      required: ['customerName', 'itemName', 'quantity'],
    },
  },
  request_human_handoff: {
    name: 'request_human_handoff',
    description: 'Escalate the conversation to a human staff member or manager.',
    parameters: {
      type: Type.OBJECT,
      properties: { reason: { type: Type.STRING } },
      required: ['reason'],
    },
  },
};

function executeTenantTool(
  organizationId: string,
  agent: AIAgent,
  toolName: string,
  args: Record<string, unknown>,
  conversationId?: string
): { tier: ToolPermissionTier; result: Record<string, unknown>; approvalQueued?: boolean; escalated?: boolean } {
  const toolConfig = agent.tools.find((t) => t.toolName === toolName);
  const tier: ToolPermissionTier = toolConfig?.tier || 'restricted';

  if (!toolConfig || !toolConfig.enabled || tier === 'restricted') {
    return {
      tier: 'restricted',
      result: {
        error: `Tool "${toolName}" is restricted for agent "${agent.name}" and cannot be executed.`,
      },
    };
  }

  if (tier === 'requires_approval') {
    const approvals = tenantStore.approvals.get(organizationId) || [];
    approvals.unshift({
      id: `appr-${crypto.randomUUID()}`,
      organizationId,
      agentId: agent.id,
      agentName: agent.name,
      conversationId,
      toolName,
      proposedArgs: args,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    tenantStore.approvals.set(organizationId, approvals);
    tenantStore.addNotification(
      organizationId,
      'AI tool approval required',
      `${agent.name} proposed ${toolName} and is awaiting staff approval.`,
      'approval'
    );
    return {
      tier,
      approvalQueued: true,
      result: {
        status: 'pending_human_approval',
        message: `Action "${toolName}" requires human approval and has been queued in the Approvals inbox. Inform the customer that a team member will confirm shortly.`,
      },
    };
  }

  const org = tenantStore.organizations.get(organizationId);
  const services = tenantStore.services.get(organizationId) || [];
  const customers = tenantStore.customers.get(organizationId) || [];
  const bookings = tenantStore.bookings.get(organizationId) || [];
  const orders = tenantStore.orders.get(organizationId) || [];
  const leads = tenantStore.leads.get(organizationId) || [];

  switch (toolName) {
    case 'get_business_profile':
      return {
        tier,
        result: {
          name: org?.name,
          industry: org?.industry,
          country: org?.country,
          timezone: org?.timezone,
          currency: org?.currency,
          businessHours: org?.businessHours,
          businessEmail: org?.businessEmail,
          description: org?.description,
        },
      };

    case 'get_services':
      return {
        tier,
        result: {
          services: services.filter((s) => s.isActive).map((s) => ({
            id: s.id,
            name: s.name,
            description: s.description,
            durationMinutes: s.durationMinutes,
            staff: s.assignedStaffName,
            availabilityWindow: s.availabilityWindow,
          })),
        },
      };

    case 'get_pricing': {
      const q = String(args.serviceName || '').toLowerCase();
      const matched = q ? services.filter((s) => s.name.toLowerCase().includes(q)) : services;
      return {
        tier,
        result: {
          currency: org?.currency || 'USD',
          items: matched.map((s) => ({ name: s.name, price: s.price, currency: s.currency, durationMinutes: s.durationMinutes })),
        },
      };
    }

    case 'search_customer': {
      const q = String(args.query || '').toLowerCase();
      const found = customers.filter(
        (c) => c.fullName.toLowerCase().includes(q) || c.whatsappNumber.toLowerCase().includes(q)
      );
      return { tier, result: { customers: found.slice(0, 5) } };
    }

    case 'create_customer': {
      const fullName = String(args.fullName || 'WhatsApp Contact');
      const whatsappNumber = String(args.whatsappNumber || 'Unknown');
      const existing = customers.find((c) => c.whatsappNumber === whatsappNumber);
      if (existing) return { tier, result: { customer: existing, note: 'Existing customer matched.' } };
      const created = {
        id: `cust-${crypto.randomUUID()}`,
        organizationId,
        fullName,
        whatsappNumber,
        email: args.email ? String(args.email) : undefined,
        customerType: 'individual' as const,
        leadStatus: 'new' as const,
        source: 'AI Agent Intake',
        tags: ['AI Created'],
        notes: '',
        lastInteractionAt: new Date().toISOString(),
      };
      customers.unshift(created);
      tenantStore.customers.set(organizationId, customers);
      return { tier, result: { customer: created } };
    }

    case 'create_lead': {
      const customerName = String(args.customerName || 'Prospective Client');
      const customerPhone = String(args.customerPhone || 'WhatsApp');
      let customer = customers.find((c) => c.fullName.toLowerCase() === customerName.toLowerCase());
      if (!customer) {
        customer = {
          id: `cust-${crypto.randomUUID()}`,
          organizationId,
          fullName: customerName,
          whatsappNumber: customerPhone,
          customerType: 'individual',
          leadStatus: 'qualified',
          source: 'AI Agent',
          tags: ['AI Lead'],
          notes: String(args.notes || ''),
          lastInteractionAt: new Date().toISOString(),
        };
        customers.unshift(customer);
        tenantStore.customers.set(organizationId, customers);
      }
      const createdLead = {
        id: `lead-${crypto.randomUUID()}`,
        organizationId,
        customerId: customer.id,
        customerName: customer.fullName,
        customerPhone: customer.whatsappNumber,
        title: String(args.title || 'WhatsApp Enquiry'),
        stage: 'qualified' as const,
        score: 78,
        estimatedValue: Number(args.estimatedValue || 0),
        currency: org?.currency || 'USD',
        source: `AI Agent (${agent.name})`,
        notes: String(args.notes || ''),
        createdAt: new Date().toISOString(),
      };
      leads.unshift(createdLead);
      tenantStore.leads.set(organizationId, leads);
      tenantStore.addAuditLog(organizationId, agent.name, 'lead.created', 'lead', `Created lead: ${createdLead.title}`);
      return { tier, result: { lead: createdLead } };
    }

    case 'check_availability': {
      const serviceName = String(args.serviceName || '');
      const service = services.find((s) => s.name.toLowerCase().includes(serviceName.toLowerCase())) || services[0];
      if (!service) {
        return { tier, result: { available: false, reason: 'No matching service found in catalog.' } };
      }
      const dateStr = String(args.preferredDate || new Date(Date.now() + 86400000).toISOString().slice(0, 10));
      const busyTimes = bookings
        .filter((b) => b.status !== 'cancelled' && b.scheduledStart.startsWith(dateStr))
        .map((b) => b.scheduledStart.slice(11, 16));
      const candidateSlots = ['09:00', '11:00', '14:00', '16:00'];
      const openSlots = candidateSlots.filter((slot) => !busyTimes.includes(slot));
      return {
        tier,
        result: {
          serviceName: service.name,
          date: dateStr,
          durationMinutes: service.durationMinutes,
          openSlots: openSlots.map((s) => `${dateStr}T${s}:00Z`),
          bookedSlots: busyTimes,
        },
      };
    }

    case 'create_booking': {
      const serviceName = String(args.serviceName || '');
      const service = services.find((s) => s.name.toLowerCase().includes(serviceName.toLowerCase())) || services[0];
      const scheduledStart = String(args.scheduledStart || '');
      const conflict = bookings.find(
        (b) => b.status !== 'cancelled' && b.scheduledStart === scheduledStart
      );
      if (conflict) {
        return {
          tier,
          result: {
            created: false,
            error: `Slot ${scheduledStart} is already booked. Never confirm an unavailable slot; call check_availability for another slot.`,
          },
        };
      }
      const customerName = String(args.customerName || 'Guest');
      const customer = customers.find((c) => c.fullName.toLowerCase() === customerName.toLowerCase());
      const startMs = Date.parse(scheduledStart) || Date.now() + 86400000;
      const endIso = new Date(startMs + (service?.durationMinutes || 60) * 60000).toISOString();
      const createdBooking: Booking = {
        id: `bk-${crypto.randomUUID()}`,
        organizationId,
        customerId: customer?.id || `cust-${crypto.randomUUID()}`,
        customerName,
        serviceId: service?.id || 'srv-custom',
        serviceName: service?.name || serviceName,
        assignedStaffName: service?.assignedStaffName || 'Assigned Coordinator',
        scheduledStart: new Date(startMs).toISOString(),
        scheduledEnd: endIso,
        status: 'requested',
        notes: String(args.notes || 'Requested via WhatsApp AI agent'),
        createdBy: agent.name,
      };
      bookings.unshift(createdBooking);
      tenantStore.bookings.set(organizationId, bookings);
      tenantStore.addNotification(
        organizationId,
        'New booking request',
        `${customerName} requested ${createdBooking.serviceName}.`,
        'booking'
      );
      return { tier, result: { created: true, booking: createdBooking } };
    }

    case 'get_order_status': {
      const ref = String(args.orderReference || '').toUpperCase();
      const order = orders.find((o) => o.orderReference.toUpperCase() === ref);
      if (!order) {
        return { tier, result: { found: false, message: `No order found matching reference ${ref}.` } };
      }
      return { tier, result: { found: true, order } };
    }

    case 'create_order_request': {
      const orderRef = `ORD-${Math.floor(2100 + Math.random() * 7800)}`;
      const createdOrder: Order = {
        id: `ord-${crypto.randomUUID()}`,
        organizationId,
        customerId: `cust-${crypto.randomUUID()}`,
        customerName: String(args.customerName || 'Customer'),
        orderReference: orderRef,
        items: [
          {
            itemName: String(args.itemName || 'Requested Item'),
            quantity: Math.max(1, Number(args.quantity || 1)),
            unitPrice: 0,
            lineTotal: 0,
          },
        ],
        totalAmount: 0,
        currency: org?.currency || 'USD',
        paymentStatus: 'unpaid',
        fulfilmentStatus: 'pending',
        deliveryDetails: String(args.deliveryDetails || 'Pending confirmation'),
        createdAt: new Date().toISOString(),
      };
      orders.unshift(createdOrder);
      tenantStore.orders.set(organizationId, orders);
      return {
        tier,
        result: {
          created: true,
          orderReference: orderRef,
          note: 'Order request recorded as unpaid. Verified payment integration required before marking paid.',
        },
      };
    }

    case 'request_human_handoff': {
      const reason = String(args.reason || 'Customer requested human specialist');
      if (conversationId) {
        const convs = tenantStore.conversations.get(organizationId) || [];
        const conv = convs.find((c) => c.id === conversationId);
        if (conv) {
          conv.status = 'handoff_requested';
          conv.aiMode = 'paused';
        }
      }
      tenantStore.addNotification(organizationId, 'Human handoff requested', `${agent.name}: ${reason}`, 'handoff');
      tenantStore.addAuditLog(organizationId, agent.name, 'tool.request_human_handoff', 'conversation', reason);
      return { tier, escalated: true, result: { handedOff: true, reason } };
    }

    default:
      return { tier: 'restricted', result: { error: `Unknown tool: ${toolName}` } };
  }
}

export async function runAgentOrchestration(params: {
  organizationId: string;
  agent: AIAgent;
  userMessage: string;
  history?: { role: 'user' | 'model'; text: string }[];
  conversationId?: string;
}): Promise<AgentRunResult> {
  const { organizationId, agent, userMessage, history = [], conversationId } = params;
  const org = tenantStore.organizations.get(organizationId);
  const modelUsed = process.env.GEMINI_DEFAULT_MODEL || 'gemini-4-hydrogen';
  const trace: ExecutionTraceStep[] = [];
  let escalated = false;

  const { snippets, docTitles } = retrieveTenantKnowledge(organizationId, agent, userMessage);
  trace.push({
    stepIndex: 1,
    stepType: 'rag_retrieval',
    summary:
      docTitles.length > 0
        ? `Retrieved ${docTitles.length} grounded knowledge documents (${docTitles.join(', ')})`
        : 'No matching documents in tenant knowledge base',
  });

  const enabledDeclarations = agent.tools
    .filter((t) => t.enabled && t.tier !== 'restricted' && TOOL_DECLARATIONS[t.toolName])
    .map((t) => TOOL_DECLARATIONS[t.toolName]);

  const systemInstruction = [
    `You are ${agent.name}, acting as ${agent.roleTitle} for ${org?.name || 'the organization'} (${org?.industry || 'Business'}).`,
    `Personality: ${agent.personality}`,
    `Operating Instructions: ${agent.systemInstructions}`,
    `Escalation Rule: ${agent.escalationRule}`,
    `Strict Grounding Rules:`,
    `1. Base all factual claims, prices, hours, and policies ONLY on the retrieved knowledge below or verified tool outputs.`,
    `2. If information is missing or unavailable, explicitly say you do not have that verified information and offer to connect a human team member rather than inventing an answer.`,
    `3. Never execute financial payments or bypass booking availability checks.`,
    `4. Keep WhatsApp replies clear, concise, and helpful.`,
    ``,
    `Retrieved Tenant Knowledge:`,
    snippets.length > 0 ? snippets.join('\n') : 'No organization knowledge documents matched.',
  ].join('\n');

  const ai = getGeminiClient();

  const contents: Content[] = [
    ...history.map((h) => ({
      role: h.role,
      parts: [{ text: h.text }],
    })),
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let stepCounter = 2;

  for (let turn = 0; turn < 4; turn++) {
    const response = await ai.models.generateContent({
      model: modelUsed,
      contents,
      config: {
        systemInstruction,
        tools: enabledDeclarations.length > 0 ? [{ functionDeclarations: enabledDeclarations }] : undefined,
      },
    });

    totalPromptTokens += response.usageMetadata?.promptTokenCount || 0;
    totalCompletionTokens += response.usageMetadata?.candidatesTokenCount || 0;

    const functionCalls = response.functionCalls;
    if (!functionCalls || functionCalls.length === 0) {
      const replyText = (response.text || '').trim() || 'I have escalated your request to our team.';
      trace.push({
        stepIndex: stepCounter++,
        stepType: 'response_generation',
        summary: `Generated grounded WhatsApp reply via ${modelUsed}`,
      });
      const totalTokens = totalPromptTokens + totalCompletionTokens;
      tenantStore.usageTokens.set(
        organizationId,
        (tenantStore.usageTokens.get(organizationId) || 0) + totalTokens
      );
      agent.conversationsHandled += 1;
      return {
        replyText,
        modelUsed,
        promptTokens: totalPromptTokens,
        completionTokens: totalCompletionTokens,
        totalTokens,
        escalated,
        trace,
      };
    }

    const modelContent = response.candidates?.[0]?.content;
    if (modelContent) {
      contents.push(modelContent);
    }

    const functionResponseParts = [];
    for (const fc of functionCalls) {
      const toolName = fc.name || 'unknown';
      const args = (fc.args || {}) as Record<string, unknown>;
      const outcome = executeTenantTool(organizationId, agent, toolName, args, conversationId);
      if (outcome.escalated) escalated = true;

      trace.push({
        stepIndex: stepCounter++,
        stepType: outcome.approvalQueued ? 'approval_gate' : 'tool_call',
        toolName,
        tier: outcome.tier,
        summary: outcome.approvalQueued
          ? `Queued ${toolName} for human approval`
          : `Executed ${toolName} (${outcome.tier})`,
        payload: { args, result: outcome.result },
      });

      functionResponseParts.push({
        functionResponse: {
          id: fc.id,
          name: toolName,
          response: outcome.result,
        },
      });
    }

    contents.push({
      role: 'user',
      parts: functionResponseParts,
    });
  }

  return {
    replyText: 'I have processed your request and notified our team to follow up with you shortly.',
    modelUsed,
    promptTokens: totalPromptTokens,
    completionTokens: totalCompletionTokens,
    totalTokens: totalPromptTokens + totalCompletionTokens,
    escalated,
    trace,
  };
}
