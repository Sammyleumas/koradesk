import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Moon, Search, ShieldCheck, Sun } from 'lucide-react';
import { useApp, type LegalRoute } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import type { LegalConfig } from '../types/saas';

const LEGAL_NAV: { route: LegalRoute; path: string; label: string }[] = [
  { route: 'privacy', path: '/privacy', label: 'Privacy Policy' },
  { route: 'terms', path: '/terms', label: 'Terms of Service' },
  { route: 'data-deletion', path: '/data-deletion', label: 'Data Deletion' },
  { route: 'cookies', path: '/cookies', label: 'Cookie Policy' },
  { route: 'acceptable-use', path: '/acceptable-use', label: 'Acceptable Use' },
  { route: 'contact', path: '/contact', label: 'Contact & Privacy Enquiries' },
];

export function LegalPages({ activeRoute }: { activeRoute: LegalRoute }) {
  const { setRoute, theme, toggleTheme, user } = useApp();
  const [config, setConfig] = useState<LegalConfig | null>(null);

  useEffect(() => {
    apiFetch<{ config: LegalConfig }>('/api/public/legal-config')
      .then((res) => setConfig(res.config))
      .catch(() => {});
  }, []);

  const cfg: LegalConfig = config || {
    legalEntity: '[KORADESK_LEGAL_ENTITY — Pending Configuration]',
    businessAddress: '[KORADESK_BUSINESS_ADDRESS — Pending Configuration]',
    supportEmail: '[KORADESK_SUPPORT_EMAIL — Pending Configuration]',
    privacyEmail: '[KORADESK_PRIVACY_EMAIL — Pending Configuration]',
    legalCountry: 'Federal Republic of Nigeria (Pending Legal Review)',
    websiteUrl: '[KORADESK_WEBSITE_URL — Pending Configuration]',
    deletionSlaDays: 30,
    lastUpdated: 'December 3, 2026',
    activeAnalyticsCookies: false,
    metaDeletionCallbackConfigured: false,
    configuredFlags: {
      legalEntity: false,
      businessAddress: false,
      supportEmail: false,
      privacyEmail: false,
      legalCountry: false,
      websiteUrl: false,
    },
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#171918] dark:bg-[#0D100F] dark:text-[#F1F3F2] flex flex-col">
      {/* Top Bar matching KoraDesk 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7E4] bg-[#FAFAF8]/95 backdrop-blur-sm dark:border-[#242A27] dark:bg-[#0D100F]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setRoute('marketing');
            }}
            className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
          >
            KoraDesk
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#5F6662] dark:text-[#9BA39F]">
            {LEGAL_NAV.slice(0, 5).map((item) => (
              <a
                key={item.route}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  setRoute(item.route);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  activeRoute === item.route
                    ? 'text-[#15803D] dark:text-[#22C55E] font-semibold'
                    : 'hover:text-[#171918] dark:hover:text-[#F1F3F2]'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 text-[#5F6662] hover:text-[#171918] dark:text-[#9BA39F] dark:hover:text-[#F1F3F2]"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setRoute(user ? 'dashboard' : 'login')}
              className="rounded-lg bg-[#15803D] px-4 py-2 text-sm font-medium text-white hover:bg-[#166534] whitespace-nowrap shrink-0"
            >
              {user ? 'Open Dashboard' : 'Login'}
            </button>
          </div>
        </div>
      </header>

      {/* Secondary Legal Navigation Strip */}
      <div className="border-b border-[#E5E7E4] bg-white dark:border-[#242A27] dark:bg-[#131715]">
        <div className="mx-auto max-w-5xl px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setRoute('marketing');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5F6662] hover:text-[#171918] dark:text-[#9BA39F] dark:hover:text-[#F1F3F2]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </a>
          <div className="flex flex-wrap items-center gap-1.5">
            {LEGAL_NAV.map((item) => (
              <a
                key={item.route}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  setRoute(item.route);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeRoute === item.route
                    ? 'bg-[#15803D]/10 text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#22C55E]'
                    : 'text-[#5F6662] hover:bg-[#F3F4F2] dark:text-[#9BA39F] dark:hover:bg-[#1C221F]'
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Main Legal Content */}
      <main className="flex-1 mx-auto w-full max-w-4xl px-6 py-12">
        <div className="mb-8 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
          <strong>Legal Review Notice:</strong> This document is a structured compliance draft aligned with the Nigeria Data Protection Act (NDPA) 2023 and applicable international privacy principles. It must be reviewed and approved by qualified legal counsel before formal publication.
        </div>

        {activeRoute === 'privacy' && <PrivacyPolicyView cfg={cfg} setRoute={setRoute} />}
        {activeRoute === 'terms' && <TermsOfServiceView cfg={cfg} setRoute={setRoute} />}
        {activeRoute === 'data-deletion' && <DataDeletionView cfg={cfg} setRoute={setRoute} />}
        {activeRoute === 'cookies' && <CookiePolicyView cfg={cfg} setRoute={setRoute} />}
        {activeRoute === 'acceptable-use' && <AcceptableUseView cfg={cfg} setRoute={setRoute} />}
        {activeRoute === 'contact' && <ContactEnquiriesView cfg={cfg} setRoute={setRoute} />}
      </main>

      <LegalFooter setRoute={setRoute} />
    </div>
  );
}

export function LegalFooter({ setRoute }: { setRoute: (r: any) => void }) {
  return (
    <footer className="border-t border-[#E5E7E4] bg-white dark:border-[#242A27] dark:bg-[#131715] py-12">
      <div className="mx-auto max-w-7xl px-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <p className="font-display text-base font-bold">KoraDesk</p>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-[#5F6662] dark:text-[#9BA39F]">
            WhatsApp-first AI Business Automation Platform. Businesses connect their own WhatsApp Business accounts to automate customer assistance with full human supervision. KoraDesk does not sell WhatsApp conversation data.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold mb-3">Platform</p>
          <ul className="space-y-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">
            <li>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  setRoute('marketing');
                }}
                className="hover:text-[#171918] dark:hover:text-[#F1F3F2]"
              >
                Product Overview
              </a>
            </li>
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
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold mb-3">Legal</p>
          <ul className="space-y-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">
            {LEGAL_NAV.map((item) => (
              <li key={item.route}>
                <a
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    setRoute(item.route);
                  }}
                  className="hover:text-[#171918] dark:hover:text-[#F1F3F2]"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mt-10 mb-3 font-display text-lg font-semibold tracking-tight text-[#171918] dark:text-[#F1F3F2]">
      {children}
    </h2>
  );
}

function PrivacyPolicyView({ cfg, setRoute }: { cfg: LegalConfig; setRoute: (r: any) => void }) {
  return (
    <article className="space-y-4 text-sm leading-relaxed text-[#363B38] dark:text-[#C5CBC8]">
      <header className="border-b border-[#E5E7E4] pb-6 dark:border-[#242A27]">
        <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">
          Last Updated: {cfg.lastUpdated} · Jurisdiction Baseline: {cfg.legalCountry}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#171918] dark:text-[#F1F3F2]">
          Privacy Policy
        </h1>
      </header>

      <SectionHeading>1. Introduction</SectionHeading>
      <p>
        KoraDesk is a multi-tenant WhatsApp-first AI Business Automation SaaS platform operated by{' '}
        <span className="font-medium text-[#171918] dark:text-[#F1F3F2]">{cfg.legalEntity}</span>{' '}
        ({cfg.businessAddress}). This Privacy Policy explains how we collect, process, store, and safeguard personal and organizational data when businesses, institutions, team members, and end-customers interact with KoraDesk at {cfg.websiteUrl}.
      </p>
      <p>
        For business customers subscribing to KoraDesk (&ldquo;Organizations&rdquo;), KoraDesk generally acts as a data processor / service provider for customer conversation data processed on their behalf, and as a data controller for account administration, security, and billing records.
      </p>

      <SectionHeading>2. Information We Collect</SectionHeading>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Account Information:</strong> Full name, email address, hashed password credentials, email verification status, and user role assignments.</li>
        <li><strong>Business & Organization Information:</strong> Organization name, industry, country, country calling code, timezone, currency, business email, business hours, and operational descriptions.</li>
        <li><strong>Names & Contact Details:</strong> Customer profiles, staff names, escalation emails, and CRM contact tags or notes entered by Organizations or captured during authorized workflows.</li>
        <li><strong>WhatsApp Phone Numbers:</strong> Business phone numbers linked through Meta Embedded Signup and customer WhatsApp phone numbers initiating or receiving conversations.</li>
        <li><strong>Customer Messages:</strong> Inbound and outbound WhatsApp text content, message timestamps, delivery statuses, and internal staff notes.</li>
        <li><strong>Voice Notes & Audio Data:</strong> Customer-submitted WhatsApp voice note metadata, transcripts, and audio files where voice-note processing is enabled.</li>
        <li><strong>Call-Related Metadata:</strong> Inbound/outbound WhatsApp call direction, regional calling eligibility, customer outbound call permission records, call status, and duration where a compatible voice provider is configured.</li>
        <li><strong>Uploaded Documents & Knowledge Base Information:</strong> FAQs, service descriptions, pricing sheets, policies, text files, PDFs, and permitted website excerpts uploaded by an Organization.</li>
        <li><strong>Conversation Histories:</strong> Thread histories, AI execution traces, tool approval logs, and human handoff records.</li>
        <li><strong>Usage & Analytics Information:</strong> Conversation counts, AI token consumption, booking and lead counts, and automation run logs scoped strictly per Organization.</li>
        <li><strong>Device & Technical Information:</strong> Request IP addresses (for rate limiting and abuse prevention), browser user-agent headers, and server error logs.</li>
        <li><strong>Payment & Subscription Information:</strong> Selected subscription tier, billing currency, invoice references, and payment verification status from configured payment gateways such as Paystack (KoraDesk does not store raw card numbers).</li>
      </ul>

      <SectionHeading>3. How Information Is Used</SectionHeading>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Account Management:</strong> Authenticating users, enforcing organization memberships, and maintaining role-based access control.</li>
        <li><strong>WhatsApp Communication:</strong> Delivering and receiving authorized WhatsApp Business messages via Meta Cloud API webhooks.</li>
        <li><strong>AI-Powered Customer Support:</strong> Retrieving relevant Organization knowledge base records and generating context-aware responses through configured AI providers.</li>
        <li><strong>Lead Generation, Bookings & Orders:</strong> Qualifying enquiries, checking real service availability, creating booking requests, and tracking order fulfilment statuses.</li>
        <li><strong>Business Automation:</strong> Executing rule-based triggers, staff assignments, and manager escalation alerts.</li>
        <li><strong>Security & Fraud Prevention:</strong> Verifying webhook signatures, rate-limiting public endpoints, detecting spam, and maintaining immutable audit logs.</li>
        <li><strong>Billing & Service Improvement:</strong> Metering usage against subscription limits, issuing verified invoices, diagnosing errors, and supporting Organization administrators.</li>
      </ul>

      <SectionHeading>4. AI Processing & Grounding Disclosures</SectionHeading>
      <p>
        When an Organization enables AI agents, customer prompts, relevant conversation context, and retrieved tenant Knowledge Base excerpts are transmitted server-side to configured AI model providers, initially <strong>Google Gemini</strong> via the official server-side SDK.
      </p>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Accuracy Limitations:</strong> AI-generated responses can contain errors, omissions, or outdated interpretations. Organizations must review outputs and maintain accurate Knowledge Base entries.</li>
        <li><strong>Configuration & Approval Controls:</strong> Organizations are solely responsible for configuring agent instructions, knowledge scopes, escalation rules, and four-tier tool permissions (including requiring human approval for sensitive actions).</li>
        <li><strong>Authorized Purposes & Training Disclosure:</strong> Information is processed solely for authorized workspace workflows. KoraDesk does not independently train proprietary foundation models on Organization data; however, third-party AI provider data retention and training terms depend on the Organization&apos;s and platform&apos;s active API billing tier and contractual terms with Google or other configured providers.</li>
      </ul>

      <SectionHeading>5. How KoraDesk Uses the WhatsApp Business Platform (Meta Compliance)</SectionHeading>
      <div className="rounded-xl border border-[#E5E7E4] bg-white p-5 space-y-2.5 dark:border-[#242A27] dark:bg-[#151917]">
        <p><strong>KoraDesk does not sell WhatsApp conversation data or customer contact lists.</strong></p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Businesses connect their own Meta WhatsApp Business Accounts using official Meta Embedded Signup and grant explicit messaging/management permissions.</li>
          <li>KoraDesk processes WhatsApp messages strictly to deliver authorized AI assistance, answer customer enquiries, and execute Organization-approved business workflows (such as leads, bookings, or order status lookups).</li>
          <li>Human staff can pause AI automation at any moment inside the three-column WhatsApp Inbox and take over conversations directly.</li>
          <li>Businesses can disconnect their WhatsApp Business integration at any time from <strong>Dashboard → Settings → Privacy & Data</strong> (or Integrations), and request complete data deletion via{' '}
            <a
              href="/data-deletion"
              onClick={(e) => {
                e.preventDefault();
                setRoute('data-deletion');
              }}
              className="text-[#15803D] underline dark:text-[#22C55E]"
            >
              /data-deletion
            </a>.
          </li>
        </ul>
      </div>

      <SectionHeading>6. Third-Party Service Providers</SectionHeading>
      <p>
        Depending on which credentials and integrations an Organization or platform operator activates, KoraDesk interfaces with:
      </p>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Meta Platforms, Inc. (WhatsApp Business Platform):</strong> Official messaging transport, Embedded Signup, and webhook delivery (active only when Meta credentials are configured and connected).</li>
        <li><strong>Google LLC (Google Gemini API):</strong> Server-side language model inference and tool orchestration.</li>
        <li><strong>Supabase:</strong> PostgreSQL database, Row Level Security, authentication, and document storage infrastructure (when Supabase environment credentials are configured).</li>
        <li><strong>Paystack & Payment Processors:</strong> Subscription billing and checkout verification (active only when payment gateway keys are configured).</li>
        <li><strong>Cloud Hosting, Redis/Queue & Voice Providers:</strong> Infrastructure hosting, background webhook job processing, and compatible SIP/WebRTC voice providers where explicitly configured.</li>
      </ul>

      <SectionHeading>7. Data Retention & Deletion</SectionHeading>
      <p>
        We retain account and Organization data for as long as an Organization workspace remains active, or as necessary to fulfil operational, billing, and legal obligations. Retention periods vary by record category (for example, financial invoices and security audit logs may be retained longer where required by tax or fraud-prevention laws). Users and Organization Owners may request deletion at any time following our{' '}
        <a
          href="/data-deletion"
          onClick={(e) => {
            e.preventDefault();
            setRoute('data-deletion');
          }}
          className="text-[#15803D] underline dark:text-[#22C55E]"
        >
          User Data Deletion Instructions
        </a>.
      </p>

      <SectionHeading>8. Data Security</SectionHeading>
      <p>
        KoraDesk implements technical and organizational safeguards including server-side authentication with salted `scrypt` password hashing, HMAC-signed session tokens, role-based access control (RBAC), organization-level tenant isolation (with PostgreSQL Row Level Security in our database schema), webhook signature verification, rate limiting, audit logging, and server-only secret handling. KoraDesk does not claim external security or compliance certifications (such as ISO 27001 or SOC 2) that have not been formally audited and obtained.
      </p>

      <SectionHeading>9. Your Privacy Rights (NDPA 2023 & International Frameworks)</SectionHeading>
      <p>
        Subject to applicable law—including the <strong>Nigeria Data Protection Act (NDPA) 2023</strong> and, where applicable, the <strong>EU/UK GDPR</strong>—individuals may have the right to request access to personal data, correction of inaccurate records, deletion (erasure), restriction of processing, objection to processing, data portability, and withdrawal of consent where processing relies on consent. End-customers interacting with an Organization via WhatsApp should direct requests to that Organization or contact KoraDesk at {cfg.privacyEmail} for assistance routing the request. KoraDesk does not claim to be officially &ldquo;NDPA-certified&rdquo; or &ldquo;GDPR-certified&rdquo;.
      </p>

      <SectionHeading>10. International Data Transfers</SectionHeading>
      <p>
        Because cloud infrastructure, Meta WhatsApp servers, and AI API endpoints may operate in multiple jurisdictions outside Nigeria or a user&apos;s country of residence, personal data may be transferred internationally. Where required, transfers rely on contractual data processing safeguards, encrypted TLS transport, and tenant-scoped access controls.
      </p>

      <SectionHeading>11. Children&apos;s Privacy</SectionHeading>
      <p>
        KoraDesk is a B2B and institutional software platform and is not designed for children under 18 (or the applicable age of digital majority) to register accounts independently. We do not knowingly collect registration data directly from children.
      </p>

      <SectionHeading>12. Privacy Contact</SectionHeading>
      <p>
        For privacy questions or rights requests, contact: <strong>{cfg.privacyEmail}</strong> or submit an enquiry via{' '}
        <a
          href="/contact"
          onClick={(e) => {
            e.preventDefault();
            setRoute('contact');
          }}
          className="text-[#15803D] underline dark:text-[#22C55E]"
        >
          /contact
        </a>.
      </p>
    </article>
  );
}

function TermsOfServiceView({ cfg, setRoute }: { cfg: LegalConfig; setRoute: (r: any) => void }) {
  return (
    <article className="space-y-4 text-sm leading-relaxed text-[#363B38] dark:text-[#C5CBC8]">
      <header className="border-b border-[#E5E7E4] pb-6 dark:border-[#242A27]">
        <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">
          Last Updated: {cfg.lastUpdated} · Governing Jurisdiction: {cfg.legalCountry}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#171918] dark:text-[#F1F3F2]">
          Terms of Service
        </h1>
      </header>

      <SectionHeading>1. Acceptance of Terms & Eligibility</SectionHeading>
      <p>
        These Terms of Service (&ldquo;Terms&rdquo;) form a binding agreement between {cfg.legalEntity} (&ldquo;KoraDesk&rdquo;) and the business entity or authorized individual (&ldquo;Customer&rdquo; or &ldquo;Organization&rdquo;) accessing KoraDesk at {cfg.websiteUrl}. By creating an account or connecting an Organization workspace, you confirm you are at least 18 years old and authorized to bind your Organization.
      </p>

      <SectionHeading>2. Account Registration, Organization Accounts & Security</SectionHeading>
      <p>
        You must provide accurate registration details and verify your email address. Organizations manage internal roles (Owner, Admin, Manager, Staff) and are responsible for all actions taken under their workspace credentials, prompt instructions, and API integrations. Notify {cfg.supportEmail} immediately upon suspecting unauthorized access.
      </p>

      <SectionHeading>3. Subscription Plans, Payments, Billing & Usage Limits</SectionHeading>
      <p>
        Subscriptions (Starter, Professional, Enterprise) are billed according to the active pricing schedule configured in the platform and verified through supported payment providers (such as Paystack). Workspaces are subject to plan conversation, AI token, and agent quotas. Meta WhatsApp conversation charges, if applicable under Meta&apos;s billing policies, remain separate from KoraDesk software fees.
      </p>

      <SectionHeading>4. WhatsApp Integration & Regional Voice Rules</SectionHeading>
      <p>
        To use WhatsApp automation, Organizations connect their own WhatsApp Business Account via Meta Embedded Signup and must comply with Meta&apos;s WhatsApp Business Terms, Commerce Policy, and regional calling restrictions (for example, business-initiated outbound calling restrictions on +234 Nigerian numbers and mandatory customer permission tracking on eligible international numbers).
      </p>

      <SectionHeading>5. AI Agent Configuration, Customer Communication & Business Responsibilities</SectionHeading>
      <p>
        <strong>Businesses remain solely responsible for their customer communications, opt-in consent collection, regulatory compliance, and the accuracy of their uploaded Knowledge Base, pricing, and service availability.</strong> Organizations must configure appropriate human approval gates for sensitive actions and monitor escalated threads.
      </p>

      <SectionHeading>6. Acceptable Use & Prohibited Activities</SectionHeading>
      <p>
        All use of KoraDesk is governed by our{' '}
        <a
          href="/acceptable-use"
          onClick={(e) => {
            e.preventDefault();
            setRoute('acceptable-use');
          }}
          className="text-[#15803D] underline dark:text-[#22C55E]"
        >
          Acceptable Use Policy
        </a>
        . Spam, fraud, impersonation, unauthorized scraping, harassment, and Meta policy violations are strictly prohibited.
      </p>

      <SectionHeading>7. Intellectual Property & User-Generated Content</SectionHeading>
      <p>
        KoraDesk retains all rights in the platform software, interface, and architecture. Organizations retain ownership of their business descriptions, uploaded knowledge documents, customer records, and conversation logs, granting KoraDesk a limited license to process that content solely to operate the service.
      </p>

      <SectionHeading>8. Third-Party Services, AI Limitations & Service Availability</SectionHeading>
      <p>
        KoraDesk relies on third-party infrastructure (including Meta, Google Gemini, Supabase, and payment providers). <strong>KoraDesk does not guarantee increased sales, lead conversions, uninterrupted 100% uptime, or error-free AI outputs.</strong> AI responses are probabilistic and require Organization oversight.
      </p>

      <SectionHeading>9. Suspension, Termination & Data Retention After Termination</SectionHeading>
      <p>
        We may suspend or terminate access for material breach, unpaid invoices, or security/Meta policy abuse. Upon termination, Organizations may export their workspace data or request deletion via{' '}
        <a
          href="/data-deletion"
          onClick={(e) => {
            e.preventDefault();
            setRoute('data-deletion');
          }}
          className="text-[#15803D] underline dark:text-[#22C55E]"
        >
          /data-deletion
        </a>
        , subject to mandatory legal or financial record retention.
      </p>

      <SectionHeading>10. Limitation of Liability & Indemnification</SectionHeading>
      <p>
        To the maximum extent permitted by applicable law, KoraDesk shall not be liable for indirect, incidental, consequential, or lost-profit damages arising from AI outputs, third-party outages, or WhatsApp account restrictions imposed by Meta. Organizations agree to indemnify KoraDesk against third-party claims resulting from unlawful customer messaging, missing opt-in consents, or inaccurate business claims.
      </p>

      <SectionHeading>11. Dispute Resolution, Governing Law & Changes</SectionHeading>
      <p>
        These Terms are governed by the laws of <strong>{cfg.legalCountry}</strong>, with disputes subject to good-faith negotiation before formal proceedings in competent courts of that jurisdiction. We may update these Terms with reasonable notice by updating the &ldquo;Last Updated&rdquo; date. Questions may be sent to {cfg.supportEmail}.
      </p>
    </article>
  );
}

function DataDeletionView({ cfg, setRoute }: { cfg: LegalConfig; setRoute: (r: any) => void }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [orgName, setOrgName] = useState('');
  const [description, setDescription] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  // Lookup state (also reads ?code= from URL if redirected from Meta callback)
  const initialCode =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('code') || '' : '';
  const [lookupCode, setLookupCode] = useState(initialCode);
  const [lookupResult, setLookupResult] = useState<{
    referenceCode: string;
    status: string;
    source: string;
    createdAt: string;
  } | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  useEffect(() => {
    if (initialCode) {
      handleLookup(initialCode);
    }
  }, []);

  const handleLookup = async (codeToCheck: string) => {
    const clean = codeToCheck.trim().toUpperCase();
    if (!clean) return;
    setLookupError(null);
    try {
      const res = await apiFetch<{ referenceCode: string; status: string; source: string; createdAt: string }>(
        `/api/public/data-deletion/${encodeURIComponent(clean)}`
      );
      setLookupResult(res);
    } catch (err) {
      setLookupResult(null);
      setLookupError(err instanceof Error ? err.message : 'Reference not found.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ referenceCode: string; slaDays: number }>('/api/public/data-deletion', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email,
          organizationName: orgName,
          description,
          confirmed,
          website: honeypot,
        }),
      });
      setSubmittedRef(res.referenceCode);
      setLookupCode(res.referenceCode);
      handleLookup(res.referenceCode);
      setFullName('');
      setEmail('');
      setOrgName('');
      setDescription('');
      setConfirmed(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit deletion request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 text-sm leading-relaxed text-[#363B38] dark:text-[#C5CBC8]">
      <header className="border-b border-[#E5E7E4] pb-6 dark:border-[#242A27]">
        <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">Last Updated: {cfg.lastUpdated}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#171918] dark:text-[#F1F3F2]">
          User Data Deletion Instructions
        </h1>
        <p className="mt-2 text-sm text-[#5F6662] dark:text-[#9BA39F]">
          How to delete your KoraDesk account data and records associated with your Meta / WhatsApp Business integration.
        </p>
      </header>

      {/* Self-service 8 steps */}
      <section className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
        <h2 className="font-display text-lg font-semibold text-[#171918] dark:text-[#F1F3F2] mb-4">
          Self-Service Deletion from the KoraDesk Dashboard
        </h2>
        <ol className="list-decimal pl-5 space-y-2">
          <li>Log into the KoraDesk dashboard.</li>
          <li>Open <strong>Settings</strong> from the left navigation sidebar.</li>
          <li>Navigate to the <strong>Privacy &amp; Data</strong> tab.</li>
          <li>Select <strong>Request Data Deletion</strong> (and optionally <strong>Disconnect WhatsApp</strong> first).</li>
          <li>Review the summary of workspace data that will be deleted or retained.</li>
          <li>Confirm the deletion request inside the confirmation dialog.</li>
          <li>Receive a unique deletion request reference number (e.g. <span className="font-mono">DEL-ORG-XXXXXX</span>).</li>
          <li>Receive status updates by email and track progress using your reference number below.</li>
        </ol>
      </section>

      {/* Scope, Verification & Retention */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]">
          <h3 className="font-display text-sm font-semibold text-[#171918] dark:text-[#F1F3F2]">What Data Is Deleted</h3>
          <p className="mt-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">
            Organization profiles, AI agent configurations, Knowledge Base documents, WhatsApp conversation histories, customer CRM entries, leads, bookings, order records, and Meta connection metadata.
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]">
          <h3 className="font-display text-sm font-semibold text-[#171918] dark:text-[#F1F3F2]">Legal & Financial Exceptions</h3>
          <p className="mt-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">
            Tax invoices, verified payment receipts, and minimal security/privacy audit entries proving deletion compliance may be retained where legally required.
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]">
          <h3 className="font-display text-sm font-semibold text-[#171918] dark:text-[#F1F3F2]">Identity Verification & Timeframe</h3>
          <p className="mt-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">
            Requests submitted outside an authenticated session require email verification with the registered account or Organization Owner. Verified requests are targeted for completion within <strong>{cfg.deletionSlaDays} days</strong> (subject to legal review), followed by written confirmation.
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]">
          <h3 className="font-display text-sm font-semibold text-[#171918] dark:text-[#F1F3F2]">Meta Data Deletion Callback</h3>
          <p className="mt-2 text-xs text-[#5F6662] dark:text-[#9BA39F]">
            Endpoint: <span className="font-mono">/api/webhooks/meta-data-deletion</span> · Status:{' '}
            <strong>{cfg.metaDeletionCallbackConfigured ? 'META_APP_SECRET Present (Ready for Meta Review Testing)' : 'Awaiting META_APP_SECRET'}</strong>. Never transmit secrets or tokens in public forms.
          </p>
        </div>
      </section>

      {/* Reference Status Lookup */}
      <section className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
        <h2 className="font-display text-base font-semibold text-[#171918] dark:text-[#F1F3F2] mb-3">
          Check Deletion Request Status
        </h2>
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-[#D4D8D5] px-3 py-2 flex-1 min-w-[220px] dark:border-[#2A312E]">
            <Search className="h-4 w-4 text-[#5F6662]" />
            <input
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="Enter reference code (e.g. DEL-PUB-A1B2C3)"
              className="w-full bg-transparent text-xs font-mono outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => handleLookup(lookupCode)}
            className="rounded-lg border border-[#D4D8D5] px-4 py-2 text-xs font-medium hover:bg-[#F3F4F2] dark:border-[#2A312E] dark:hover:bg-[#1C221F]"
          >
            Check Status
          </button>
        </div>
        {lookupResult && (
          <div className="mt-3 rounded-lg bg-[#FAFAF8] p-3 text-xs dark:bg-[#0D100F]">
            Reference <strong className="font-mono">{lookupResult.referenceCode}</strong> · Status:{' '}
            <strong className="capitalize text-[#15803D] dark:text-[#22C55E]">{lookupResult.status.replace('_', ' ')}</strong> · Submitted{' '}
            {new Date(lookupResult.createdAt).toLocaleString()}
          </div>
        )}
        {lookupError && <p className="mt-2 text-xs text-red-600">{lookupError}</p>}
      </section>

      {/* Alternative Public Deletion Form */}
      <section className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
        <h2 className="font-display text-lg font-semibold text-[#171918] dark:text-[#F1F3F2]">
          Alternative Method (Cannot Access Account)
        </h2>
        <p className="mt-1 text-xs text-[#5F6662] dark:text-[#9BA39F] mb-5">
          If you cannot log into your KoraDesk dashboard, submit this form or email <strong>{cfg.privacyEmail}</strong>. Never include passwords, access tokens, or API keys.
        </p>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}
        {submittedRef && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Deletion request logged. Reference number: <strong className="font-mono">{submittedRef}</strong>.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Anti-spam honeypot */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            aria-hidden="true"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Registered Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Organization Name</label>
            <input
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description of Deletion Request</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Specify the workspace or WhatsApp number data to delete. Do NOT paste passwords or API tokens."
              className="w-full rounded-lg border border-[#D4D8D5] bg-transparent p-3 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
            />
          </div>
          <label className="flex items-start gap-2.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              required
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#15803D]"
            />
            <span>
              I confirm that I am authorized to request deletion of this data and understand that verified deletions are irreversible once completed.
            </span>
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#15803D] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#166534] disabled:opacity-60"
          >
            {submitting ? 'Submitting Request...' : 'Submit Data Deletion Request'}
          </button>
        </form>
      </section>

      <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">
        Need help? Visit{' '}
        <a
          href="/contact"
          onClick={(e) => {
            e.preventDefault();
            setRoute('contact');
          }}
          className="text-[#15803D] underline dark:text-[#22C55E]"
        >
          Contact &amp; Privacy Enquiries
        </a>.
      </p>
    </div>
  );
}

function CookiePolicyView({ cfg, setRoute }: { cfg: LegalConfig; setRoute: (r: any) => void }) {
  const [preferencesConsent, setPreferencesConsent] = useState(true);
  const [analyticsConsent, setAnalyticsConsent] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const savePreferences = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <article className="space-y-4 text-sm leading-relaxed text-[#363B38] dark:text-[#C5CBC8]">
      <header className="border-b border-[#E5E7E4] pb-6 dark:border-[#242A27]">
        <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">Last Updated: {cfg.lastUpdated}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#171918] dark:text-[#F1F3F2]">
          Cookie Policy
        </h1>
      </header>

      <SectionHeading>1. Essential Cookies & Session Mechanisms</SectionHeading>
      <p>
        KoraDesk uses strictly necessary technical mechanisms to keep the application secure and functional (such as rate-limiting, CSRF/origin verification, and essential navigation state).
      </p>

      <SectionHeading>2. Authentication & Session Handling</SectionHeading>
      <p>
        In the current web application architecture, authenticated session Bearer tokens are held in browser memory during your active visit rather than stored in persistent tracking cookies or local storage. If cookie-based session persistence is enabled in future deployments, strictly necessary `HttpOnly; Secure; SameSite` cookies will be used solely for authentication.
      </p>

      <SectionHeading>3. Preference Controls</SectionHeading>
      <p>
        Interface preferences such as light/dark theme selection are applied in memory during your session or via functional browser settings when permitted.
      </p>

      <SectionHeading>4. Analytics & Third-Party Cookies</SectionHeading>
      <p>
        <strong>Analytics Status:</strong> KoraDesk does <strong>not</strong> currently install third-party advertising cookies or external behavioral analytics cookies. When Meta Embedded Signup or external payment checkout pages (such as Paystack) are opened by a user, those third-party providers operate under their own cookie policies.
      </p>

      <SectionHeading>5. Manage Cookie Preferences</SectionHeading>
      <div className="rounded-xl border border-[#E5E7E4] bg-white p-6 space-y-4 dark:border-[#242A27] dark:bg-[#151917]">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E5E7E4] dark:border-[#242A27]">
          <div>
            <p className="font-medium text-[#171918] dark:text-[#F1F3F2]">Strictly Necessary & Security</p>
            <p className="text-xs text-[#5F6662]">Required for form validation, security headers, and session integrity.</p>
          </div>
          <span className="text-xs font-medium text-[#15803D] dark:text-[#22C55E]">Always Active</span>
        </div>

        <label className="flex items-center justify-between gap-4 pb-3 border-b border-[#E5E7E4] dark:border-[#242A27] cursor-pointer">
          <div>
            <p className="font-medium text-[#171918] dark:text-[#F1F3F2]">Interface Preferences</p>
            <p className="text-xs text-[#5F6662]">Remembers theme and dashboard layout state.</p>
          </div>
          <input
            type="checkbox"
            checked={preferencesConsent}
            onChange={(e) => setPreferencesConsent(e.target.checked)}
            className="h-4 w-4 accent-[#15803D]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <p className="font-medium text-[#171918] dark:text-[#F1F3F2]">Optional Analytics (Currently Inactive)</p>
            <p className="text-xs text-[#5F6662]">No external analytics service is active on KoraDesk at this time.</p>
          </div>
          <input
            type="checkbox"
            disabled={!cfg.activeAnalyticsCookies}
            checked={analyticsConsent}
            onChange={(e) => setAnalyticsConsent(e.target.checked)}
            className="h-4 w-4 accent-[#15803D] disabled:opacity-40"
          />
        </label>

        <div className="flex items-center gap-4 pt-2">
          <button
            type="button"
            onClick={savePreferences}
            className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-medium text-white hover:bg-[#166534]"
          >
            Save Cookie Preferences
          </button>
          {savedNotice && <span className="text-xs text-[#15803D]">Preferences updated for this browser session.</span>}
        </div>
      </div>

      <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">
        You can also clear or block cookies through your browser settings. Questions? See{' '}
        <a
          href="/contact"
          onClick={(e) => {
            e.preventDefault();
            setRoute('contact');
          }}
          className="text-[#15803D] underline dark:text-[#22C55E]"
        >
          /contact
        </a>.
      </p>
    </article>
  );
}

function AcceptableUseView({ cfg, setRoute }: { cfg: LegalConfig; setRoute: (r: any) => void }) {
  return (
    <article className="space-y-4 text-sm leading-relaxed text-[#363B38] dark:text-[#C5CBC8]">
      <header className="border-b border-[#E5E7E4] pb-6 dark:border-[#242A27]">
        <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">Last Updated: {cfg.lastUpdated}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#171918] dark:text-[#F1F3F2]">
          Acceptable Use Policy
        </h1>
      </header>

      <SectionHeading>1. Purpose & Responsibility</SectionHeading>
      <p>
        Organizations using KoraDesk must obtain valid customer opt-in consent before messaging or calling customers, honor opt-out requests immediately, and comply strictly with Meta&apos;s WhatsApp Business Messaging Policy, Commerce Policy, and applicable data protection laws.
      </p>

      <SectionHeading>2. Prohibited Activities</SectionHeading>
      <ul className="list-disc pl-5 space-y-1.5">
        <li><strong>Spam & Unsolicited Bulk Messaging:</strong> Sending unsolicited promotional broadcasts, chain messages, or messages to purchased contact lists.</li>
        <li><strong>Fraud & Deceptive Conduct:</strong> Phishing, payment scams, fake order confirmations, or deceptive commercial claims.</li>
        <li><strong>Impersonation:</strong> Misrepresenting identity, brand affiliation, government status, or human identity where automated AI disclosure is required.</li>
        <li><strong>Unauthorized Access:</strong> Attempting to probe, bypass tenant isolation, scrape other workspaces, or compromise webhook signatures.</li>
        <li><strong>Harassment & Abuse:</strong> Sending threatening, discriminatory, defamatory, or abusive messages or voice calls.</li>
        <li><strong>Illegal Activities:</strong> Promoting regulated contraband, unauthorized financial schemes, or unlawful goods prohibited by law or Meta Commerce rules.</li>
        <li><strong>Misuse of Customer Information:</strong> Selling, exporting for unauthorized resale, or exposing customer PII outside authorized business workflows.</li>
        <li><strong>Unauthorized Automated Messaging & Calling:</strong> Bypassing regional Meta calling rules (such as +234 outbound restrictions) or placing outbound WhatsApp calls without explicit customer permission.</li>
        <li><strong>Violations of WhatsApp & Meta Policies:</strong> Any usage likely to trigger Meta account suspension, template abuse, or messaging tier violations.</li>
        <li><strong>Misleading AI Interactions:</strong> Configuring AI agents to fabricate policies, impersonate licensed medical/legal advice without disclaimer, or invent unverified prices.</li>
        <li><strong>Unauthorized Financial or Sensitive Operations:</strong> Attempting to execute payments, refunds, or destructive account modifications without verified payment integration and human approval controls.</li>
      </ul>

      <SectionHeading>3. Reporting Violations</SectionHeading>
      <p>
        Suspected violations may be reported to <strong>{cfg.supportEmail}</strong> or through{' '}
        <a
          href="/contact"
          onClick={(e) => {
            e.preventDefault();
            setRoute('contact');
          }}
          className="text-[#15803D] underline dark:text-[#22C55E]"
        >
          /contact
        </a>.
      </p>
    </article>
  );
}

function ContactEnquiriesView({ cfg, setRoute }: { cfg: LegalConfig; setRoute: (r: any) => void }) {
  const [category, setCategory] = useState<'general_support' | 'technical_support' | 'privacy' | 'data_deletion' | 'business'>('privacy');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [orgName, setOrgName] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [spamAnswer, setSpamAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refCode, setRefCode] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (spamAnswer.trim() !== '7') {
      setError('Please answer the anti-spam verification question (3 + 4 = 7).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ referenceCode: string }>('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({
          category,
          fullName,
          email,
          organizationName: orgName,
          subject,
          message,
          website: honeypot,
        }),
      });
      setRefCode(res.referenceCode);
      setFullName('');
      setEmail('');
      setOrgName('');
      setSubject('');
      setMessage('');
      setSpamAnswer('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 text-sm leading-relaxed text-[#363B38] dark:text-[#C5CBC8]">
      <header className="border-b border-[#E5E7E4] pb-6 dark:border-[#242A27]">
        <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">Last Updated: {cfg.lastUpdated}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#171918] dark:text-[#F1F3F2]">
          Contact &amp; Privacy Enquiries
        </h1>
        <p className="mt-2 text-sm text-[#5F6662] dark:text-[#9BA39F]">
          Reach our support, technical operations, or data protection teams.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: 'General & Technical Support', value: cfg.supportEmail },
          { label: 'Privacy & Data Deletion Enquiries', value: cfg.privacyEmail },
          { label: 'Operating Entity & Address', value: `${cfg.legalEntity} · ${cfg.businessAddress}` },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-[#E5E7E4] bg-white p-5 dark:border-[#242A27] dark:bg-[#151917]">
            <p className="text-xs font-medium text-[#5F6662] dark:text-[#9BA39F]">{card.label}</p>
            <p className="mt-2 text-xs font-mono break-all text-[#171918] dark:text-[#F1F3F2]">{card.value}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-[#E5E7E4] bg-white p-6 dark:border-[#242A27] dark:bg-[#151917]">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="h-4 w-4 text-[#15803D]" />
          <h2 className="font-display text-lg font-semibold text-[#171918] dark:text-[#F1F3F2]">
            Submit an Enquiry
          </h2>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}
        {refCode && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
            Enquiry received. Your reference number is <strong className="font-mono">{refCode}</strong>.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            aria-hidden="true"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1">Enquiry Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full rounded-lg border border-[#D4D8D5] bg-white px-3 py-2 text-sm dark:border-[#2A312E] dark:bg-[#0D100F]"
              >
                <option value="general_support">General Support</option>
                <option value="technical_support">Technical Support</option>
                <option value="privacy">Privacy Enquiries</option>
                <option value="data_deletion">Data Deletion Enquiries</option>
                <option value="business">Business Enquiries</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Organization Name (Optional)</label>
              <input
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Subject</label>
            <input
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Message</label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-lg border border-[#D4D8D5] bg-transparent p-3 text-sm dark:border-[#2A312E]"
            />
          </div>

          <div className="max-w-xs">
            <label className="block text-xs font-medium mb-1">Anti-Spam Verification: What is 3 + 4?</label>
            <input
              required
              value={spamAnswer}
              onChange={(e) => setSpamAnswer(e.target.value)}
              placeholder="Enter number"
              className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3 py-2 text-sm dark:border-[#2A312E]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#15803D] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#166534] disabled:opacity-60"
          >
            {submitting ? 'Sending...' : 'Submit Enquiry'}
          </button>
        </form>
      </section>

      <p className="text-xs text-[#5F6662] dark:text-[#9BA39F]">
        For self-service data removal, visit{' '}
        <a
          href="/data-deletion"
          onClick={(e) => {
            e.preventDefault();
            setRoute('data-deletion');
          }}
          className="text-[#15803D] underline dark:text-[#22C55E]"
        >
          /data-deletion
        </a>.
      </p>
    </div>
  );
}
