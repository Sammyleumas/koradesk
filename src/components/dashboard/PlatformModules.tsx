import React, { useEffect, useState } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiFetch } from '../../lib/api';
import type { AIAgent, AutomationDefinition, Department, KnowledgeDocument, TeamMember } from '../../types/saas';

export function KnowledgeModule() {
  const { activeOrg } = useApp();
  const [docs, setDocs] = useState<KnowledgeDocument[]>([]);
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Policies');
  const [sourceType, setSourceType] = useState<KnowledgeDocument['sourceType']>('policy');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (activeOrg) {
      apiFetch<{ documents: KnowledgeDocument[]; agents: AIAgent[] }>('/api/knowledge').then((res) => {
        setDocs(res.documents);
        setAgents(res.agents);
      });
    }
  }, [activeOrg?.id]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ document: KnowledgeDocument }>('/api/knowledge', {
      method: 'POST',
      body: JSON.stringify({ title, category, sourceType, content, allowedAgentIds: [] }),
    });
    setDocs((p) => [res.document, ...p]);
    setShowAdd(false);
    setTitle('');
    setContent('');
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/knowledge/${id}`, { method: 'DELETE' });
    setDocs((p) => p.filter((d) => d.id !== id));
  };

  const filtered = docs.filter(
    (d) =>
      !search ||
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.category.toLowerCase().includes(search.toLowerCase()) ||
      d.content.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Knowledge Base (Tenant RAG)</h1>
          <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
            Ground AI agent answers strictly in your approved FAQs, policies, products, and business hours.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534]"
        >
          <Plus className="h-4 w-4" /> Add Knowledge
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="rounded-xl border border-[#E5E7E4] bg-white p-6 space-y-4 dark:border-[#242A27] dark:bg-[#151917]">
          <div className="grid gap-4 sm:grid-cols-3">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Document title" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
            <input required value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category (Policies, FAQ, Pricing...)" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
            <select value={sourceType} onChange={(e) => setSourceType(e.target.value as KnowledgeDocument['sourceType'])} className="rounded-lg border border-[#D4D8D5] bg-white px-3 py-2 text-sm dark:border-[#2A312E] dark:bg-[#151917]">
              <option value="policy">Policy</option>
              <option value="faq">FAQ</option>
              <option value="product">Product</option>
              <option value="service">Service</option>
              <option value="text">Text Note</option>
              <option value="pdf">PDF Extract</option>
              <option value="website">Website Content</option>
            </select>
          </div>
          <textarea required rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Paste verified business knowledge..." className="w-full rounded-lg border border-[#D4D8D5] bg-transparent p-3 text-sm dark:border-[#2A312E]" />
          <div className="flex gap-2">
            <button type="submit" className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white">Index Knowledge</button>
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-lg border border-[#D4D8D5] px-4 py-2 text-xs dark:border-[#2A312E]">Cancel</button>
          </div>
        </form>
      )}

      <div className="flex items-center gap-2 rounded-lg border border-[#E5E7E4] bg-white px-3 py-2 max-w-sm dark:border-[#242A27] dark:bg-[#151917]">
        <Search className="h-4 w-4 text-[#5F6662]" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search indexed documents..." className="w-full bg-transparent text-xs outline-none" />
      </div>

      <div className="grid gap-4">
        {filtered.map((doc) => (
          <div key={doc.id} className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-semibold">{doc.title}</h3>
                <p className="mt-1 text-xs text-[#5F6662] dark:text-[#9BA39F]">
                  {doc.category} · {doc.sourceType.toUpperCase()} · {doc.chunkCount} chunks · Status: {doc.processingStatus}
                </p>
              </div>
              <button type="button" onClick={() => handleDelete(doc.id)} aria-label="Delete document" className="p-1.5 text-[#5F6662] hover:text-red-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#171918] dark:text-[#F1F3F2]">{doc.content}</p>
            <p className="mt-3 text-[11px] text-[#5F6662] dark:text-[#9BA39F]">
              Accessible to: {doc.allowedAgentIds.length === 0 ? `All organization agents (${agents.length})` : `${doc.allowedAgentIds.length} selected agents`}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AutomationsModule() {
  const { activeOrg } = useApp();
  const [automations, setAutomations] = useState<AutomationDefinition[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [triggerType, setTriggerType] = useState('New WhatsApp message');
  const [conditionSummary, setConditionSummary] = useState('Business hours = closed');
  const [actionSummary, setActionSummary] = useState('Send approved WhatsApp template & create lead');

  useEffect(() => {
    if (activeOrg) {
      apiFetch<{ automations: AutomationDefinition[] }>('/api/automations').then((res) => setAutomations(res.automations));
    }
  }, [activeOrg?.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ automation: AutomationDefinition }>('/api/automations', {
      method: 'POST',
      body: JSON.stringify({ name, triggerType, conditionSummary, actionSummary }),
    });
    setAutomations((p) => [res.automation, ...p]);
    setShowAdd(false);
    setName('');
  };

  const handleToggle = async (id: string) => {
    const res = await apiFetch<{ automation: AutomationDefinition }>(`/api/automations/${id}/toggle`, {
      method: 'PATCH',
    });
    setAutomations((p) => p.map((a) => (a.id === id ? res.automation : a)));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Workflow Automations</h1>
          <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
            Rule-based trigger, condition, and action workflows with execution history.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534]"
        >
          <Plus className="h-4 w-4" /> New Rule
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="rounded-xl border border-[#E5E7E4] bg-white p-6 grid gap-4 sm:grid-cols-2 dark:border-[#242A27] dark:bg-[#151917]">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Automation rule name" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
          <select value={triggerType} onChange={(e) => setTriggerType(e.target.value)} className="rounded-lg border border-[#D4D8D5] bg-white px-3 py-2 text-sm dark:border-[#2A312E] dark:bg-[#151917]">
            <option>New WhatsApp message</option>
            <option>New customer</option>
            <option>New lead</option>
            <option>Booking request</option>
            <option>Order created</option>
            <option>Missed call</option>
            <option>Scheduled event</option>
          </select>
          <input required value={conditionSummary} onChange={(e) => setConditionSummary(e.target.value)} placeholder="Condition" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
          <input required value={actionSummary} onChange={(e) => setActionSummary(e.target.value)} placeholder="Action" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
          <div className="sm:col-span-2 flex gap-2">
            <button type="submit" className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white">Activate Rule</button>
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-lg border border-[#D4D8D5] px-4 py-2 text-xs dark:border-[#2A312E]">Cancel</button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {automations.length === 0 ? (
          <div className="rounded-xl border border-[#E5E7E4] bg-white p-8 text-center text-sm text-[#5F6662] dark:border-[#242A27] dark:bg-[#151917]">
            No automation rules defined yet.
          </div>
        ) : (
          automations.map((auto) => (
            <div key={auto.id} className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-semibold">{auto.name}</h3>
                  <p className="mt-1 text-xs text-[#5F6662] dark:text-[#9BA39F]">
                    Trigger: {auto.triggerType} · Condition: {auto.conditionSummary} · Action: {auto.actionSummary}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[#5F6662] tabular-nums">{auto.executionCount} runs</span>
                  <button
                    type="button"
                    onClick={() => handleToggle(auto.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                      auto.isActive
                        ? 'bg-[#15803D]/10 text-[#15803D] dark:text-[#22C55E]'
                        : 'bg-[#F3F4F2] text-[#5F6662] dark:bg-[#0D100F]'
                    }`}
                  >
                    {auto.isActive ? 'Active' : 'Paused'}
                  </button>
                </div>
              </div>
              {auto.recentExecutions.length > 0 && (
                <div className="mt-3 pt-3 border-t border-[#E5E7E4] text-xs text-[#5F6662] dark:border-[#242A27]">
                  Last execution: {auto.recentExecutions[0].status} — {auto.recentExecutions[0].detail}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function AnalyticsModule() {
  const { activeOrg } = useApp();
  const [data, setData] = useState<{
    isDemo: boolean;
    metrics: Record<string, number>;
    agentBreakdown: { id: string; name: string; department: string; handled: number; resolutionRate: number }[];
  } | null>(null);
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');

  useEffect(() => {
    if (activeOrg) {
      apiFetch<typeof data>('/api/analytics').then(setData);
    }
  }, [activeOrg?.id]);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ['Metric', 'Value'],
      ...Object.entries(data.metrics).map(([k, v]) => [k, String(v)]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `koradesk-analytics-${activeOrg?.slug || 'org'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!data) return <div className="h-48 rounded-xl border border-[#E5E7E4] bg-white animate-pulse dark:border-[#242A27] dark:bg-[#151917]" />;

  const m = data.metrics;
  const items = [
    { label: 'Conversation volume', val: m.conversationVolume.toLocaleString() },
    { label: 'AI resolution rate', val: `${m.aiResolutionPct}%` },
    { label: 'Human handoff rate', val: `${m.humanHandoffPct}%` },
    { label: 'Avg response time', val: `${m.avgResponseSeconds}s` },
    { label: 'Leads generated', val: m.leadsGenerated.toLocaleString() },
    { label: 'Conversion rate', val: `${m.conversionRatePct}%` },
    { label: 'Bookings count', val: m.bookingsCount.toLocaleString() },
    { label: 'Calls handled', val: m.callsHandled.toLocaleString() },
    { label: 'Automation success', val: `${m.automationSuccessPct}%` },
    { label: 'AI token usage', val: m.aiTokensUsed.toLocaleString() },
    { label: 'Estimated AI cost', val: `$${m.estimatedAiCostUSD}` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Analytics & Reporting</h1>
          <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
            Organization-isolated performance metrics across agents, departments, and channels.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-[#F3F4F2] p-1 dark:bg-[#151917]">
            {(['7d', '30d', '90d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1 text-xs font-medium rounded ${range === r ? 'bg-white shadow-sm dark:bg-[#1C221F]' : 'text-[#5F6662]'}`}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D8D5] bg-white px-3.5 py-2 text-xs font-medium hover:bg-[#F3F4F2] dark:border-[#2A312E] dark:bg-[#151917]"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]">
            <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">{item.label}</p>
            <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{item.val}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
        <h2 className="font-display text-base font-semibold mb-4">Agent-Level Breakdown</h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E7E4] text-[#5F6662] dark:border-[#242A27]">
              <th className="py-2.5 font-medium">Agent</th>
              <th className="py-2.5 font-medium">Department</th>
              <th className="py-2.5 font-medium text-right">Conversations</th>
              <th className="py-2.5 font-medium text-right">Resolution Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7E4] dark:divide-[#242A27]">
            {data.agentBreakdown.map((a) => (
              <tr key={a.id}>
                <td className="py-3 font-medium">{a.name}</td>
                <td className="py-3 text-[#5F6662]">{a.department}</td>
                <td className="py-3 text-right font-mono tabular-nums">{a.handled}</td>
                <td className="py-3 text-right font-mono tabular-nums text-[#15803D] dark:text-[#22C55E]">{a.resolutionRate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TeamModule() {
  const { activeOrg } = useApp();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [deptName, setDeptName] = useState('');
  const [escalationEmail, setEscalationEmail] = useState('');

  useEffect(() => {
    if (activeOrg) {
      apiFetch<{ members: TeamMember[]; departments: Department[] }>('/api/team').then((res) => {
        setMembers(res.members);
        setDepartments(res.departments);
      });
    }
  }, [activeOrg?.id]);

  const handleAddDept = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ department: Department }>('/api/team/departments', {
      method: 'POST',
      body: JSON.stringify({ name: deptName, escalationEmail }),
    });
    setDepartments((p) => [...p, res.department]);
    setDeptName('');
    setEscalationEmail('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Team & Departments</h1>
        <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
          Role-based access control and department escalation routing.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
          <h2 className="font-display text-base font-semibold mb-4">Organization Members</h2>
          <div className="divide-y divide-[#E5E7E4] dark:divide-[#242A27]">
            {members.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-medium text-sm">{m.fullName}</p>
                  <p className="text-[#5F6662] dark:text-[#9BA39F]">{m.email} · {m.departmentName}</p>
                </div>
                <span className="font-medium capitalize text-[#15803D] dark:text-[#22C55E]">{m.role.replace('_', ' ')}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 space-y-4 dark:border-[#242A27] dark:bg-[#151917]">
          <h2 className="font-display text-base font-semibold">Departments & Escalation Recipients</h2>
          <div className="divide-y divide-[#E5E7E4] dark:divide-[#242A27]">
            {departments.map((d) => (
              <div key={d.id} className="py-3 text-xs">
                <p className="font-medium text-sm">{d.name}</p>
                <p className="text-[#5F6662] dark:text-[#9BA39F]">Escalation: {d.escalationEmail}</p>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddDept} className="pt-4 border-t border-[#E5E7E4] grid gap-2 sm:grid-cols-3 dark:border-[#242A27]">
            <input required value={deptName} onChange={(e) => setDeptName(e.target.value)} placeholder="Department name" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-xs dark:border-[#2A312E]" />
            <input type="email" required value={escalationEmail} onChange={(e) => setEscalationEmail(e.target.value)} placeholder="Escalation email" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-xs dark:border-[#2A312E]" />
            <button type="submit" className="rounded-lg bg-[#15803D] px-3 py-2 text-xs font-medium text-white">Add Department</button>
          </form>
        </div>
      </div>
    </div>
  );
}
