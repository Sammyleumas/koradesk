import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, ExternalLink, Lock, Shield, Trash2, Unlink } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiFetch } from '../../lib/api';
import type {
  AuditLog,
  DataDeletionRequest,
  IntegrationStatus,
  LegalConfig,
  PhoneNumberCapability,
  PricingPlan,
  PrivacyAuditLog,
  WhatsAppConnection,
} from '../../types/saas';

export function IntegrationsModule() {
  const { activeOrg } = useApp();
  const [integrations, setIntegrations] = useState<IntegrationStatus[]>([]);
  const [wa, setWa] = useState<{ connection: WhatsAppConnection; capability: PhoneNumberCapability } | null>(null);
  const [wabaId, setWabaId] = useState('');
  const [phoneId, setPhoneId] = useState('');
  const [displayPhone, setDisplayPhone] = useState('');
  const [bizName, setBizName] = useState('');
  const [signupMessage, setSignupMessage] = useState<string | null>(null);

  useEffect(() => {
    if (activeOrg) {
      apiFetch<{ integrations: IntegrationStatus[] }>('/api/integrations').then((r) => setIntegrations(r.integrations));
      apiFetch<{ connection: WhatsAppConnection; capability: PhoneNumberCapability }>('/api/whatsapp/status').then(setWa);
    }
  }, [activeOrg?.id]);

  const handleEmbeddedSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupMessage(null);
    try {
      await apiFetch('/api/whatsapp/embedded-signup', {
        method: 'POST',
        body: JSON.stringify({
          wabaId,
          phoneNumberId: phoneId,
          displayPhoneNumber: displayPhone,
          businessAccountName: bizName,
        }),
      });
      setSignupMessage('WhatsApp Business Account details submitted for Meta verification.');
    } catch (err) {
      setSignupMessage(err instanceof Error ? err.message : 'Meta Embedded Signup awaiting server credentials.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Integrations & WhatsApp Setup</h1>
        <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
          Real-time server credential status for Meta WhatsApp Cloud API, Gemini, Supabase, Paystack, and Voice.
        </p>
      </div>

      {/* Meta Embedded Signup Flow */}
      <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 space-y-5 dark:border-[#242A27] dark:bg-[#151917]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7E4] pb-4 dark:border-[#242A27]">
          <div>
            <h2 className="font-display text-base font-semibold">Meta WhatsApp Business Embedded Signup</h2>
            <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">
              Status: <span className="font-medium capitalize text-amber-600">{wa?.connection.connectionStatus.replace('_', ' ')}</span>
              {wa?.connection.missingRequirements?.length
                ? ` · Missing server env: ${wa.connection.missingRequirements.join(', ')}`
                : ''}
            </p>
          </div>
          <span className="text-xs font-mono text-[#5F6662] dark:text-[#9BA39F]">
            Webhook: /api/webhooks/whatsapp
          </span>
        </div>

        <form onSubmit={handleEmbeddedSignup} className="grid gap-3 sm:grid-cols-2">
          <input required value={bizName} onChange={(e) => setBizName(e.target.value)} placeholder="Meta Business Account Name" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-xs dark:border-[#2A312E]" />
          <input required value={wabaId} onChange={(e) => setWabaId(e.target.value)} placeholder="WhatsApp Business Account ID (WABA ID)" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-xs font-mono dark:border-[#2A312E]" />
          <input required value={phoneId} onChange={(e) => setPhoneId(e.target.value)} placeholder="Meta Phone Number ID" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-xs font-mono dark:border-[#2A312E]" />
          <input required value={displayPhone} onChange={(e) => setDisplayPhone(e.target.value)} placeholder="Display Phone Number (+234...)" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-xs font-mono dark:border-[#2A312E]" />
          <div className="sm:col-span-2 flex items-center justify-between gap-4">
            <button type="submit" className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534]">
              Connect via Meta Embedded Signup
            </button>
            {signupMessage && <span className="text-xs text-amber-700 dark:text-amber-300">{signupMessage}</span>}
          </div>
        </form>
      </div>

      {/* Infrastructure & Provider Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {integrations.map((intg) => (
          <div key={intg.provider} className="rounded-xl border border-[#E5E7E4] bg-white p-5 flex flex-col justify-between dark:border-[#242A27] dark:bg-[#151917]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold">{intg.name}</h3>
                {intg.status === 'connected' || intg.status === 'configured' ? (
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                )}
              </div>
              <p className="mt-1 text-[11px] text-[#5F6662] dark:text-[#9BA39F]">{intg.category}</p>
              <p className="mt-3 text-xs leading-relaxed text-[#171918] dark:text-[#F1F3F2]">{intg.summary}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E5E7E4] space-y-1 dark:border-[#242A27]">
              {intg.requiredEnvVars.map((env) => (
                <div key={env.key} className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[#5F6662]">{env.key}</span>
                  <span className={env.present ? 'text-[#15803D]' : 'text-amber-600'}>
                    {env.present ? 'Configured' : 'Awaiting'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BillingModule() {
  const { activeOrg } = useApp();
  const [data, setData] = useState<{
    currentPlan: PricingPlan;
    plans: PricingPlan[];
    paystackConfigured: boolean;
    usage: {
      aiTokensUsed: number;
      aiTokenLimit: number;
      conversationsUsed: number;
      conversationLimit: number;
      activeAgents: number;
      agentLimit: number;
    };
    invoices: { id: string; period: string; amountUSD: number; amountNGN: number; status: string }[];
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (activeOrg) {
      apiFetch<typeof data>('/api/billing').then(setData);
    }
  }, [activeOrg?.id]);

  const handlePlanChange = async (planCode: string) => {
    setNotice(null);
    try {
      await apiFetch('/api/billing/change-plan', {
        method: 'POST',
        body: JSON.stringify({ planCode }),
      });
      const refreshed = await apiFetch<typeof data>('/api/billing');
      setData(refreshed);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Checkout gateway required.');
    }
  };

  if (!data) return <div className="h-48 rounded-xl border border-[#E5E7E4] bg-white animate-pulse dark:border-[#242A27] dark:bg-[#151917]" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Billing & Subscriptions</h1>
        <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
          Paystack-ready subscription billing. Invoices remain unpaid until confirmed by verified webhook.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          {notice}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]">
          <p className="text-xs text-[#5F6662]">Current Plan</p>
          <p className="mt-1 font-display text-xl font-semibold">{data.currentPlan.name}</p>
          <p className="mt-1 text-xs text-[#5F6662]">
            Gateway: {data.paystackConfigured ? 'Paystack Active' : 'Paystack Awaiting Credentials'}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]">
          <p className="text-xs text-[#5F6662]">Conversations Used</p>
          <p className="mt-1 font-display text-xl font-semibold tabular-nums">
            {data.usage.conversationsUsed.toLocaleString()} / {data.usage.conversationLimit.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]">
          <p className="text-xs text-[#5F6662]">AI Tokens Used</p>
          <p className="mt-1 font-display text-xl font-semibold tabular-nums">
            {data.usage.aiTokensUsed.toLocaleString()} / {data.usage.aiTokenLimit.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {data.plans.map((p) => {
          const isCurrent = p.code === data.currentPlan.code;
          return (
            <div key={p.id} className="rounded-xl border border-[#E5E7E4] bg-white p-5 flex flex-col justify-between dark:border-[#242A27] dark:bg-[#151917]">
              <div>
                <h3 className="font-display text-base font-semibold">{p.name}</h3>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  ${p.monthlyPriceUSD}/mo · ₦{p.monthlyPriceNGN.toLocaleString()}/mo
                </p>
                <p className="mt-2 text-xs text-[#5F6662]">{p.audience}</p>
              </div>
              <button
                type="button"
                disabled={isCurrent}
                onClick={() => handlePlanChange(p.code)}
                className={`mt-5 rounded-lg px-4 py-2 text-xs font-medium ${
                  isCurrent
                    ? 'bg-[#F3F4F2] text-[#5F6662] dark:bg-[#0D100F]'
                    : 'bg-[#15803D] text-white hover:bg-[#166534]'
                }`}
              >
                {isCurrent ? 'Current Plan' : `Switch to ${p.name}`}
              </button>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
        <h2 className="font-display text-base font-semibold mb-3">Invoices</h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E7E4] text-[#5F6662] dark:border-[#242A27]">
              <th className="py-2 font-medium">Invoice ID</th>
              <th className="py-2 font-medium">Period</th>
              <th className="py-2 font-medium">Amount</th>
              <th className="py-2 font-medium">Verification Status</th>
            </tr>
          </thead>
          <tbody>
            {data.invoices.map((inv) => (
              <tr key={inv.id}>
                <td className="py-3 font-mono">{inv.id}</td>
                <td className="py-3">{inv.period}</td>
                <td className="py-3 font-mono tabular-nums">${inv.amountUSD} / ₦{inv.amountNGN.toLocaleString()}</td>
                <td className="py-3 capitalize text-amber-600">{inv.status.replace(/_/g, ' ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SettingsModule() {
  const { activeOrg, refreshOrganizations, setRoute, setSection } = useApp();
  const [activeTab, setActiveTab] = useState<'organization' | 'privacy'>('organization');
  const [name, setName] = useState(activeOrg?.name || '');
  const [timezone, setTimezone] = useState(activeOrg?.timezone || '');
  const [currency, setCurrency] = useState(activeOrg?.currency || '');
  const [businessHours, setBusinessHours] = useState(activeOrg?.businessHours || '');
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Privacy & Data state
  const [privacyData, setPrivacyData] = useState<{
    whatsappConnection: WhatsAppConnection | null;
    deletionRequests: DataDeletionRequest[];
    privacyAuditLogs: PrivacyAuditLog[];
    legalConfig: LegalConfig;
  } | null>(null);
  const [privacyBanner, setPrivacyBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [exporting, setExporting] = useState(false);

  // Confirmation dialogs
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteReason, setDeleteReason] = useState('Full organization workspace data deletion request');
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  const [showDisconnectDialog, setShowDisconnectDialog] = useState(false);
  const [disconnectingWa, setDisconnectingWa] = useState(false);

  const loadPrivacyOverview = async () => {
    if (!activeOrg) return;
    const res = await apiFetch<{
      whatsappConnection: WhatsAppConnection | null;
      deletionRequests: DataDeletionRequest[];
      privacyAuditLogs: PrivacyAuditLog[];
      legalConfig: LegalConfig;
    }>('/api/privacy/overview');
    setPrivacyData(res);
  };

  useEffect(() => {
    if (activeOrg) {
      setName(activeOrg.name);
      setTimezone(activeOrg.timezone);
      setCurrency(activeOrg.currency);
      setBusinessHours(activeOrg.businessHours);
      apiFetch<{ auditLogs: AuditLog[] }>('/api/integrations').then((r) => setAuditLogs(r.auditLogs));
      loadPrivacyOverview().catch(() => {});
    }
  }, [activeOrg?.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    await apiFetch('/api/organizations/current', {
      method: 'PATCH',
      body: JSON.stringify({ name, timezone, currency, businessHours }),
    });
    await refreshOrganizations();
    setSavedMsg('Organization settings saved.');
  };

  const handleDownloadData = async () => {
    if (!activeOrg) return;
    setExporting(true);
    setPrivacyBanner(null);
    try {
      const archive = await apiFetch<Record<string, unknown>>('/api/privacy/export');
      const blob = new Blob([JSON.stringify(archive, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `koradesk-export-${activeOrg.id}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setPrivacyBanner({ tone: 'ok', text: 'Workspace data export downloaded successfully.' });
      await loadPrivacyOverview();
    } catch (err) {
      setPrivacyBanner({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Unable to download workspace export.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleRequestDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteConfirmed) return;
    setSubmittingDelete(true);
    setPrivacyBanner(null);
    try {
      const res = await apiFetch<{ deletionRequest: DataDeletionRequest }>('/api/privacy/deletion-requests', {
        method: 'POST',
        body: JSON.stringify({
          description: deleteReason.trim(),
          confirmed: true,
        }),
      });
      setShowDeleteDialog(false);
      setDeleteConfirmed(false);
      setPrivacyBanner({
        tone: 'ok',
        text: `Data deletion request logged. Reference code: ${res.deletionRequest.referenceCode}`,
      });
      await loadPrivacyOverview();
    } catch (err) {
      setPrivacyBanner({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Failed to submit deletion request.',
      });
    } finally {
      setSubmittingDelete(false);
    }
  };

  const handleDisconnectWhatsApp = async () => {
    setDisconnectingWa(true);
    setPrivacyBanner(null);
    try {
      await apiFetch('/api/whatsapp/disconnect', { method: 'POST' });
      setShowDisconnectDialog(false);
      setPrivacyBanner({
        tone: 'ok',
        text: 'WhatsApp Business connection has been disconnected for this workspace.',
      });
      await loadPrivacyOverview();
    } catch (err) {
      setPrivacyBanner({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Unable to disconnect WhatsApp.',
      });
    } finally {
      setDisconnectingWa(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Settings</h1>
          <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
            Manage organization profile, security audit logs, and workspace privacy &amp; data controls.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#E5E7E4] bg-white p-1 dark:border-[#242A27] dark:bg-[#151917]">
          <button
            type="button"
            onClick={() => setActiveTab('organization')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'organization'
                ? 'bg-[#15803D] text-white'
                : 'text-[#5F6662] hover:text-[#171918] dark:text-[#9BA39F] dark:hover:text-[#F1F3F2]'
            }`}
          >
            Organization &amp; Security
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'privacy'
                ? 'bg-[#15803D] text-white'
                : 'text-[#5F6662] hover:text-[#171918] dark:text-[#9BA39F] dark:hover:text-[#F1F3F2]'
            }`}
          >
            Privacy &amp; Data
          </button>
        </div>
      </div>

      {activeTab === 'organization' ? (
        <>
          <form onSubmit={handleSave} className="rounded-xl border border-[#E5E7E4] bg-white p-6 space-y-4 dark:border-[#242A27] dark:bg-[#151917]">
            <h2 className="font-display text-base font-semibold">Organization Profile</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium mb-1">Organization Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Timezone</label>
                <input value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Currency</label>
                <input value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Business Hours</label>
                <input value={businessHours} onChange={(e) => setBusinessHours(e.target.value)} className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button type="submit" className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534]">
                Save Changes
              </button>
              {savedMsg && <span className="text-xs text-[#15803D]">{savedMsg}</span>}
            </div>
          </form>

          <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="h-4 w-4 text-[#15803D]" />
              <h2 className="font-display text-base font-semibold">Security Audit Logs</h2>
            </div>
            <div className="divide-y divide-[#E5E7E4] dark:divide-[#242A27] text-xs">
              {auditLogs.length === 0 ? (
                <p className="py-4 text-[#5F6662]">No audit events recorded yet.</p>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-medium">{log.action}</span>
                      <span className="text-[#5F6662]"> · {log.actorName}</span>
                      <p className="mt-0.5 text-[#5F6662] dark:text-[#9BA39F]">{log.detail}</p>
                    </div>
                    <span className="font-mono text-[11px] text-[#5F6662] tabular-nums">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-6">
          {privacyBanner && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs ${
                privacyBanner.tone === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200'
                  : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300'
              }`}
            >
              {privacyBanner.text}
            </div>
          )}

          {/* Core Privacy & Data Actions */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 flex flex-col justify-between dark:border-[#242A27] dark:bg-[#151917]">
              <div>
                <div className="flex items-center gap-2">
                  <Download className="h-4 w-4 text-[#15803D]" />
                  <h2 className="font-display text-base font-semibold">Download My Data</h2>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#5F6662] dark:text-[#9BA39F]">
                  Export a JSON archive of your organization profile, AI agents, customer CRM records, conversations, leads, bookings, orders, and knowledge base documents.
                </p>
              </div>
              <div className="mt-5">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleDownloadData}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534] disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />
                  {exporting ? 'Preparing Export...' : 'Download my data'}
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 flex flex-col justify-between dark:border-[#242A27] dark:bg-[#151917]">
              <div>
                <div className="flex items-center gap-2">
                  <Unlink className="h-4 w-4 text-amber-600" />
                  <h2 className="font-display text-base font-semibold">Connected Integrations &amp; WhatsApp</h2>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#5F6662] dark:text-[#9BA39F]">
                  WhatsApp Status:{' '}
                  <span className="font-medium capitalize text-[#171918] dark:text-[#F1F3F2]">
                    {(privacyData?.whatsappConnection?.connectionStatus || 'not_connected').replace(/_/g, ' ')}
                  </span>
                  {privacyData?.whatsappConnection?.displayPhoneNumber
                    ? ` (${privacyData.whatsappConnection.displayPhoneNumber})`
                    : ''}
                </p>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSection('integrations')}
                  className="rounded-lg border border-[#D4D8D5] px-3.5 py-2 text-xs font-medium hover:bg-[#F3F4F2] dark:border-[#2A312E] dark:hover:bg-[#1C221F]"
                >
                  Manage connected integrations
                </button>
                <button
                  type="button"
                  onClick={() => setShowDisconnectDialog(true)}
                  className="rounded-lg border border-red-300 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/30"
                >
                  Disconnect WhatsApp
                </button>
              </div>
            </div>
          </div>

          {/* Disconnect WhatsApp Confirmation Dialog */}
          {showDisconnectDialog && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-6 space-y-4 dark:border-amber-900/50 dark:bg-amber-950/20">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-sm font-semibold">Confirm WhatsApp Disconnection</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5F6662] dark:text-[#9BA39F]">
                    Disconnecting WhatsApp detaches your workspace phone number ID and WABA mapping and pauses incoming WhatsApp AI automation until re-authorized.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={disconnectingWa}
                  onClick={handleDisconnectWhatsApp}
                  className="rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {disconnectingWa ? 'Disconnecting...' : 'Yes, Disconnect WhatsApp'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDisconnectDialog(false)}
                  className="rounded-lg border border-[#D4D8D5] bg-white px-4 py-2 text-xs font-medium dark:border-[#2A312E] dark:bg-[#151917]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Data Deletion Request & Confirmation Dialog */}
          <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 space-y-4 dark:border-[#242A27] dark:bg-[#151917]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Trash2 className="h-4 w-4 text-red-600" />
                  <h2 className="font-display text-base font-semibold">Request Data Deletion</h2>
                </div>
                <p className="mt-1 text-xs text-[#5F6662] dark:text-[#9BA39F]">
                  Submit a verified deletion request for this organization workspace. Completed within{' '}
                  {privacyData?.legalConfig.deletionSlaDays || 30} days unless statutory retention applies.
                </p>
              </div>
              {!showDeleteDialog && (
                <button
                  type="button"
                  onClick={() => setShowDeleteDialog(true)}
                  className="rounded-lg border border-red-300 px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/30"
                >
                  Request data deletion
                </button>
              )}
            </div>

            {showDeleteDialog && (
              <form
                onSubmit={handleRequestDeletion}
                className="rounded-xl border border-red-200 bg-red-50/40 p-5 space-y-4 dark:border-red-900/50 dark:bg-red-950/20"
              >
                <h3 className="font-display text-sm font-semibold text-red-800 dark:text-red-300">
                  Confirm Workspace Data Deletion Request
                </h3>
                <div>
                  <label className="block text-xs font-medium mb-1">Scope / Reason (do not include passwords or tokens)</label>
                  <textarea
                    required
                    minLength={5}
                    rows={3}
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    className="w-full rounded-lg border border-[#D4D8D5] bg-white p-2.5 text-xs dark:border-[#2A312E] dark:bg-[#0D100F]"
                  />
                </div>
                <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deleteConfirmed}
                    onChange={(e) => setDeleteConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-red-600"
                  />
                  <span>
                    I understand this logs a formal deletion request for <strong>{activeOrg?.name}</strong> and disconnects automated processing once executed.
                  </span>
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={!deleteConfirmed || submittingDelete}
                    className="rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {submittingDelete ? 'Submitting...' : 'Confirm Deletion Request'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteDialog(false);
                      setDeleteConfirmed(false);
                    }}
                    className="rounded-lg border border-[#D4D8D5] bg-white px-4 py-2 text-xs font-medium dark:border-[#2A312E] dark:bg-[#151917]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {(privacyData?.deletionRequests.length || 0) > 0 && (
              <div className="pt-4 border-t border-[#E5E7E4] dark:border-[#242A27]">
                <p className="text-xs font-semibold mb-2">Submitted Deletion Requests</p>
                <div className="divide-y divide-[#E5E7E4] dark:divide-[#242A27] text-xs">
                  {privacyData!.deletionRequests.map((req) => (
                    <div key={req.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-medium">{req.referenceCode}</span>
                        <span className="text-[#5F6662]"> · {req.description}</span>
                      </div>
                      <span className="capitalize text-[#15803D] font-medium">
                        {req.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Legal & Policy Links */}
          <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 space-y-4 dark:border-[#242A27] dark:bg-[#151917]">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#15803D]" />
              <h2 className="font-display text-base font-semibold">Legal &amp; Compliance Policies</h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  setRoute('privacy');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D8D5] px-3.5 py-2 text-xs font-medium hover:bg-[#F3F4F2] dark:border-[#2A312E] dark:hover:bg-[#1C221F]"
              >
                View privacy policy
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="/terms"
                onClick={(e) => {
                  e.preventDefault();
                  setRoute('terms');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D8D5] px-3.5 py-2 text-xs font-medium hover:bg-[#F3F4F2] dark:border-[#2A312E] dark:hover:bg-[#1C221F]"
              >
                View terms of service
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="/cookies"
                onClick={(e) => {
                  e.preventDefault();
                  setRoute('cookies');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D8D5] px-3.5 py-2 text-xs font-medium hover:bg-[#F3F4F2] dark:border-[#2A312E] dark:hover:bg-[#1C221F]"
              >
                View cookie policy
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Privacy Audit Log */}
          <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
            <h2 className="font-display text-base font-semibold mb-3">Privacy &amp; Compliance Audit Log</h2>
            <div className="divide-y divide-[#E5E7E4] dark:divide-[#242A27] text-xs">
              {(privacyData?.privacyAuditLogs.length || 0) === 0 ? (
                <p className="py-3 text-[#5F6662]">No privacy actions logged for this workspace yet.</p>
              ) : (
                privacyData!.privacyAuditLogs.map((log) => (
                  <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-medium">{log.action}</span>
                      {log.referenceCode && <span className="ml-2 font-mono text-[#15803D]">({log.referenceCode})</span>}
                      <p className="text-[#5F6662] dark:text-[#9BA39F]">{log.detail}</p>
                    </div>
                    <span className="font-mono text-[11px] text-[#5F6662] tabular-nums">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
