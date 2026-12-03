import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Check,
  ChevronDown,
  Headphones,
  MessageSquare,
  Mic,
  Moon,
  PhoneCall,
  ShieldCheck,
  ShoppingBag,
  Sun,
  UserCheck,
  Workflow,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import type { PricingPlan } from '../types/saas';

const CAPABILITIES = [
  {
    icon: MessageSquare,
    title: 'AI WhatsApp Messaging',
    detail: 'Instant, context-aware customer replies grounded in your approved catalog and policies.',
  },
  {
    icon: Mic,
    title: 'Voice Note Intelligence',
    detail: 'Transcribe and respond naturally to incoming WhatsApp audio messages in seconds.',
  },
  {
    icon: PhoneCall,
    title: 'AI Voice Calling',
    detail: 'Country-aware WhatsApp voice operations with strict permission tracking and human escalation.',
  },
  {
    icon: UserCheck,
    title: 'Lead Qualification',
    detail: 'Capture customer requirements, score intent, and route qualified opportunities into your CRM.',
  },
  {
    icon: CalendarCheck,
    title: 'Booking Automation',
    detail: 'Check real calendar availability and record booking requests without double-booking slots.',
  },
  {
    icon: Headphones,
    title: 'Customer Support',
    detail: 'Resolve routine enquiries around the clock while keeping full transcripts searchable.',
  },
  {
    icon: ShoppingBag,
    title: 'Order Management',
    detail: 'Track fulfilment statuses, collect order requests, and route verified checkout links.',
  },
  {
    icon: BookOpen,
    title: 'Business Knowledge Base',
    detail: 'Tenant-isolated RAG retrieval over FAQs, PDFs, services, pricing, and policies.',
  },
  {
    icon: ShieldCheck,
    title: 'Human Handoff',
    detail: 'Pause AI instantly, assign conversations to staff, or gate sensitive tools for approval.',
  },
  {
    icon: Workflow,
    title: 'Workflow Automation',
    detail: 'Trigger WhatsApp follow-ups, escalations, and CRM updates from real customer events.',
  },
];

const INDUSTRIES = [
  {
    name: 'Retail & E-Commerce',
    outcome: 'Order tracking, catalog enquiries, and restock alerts inside WhatsApp.',
  },
  {
    name: 'Healthcare & Clinics',
    outcome: 'Patient intake, pre-visit prep instructions, and verified appointment requests.',
  },
  {
    name: 'Hospitality & Travel',
    outcome: '24/7 suite concierge, late check-in coordination, and dining reservations.',
  },
  {
    name: 'Education & Institutions',
    outcome: 'Admissions enquiries, campus tour scheduling, and student support desks.',
  },
  {
    name: 'Real Estate',
    outcome: 'Property qualification, viewing calendar coordination, and agent handoff.',
  },
  {
    name: 'Professional Services',
    outcome: 'Client onboarding intake, consultation booking, and document checklists.',
  },
  {
    name: 'Logistics & Delivery',
    outcome: 'Waybill status checks, pickup scheduling, and delivery exception routing.',
  },
  {
    name: 'Corporate Organizations',
    outcome: 'Department-based routing, role-based access control, and full audit trails.',
  },
];

const FAQS = [
  {
    q: 'How does the WhatsApp Business connection work?',
    a: 'KoraDesk uses the official Meta WhatsApp Business Platform and Embedded Signup flow. You connect your Meta Business Account, select or register a phone number, grant messaging permissions, and verify webhook delivery from your dashboard.',
  },
  {
    q: 'Is coding required to launch AI agents?',
    a: 'No. Business owners configure agents, upload knowledge documents, assign department tools, and test conversations in the AI Playground directly from the web dashboard.',
  },
  {
    q: 'How does the AI learn about our business?',
    a: 'Each organization maintains an isolated Knowledge Base of FAQs, services, pricing tables, policies, and documents. Responses are grounded strictly in your approved records—when information is missing, agents acknowledge the gap instead of guessing.',
  },
  {
    q: 'Can human staff take over conversations at any time?',
    a: 'Yes. Staff can pause AI on any thread with one click, add internal notes, reassign departments, or configure automatic escalation rules and tool approval gates.',
  },
  {
    q: 'How do WhatsApp voice calls and regional rules work?',
    a: 'KoraDesk enforces country-aware calling eligibility automatically. Nigerian (+234) numbers support eligible inbound WhatsApp calls and disable business-initiated outbound calling per Meta rules, while eligible international numbers require tracked customer permission before outbound calls.',
  },
  {
    q: 'Is KoraDesk available internationally?',
    a: 'Yes. Workspaces support custom currencies, timezones, calling codes, and multi-language AI agent configurations across Africa, Europe, North America, and global teams.',
  },
  {
    q: 'How is tenant data secured?',
    a: 'Every record carries an organization_id enforced by backend authorization and PostgreSQL Row Level Security (RLS). API keys, Meta secrets, and payment tokens never leave the server.',
  },
  {
    q: 'How do subscription plans and usage limits work?',
    a: 'Plans (Starter, Professional, Enterprise) are configurable from the platform administration system with transparent conversation, AI token, and agent limits. Paystack and international billing gateways verify invoices server-side.',
  },
];

export function PublicWebsite() {
  const { setRoute, demoLogin, theme, toggleTheme } = useApp();
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [currency, setCurrency] = useState<'USD' | 'NGN'>('USD');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    apiFetch<{ plans: PricingPlan[] }>('/api/public/plans')
      .then((res) => setPlans(res.plans))
      .catch(() => {});
  }, []);

  const handleDemoAccess = async () => {
    setDemoLoading(true);
    try {
      await demoLogin();
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#171918] dark:bg-[#0D100F] dark:text-[#F1F3F2]">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7E4] bg-[#FAFAF8]/95 backdrop-blur-sm dark:border-[#242A27] dark:bg-[#0D100F]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-[#171918] whitespace-nowrap shrink-0 dark:text-[#F1F3F2]"
          >
            KoraDesk
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#5F6662] dark:text-[#9BA39F]">
            <a href="#product" className="hover:text-[#171918] dark:hover:text-[#F1F3F2] transition-colors whitespace-nowrap shrink-0">
              Product
            </a>
            <a href="#features" className="hover:text-[#171918] dark:hover:text-[#F1F3F2] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#industries" className="hover:text-[#171918] dark:hover:text-[#F1F3F2] transition-colors whitespace-nowrap shrink-0">
              Industries
            </a>
            <a href="#pricing" className="hover:text-[#171918] dark:hover:text-[#F1F3F2] transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#171918] dark:hover:text-[#F1F3F2] transition-colors whitespace-nowrap shrink-0">
              Resources
            </a>
          </nav>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 text-[#5F6662] hover:text-[#171918] dark:text-[#9BA39F] dark:hover:text-[#F1F3F2] transition-colors"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setRoute('login')}
              className="text-sm font-medium text-[#171918] hover:text-[#15803D] dark:text-[#F1F3F2] dark:hover:text-[#22C55E] transition-colors whitespace-nowrap shrink-0"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setRoute('signup')}
              className="rounded-lg bg-[#15803D] px-4 py-2 text-sm font-medium text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="mx-auto max-w-7xl px-6 pt-16 pb-20 lg:pt-24 lg:pb-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-[#15803D] dark:text-[#22C55E] mb-4">
              Your Business. Your AI Workforce. Always Connected.
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight leading-[1.08] text-balance text-[#171918] dark:text-[#F1F3F2]">
              Your Business Deserves an AI Workforce.
            </h1>
            <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[#5F6662] dark:text-[#9BA39F]">
              Automate customer conversations, qualify leads, manage bookings and deliver intelligent support through WhatsApp — powered by AI agents that work around the clock.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setRoute('signup')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-6 py-3 text-sm font-medium text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleDemoAccess}
                disabled={demoLoading}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D4D8D5] bg-white px-5 py-3 text-sm font-medium text-[#171918] hover:bg-[#F3F4F2] dark:border-[#2A312E] dark:bg-[#151917] dark:text-[#F1F3F2] dark:hover:bg-[#1D221F] transition-colors whitespace-nowrap shrink-0"
              >
                {demoLoading ? 'Opening Workspace...' : 'Explore Platform'}
              </button>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">
              <span>Meta WhatsApp Cloud API Ready</span>
              <span aria-hidden="true">·</span>
              <span>Text, Voice Notes & Voice Calls</span>
              <span aria-hidden="true">·</span>
              <span>Multi-Tenant RLS Isolation</span>
            </div>
          </div>

          {/* Interactive Product Interface Preview */}
          <div className="lg:col-span-6">
            <div className="h-full rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917] flex flex-col justify-between">
              <div className="relative h-44 w-full overflow-hidden rounded-lg border border-[#E5E7E4] dark:border-[#242A27] mb-5">
                <img
                  src="/src/assets/images/hero_operations_suite_1796298150542.jpg"
                  alt="Modern international operations office running KoraDesk WhatsApp automation"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent flex items-end p-4">
                  <div className="text-white">
                    <p className="text-xs font-medium text-white/80">Live Operations Preview</p>
                    <p className="text-sm font-semibold">WhatsApp AI Agent & Staff Supervision</p>
                  </div>
                </div>
              </div>

              {/* Simulated dual-pane WhatsApp + Dashboard snippet */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-[#E5E7E4] bg-[#FAFAF8] p-4 dark:border-[#242A27] dark:bg-[#0D100F]">
                  <div className="flex items-center justify-between text-xs text-[#5F6662] dark:text-[#9BA39F] mb-3">
                    <span className="font-medium text-[#171918] dark:text-[#F1F3F2]">WhatsApp Thread</span>
                    <span>+234 803 ··· 8820</span>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div className="rounded-lg bg-white border border-[#E5E7E4] p-2.5 text-[#171918] dark:bg-[#151917] dark:border-[#242A27] dark:text-[#F1F3F2]">
                      Voice note (0:14) · “Can I book Executive Screening for Friday 9am?”
                    </div>
                    <div className="rounded-lg bg-[#15803D] p-2.5 text-white">
                      Dara (Booking AI): Friday 09:00 WAT is open (NGN 185,000 · 90 min). Shall I reserve this slot?
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-[#E5E7E4] bg-[#FAFAF8] p-4 dark:border-[#242A27] dark:bg-[#0D100F] flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#171918] dark:text-[#F1F3F2] mb-2">
                      Agent Tool Trace
                    </p>
                    <ul className="space-y-1.5 text-xs text-[#5F6662] dark:text-[#9BA39F]">
                      <li>1. Knowledge Base · Fasting policy</li>
                      <li>2. check_availability · Verified open</li>
                      <li>3. create_booking · Pending confirmation</li>
                    </ul>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#E5E7E4] dark:border-[#242A27] flex items-center justify-between text-xs">
                    <span className="text-[#5F6662] dark:text-[#9BA39F]">Human Override</span>
                    <span className="font-medium text-[#15803D] dark:text-[#22C55E]">Ready</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="product" className="border-t border-[#E5E7E4] dark:border-[#242A27] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
              Three steps from WhatsApp number to autonomous operations
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#5F6662] dark:text-[#9BA39F]">
              Deploy department-specific AI assistants with clear permission boundaries and instant human takeover.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01. Connect your WhatsApp Business account',
                body: 'Link your Meta Business Account and verified business phone number via official Meta Embedded Signup with country-aware calling eligibility.',
              },
              {
                step: '02. Configure your AI workforce',
                body: 'Create specialized Sales, Support, and Booking agents grounded in your Knowledge Base, operating hours, and four-tier tool permissions.',
              },
              {
                step: '03. Let your AI agents handle customer interactions',
                body: 'Agents answer WhatsApp texts and voice notes, qualify leads, check calendar slots, and escalate sensitive cases to your team.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]"
              >
                <h3 className="font-display text-base font-semibold text-[#171918] dark:text-[#F1F3F2]">
                  {item.step}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#5F6662] dark:text-[#9BA39F]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="features" className="border-t border-[#E5E7E4] dark:border-[#242A27] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
              Built for every customer-facing workflow on WhatsApp
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#5F6662] dark:text-[#9BA39F]">
              Every capability connects directly to structured CRM records, calendar availability, and auditable agent execution traces.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]"
                >
                  <Icon className="h-5 w-5 text-[#15803D] dark:text-[#22C55E]" />
                  <h3 className="mt-4 font-display text-sm font-semibold text-[#171918] dark:text-[#F1F3F2]">
                    {cap.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#5F6662] dark:text-[#9BA39F]">
                    {cap.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Industry Solutions */}
      <section id="industries" className="border-t border-[#E5E7E4] dark:border-[#242A27] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
                  Adaptable across industries without re-engineering
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#5F6662] dark:text-[#9BA39F]">
                  Configure industry-specific service catalogs, booking windows, knowledge categories, and escalation workflows per organization.
                </p>
              </div>
              <div className="mt-8 overflow-hidden rounded-xl border border-[#E5E7E4] dark:border-[#242A27]">
                <img
                  src="/src/assets/images/industry_hospitality_desk_1796298152404.jpg"
                  alt="Hospitality concierge desk supported by automated WhatsApp workflows"
                  referrerPolicy="no-referrer"
                  className="h-64 w-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
              {INDUSTRIES.map((ind) => (
                <div
                  key={ind.name}
                  className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]"
                >
                  <h3 className="font-display text-sm font-semibold text-[#171918] dark:text-[#F1F3F2]">
                    {ind.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#5F6662] dark:text-[#9BA39F]">
                    {ind.outcome}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Platform Preview Metrics */}
      <section className="border-t border-[#E5E7E4] dark:border-[#242A27] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="rounded-xl border border-[#E5E7E4] bg-white p-8 dark:border-[#242A27] dark:bg-[#151917]">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E7E4] dark:border-[#242A27]">
              <div>
                <p className="text-xs font-medium text-[#5F6662] dark:text-[#9BA39F]">
                  Sample Workspace Telemetry (Demo Snapshot)
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight">
                  Unified command center for messaging, voice, and operations
                </h2>
              </div>
              <button
                type="button"
                onClick={handleDemoAccess}
                className="rounded-lg bg-[#171918] px-4 py-2 text-xs font-medium text-white hover:bg-[#2A2E2C] dark:bg-[#F1F3F2] dark:text-[#0D100F] dark:hover:bg-[#E0E4E2] transition-colors whitespace-nowrap shrink-0"
              >
                Open Live Demo Dashboard
              </button>
            </div>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-6">
              {[
                { label: 'Active conversations', value: '898' },
                { label: 'AI resolution rate', value: '88%' },
                { label: 'Leads generated', value: '119' },
                { label: 'Confirmed bookings', value: '83' },
                { label: 'Calls handled', value: '42' },
                { label: 'AI token usage', value: '1.48M' },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">{stat.label}</p>
                  <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#171918] dark:text-[#F1F3F2]">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-t border-[#E5E7E4] dark:border-[#242A27] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
                Transparent plans configured for your scale
              </h2>
              <p className="mt-3 text-sm text-[#5F6662] dark:text-[#9BA39F]">
                Plan limits and pricing are administered centrally. Official Meta WhatsApp conversation fees apply separately per Meta policy.
              </p>
            </div>
            <div className="inline-flex items-center rounded-lg border border-[#E5E7E4] bg-white p-1 dark:border-[#242A27] dark:bg-[#151917] shrink-0">
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  currency === 'USD'
                    ? 'bg-[#171918] text-white dark:bg-[#F1F3F2] dark:text-[#0D100F]'
                    : 'text-[#5F6662] dark:text-[#9BA39F]'
                }`}
              >
                USD ($)
              </button>
              <button
                type="button"
                onClick={() => setCurrency('NGN')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  currency === 'NGN'
                    ? 'bg-[#171918] text-white dark:bg-[#F1F3F2] dark:text-[#0D100F]'
                    : 'text-[#5F6662] dark:text-[#9BA39F]'
                }`}
              >
                NGN (₦)
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {plans.map((plan) => {
              const isPro = plan.code === 'professional';
              const price =
                currency === 'USD'
                  ? `$${plan.monthlyPriceUSD.toLocaleString()}`
                  : `₦${plan.monthlyPriceNGN.toLocaleString()}`;
              return (
                <div
                  key={plan.id}
                  className={`rounded-xl border p-7 flex flex-col justify-between ${
                    isPro
                      ? 'border-[#15803D] bg-white dark:border-[#22C55E] dark:bg-[#151917]'
                      : 'border-[#E5E7E4] bg-white dark:border-[#242A27] dark:bg-[#151917]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-semibold">{plan.name}</h3>
                      {isPro && (
                        <span className="text-xs font-medium text-[#15803D] dark:text-[#22C55E]">
                          Recommended
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">{plan.audience}</p>
                    <div className="mt-6 flex items-baseline gap-1">
                      <span className="font-display text-3xl font-semibold tabular-nums">{price}</span>
                      <span className="text-xs text-[#5F6662] dark:text-[#9BA39F]">/ month</span>
                    </div>
                    <ul className="mt-6 space-y-3 border-t border-[#E5E7E4] pt-6 dark:border-[#242A27]">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5 text-sm text-[#171918] dark:text-[#F1F3F2]">
                          <Check className="h-4 w-4 text-[#15803D] dark:text-[#22C55E] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRoute('signup')}
                    className={`mt-8 w-full rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                      isPro
                        ? 'bg-[#15803D] text-white hover:bg-[#166534]'
                        : 'border border-[#D4D8D5] text-[#171918] hover:bg-[#F3F4F2] dark:border-[#2A312E] dark:text-[#F1F3F2] dark:hover:bg-[#1D221F]'
                    }`}
                  >
                    Start with {plan.name}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-[#E5E7E4] dark:border-[#242A27] py-20">
        <div className="mx-auto max-w-4xl px-6">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight mb-10">
            Frequently asked questions
          </h2>
          <div className="divide-y divide-[#E5E7E4] border-y border-[#E5E7E4] dark:divide-[#242A27] dark:border-[#242A27]">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left font-medium text-sm sm:text-base text-[#171918] dark:text-[#F1F3F2]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#5F6662] transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {open && (
                    <p className="mt-3 text-sm leading-relaxed text-[#5F6662] dark:text-[#9BA39F]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Enterprise Footer with Legal & Compliance Links */}
      <footer className="border-t border-[#E5E7E4] dark:border-[#242A27] py-14">
        <div className="mx-auto max-w-7xl px-6 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <p className="font-display text-base font-bold">KoraDesk</p>
            <p className="mt-2 text-xs leading-relaxed text-[#5F6662] dark:text-[#9BA39F]">
              WhatsApp-First AI Business Automation Platform. Businesses connect their own WhatsApp Business accounts to automate customer communication with human oversight. KoraDesk does not sell WhatsApp conversation data.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#171918] dark:text-[#F1F3F2] mb-3">Product</p>
            <ul className="space-y-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">
              <li><a href="#product" className="hover:text-[#171918] dark:hover:text-[#F1F3F2]">Product Overview</a></li>
              <li><a href="#features" className="hover:text-[#171918] dark:hover:text-[#F1F3F2]">Capabilities</a></li>
              <li><a href="#industries" className="hover:text-[#171918] dark:hover:text-[#F1F3F2]">Industries</a></li>
              <li><a href="#faq" className="hover:text-[#171918] dark:hover:text-[#F1F3F2]">FAQ &amp; Documentation</a></li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#171918] dark:text-[#F1F3F2] mb-3">Platform</p>
            <ul className="space-y-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">
              <li>
                <a
                  href="/login"
                  onClick={(e) => {
                    e.preventDefault();
                    setRoute('login');
                  }}
                  className="hover:text-[#171918] dark:hover:text-[#F1F3F2]"
                >
                  Dashboard Login
                </a>
              </li>
              <li>
                <a
                  href="/signup"
                  onClick={(e) => {
                    e.preventDefault();
                    setRoute('signup');
                  }}
                  className="hover:text-[#171918] dark:hover:text-[#F1F3F2]"
                >
                  Create Workspace
                </a>
              </li>
              <li>
                <a
                  href="/data-deletion"
                  onClick={(e) => {
                    e.preventDefault();
                    setRoute('data-deletion');
                  }}
                  className="hover:text-[#171918] dark:hover:text-[#F1F3F2]"
                >
                  Data Deletion Request
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#171918] dark:text-[#F1F3F2] mb-3">Legal</p>
            <ul className="space-y-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">
              <li>
                <a
                  href="/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    setRoute('privacy');
                  }}
                  className="hover:text-[#171918] dark:hover:text-[#F1F3F2]"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="/terms"
                  onClick={(e) => {
                    e.preventDefault();
                    setRoute('terms');
                  }}
                  className="hover:text-[#171918] dark:hover:text-[#F1F3F2]"
                >
                  Terms of Service
                </a>
              </li>
              <li>
                <a
                  href="/data-deletion"
                  onClick={(e) => {
                    e.preventDefault();
                    setRoute('data-deletion');
                  }}
                  className="hover:text-[#171918] dark:hover:text-[#F1F3F2]"
                >
                  User Data Deletion
                </a>
              </li>
              <li>
                <a
                  href="/cookies"
                  onClick={(e) => {
                    e.preventDefault();
                    setRoute('cookies');
                  }}
                  className="hover:text-[#171918] dark:hover:text-[#F1F3F2]"
                >
                  Cookie Policy
                </a>
              </li>
              <li>
                <a
                  href="/acceptable-use"
                  onClick={(e) => {
                    e.preventDefault();
                    setRoute('acceptable-use');
                  }}
                  className="hover:text-[#171918] dark:hover:text-[#F1F3F2]"
                >
                  Acceptable Use Policy
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    setRoute('contact');
                  }}
                  className="hover:text-[#171918] dark:hover:text-[#F1F3F2]"
                >
                  Contact &amp; Privacy Enquiries
                </a>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
