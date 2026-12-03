import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Shield } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiFetch } from '../../lib/api';
import type { AuditLog, IntegrationStatus, PhoneNumberCapability, PricingPlan, WhatsAppConnection } from '../../types/saas';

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
  const { activeOrg, refreshOrganizations } = useApp();
  const [name, setName] = useState(activeOrg?.name || '');
  const [timezone, setTimezone] = useState(activeOrg?.timezone || '');
  const [currency, setCurrency] = useState(activeOrg?.currency || '');
  const [businessHours, setBusinessHours] = useState(activeOrg?.businessHours || '');
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (activeOrg) {
      setName(activeOrg.name);
      setTimezone(activeOrg.timezone);
      setCurrency(activeOrg.currency);
      setBusinessHours(activeOrg.businessHours);
      apiFetch<{ auditLogs: AuditLog[] }>('/api/integrations').then((r) => setAuditLogs(r.auditLogs));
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Organization & Security Settings</h1>
        <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
          Manage workspace profile, AI defaults, regional voice rules, and immutable security audit logs.
        </p>
      </div>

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
    </div>
  );
}
