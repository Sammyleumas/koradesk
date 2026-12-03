import React, { useEffect, useState } from 'react';
import { Calendar, Plus, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiFetch } from '../../lib/api';
import type { Booking, Conversation, Customer, Lead, LeadStage, Order, ServiceItem } from '../../types/saas';

const LEAD_STAGES: LeadStage[] = ['new', 'contacted', 'qualified', 'proposal', 'converted', 'lost'];

export function CustomersModule() {
  const { activeOrg } = useApp();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'individual' | 'enterprise' | 'vip'>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [fullName, setFullName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

  const load = async () => {
    const res = await apiFetch<{
      customers: Customer[];
      conversations: Conversation[];
      bookings: Booking[];
      orders: Order[];
    }>('/api/customers');
    setCustomers(res.customers);
    setConversations(res.conversations);
    setBookings(res.bookings);
    setOrders(res.orders);
    if (res.customers.length > 0 && !selected) setSelected(res.customers[0]);
  };

  useEffect(() => {
    if (activeOrg) load();
  }, [activeOrg?.id]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ customer: Customer }>('/api/customers', {
      method: 'POST',
      body: JSON.stringify({ fullName, whatsappNumber, email, notes }),
    });
    setCustomers((p) => [res.customer, ...p]);
    setSelected(res.customer);
    setShowAdd(false);
    setFullName('');
    setWhatsappNumber('');
    setEmail('');
    setNotes('');
  };

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.fullName.toLowerCase().includes(q) || c.whatsappNumber.toLowerCase().includes(q);
    const matchType = typeFilter === 'all' || c.customerType === typeFilter;
    return matchSearch && matchType;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Customer CRM</h1>
          <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
            Unified customer directory with WhatsApp conversation, booking, and order history.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534]"
        >
          <Plus className="h-4 w-4" /> Add Customer
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="rounded-xl border border-[#E5E7E4] bg-white p-5 grid gap-3 sm:grid-cols-4 dark:border-[#242A27] dark:bg-[#151917]">
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
          <input required value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} placeholder="WhatsApp number (+234...)" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional)" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-medium text-white">Save</button>
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-lg border border-[#D4D8D5] px-3 py-2 text-xs dark:border-[#2A312E]">Cancel</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-[#E5E7E4] bg-white px-3 py-2 dark:border-[#242A27] dark:bg-[#151917]">
          <Search className="h-4 w-4 text-[#5F6662]" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or phone..." className="bg-transparent text-xs outline-none w-52" />
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-[#F3F4F2] p-1 dark:bg-[#151917]">
          {(['all', 'individual', 'enterprise', 'vip'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1 text-xs font-medium capitalize rounded-md ${
                typeFilter === t ? 'bg-white text-[#171918] shadow-sm dark:bg-[#1C221F] dark:text-[#F1F3F2]' : 'text-[#5F6662]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-[#E5E7E4] bg-white overflow-hidden dark:border-[#242A27] dark:bg-[#151917]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7E4] text-[#5F6662] dark:border-[#242A27]">
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Lead Stage</th>
                <th className="py-3 px-4 font-medium">Staff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7E4] dark:divide-[#242A27]">
              {filtered.length === 0 ? (
                <tr><td colSpan={4} className="py-8 text-center text-[#5F6662]">No customers found.</td></tr>
              ) : (
                filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelected(c)}
                    className={`cursor-pointer hover:bg-[#FAFAF8] dark:hover:bg-[#1C221F] ${selected?.id === c.id ? 'bg-[#15803D]/5' : ''}`}
                  >
                    <td className="py-3 px-4">
                      <p className="font-medium text-sm">{c.fullName}</p>
                      <p className="font-mono text-[11px] text-[#5F6662]">{c.whatsappNumber}</p>
                    </td>
                    <td className="py-3 px-4 capitalize">{c.customerType}</td>
                    <td className="py-3 px-4 capitalize">{c.leadStatus}</td>
                    <td className="py-3 px-4 text-[#5F6662]">{c.assignedStaffName || 'Unassigned'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
          {selected ? (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold">{selected.fullName}</h2>
                <p className="text-xs font-mono text-[#5F6662]">{selected.whatsappNumber} {selected.email ? `· ${selected.email}` : ''}</p>
              </div>
              <div className="text-xs space-y-1 border-t border-[#E5E7E4] pt-4 dark:border-[#242A27]">
                <p><span className="text-[#5F6662]">Source:</span> {selected.source}</p>
                <p><span className="text-[#5F6662]">Tags:</span> {selected.tags.join(', ') || 'None'}</p>
                <p><span className="text-[#5F6662]">Notes:</span> {selected.notes || 'No notes recorded.'}</p>
              </div>
              <div className="border-t border-[#E5E7E4] pt-4 dark:border-[#242A27]">
                <p className="text-xs font-semibold mb-2">Activity Timeline</p>
                <div className="space-y-2 text-xs text-[#5F6662]">
                  <p>Conversations: {conversations.filter((cv) => cv.customerId === selected.id).length}</p>
                  <p>Bookings: {bookings.filter((bk) => bk.customerId === selected.id).length}</p>
                  <p>Orders: {orders.filter((or) => or.customerId === selected.id).length}</p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#5F6662]">Select a customer to view full profile.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function LeadsModule() {
  const { activeOrg } = useApp();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [estimatedValue, setEstimatedValue] = useState('0');

  useEffect(() => {
    if (activeOrg) {
      apiFetch<{ leads: Lead[] }>('/api/leads').then((res) => setLeads(res.leads));
    }
  }, [activeOrg?.id]);

  const handleStageChange = async (leadId: string, stage: LeadStage) => {
    const res = await apiFetch<{ lead: Lead }>(`/api/leads/${leadId}`, {
      method: 'PATCH',
      body: JSON.stringify({ stage }),
    });
    setLeads((prev) => prev.map((l) => (l.id === leadId ? res.lead : l)));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ lead: Lead }>('/api/leads', {
      method: 'POST',
      body: JSON.stringify({
        title,
        customerName,
        customerPhone,
        estimatedValue: Number(estimatedValue) || 0,
      }),
    });
    setLeads((prev) => [res.lead, ...prev]);
    setShowAdd(false);
    setTitle('');
    setCustomerName('');
    setCustomerPhone('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Sales Pipeline & Leads</h1>
          <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
            Track AI-qualified and manual leads across every pipeline stage.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534]"
        >
          <Plus className="h-4 w-4" /> New Lead
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="rounded-xl border border-[#E5E7E4] bg-white p-5 grid gap-3 sm:grid-cols-5 dark:border-[#242A27] dark:bg-[#151917]">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Opportunity title" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
          <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Contact name" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
          <input required value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="WhatsApp number" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
          <input type="number" value={estimatedValue} onChange={(e) => setEstimatedValue(e.target.value)} placeholder="Value" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-medium text-white">Create</button>
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-lg border border-[#D4D8D5] px-3 py-2 text-xs dark:border-[#2A312E]">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        {LEAD_STAGES.map((stage) => {
          const items = leads.filter((l) => l.stage === stage);
          return (
            <div key={stage} className="rounded-xl border border-[#E5E7E4] bg-white p-3.5 dark:border-[#242A27] dark:bg-[#151917]">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#E5E7E4] dark:border-[#242A27]">
                <span className="text-xs font-semibold capitalize">{stage}</span>
                <span className="text-xs text-[#5F6662] tabular-nums">{items.length}</span>
              </div>
              <div className="mt-3 space-y-2.5">
                {items.length === 0 ? (
                  <p className="text-[11px] text-[#5F6662] py-4 text-center">Empty</p>
                ) : (
                  items.map((l) => (
                    <div key={l.id} className="rounded-lg border border-[#E5E7E4] bg-[#FAFAF8] p-3 text-xs space-y-2 dark:border-[#242A27] dark:bg-[#0D100F]">
                      <p className="font-medium text-[#171918] dark:text-[#F1F3F2]">{l.title}</p>
                      <p className="text-[#5F6662] dark:text-[#9BA39F]">{l.customerName}</p>
                      <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                        <span>{l.currency} {l.estimatedValue.toLocaleString()}</span>
                        <span>Score {l.score}</span>
                      </div>
                      <select
                        value={l.stage}
                        onChange={(e) => handleStageChange(l.id, e.target.value as LeadStage)}
                        className="w-full rounded border border-[#D4D8D5] bg-white px-2 py-1 text-[11px] dark:border-[#2A312E] dark:bg-[#151917]"
                      >
                        {LEAD_STAGES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BookingsModule() {
  const { activeOrg } = useApp();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [view, setView] = useState<'daily' | 'weekly' | 'monthly' | 'services'>('weekly');
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [scheduledStart, setScheduledStart] = useState('2026-12-06T11:00');
  const [error, setError] = useState<string | null>(null);

  // Add service form
  const [srvName, setSrvName] = useState('');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvPrice, setSrvPrice] = useState('50000');
  const [srvDuration, setSrvDuration] = useState('45');
  const [srvStaff, setSrvStaff] = useState('');
  const [srvWindow, setSrvWindow] = useState('Mon-Fri · 09:00 – 17:00');

  const load = async () => {
    const res = await apiFetch<{ bookings: Booking[]; services: ServiceItem[] }>('/api/bookings');
    setBookings(res.bookings);
    setServices(res.services);
    if (res.services.length > 0 && !serviceId) setServiceId(res.services[0].id);
  };

  useEffect(() => {
    if (activeOrg) load();
  }, [activeOrg?.id]);

  const handleBookingCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const iso = new Date(scheduledStart).toISOString();
      const res = await apiFetch<{ booking: Booking }>('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({ customerName, serviceId, scheduledStart: iso }),
      });
      setBookings((p) => [res.booking, ...p]);
      setShowBookingForm(false);
      setCustomerName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking creation failed.');
    }
  };

  const handleStatusUpdate = async (id: string, status: Booking['status']) => {
    const res = await apiFetch<{ booking: Booking }>(`/api/bookings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setBookings((p) => p.map((b) => (b.id === id ? res.booking : b)));
  };

  const handleServiceCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ service: ServiceItem }>('/api/services', {
      method: 'POST',
      body: JSON.stringify({
        name: srvName,
        description: srvDesc,
        price: Number(srvPrice) || 0,
        durationMinutes: Number(srvDuration) || 30,
        assignedStaffName: srvStaff || 'Assigned Staff',
        availabilityWindow: srvWindow,
      }),
    });
    setServices((p) => [res.service, ...p]);
    setSrvName('');
    setSrvDesc('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Bookings & Services</h1>
          <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
            Calendar scheduling with verified slot conflict checks and AI-accessible service catalog.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-[#F3F4F2] p-1 dark:bg-[#151917]">
            {(['daily', 'weekly', 'monthly', 'services'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md ${
                  view === v ? 'bg-white text-[#171918] shadow-sm dark:bg-[#1C221F] dark:text-[#F1F3F2]' : 'text-[#5F6662]'
                }`}
              >
                {v === 'services' ? 'Services' : `${v} view`}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowBookingForm(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534]"
          >
            <Calendar className="h-3.5 w-3.5" /> New Booking
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {showBookingForm && (
        <form onSubmit={handleBookingCreate} className="rounded-xl border border-[#E5E7E4] bg-white p-5 grid gap-3 sm:grid-cols-4 dark:border-[#242A27] dark:bg-[#151917]">
          <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer name" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
          <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="rounded-lg border border-[#D4D8D5] bg-white px-3 py-2 text-sm dark:border-[#2A312E] dark:bg-[#151917]">
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <input type="datetime-local" required value={scheduledStart} onChange={(e) => setScheduledStart(e.target.value)} className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]" />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-medium text-white">Reserve Slot</button>
            <button type="button" onClick={() => setShowBookingForm(false)} className="rounded-lg border border-[#D4D8D5] px-3 py-2 text-xs dark:border-[#2A312E]">Cancel</button>
          </div>
        </form>
      )}

      {view === 'services' ? (
        <div className="space-y-6">
          <form onSubmit={handleServiceCreate} className="rounded-xl border border-[#E5E7E4] bg-white p-5 grid gap-3 sm:grid-cols-6 dark:border-[#242A27] dark:bg-[#151917]">
            <input required value={srvName} onChange={(e) => setSrvName(e.target.value)} placeholder="Service name" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-xs dark:border-[#2A312E]" />
            <input required value={srvDesc} onChange={(e) => setSrvDesc(e.target.value)} placeholder="Description" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-xs dark:border-[#2A312E]" />
            <input type="number" required value={srvPrice} onChange={(e) => setSrvPrice(e.target.value)} placeholder="Price" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-xs dark:border-[#2A312E]" />
            <input type="number" required value={srvDuration} onChange={(e) => setSrvDuration(e.target.value)} placeholder="Minutes" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-xs dark:border-[#2A312E]" />
            <input required value={srvStaff} onChange={(e) => setSrvStaff(e.target.value)} placeholder="Assigned staff" className="rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-xs dark:border-[#2A312E]" />
            <button type="submit" className="rounded-lg bg-[#15803D] px-3 py-2 text-xs font-medium text-white">Add Service</button>
          </form>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <div key={s.id} className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold">{s.name}</h3>
                  <span className="font-mono text-xs font-semibold tabular-nums">{s.currency} {s.price.toLocaleString()}</span>
                </div>
                <p className="mt-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">{s.description}</p>
                <p className="mt-3 text-[11px] text-[#5F6662] dark:text-[#9BA39F]">
                  {s.durationMinutes} min · {s.assignedStaffName} · {s.availabilityWindow}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E5E7E4] bg-white overflow-hidden dark:border-[#242A27] dark:bg-[#151917]">
          <div className="px-5 py-3 border-b border-[#E5E7E4] text-xs font-medium text-[#5F6662] dark:border-[#242A27]">
            Showing {view} schedule ({bookings.length} bookings)
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7E4] text-[#5F6662] dark:border-[#242A27]">
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Service</th>
                <th className="py-3 px-4 font-medium">Scheduled Slot</th>
                <th className="py-3 px-4 font-medium">Staff</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7E4] dark:divide-[#242A27]">
              {bookings.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-[#5F6662]">No bookings scheduled.</td></tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-4 font-medium">{b.customerName}</td>
                    <td className="py-3 px-4">{b.serviceName}</td>
                    <td className="py-3 px-4 font-mono tabular-nums">{new Date(b.scheduledStart).toLocaleString()}</td>
                    <td className="py-3 px-4">{b.assignedStaffName}</td>
                    <td className="py-3 px-4 capitalize font-medium text-[#15803D] dark:text-[#22C55E]">{b.status}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      {b.status === 'requested' && (
                        <button type="button" onClick={() => handleStatusUpdate(b.id, 'confirmed')} className="text-[#15803D] hover:underline">Confirm</button>
                      )}
                      {b.status !== 'cancelled' && (
                        <button type="button" onClick={() => handleStatusUpdate(b.id, 'cancelled')} className="text-red-600 hover:underline">Cancel</button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function OrdersModule() {
  const { activeOrg } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (activeOrg) {
      apiFetch<{ orders: Order[] }>('/api/orders').then((res) => setOrders(res.orders));
    }
  }, [activeOrg?.id]);

  const updateFulfilment = async (orderId: string, fulfilmentStatus: Order['fulfilmentStatus']) => {
    const res = await apiFetch<{ order: Order }>(`/api/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ fulfilmentStatus }),
    });
    setOrders((p) => p.map((o) => (o.id === orderId ? res.order : o)));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Order Management</h1>
        <p className="mt-1 text-sm text-[#5F6662] dark:text-[#9BA39F]">
          Track WhatsApp order requests, fulfilment states, and verified payment confirmations.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7E4] bg-white overflow-x-auto dark:border-[#242A27] dark:bg-[#151917]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E7E4] text-[#5F6662] dark:border-[#242A27]">
              <th className="py-3 px-4 font-medium">Reference</th>
              <th className="py-3 px-4 font-medium">Customer</th>
              <th className="py-3 px-4 font-medium">Items</th>
              <th className="py-3 px-4 font-medium">Total</th>
              <th className="py-3 px-4 font-medium">Payment</th>
              <th className="py-3 px-4 font-medium">Fulfilment</th>
              <th className="py-3 px-4 font-medium">Delivery</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7E4] dark:divide-[#242A27]">
            {orders.length === 0 ? (
              <tr><td colSpan={7} className="py-8 text-center text-[#5F6662]">No orders recorded yet.</td></tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3.5 px-4 font-mono font-semibold">{o.orderReference}</td>
                  <td className="py-3.5 px-4 font-medium">{o.customerName}</td>
                  <td className="py-3.5 px-4">
                    {o.items.map((it) => `${it.quantity}× ${it.itemName}`).join(', ')}
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">
                    {o.currency} {o.totalAmount.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 capitalize">{o.paymentStatus.replace('_', ' ')}</td>
                  <td className="py-3.5 px-4">
                    <select
                      value={o.fulfilmentStatus}
                      onChange={(e) => updateFulfilment(o.id, e.target.value as Order['fulfilmentStatus'])}
                      className="rounded border border-[#D4D8D5] bg-white px-2 py-1 text-xs dark:border-[#2A312E] dark:bg-[#0D100F]"
                    >
                      {['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-[#5F6662]">{o.deliveryDetails}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
