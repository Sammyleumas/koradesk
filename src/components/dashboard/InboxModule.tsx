import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Mic,
  PauseCircle,
  PlayCircle,
  Search,
  Send,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiFetch } from '../../lib/api';
import type { AIAgent, Conversation, TeamMember, WhatsAppConnection } from '../../types/saas';

export function InboxModule() {
  const { activeOrg, setSection } = useApp();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [agents, setAgents] = useState<AIAgent[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [waStatus, setWaStatus] = useState<WhatsAppConnection | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread' | 'open' | 'closed'>('all');
  const [search, setSearch] = useState('');
  const [composerMode, setComposerMode] = useState<'staff' | 'internal_note' | 'customer'>('staff');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadInbox = async () => {
    try {
      const [inboxRes, statusRes] = await Promise.all([
        apiFetch<{ conversations: Conversation[]; agents: AIAgent[]; team: TeamMember[] }>('/api/inbox/conversations'),
        apiFetch<{ connection: WhatsAppConnection }>('/api/whatsapp/status'),
      ]);
      setConversations(inboxRes.conversations);
      setAgents(inboxRes.agents);
      setTeam(inboxRes.team);
      setWaStatus(statusRes.connection);
      if (inboxRes.conversations.length > 0 && !inboxRes.conversations.some((c) => c.id === selectedId)) {
        setSelectedId(inboxRes.conversations[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load inbox.');
    }
  };

  useEffect(() => {
    if (activeOrg) loadInbox();
  }, [activeOrg?.id]);

  const filtered = conversations.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q || c.customerName.toLowerCase().includes(q) || c.customerPhone.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (filter === 'unread') return c.unreadCount > 0;
    if (filter === 'open') return c.status !== 'closed';
    if (filter === 'closed') return c.status === 'closed';
    return true;
  });

  const activeConv = conversations.find((c) => c.id === selectedId) || null;

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim()) return;
    setSending(true);
    setError(null);
    try {
      const res = await apiFetch<{ conversation: Conversation }>(
        `/api/inbox/conversations/${activeConv.id}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({ body: draft.trim(), senderType: composerMode }),
        }
      );
      setConversations((prev) => prev.map((c) => (c.id === res.conversation.id ? res.conversation : c)));
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const updateControls = async (patch: Record<string, unknown>) => {
    if (!activeConv) return;
    try {
      const res = await apiFetch<{ conversation: Conversation }>(
        `/api/inbox/conversations/${activeConv.id}/controls`,
        { method: 'PATCH', body: JSON.stringify(patch) }
      );
      setConversations((prev) => prev.map((c) => (c.id === res.conversation.id ? res.conversation : c)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update conversation.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Meta WhatsApp Connection Readiness Bar */}
      <div className="rounded-xl border border-[#E5E7E4] bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 dark:border-[#242A27] dark:bg-[#151917]">
        <div className="flex items-center gap-3 text-xs">
          {waStatus?.connectionStatus === 'connected' ? (
            <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          )}
          <div>
            <span className="font-semibold">WhatsApp Cloud API: </span>
            <span className="text-[#5F6662] dark:text-[#9BA39F]">
              {waStatus?.connectionStatus === 'connected'
                ? `Connected (${waStatus.displayPhoneNumber})`
                : `Awaiting Meta Credentials (${waStatus?.missingRequirements.join(', ') || 'Embedded Signup pending'})`}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSection('integrations')}
          className="text-xs font-medium text-[#15803D] hover:underline dark:text-[#22C55E]"
        >
          Configure Meta Embedded Signup
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Three-Column Inbox */}
      <div className="grid lg:grid-cols-12 rounded-xl border border-[#E5E7E4] bg-white overflow-hidden min-h-[620px] dark:border-[#242A27] dark:bg-[#151917]">
        {/* Left Column: Conversation List */}
        <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#E5E7E4] flex flex-col dark:border-[#242A27]">
          <div className="p-3 border-b border-[#E5E7E4] space-y-2.5 dark:border-[#242A27]">
            <div className="flex items-center gap-2 rounded-lg border border-[#E5E7E4] bg-[#FAFAF8] px-2.5 py-1.5 dark:border-[#242A27] dark:bg-[#0D100F]">
              <Search className="h-3.5 w-3.5 text-[#5F6662]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search contacts..."
                className="w-full bg-transparent text-xs outline-none"
              />
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-[#F3F4F2] p-1 dark:bg-[#0D100F]">
              {(['all', 'unread', 'open', 'closed'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`flex-1 py-1 text-[11px] font-medium capitalize rounded ${
                    filter === tab
                      ? 'bg-white text-[#171918] shadow-sm dark:bg-[#1C221F] dark:text-[#F1F3F2]'
                      : 'text-[#5F6662] dark:text-[#9BA39F]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#E5E7E4] dark:divide-[#242A27]">
            {filtered.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#5F6662]">No matching conversations.</p>
            ) : (
              filtered.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSelectedId(conv.id)}
                  className={`w-full text-left p-3.5 transition-colors ${
                    conv.id === activeConv?.id
                      ? 'bg-[#15803D]/5 dark:bg-[#22C55E]/10'
                      : 'hover:bg-[#FAFAF8] dark:hover:bg-[#191E1C]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate">{conv.customerName}</span>
                    {conv.unreadCount > 0 && (
                      <span className="text-[11px] font-semibold text-[#15803D] dark:text-[#22C55E] tabular-nums">
                        {conv.unreadCount} new
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#5F6662] dark:text-[#9BA39F]">{conv.customerPhone}</p>
                  <p className="mt-1.5 text-xs text-[#5F6662] dark:text-[#9BA39F] truncate">
                    {conv.lastMessagePreview}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Middle Column: Message Thread & Composer */}
        <div className="lg:col-span-6 flex flex-col border-b lg:border-b-0 lg:border-r border-[#E5E7E4] dark:border-[#242A27]">
          {activeConv ? (
            <>
              <div className="px-5 py-3.5 border-b border-[#E5E7E4] flex items-center justify-between gap-3 dark:border-[#242A27]">
                <div>
                  <p className="text-sm font-semibold">{activeConv.customerName}</p>
                  <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">
                    {activeConv.customerPhone} · {activeConv.status.replace('_', ' ')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {activeConv.aiMode === 'active' ? (
                    <button
                      type="button"
                      onClick={() => updateControls({ aiMode: 'paused' })}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D8D5] px-3 py-1.5 text-xs font-medium hover:bg-[#F3F4F2] dark:border-[#2A312E]"
                    >
                      <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                      Pause AI
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => updateControls({ aiMode: 'active', status: 'open' })}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#166534]"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      Resume AI
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#FAFAF8] dark:bg-[#0D100F]">
                {activeConv.messages.map((msg) => {
                  const isCustomer = msg.senderType === 'customer';
                  const isNote = msg.senderType === 'internal_note';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isCustomer ? 'items-start' : isNote ? 'items-center' : 'items-end'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-xl px-4 py-2.5 text-sm ${
                          isNote
                            ? 'bg-amber-50 border border-amber-200 text-amber-900 text-xs dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-200'
                            : isCustomer
                              ? 'bg-white border border-[#E5E7E4] text-[#171918] dark:bg-[#151917] dark:border-[#242A27] dark:text-[#F1F3F2]'
                              : 'bg-[#15803D] text-white'
                        }`}
                      >
                        {msg.messageType === 'voice_note' && (
                          <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-[#15803D] dark:text-[#22C55E]">
                            <Mic className="h-3.5 w-3.5" />
                            <span>WhatsApp Voice Note ({msg.audioDurationSeconds || 12}s)</span>
                          </div>
                        )}
                        <p className="leading-relaxed">{msg.transcript || msg.body}</p>
                      </div>
                      <span className="mt-1 text-[10px] text-[#5F6662] dark:text-[#9BA39F] tabular-nums">
                        {msg.senderName} · {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {msg.deliveryStatus}
                      </span>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSendMessage} className="p-4 border-t border-[#E5E7E4] space-y-2.5 dark:border-[#242A27]">
                <div className="flex items-center gap-2 text-xs">
                  {(
                    [
                      { id: 'staff', label: 'Reply as Staff' },
                      { id: 'internal_note', label: 'Internal Note' },
                      { id: 'customer', label: 'Simulate Customer Reply (Test AI)' },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setComposerMode(mode.id)}
                      className={`px-2.5 py-1 rounded-md font-medium ${
                        composerMode === mode.id
                          ? 'bg-[#171918] text-white dark:bg-[#F1F3F2] dark:text-[#0D100F]'
                          : 'text-[#5F6662] hover:bg-[#F3F4F2] dark:text-[#9BA39F] dark:hover:bg-[#1C221F]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={
                      composerMode === 'internal_note'
                        ? 'Add private staff note...'
                        : composerMode === 'customer'
                          ? 'Type incoming WhatsApp customer message to trigger AI...'
                          : 'Type reply...'
                    }
                    className="flex-1 rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534] disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sending ? 'Sending...' : 'Send'}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-[#5F6662]">
              Select a conversation to view messages.
            </div>
          )}
        </div>

        {/* Right Column: Customer Context & Controls */}
        <div className="lg:col-span-3 p-4 space-y-5 bg-white dark:bg-[#151917]">
          {activeConv ? (
            <>
              <div>
                <p className="text-xs font-medium text-[#5F6662] dark:text-[#9BA39F]">Customer Profile</p>
                <h3 className="mt-1 font-display text-base font-semibold">{activeConv.customerName}</h3>
                <p className="text-xs font-mono text-[#5F6662] dark:text-[#9BA39F]">{activeConv.customerPhone}</p>
                <p className="mt-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">
                  Lead Status: <span className="font-medium capitalize text-[#171918] dark:text-[#F1F3F2]">{activeConv.leadStatus}</span>
                </p>
              </div>

              <div className="border-t border-[#E5E7E4] pt-4 dark:border-[#242A27]">
                <p className="text-xs font-medium text-[#5F6662] dark:text-[#9BA39F]">Conversation Summary</p>
                <p className="mt-1.5 text-xs leading-relaxed">{activeConv.summary}</p>
              </div>

              <div className="border-t border-[#E5E7E4] pt-4 space-y-3 dark:border-[#242A27]">
                <div>
                  <label className="block text-xs font-medium mb-1">Assigned AI Agent</label>
                  <select
                    value={activeConv.assignedAgentId || ''}
                    onChange={(e) => updateControls({ assignedAgentId: e.target.value })}
                    className="w-full rounded-lg border border-[#D4D8D5] bg-white px-2.5 py-1.5 text-xs outline-none dark:border-[#2A312E] dark:bg-[#0D100F]"
                  >
                    <option value="">Unassigned</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Assigned Staff</label>
                  <select
                    value={activeConv.assignedStaffId || ''}
                    onChange={(e) => updateControls({ assignedStaffId: e.target.value })}
                    className="w-full rounded-lg border border-[#D4D8D5] bg-white px-2.5 py-1.5 text-xs outline-none dark:border-[#2A312E] dark:bg-[#0D100F]"
                  >
                    <option value="">Unassigned</option>
                    {team.map((m) => (
                      <option key={m.userId} value={m.userId}>{m.fullName}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border-t border-[#E5E7E4] pt-4 space-y-2 dark:border-[#242A27]">
                <button
                  type="button"
                  onClick={() => updateControls({ status: 'handoff_requested', aiMode: 'paused' })}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D4D8D5] px-3 py-2 text-xs font-medium hover:bg-[#F3F4F2] dark:border-[#2A312E] dark:hover:bg-[#1C221F]"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Request Human Takeover
                </button>
                <button
                  type="button"
                  onClick={() => updateControls({ status: activeConv.status === 'closed' ? 'open' : 'closed' })}
                  className="w-full rounded-lg border border-[#D4D8D5] px-3 py-2 text-xs font-medium hover:bg-[#F3F4F2] dark:border-[#2A312E] dark:hover:bg-[#1C221F]"
                >
                  {activeConv.status === 'closed' ? 'Reopen Conversation' : 'Close Conversation'}
                </button>
              </div>
            </>
          ) : (
            <p className="text-xs text-[#5F6662]">No contact selected.</p>
          )}
        </div>
      </div>
    </div>
  );
}
