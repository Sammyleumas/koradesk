import React, { useEffect, useState } from 'react';
import { Bot, Check, Play, Plus, Send, ShieldAlert, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiFetch } from '../../lib/api';
import type { AIAgent, Department, ToolApproval, ToolPermissionTier } from '../../types/saas';

interface TraceStep {
  stepIndex: number;
  stepType: string;
  toolName?: string;
  tier?: string;
  summary: string;
}

interface PlayMessage {
  role: 'user' | 'model';
  text: string;
  trace?: TraceStep[];
  tokens?: number;
}

const TIER_LABELS: Record<ToolPermissionTier, string> = {
  read_only: 'Read-only',
  authorized: 'Authorized',
  requires_approval: 'Requires approval',
  restricted: 'Restricted',
};

export function WorkforceModule() {
  const { activeOrg } = useApp();
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [approvals, setApprovals] = useState<ToolApproval[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<'config' | 'permissions' | 'playground' | 'approvals'>('config');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create agent modal state
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Sales Assistant');
  const [newDesc, setNewDesc] = useState('');
  const [newPersonality, setNewPersonality] = useState('Professional, concise, and helpful');
  const [newInstructions, setNewInstructions] = useState(
    'Answer customer enquiries strictly from the Knowledge Base and service catalog. Escalate complex cases to a human manager.'
  );

  // Playground state
  const [playInput, setPlayInput] = useState('');
  const [playHistory, setPlayHistory] = useState<PlayMessage[]>([]);
  const [playLoading, setPlayLoading] = useState(false);
  const [playError, setPlayError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{
        agents: AIAgent[];
        approvals: ToolApproval[];
        departments: Department[];
      }>('/api/agents');
      setAgents(res.agents);
      setApprovals(res.approvals);
      setDepartments(res.departments);
      if (res.agents.length > 0 && !res.agents.some((a) => a.id === selectedId)) {
        setSelectedId(res.agents[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load AI Workforce.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeOrg) {
      setPlayHistory([]);
      loadData();
    }
  }, [activeOrg?.id]);

  const selectedAgent = agents.find((a) => a.id === selectedId) || null;

  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch<{ agent: AIAgent }>('/api/agents', {
        method: 'POST',
        body: JSON.stringify({
          name: newName,
          roleTitle: newRole,
          description: newDesc,
          personality: newPersonality,
          systemInstructions: newInstructions,
          departmentId: departments[0]?.id,
          status: 'active',
        }),
      });
      setAgents((prev) => [res.agent, ...prev]);
      setSelectedId(res.agent.id);
      setShowCreate(false);
      setNewName('');
      setNewDesc('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create agent.');
    } finally {
      setSaving(false);
    }
  };

  const updateSelectedAgent = async (patch: Partial<AIAgent>) => {
    if (!selectedAgent) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ agent: AIAgent }>(`/api/agents/${selectedAgent.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setAgents((prev) => prev.map((a) => (a.id === res.agent.id ? res.agent : a)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update agent.');
    } finally {
      setSaving(false);
    }
  };

  const handleTierChange = async (toolName: string, tier: ToolPermissionTier) => {
    if (!selectedAgent) return;
    const nextTools = selectedAgent.tools.map((t) =>
      t.toolName === toolName ? { ...t, tier, enabled: tier !== 'restricted' } : t
    );
    await updateSelectedAgent({ tools: nextTools });
  };

  const handleRunPlayground = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent || !playInput.trim()) return;
    const prompt = playInput.trim();
    setPlayInput('');
    setPlayError(null);
    const prior = playHistory.map((m) => ({ role: m.role, text: m.text }));
    setPlayHistory((prev) => [...prev, { role: 'user', text: prompt }]);
    setPlayLoading(true);
    try {
      const res = await apiFetch<{
        replyText: string;
        totalTokens: number;
        trace: TraceStep[];
      }>(`/api/agents/${selectedAgent.id}/test`, {
        method: 'POST',
        body: JSON.stringify({ message: prompt, history: prior }),
      });
      setPlayHistory((prev) => [
        ...prev,
        { role: 'model', text: res.replyText, trace: res.trace, tokens: res.totalTokens },
      ]);
      loadData();
    } catch (err) {
      setPlayError(err instanceof Error ? err.message : 'Gemini agent test failed.');
    } finally {
      setPlayLoading(false);
    }
  };

  const handleApprovalDecision = async (approvalId: string, decision: 'approved' | 'rejected') => {
    try {
      const res = await apiFetch<{ approval: ToolApproval }>(`/api/approvals/${approvalId}/decision`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      setApprovals((prev) => prev.map((a) => (a.id === approvalId ? res.approval : a)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update approval.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">AI Workforce</h1>
          <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
            Deploy department AI agents with grounded knowledge access, permission tiers, and Gemini testing playground.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          New AI Agent
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreateAgent}
          className="rounded-xl border border-[#E5E7E4] bg-white p-6 space-y-4 dark:border-[#242A27] dark:bg-[#151917]"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Create AI Agent</h2>
            <button type="button" onClick={() => setShowCreate(false)} className="text-xs text-[#5F6662]">
              Cancel
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">Agent Name</label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Ada — Booking Assistant"
                className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Role</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="w-full rounded-lg border border-[#D4D8D5] bg-white px-3 py-2 text-sm outline-none dark:border-[#2A312E] dark:bg-[#151917]"
              >
                <option>Sales Assistant</option>
                <option>Customer Support Agent</option>
                <option>Booking Assistant</option>
                <option>Order Specialist</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Description</label>
              <input
                required
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="What customer enquiries does this agent handle?"
                className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Personality</label>
              <input
                required
                value={newPersonality}
                onChange={(e) => setNewPersonality(e.target.value)}
                className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">System Instructions</label>
              <textarea
                required
                rows={3}
                value={newInstructions}
                onChange={(e) => setNewInstructions(e.target.value)}
                className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534]"
          >
            {saving ? 'Creating...' : 'Create Agent'}
          </button>
        </form>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Agent Roster */}
        <div className="lg:col-span-4 space-y-3">
          {loading ? (
            <div className="h-48 rounded-xl border border-[#E5E7E4] bg-white animate-pulse dark:border-[#242A27] dark:bg-[#151917]" />
          ) : agents.length === 0 ? (
            <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 text-center dark:border-[#242A27] dark:bg-[#151917]">
              <Bot className="mx-auto h-6 w-6 text-[#5F6662]" />
              <p className="mt-2 text-sm font-medium">No AI agents configured</p>
              <p className="mt-1 text-xs text-[#5F6662]">Create your first agent to start automating WhatsApp enquiries.</p>
            </div>
          ) : (
            agents.map((ag) => {
              const active = ag.id === selectedAgent?.id;
              return (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(ag.id);
                    setPlayHistory([]);
                  }}
                  className={`w-full text-left rounded-xl border p-4 transition-colors ${
                    active
                      ? 'border-[#15803D] bg-white dark:border-[#22C55E] dark:bg-[#151917]'
                      : 'border-[#E5E7E4] bg-white hover:bg-[#FAFAF8] dark:border-[#242A27] dark:bg-[#151917] dark:hover:bg-[#191E1C]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{ag.name}</p>
                      <p className="text-xs text-[#5F6662] dark:text-[#9BA39F] truncate">
                        {ag.roleTitle} · {ag.departmentName}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium capitalize shrink-0 ${
                        ag.status === 'active'
                          ? 'text-[#15803D] dark:text-[#22C55E]'
                          : 'text-[#5F6662] dark:text-[#9BA39F]'
                      }`}
                    >
                      {ag.status}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#5F6662] dark:text-[#9BA39F] line-clamp-2">{ag.description}</p>
                  <div className="mt-3 flex items-center gap-3 text-[11px] text-[#5F6662] dark:text-[#9BA39F] tabular-nums">
                    <span>{ag.conversationsHandled} handled</span>
                    <span>·</span>
                    <span>{ag.resolutionRate}% resolved</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Agent Workspace Panel */}
        <div className="lg:col-span-8">
          {selectedAgent ? (
            <div className="rounded-xl border border-[#E5E7E4] bg-white dark:border-[#242A27] dark:bg-[#151917]">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7E4] px-6 py-4 dark:border-[#242A27]">
                <div>
                  <h2 className="font-display text-base font-semibold">{selectedAgent.name}</h2>
                  <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">
                    {selectedAgent.departmentName} · {selectedAgent.operatingHours}
                  </p>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-[#F3F4F2] p-1 dark:bg-[#0D100F]">
                  {(
                    [
                      { id: 'config', label: 'Instructions' },
                      { id: 'permissions', label: 'Permissions' },
                      { id: 'playground', label: 'AI Playground' },
                      { id: 'approvals', label: `Approvals (${approvals.filter((a) => a.status === 'pending').length})` },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        tab === t.id
                          ? 'bg-white text-[#171918] shadow-sm dark:bg-[#1C221F] dark:text-[#F1F3F2]'
                          : 'text-[#5F6662] hover:text-[#171918] dark:text-[#9BA39F] dark:hover:text-[#F1F3F2]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-6">
                {tab === 'config' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">Agent Status</span>
                      <div className="flex items-center gap-2">
                        {(['active', 'paused', 'draft'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateSelectedAgent({ status: st })}
                            className={`rounded-md px-3 py-1 text-xs font-medium capitalize border ${
                              selectedAgent.status === st
                                ? 'border-[#15803D] bg-[#15803D]/10 text-[#15803D] dark:border-[#22C55E] dark:text-[#22C55E]'
                                : 'border-[#E5E7E4] text-[#5F6662] dark:border-[#242A27]'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium mb-1">System Instructions</label>
                      <textarea
                        rows={4}
                        defaultValue={selectedAgent.systemInstructions}
                        onBlur={(e) => {
                          if (e.target.value !== selectedAgent.systemInstructions) {
                            updateSelectedAgent({ systemInstructions: e.target.value });
                          }
                        }}
                        className="w-full rounded-lg border border-[#D4D8D5] bg-transparent p-3 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium mb-1">Supported Languages</label>
                        <p className="rounded-lg border border-[#E5E7E4] px-3 py-2 text-sm dark:border-[#242A27]">
                          {selectedAgent.supportedLanguages.join(', ')}
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Knowledge Categories</label>
                        <p className="rounded-lg border border-[#E5E7E4] px-3 py-2 text-sm dark:border-[#242A27]">
                          {selectedAgent.knowledgeCategories.join(', ')}
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium mb-1">Escalation Rule</label>
                      <input
                        defaultValue={selectedAgent.escalationRule}
                        onBlur={(e) => {
                          if (e.target.value !== selectedAgent.escalationRule) {
                            updateSelectedAgent({ escalationRule: e.target.value });
                          }
                        }}
                        className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                      />
                    </div>
                  </div>
                )}

                {tab === 'permissions' && (
                  <div className="space-y-4">
                    <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">
                      Configure tool authorization per agent. Financial or sensitive mutations cannot bypass human approval when gated.
                    </p>
                    <div className="divide-y divide-[#E5E7E4] border border-[#E5E7E4] rounded-xl dark:divide-[#242A27] dark:border-[#242A27]">
                      {selectedAgent.tools.map((tool) => (
                        <div key={tool.toolName} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-medium">{tool.label}</p>
                            <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">{tool.description}</p>
                          </div>
                          <select
                            value={tool.tier}
                            onChange={(e) => handleTierChange(tool.toolName, e.target.value as ToolPermissionTier)}
                            className="rounded-lg border border-[#D4D8D5] bg-white px-3 py-1.5 text-xs font-medium outline-none dark:border-[#2A312E] dark:bg-[#0D100F]"
                          >
                            {(Object.keys(TIER_LABELS) as ToolPermissionTier[]).map((tier) => (
                              <option key={tier} value={tier}>
                                {TIER_LABELS[tier]}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {tab === 'playground' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-[#5F6662] dark:text-[#9BA39F]">
                      <span>Live Server-Side Gemini Orchestration + Tenant RAG + Tool Calling</span>
                      <button
                        type="button"
                        onClick={() => setPlayHistory([])}
                        className="hover:text-[#171918] dark:hover:text-[#F1F3F2]"
                      >
                        Reset session
                      </button>
                    </div>

                    {playError && (
                      <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                        {playError}
                      </div>
                    )}

                    <div className="h-80 overflow-y-auto rounded-xl border border-[#E5E7E4] bg-[#FAFAF8] p-4 space-y-4 dark:border-[#242A27] dark:bg-[#0D100F]">
                      {playHistory.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#5F6662] dark:text-[#9BA39F]">
                          <Play className="h-5 w-5 mb-2 text-[#15803D] dark:text-[#22C55E]" />
                          <p>Send a test WhatsApp customer message below to verify {selectedAgent.name}.</p>
                          <p className="mt-1">Try asking about services, pricing, availability, or order status.</p>
                        </div>
                      ) : (
                        playHistory.map((m, idx) => (
                          <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                            <div
                              className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm ${
                                m.role === 'user'
                                  ? 'bg-[#171918] text-white dark:bg-[#F1F3F2] dark:text-[#0D100F]'
                                  : 'bg-white border border-[#E5E7E4] text-[#171918] dark:bg-[#151917] dark:border-[#242A27] dark:text-[#F1F3F2]'
                              }`}
                            >
                              {m.text}
                            </div>
                            {m.trace && m.trace.length > 0 && (
                              <div className="mt-1.5 max-w-[85%] text-[11px] text-[#5F6662] dark:text-[#9BA39F] space-y-0.5">
                                {m.trace.map((st) => (
                                  <div key={st.stepIndex}>
                                    {st.stepIndex}. {st.summary}
                                  </div>
                                ))}
                                {typeof m.tokens === 'number' && (
                                  <div className="font-mono tabular-nums">Tokens: {m.tokens}</div>
                                )}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                      {playLoading && (
                        <div className="text-xs text-[#5F6662] dark:text-[#9BA39F]">Running Gemini agent & tools...</div>
                      )}
                    </div>

                    <form onSubmit={handleRunPlayground} className="flex gap-2">
                      <input
                        value={playInput}
                        onChange={(e) => setPlayInput(e.target.value)}
                        placeholder="Simulate customer message (e.g. What is the price for Executive Health Screening?)"
                        className="flex-1 rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                      />
                      <button
                        type="submit"
                        disabled={playLoading || !playInput.trim()}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#166534] disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Test
                      </button>
                    </form>
                  </div>
                )}

                {tab === 'approvals' && (
                  <div className="space-y-3">
                    {approvals.length === 0 ? (
                      <p className="py-8 text-center text-xs text-[#5F6662]">No tool approval requests pending.</p>
                    ) : (
                      approvals.map((ap) => (
                        <div
                          key={ap.id}
                          className="rounded-xl border border-[#E5E7E4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 dark:border-[#242A27]"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <ShieldAlert className="h-4 w-4 text-amber-600" />
                              <span className="text-sm font-medium">{ap.toolName}</span>
                              <span className="text-xs text-[#5F6662]">· {ap.agentName}</span>
                            </div>
                            <pre className="mt-2 rounded bg-[#FAFAF8] p-2 text-[11px] font-mono overflow-x-auto dark:bg-[#0D100F]">
                              {JSON.stringify(ap.proposedArgs, null, 2)}
                            </pre>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {ap.status === 'pending' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApprovalDecision(ap.id, 'approved')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#166534]"
                                >
                                  <Check className="h-3.5 w-3.5" /> Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleApprovalDecision(ap.id, 'rejected')}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#D4D8D5] px-3 py-1.5 text-xs font-medium hover:bg-[#F3F4F2] dark:border-[#2A312E]"
                                >
                                  <X className="h-3.5 w-3.5" /> Reject
                                </button>
                              </>
                            ) : (
                              <span className="text-xs font-medium capitalize text-[#5F6662]">{ap.status}</span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#E5E7E4] bg-white p-12 text-center text-sm text-[#5F6662] dark:border-[#242A27] dark:bg-[#151917]">
              Select or create an AI agent to configure instructions, permissions, and test in the playground.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
