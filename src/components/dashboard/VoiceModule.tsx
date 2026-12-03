import React, { useEffect, useState } from 'react';
import { AlertCircle, PhoneIncoming, PhoneMissed, PhoneOutgoing, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiFetch } from '../../lib/api';
import type { CallPermission, CallSession, PhoneNumberCapability } from '../../types/saas';

interface VoiceOverviewResponse {
  capability: PhoneNumberCapability;
  providerStatus: 'configured' | 'awaiting_credentials';
  providerName: string;
  calls: CallSession[];
  permissions: CallPermission[];
}

export function VoiceModule() {
  const { activeOrg } = useApp();
  const [data, setData] = useState<VoiceOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadVoice = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<VoiceOverviewResponse>('/api/voice/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Voice Centre.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeOrg) loadVoice();
  }, [activeOrg?.id]);

  const handlePermissionAction = async (customerId: string, action: 'request' | 'grant' | 'revoke') => {
    setError(null);
    try {
      await apiFetch('/api/voice/permissions', {
        method: 'POST',
        body: JSON.stringify({ customerId, action }),
      });
      await loadVoice();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Permission update failed.');
    }
  };

  if (loading || !data) {
    return <div className="h-64 rounded-xl border border-[#E5E7E4] bg-white animate-pulse dark:border-[#242A27] dark:bg-[#151917]" />;
  }

  const { capability } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Voice Centre</h1>
        <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
          Country-aware WhatsApp calling eligibility, inbound call handling, and customer outbound call permissions.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Regional Calling Eligibility Panel */}
      <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5E7E4] dark:border-[#242A27]">
          <div>
            <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">Connected Number & Regional Rules</p>
            <h2 className="mt-1 font-display text-lg font-semibold font-mono">
              {capability.phoneNumber} ({capability.countryName} · {capability.countryCallingCode})
            </h2>
          </div>
          <div className="text-xs">
            <span className="text-[#5F6662] dark:text-[#9BA39F]">Voice Provider: </span>
            <span className={data.providerStatus === 'configured' ? 'font-medium text-[#15803D]' : 'font-medium text-amber-600'}>
              {data.providerStatus === 'configured' ? data.providerName : 'Awaiting Credentials'}
            </span>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-[#E5E7E4] p-4 dark:border-[#242A27]">
            <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">Inbound WhatsApp Calls</p>
            <p className="mt-1 text-sm font-semibold text-[#15803D] dark:text-[#22C55E]">
              {capability.inboundCallingEligible ? 'Eligible' : 'Unavailable'}
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E7E4] p-4 dark:border-[#242A27]">
            <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">Business-Initiated Outbound Calls</p>
            <p className={`mt-1 text-sm font-semibold ${capability.outboundCallingEligible ? 'text-[#15803D] dark:text-[#22C55E]' : 'text-red-600 dark:text-red-400'}`}>
              {capability.outboundCallingEligible ? 'Eligible (Permission Required)' : 'Restricted by Region'}
            </p>
          </div>
          <div className="rounded-lg border border-[#E5E7E4] p-4 dark:border-[#242A27]">
            <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">Media / Recording Access</p>
            <p className="mt-1 text-sm font-semibold">Provider-Dependent</p>
          </div>
        </div>

        {capability.restrictionReason && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-[#FAFAF8] p-3.5 text-xs text-[#5F6662] dark:bg-[#0D100F] dark:text-[#9BA39F]">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{capability.restrictionReason}</span>
          </div>
        )}
      </div>

      {/* Outbound Call Permissions (Only actionable for eligible international numbers) */}
      <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-base font-semibold">Outbound Calling Permissions</h2>
            <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">
              {capability.outboundCallingEligible
                ? 'Explicit customer permission is required and tracked with expiration before placing outbound WhatsApp calls.'
                : 'Disabled for +234 numbers. Regional restrictions cannot be bypassed.'}
            </p>
          </div>
          <ShieldCheck className="h-5 w-5 text-[#15803D] dark:text-[#22C55E]" />
        </div>

        {data.permissions.length === 0 ? (
          <p className="py-6 text-xs text-[#5F6662]">No customer call permissions recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7E4] text-[#5F6662] dark:border-[#242A27] dark:text-[#9BA39F]">
                  <th className="py-2.5 pr-4 font-medium">Customer</th>
                  <th className="py-2.5 pr-4 font-medium">WhatsApp Number</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Expires</th>
                  <th className="py-2.5 text-right font-medium">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7E4] dark:divide-[#242A27]">
                {data.permissions.map((perm) => (
                  <tr key={perm.id}>
                    <td className="py-3 pr-4 font-medium">{perm.customerName}</td>
                    <td className="py-3 pr-4 font-mono">{perm.phoneNumber}</td>
                    <td className="py-3 pr-4 capitalize">{perm.status}</td>
                    <td className="py-3 pr-4 tabular-nums">
                      {perm.expiresAt ? new Date(perm.expiresAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 text-right space-x-2">
                      {capability.outboundCallingEligible ? (
                        <>
                          {perm.status !== 'granted' && (
                            <button
                              type="button"
                              onClick={() => handlePermissionAction(perm.customerId, 'grant')}
                              className="text-xs font-medium text-[#15803D] hover:underline"
                            >
                              Record Grant
                            </button>
                          )}
                          {perm.status === 'granted' && (
                            <button
                              type="button"
                              onClick={() => handlePermissionAction(perm.customerId, 'revoke')}
                              className="text-xs font-medium text-red-600 hover:underline"
                            >
                              Revoke
                            </button>
                          )}
                        </>
                      ) : (
                        <span className="text-[#5F6662]">Ineligible (+234)</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Call History */}
      <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
        <h2 className="font-display text-base font-semibold mb-4">Call History</h2>
        {data.calls.length === 0 ? (
          <p className="py-6 text-xs text-[#5F6662]">No WhatsApp voice call sessions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7E4] text-[#5F6662] dark:border-[#242A27] dark:text-[#9BA39F]">
                  <th className="py-2.5 pr-4 font-medium">Direction</th>
                  <th className="py-2.5 pr-4 font-medium">Caller / Contact</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Handled By</th>
                  <th className="py-2.5 pr-4 font-medium">Duration</th>
                  <th className="py-2.5 font-medium">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7E4] dark:divide-[#242A27]">
                {data.calls.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4">
                      <span className="inline-flex items-center gap-1.5 capitalize">
                        {c.status === 'missed' ? (
                          <PhoneMissed className="h-3.5 w-3.5 text-red-600" />
                        ) : c.direction === 'inbound' ? (
                          <PhoneIncoming className="h-3.5 w-3.5 text-[#15803D]" />
                        ) : (
                          <PhoneOutgoing className="h-3.5 w-3.5 text-[#171918] dark:text-[#F1F3F2]" />
                        )}
                        {c.direction}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium">{c.customerName}</p>
                      <p className="font-mono text-[11px] text-[#5F6662]">{c.phoneNumber}</p>
                    </td>
                    <td className="py-3 pr-4 capitalize">{c.status}</td>
                    <td className="py-3 pr-4">{c.handledBy.replace('_', ' ')}</td>
                    <td className="py-3 pr-4 tabular-nums">{c.durationSeconds}s</td>
                    <td className="py-3 text-[#5F6662] dark:text-[#9BA39F]">{c.outcome}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
