# KoraDesk Database Architecture & Multi-Tenancy Specification

## Multi-Tenant Isolation Model
Every tenant-owned entity in KoraDesk carries a non-null `organization_id` foreign key referencing `organizations(id)` with cascading deletes and composite indexes scoped by `organization_id`.

Isolation is enforced at two layers:
1. **Backend Authorization Layer**: Every authenticated API request resolves the caller's session and validates active membership in `organization_members` for the requested `organization_id` before any read or write executes.
2. **PostgreSQL Row Level Security (RLS)**: `supabase/migrations/001_initial_schema.sql` enables RLS on all tenant-scoped tables using `is_org_member(organization_id)`.

## Core Table Groups

- **Identity & Tenancy**: `profiles`, `organizations`, `organization_members`, `departments`, `invitations`
- **WhatsApp & Webhook Pipeline**: `whatsapp_connections`, `phone_number_capabilities`, `webhook_events`
- **Messaging & CRM**: `customers`, `customer_consents`, `conversations`, `messages`
- **Voice & Regional Eligibility**: `call_sessions`, `call_permissions`
- **AI Workforce & Governance**: `ai_agents`, `agent_tools`, `agent_executions`, `agent_execution_steps`, `tool_approvals`
- **RAG Knowledge Base**: `knowledge_documents`, `knowledge_chunks` (pgvector `VECTOR(768)`)
- **Operations**: `services`, `leads`, `bookings`, `orders`, `order_items`
- **Automations**: `automation_definitions`, `automation_executions`
- **Billing, Integrations & Security**: `plans`, `subscriptions`, `usage_records`, `integration_connections`, `audit_logs`, `notifications`

## Regional WhatsApp Calling Rules
`phone_number_capabilities` tracks `country_calling_code`, `inbound_calling_eligible`, `outbound_calling_eligible`, and `outbound_requires_permission`.
- `+234` (Nigeria): Supports eligible inbound WhatsApp calling; `outbound_calling_eligible` remains `false` when restricted by Meta.
- Eligible international codes (e.g., `+44`, `+1`): Supports outbound calling only when `call_permissions` holds an active, unexpired `granted` record for the target customer.
