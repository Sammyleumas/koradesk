-- KoraDesk Privacy, Data Deletion & Compliance Schema
-- Migration: 002_privacy_compliance.sql

CREATE TABLE data_deletion_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  reference_code TEXT NOT NULL UNIQUE,
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  organization_name TEXT,
  description TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('dashboard', 'public_form', 'meta_callback')),
  meta_user_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending_verification'
    CHECK (status IN ('pending_verification', 'verified', 'in_progress', 'completed', 'rejected')),
  confirmed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE contact_enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('general_support', 'technical_support', 'privacy', 'data_deletion', 'business')),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  organization_name TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'in_review', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE privacy_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  actor_email TEXT,
  action TEXT NOT NULL,
  reference_code TEXT,
  detail TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_deletion_requests_org ON data_deletion_requests(organization_id, created_at DESC);
CREATE INDEX idx_deletion_requests_ref ON data_deletion_requests(reference_code);
CREATE INDEX idx_privacy_audit_org ON privacy_audit_logs(organization_id, created_at DESC);

ALTER TABLE data_deletion_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE privacy_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_deletion_requests ON data_deletion_requests
  USING (organization_id IS NOT NULL AND is_org_member(organization_id))
  WITH CHECK (organization_id IS NOT NULL AND is_org_member(organization_id));

CREATE POLICY tenant_isolation_privacy_audit_logs ON privacy_audit_logs
  USING (organization_id IS NOT NULL AND is_org_member(organization_id))
  WITH CHECK (organization_id IS NOT NULL AND is_org_member(organization_id));
