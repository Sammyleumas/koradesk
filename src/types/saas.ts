export type UserRole = 'super_admin' | 'owner' | 'admin' | 'manager' | 'staff';

export type ThemeMode = 'light' | 'dark';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  emailVerified: boolean;
  isSuperAdmin: boolean;
}

export interface Department {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  escalationEmail: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  industry: string;
  country: string;
  countryCallingCode: string;
  timezone: string;
  currency: string;
  businessEmail: string;
  description: string;
  sizeBand: string;
  primaryObjective: string;
  businessHours: string;
  isDemo: boolean;
  userRole: UserRole;
  createdAt: string;
}

export type ToolPermissionTier = 'read_only' | 'authorized' | 'requires_approval' | 'restricted';

export interface AgentToolConfig {
  toolName: string;
  label: string;
  description: string;
  tier: ToolPermissionTier;
  enabled: boolean;
}

export interface AIAgent {
  id: string;
  organizationId: string;
  name: string;
  avatarUrl?: string;
  description: string;
  departmentId: string;
  departmentName: string;
  roleTitle: string;
  personality: string;
  systemInstructions: string;
  supportedLanguages: string[];
  knowledgeCategories: string[];
  operatingHours: string;
  escalationRule: string;
  status: 'active' | 'paused' | 'draft';
  tools: AgentToolConfig[];
  conversationsHandled: number;
  resolutionRate: number;
}

export interface WhatsAppConnection {
  id: string;
  organizationId: string;
  wabaId?: string;
  businessAccountName?: string;
  phoneNumberId?: string;
  displayPhoneNumber?: string;
  countryCallingCode: string;
  connectionStatus: 'awaiting_credentials' | 'pending_verification' | 'connected' | 'disconnected' | 'error';
  webhookVerified: boolean;
  permissionsGranted: string[];
  lastSyncedAt?: string;
  missingRequirements: string[];
}

export interface PhoneNumberCapability {
  phoneNumber: string;
  countryCallingCode: string;
  countryName: string;
  inboundMessagingEnabled: boolean;
  outboundMessagingEnabled: boolean;
  inboundCallingEligible: boolean;
  outboundCallingEligible: boolean;
  outboundRequiresPermission: boolean;
  restrictionReason?: string;
}

export interface Customer {
  id: string;
  organizationId: string;
  fullName: string;
  whatsappNumber: string;
  email?: string;
  customerType: 'individual' | 'enterprise' | 'vip';
  leadStatus: LeadStage;
  source: string;
  assignedStaffId?: string;
  assignedStaffName?: string;
  tags: string[];
  notes: string;
  lastInteractionAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderType: 'customer' | 'ai_agent' | 'staff' | 'internal_note' | 'system';
  senderName: string;
  messageType: 'text' | 'voice_note' | 'image' | 'document';
  body: string;
  transcript?: string;
  audioDurationSeconds?: number;
  deliveryStatus: 'queued' | 'sent' | 'delivered' | 'read' | 'failed';
  createdAt: string;
}

export interface Conversation {
  id: string;
  organizationId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  leadStatus: LeadStage;
  assignedAgentId?: string;
  assignedAgentName?: string;
  assignedStaffId?: string;
  assignedStaffName?: string;
  status: 'open' | 'closed' | 'handoff_requested';
  aiMode: 'active' | 'paused' | 'human_only';
  unreadCount: number;
  summary: string;
  lastMessagePreview: string;
  lastMessageAt: string;
  messages: Message[];
}

export interface CallSession {
  id: string;
  organizationId: string;
  customerId?: string;
  customerName: string;
  phoneNumber: string;
  direction: 'inbound' | 'outbound';
  status: 'ringing' | 'in_progress' | 'completed' | 'missed' | 'escalated' | 'blocked';
  handledBy: 'ai_agent' | 'human_staff' | 'unanswered';
  durationSeconds: number;
  outcome: string;
  startedAt: string;
}

export interface CallPermission {
  id: string;
  organizationId: string;
  customerId: string;
  customerName: string;
  phoneNumber: string;
  countryCallingCode: string;
  status: 'requested' | 'granted' | 'expired' | 'revoked' | 'ineligible';
  grantedAt?: string;
  expiresAt?: string;
  revokedAt?: string;
}

export type LeadStage = 'new' | 'contacted' | 'qualified' | 'proposal' | 'converted' | 'lost';

export interface Lead {
  id: string;
  organizationId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  title: string;
  stage: LeadStage;
  score: number;
  estimatedValue: number;
  currency: string;
  source: string;
  assignedStaffName?: string;
  followUpAt?: string;
  notes: string;
  createdAt: string;
}

export interface ServiceItem {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  durationMinutes: number;
  assignedStaffName: string;
  availabilityWindow: string;
  isActive: boolean;
}

export interface Booking {
  id: string;
  organizationId: string;
  customerId: string;
  customerName: string;
  serviceId: string;
  serviceName: string;
  assignedStaffName: string;
  scheduledStart: string;
  scheduledEnd: string;
  status: 'requested' | 'confirmed' | 'rescheduled' | 'cancelled' | 'completed';
  notes: string;
  createdBy: string;
}

export interface OrderItem {
  itemName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  organizationId: string;
  customerId: string;
  customerName: string;
  orderReference: string;
  items: OrderItem[];
  totalAmount: number;
  currency: string;
  paymentStatus: 'unpaid' | 'pending_verification' | 'paid' | 'refunded';
  fulfilmentStatus: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  deliveryDetails: string;
  createdAt: string;
}

export interface KnowledgeDocument {
  id: string;
  organizationId: string;
  title: string;
  category: string;
  sourceType: 'faq' | 'policy' | 'product' | 'service' | 'pdf' | 'text' | 'website';
  content: string;
  processingStatus: 'pending' | 'processing' | 'indexed' | 'failed';
  allowedAgentIds: string[];
  chunkCount: number;
  updatedAt: string;
}

export interface AutomationExecution {
  id: string;
  automationId: string;
  status: 'succeeded' | 'failed' | 'retrying';
  retryCount: number;
  detail: string;
  executedAt: string;
}

export interface AutomationDefinition {
  id: string;
  organizationId: string;
  name: string;
  triggerType: string;
  conditionSummary: string;
  actionSummary: string;
  isActive: boolean;
  executionCount: number;
  lastRunAt?: string;
  recentExecutions: AutomationExecution[];
}

export interface TeamMember {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
  departmentName: string;
  status: 'active' | 'invited' | 'suspended';
  avatarUrl?: string;
  lastActiveAt: string;
}

export interface PricingPlan {
  id: string;
  code: 'starter' | 'professional' | 'enterprise';
  name: string;
  audience: string;
  monthlyPriceUSD: number;
  monthlyPriceNGN: number;
  conversationLimit: number;
  aiTokenLimit: number;
  agentLimit: number;
  features: string[];
}

export interface IntegrationStatus {
  provider: 'meta_whatsapp' | 'gemini' | 'supabase' | 'paystack' | 'voice_provider' | 'redis_queue';
  name: string;
  category: string;
  status: 'connected' | 'awaiting_credentials' | 'configured';
  summary: string;
  requiredEnvVars: { key: string; present: boolean }[];
}

export interface ToolApproval {
  id: string;
  organizationId: string;
  agentId: string;
  agentName: string;
  conversationId?: string;
  toolName: string;
  proposedArgs: Record<string, unknown>;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface AuditLog {
  id: string;
  organizationId: string;
  actorName: string;
  action: string;
  resourceType: string;
  detail: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  organizationId: string;
  title: string;
  body: string;
  category: 'handoff' | 'approval' | 'booking' | 'system';
  isRead: boolean;
  createdAt: string;
}

export interface LegalConfig {
  legalEntity: string;
  businessAddress: string;
  supportEmail: string;
  privacyEmail: string;
  legalCountry: string;
  websiteUrl: string;
  deletionSlaDays: number;
  lastUpdated: string;
  activeAnalyticsCookies: boolean;
  metaDeletionCallbackConfigured: boolean;
  configuredFlags: {
    legalEntity: boolean;
    businessAddress: boolean;
    supportEmail: boolean;
    privacyEmail: boolean;
    legalCountry: boolean;
    websiteUrl: boolean;
  };
}

export interface DataDeletionRequest {
  id: string;
  organizationId?: string;
  referenceCode: string;
  requesterName: string;
  requesterEmail: string;
  organizationName: string;
  description: string;
  source: 'dashboard' | 'public_form' | 'meta_callback';
  status: 'pending_verification' | 'verified' | 'in_progress' | 'completed' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface ContactEnquiry {
  id: string;
  referenceCode: string;
  category: 'general_support' | 'technical_support' | 'privacy' | 'data_deletion' | 'business';
  fullName: string;
  email: string;
  organizationName: string;
  subject: string;
  message: string;
  status: 'received' | 'in_review' | 'resolved';
  createdAt: string;
}

export interface PrivacyAuditLog {
  id: string;
  organizationId?: string;
  actorEmail?: string;
  action: string;
  referenceCode?: string;
  detail: string;
  createdAt: string;
}

