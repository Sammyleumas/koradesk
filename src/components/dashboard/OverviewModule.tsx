import React, { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiFetch } from '../../lib/api';
import type { AppNotification, Booking, Conversation, Lead } from '../../types/saas';

interface OverviewResponse {
  isDemo: boolean;
  kpis: {
    totalConversations: number;
    aiHandledConversations: number;
    humanHandledConversations: number;
    newLeads: number;
    confirmedBookings: number;
    incomingCalls: number;
    aiResolutionRate: number;
    aiTokensUsed: number;
  };
  series: { label: string; ai: number; human: number; leads: number; bookings: number }[];
  recentConversations: Conversation[];
  recentLeads: Lead[];
  recentBookings: Booking[];
  agents: {
    id: string;
    name: string;
    roleTitle: string;
    status: string;
    conversationsHandled: number;
    resolutionRate: number;
  }[];
  notifications: AppNotification[];
}

export function OverviewModule({ onNotificationsLoaded }: { onNotificationsLoaded: (n: AppNotification[]) => void }) {
  const { activeOrg, setSection } = useApp();
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeOrg) return;
    setLoading(true);
    setError(null);
    apiFetch<OverviewResponse>('/api/dashboard/overview')
      .then((res) => {
        setData(res);
        onNotificationsLoaded(res.notifications);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load overview.'))
      .finally(() => setLoading(false));
  }, [activeOrg?.id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl border border-[#E5E7E4] bg-white animate-pulse dark:border-[#242A27] dark:bg-[#151917]" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
        {error || 'Overview unavailable.'}
      </div>
    );
  }

  const maxConv = Math.max(1, ...data.series.map((s) => s.ai + s.human));
  const maxTrend = Math.max(1, ...data.series.map((s) => Math.max(s.leads, s.bookings)));

  const kpiCards = [
    { label: 'Total conversations', value: data.kpis.totalConversations.toLocaleString() },
    { label: 'AI-handled conversations', value: data.kpis.aiHandledConversations.toLocaleString() },
    { label: 'Human-handled conversations', value: data.kpis.humanHandledConversations.toLocaleString() },
    { label: 'New leads', value: data.kpis.newLeads.toLocaleString() },
    { label: 'Confirmed bookings', value: data.kpis.confirmedBookings.toLocaleString() },
    { label: 'Incoming calls', value: data.kpis.incomingCalls.toLocaleString() },
    { label: 'AI resolution rate', value: `${data.kpis.aiResolutionRate}%` },
    { label: 'AI token usage', value: data.kpis.aiTokensUsed.toLocaleString() },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Operations Overview</h1>
          <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
            {data.isDemo
              ? 'Clearly labelled demo telemetry across WhatsApp messaging, voice, and bookings.'
              : 'Live operational telemetry for your connected workspace.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSection('workforce')}
            className="rounded-lg border border-[#D4D8D5] bg-white px-4 py-2 text-xs font-medium hover:bg-[#F3F4F2] dark:border-[#2A312E] dark:bg-[#151917] dark:hover:bg-[#1C221F] whitespace-nowrap"
          >
            Test AI Agent
          </button>
          <button
            type="button"
            onClick={() => setSection('inbox')}
            className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534] whitespace-nowrap"
          >
            Open WhatsApp Inbox
          </button>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]"
          >
            <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">{kpi.label}</p>
            <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* AI vs Human Conversations Chart */}
        <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-base font-semibold">Conversations: AI vs Human</h2>
              <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">Daily resolution distribution</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#5F6662] dark:text-[#9BA39F]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#15803D] dark:bg-[#22C55E]" />
                AI Handled
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#94A3B8]" />
                Human Staff
              </span>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
            {data.series.map((item) => {
              const aiHeight = Math.max(6, Math.round((item.ai / maxConv) * 140));
              const humanHeight = Math.max(4, Math.round((item.human / maxConv) * 140));
              return (
                <div key={item.label} className="flex flex-col items-center gap-2">
                  <div className="flex items-end gap-1 h-36">
                    <div
                      title={`AI: ${item.ai}`}
                      style={{ height: `${aiHeight}px` }}
                      className="w-3.5 rounded-t bg-[#15803D] dark:bg-[#22C55E]"
                    />
                    <div
                      title={`Human: ${item.human}`}
                      style={{ height: `${humanHeight}px` }}
                      className="w-3.5 rounded-t bg-[#CBD5E1] dark:bg-[#475569]"
                    />
                  </div>
                  <span className="text-[11px] text-[#5F6662] dark:text-[#9BA39F] tabular-nums">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Leads & Bookings Trend */}
        <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-base font-semibold">Leads & Booking Trends</h2>
              <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">Qualified pipeline and confirmed appointments</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#5F6662] dark:text-[#9BA39F]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#171918] dark:bg-[#F1F3F2]" />
                Leads
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#15803D] dark:bg-[#22C55E]" />
                Bookings
              </span>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
            {data.series.map((item) => {
              const leadH = Math.max(6, Math.round((item.leads / maxTrend) * 140));
              const bookH = Math.max(6, Math.round((item.bookings / maxTrend) * 140));
              return (
                <div key={item.label} className="flex flex-col items-center gap-2">
                  <div className="flex items-end gap-1 h-36">
                    <div
                      title={`Leads: ${item.leads}`}
                      style={{ height: `${leadH}px` }}
                      className="w-3.5 rounded-t bg-[#171918] dark:bg-[#E2E8F0]"
                    />
                    <div
                      title={`Bookings: ${item.bookings}`}
                      style={{ height: `${bookH}px` }}
                      className="w-3.5 rounded-t bg-[#15803D] dark:bg-[#22C55E]"
                    />
                  </div>
                  <span className="text-[11px] text-[#5F6662] dark:text-[#9BA39F] tabular-nums">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Activity & AI Workforce Table */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold">Recent WhatsApp Conversations</h2>
            <button
              type="button"
              onClick={() => setSection('inbox')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] hover:underline dark:text-[#22C55E]"
            >
              View inbox <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {data.recentConversations.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#5F6662]">
              No conversations recorded yet. Connect WhatsApp or test an AI agent in the Playground.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E7E4] dark:divide-[#242A27]">
              {data.recentConversations.map((c) => (
                <div key={c.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <span className="truncate">{c.customerName}</span>
                      <span className="text-xs font-normal text-[#5F6662] dark:text-[#9BA39F]">
                        · {c.customerPhone}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5F6662] dark:text-[#9BA39F] truncate">
                      {c.lastMessagePreview}
                    </p>
                  </div>
                  <div className="text-right shrink-0 text-xs">
                    <span className={c.aiMode === 'active' ? 'text-[#15803D] dark:text-[#22C55E] font-medium' : 'text-amber-600 font-medium'}>
                      {c.aiMode === 'active' ? 'AI Active' : 'Human / Paused'}
                    </span>
                    <p className="mt-0.5 text-[11px] text-[#5F6662] dark:text-[#9BA39F]">{c.assignedAgentName || 'Unassigned'}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold">AI Workforce Activity</h2>
            <button
              type="button"
              onClick={() => setSection('workforce')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] hover:underline dark:text-[#22C55E]"
            >
              Manage agents <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {data.agents.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#5F6662]">No AI agents configured yet.</p>
          ) : (
            <div className="space-y-3">
              {data.agents.map((ag) => (
                <div key={ag.id} className="flex items-center justify-between py-2 border-b border-[#E5E7E4] last:border-0 dark:border-[#242A27]">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{ag.name}</p>
                    <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">{ag.roleTitle} · {ag.status}</p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-sm font-semibold">{ag.conversationsHandled}</p>
                    <p className="text-[11px] text-[#15803D] dark:text-[#22C55E]">{ag.resolutionRate}% resolved</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Leads & Bookings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold">Recent Leads</h2>
            <button type="button" onClick={() => setSection('leads')} className="text-xs font-medium text-[#15803D] hover:underline">
              Pipeline
            </button>
          </div>
          {data.recentLeads.length === 0 ? (
            <p className="py-6 text-xs text-[#5F6662]">No leads captured yet.</p>
          ) : (
            <div className="divide-y divide-[#E5E7E4] dark:divide-[#242A27]">
              {data.recentLeads.map((l) => (
                <div key={l.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-sm">{l.title}</p>
                    <p className="text-[#5F6662] dark:text-[#9BA39F]">{l.customerName} · {l.stage}</p>
                  </div>
                  <span className="font-mono font-medium tabular-nums">
                    {l.currency} {l.estimatedValue.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold">Recent Bookings</h2>
            <button type="button" onClick={() => setSection('bookings')} className="text-xs font-medium text-[#15803D] hover:underline">
              Calendar
            </button>
          </div>
          {data.recentBookings.length === 0 ? (
            <p className="py-6 text-xs text-[#5F6662]">No bookings scheduled yet.</p>
          ) : (
            <div className="divide-y divide-[#E5E7E4] dark:divide-[#242A27]">
              {data.recentBookings.map((b) => (
                <div key={b.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-sm">{b.serviceName}</p>
                    <p className="text-[#5F6662] dark:text-[#9BA39F]">{b.customerName} · {b.assignedStaffName}</p>
                  </div>
                  <span className="font-medium capitalize text-[#15803D] dark:text-[#22C55E]">{b.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
