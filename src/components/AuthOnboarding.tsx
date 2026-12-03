import React, { useState } from 'react';
import { ArrowLeft, Building2, CheckCircle2, MailCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';

const INDUSTRIES = [
  'Retail & E-Commerce',
  'Healthcare',
  'Hospitality',
  'Education',
  'Real Estate',
  'Professional Services',
  'Logistics',
  'Corporate Organization',
];

const COUNTRIES = [
  { name: 'Nigeria', code: '+234', tz: 'Africa/Lagos', currency: 'NGN' },
  { name: 'United Kingdom', code: '+44', tz: 'Europe/London', currency: 'GBP' },
  { name: 'United States', code: '+1', tz: 'America/New_York', currency: 'USD' },
  { name: 'Kenya', code: '+254', tz: 'Africa/Nairobi', currency: 'KES' },
  { name: 'South Africa', code: '+27', tz: 'Africa/Johannesburg', currency: 'ZAR' },
  { name: 'Ghana', code: '+233', tz: 'Africa/Accra', currency: 'GHS' },
  { name: 'Canada', code: '+1', tz: 'America/Toronto', currency: 'CAD' },
];

export function AuthOnboarding() {
  const { route, setRoute, login, demoLogin, register, verifyEmail, createOrganization, user } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Onboarding state
  const [orgName, setOrgName] = useState('');
  const [industry, setIndustry] = useState('Retail & E-Commerce');
  const [country, setCountry] = useState('Nigeria');
  const [callingCode, setCallingCode] = useState('+234');
  const [timezone, setTimezone] = useState('Africa/Lagos');
  const [currency, setCurrency] = useState('NGN');
  const [businessEmail, setBusinessEmail] = useState('');
  const [description, setDescription] = useState('');
  const [sizeBand, setSizeBand] = useState('11-50 employees');
  const [primaryObjective, setPrimaryObjective] = useState('Automate customer enquiries & lead qualification');

  const handleCountryChange = (selectedCountry: string) => {
    setCountry(selectedCountry);
    const match = COUNTRIES.find((c) => c.name === selectedCountry);
    if (match) {
      setCallingCode(match.code);
      setTimezone(match.tz);
      setCurrency(match.currency);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(fullName, email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Account creation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, newPassword }),
      });
      setNotice(res.message);
      setRoute('login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await createOrganization({
        name: orgName,
        industry,
        country,
        countryCallingCode: callingCode,
        timezone,
        currency,
        businessEmail: businessEmail || user?.email || '',
        description,
        sizeBand,
        primaryObjective,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create organization workspace.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#171918] dark:bg-[#0D100F] dark:text-[#F1F3F2] flex flex-col">
      <div className="px-6 py-5 border-b border-[#E5E7E4] dark:border-[#242A27] flex items-center justify-between">
        <button
          type="button"
          onClick={() => setRoute('marketing')}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#5F6662] hover:text-[#171918] dark:text-[#9BA39F] dark:hover:text-[#F1F3F2]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to KoraDesk
        </button>
        <span className="font-display text-base font-bold">KoraDesk</span>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        {route === 'onboarding' ? (
          <div className="w-full max-w-2xl rounded-xl border border-[#E5E7E4] bg-white p-8 dark:border-[#242A27] dark:bg-[#151917]">
            <div className="flex items-center gap-3 mb-2">
              <Building2 className="h-5 w-5 text-[#15803D] dark:text-[#22C55E]" />
              <h1 className="font-display text-2xl font-semibold">Organization Onboarding</h1>
            </div>
            <p className="text-sm text-[#5F6662] dark:text-[#9BA39F] mb-6">
              Set up your isolated workspace. After creation, you will proceed directly to WhatsApp Business connection setup.
            </p>

            {error && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleOnboarding} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1.5">Organization Name</label>
                <input
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Crestline Logistics Ltd"
                  className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5">Industry</label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full rounded-lg border border-[#D4D8D5] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E] dark:bg-[#151917]"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind} value={ind}>{ind}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5">Organization Size</label>
                <select
                  value={sizeBand}
                  onChange={(e) => setSizeBand(e.target.value)}
                  className="w-full rounded-lg border border-[#D4D8D5] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E] dark:bg-[#151917]"
                >
                  <option>1-10 employees</option>
                  <option>11-50 employees</option>
                  <option>51-200 employees</option>
                  <option>201+ employees</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5">Country</label>
                <select
                  value={country}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="w-full rounded-lg border border-[#D4D8D5] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E] dark:bg-[#151917]"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5">Calling Code</label>
                  <input
                    required
                    value={callingCode}
                    onChange={(e) => setCallingCode(e.target.value)}
                    className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm font-mono outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Timezone</label>
                  <input
                    required
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5">Business Email</label>
                <input
                  type="email"
                  required
                  value={businessEmail}
                  onChange={(e) => setBusinessEmail(e.target.value)}
                  placeholder={user?.email || 'operations@company.com'}
                  className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5">Primary Business Objective</label>
                <input
                  required
                  value={primaryObjective}
                  onChange={(e) => setPrimaryObjective(e.target.value)}
                  className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1.5">Business Description</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your products, services, and typical customer enquiries..."
                  className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                />
              </div>

              <div className="sm:col-span-2 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-[#15803D] px-5 py-3 text-sm font-medium text-white hover:bg-[#166534] transition-colors disabled:opacity-60"
                >
                  {loading ? 'Creating Workspace...' : 'Create Workspace & Continue to WhatsApp Setup'}
                </button>
              </div>
            </form>
          </div>
        ) : route === 'verify-email' ? (
          <div className="w-full max-w-md rounded-xl border border-[#E5E7E4] bg-white p-8 dark:border-[#242A27] dark:bg-[#151917]">
            <MailCheck className="h-6 w-6 text-[#15803D] dark:text-[#22C55E] mb-4" />
            <h1 className="font-display text-xl font-semibold">Verify your email address</h1>
            <p className="mt-2 text-sm text-[#5F6662] dark:text-[#9BA39F]">
              Confirm <span className="font-medium text-[#171918] dark:text-[#F1F3F2]">{user?.email}</span> to activate workspace creation and multi-tenant access control.
            </p>
            <button
              type="button"
              onClick={verifyEmail}
              className="mt-6 w-full rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#166534] transition-colors"
            >
              Confirm Email & Continue
            </button>
          </div>
        ) : (
          <div className="w-full max-w-md rounded-xl border border-[#E5E7E4] bg-white p-8 dark:border-[#242A27] dark:bg-[#151917]">
            <h1 className="font-display text-2xl font-semibold">
              {route === 'login'
                ? 'Sign in to KoraDesk'
                : route === 'signup'
                  ? 'Create your KoraDesk account'
                  : route === 'forgot-password'
                    ? 'Reset password'
                    : 'Choose a new password'}
            </h1>
            <p className="mt-1.5 text-sm text-[#5F6662] dark:text-[#9BA39F]">
              {route === 'login'
                ? 'Access your organization AI workforce and WhatsApp operations.'
                : route === 'signup'
                  ? 'Launch your multi-tenant WhatsApp AI workspace.'
                  : 'Recover access to your KoraDesk account.'}
            </p>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                {error}
              </div>
            )}
            {notice && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                {notice}
              </div>
            )}

            {route === 'login' && (
              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">Email address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium">Password</label>
                    <button
                      type="button"
                      onClick={() => setRoute('forgot-password')}
                      className="text-xs text-[#15803D] hover:underline dark:text-[#22C55E]"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#166534] transition-colors disabled:opacity-60"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
            )}

            {route === 'signup' && (
              <form onSubmit={handleSignup} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">Full Name</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Amara Okafor"
                    className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Work Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Password (8+ characters)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#166534] transition-colors disabled:opacity-60"
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>
            )}

            {route === 'forgot-password' && (
              <form onSubmit={handleForgot} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">Account Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#166534]"
                >
                  Send Reset Link
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('reset-password')}
                  className="w-full text-xs text-[#5F6662] hover:underline dark:text-[#9BA39F]"
                >
                  Already have a reset token? Set new password
                </button>
              </form>
            )}

            {route === 'reset-password' && (
              <form onSubmit={handleReset} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#D4D8D5] bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-[#15803D] dark:border-[#2A312E]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#166534]"
                >
                  Update Password
                </button>
              </form>
            )}

            {(route === 'login' || route === 'signup') && (
              <>
                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#E5E7E4] dark:bg-[#242A27]" />
                  <span className="text-xs text-[#5F6662] dark:text-[#9BA39F]">or</span>
                  <div className="h-px flex-1 bg-[#E5E7E4] dark:bg-[#242A27]" />
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={demoLogin}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#D4D8D5] bg-[#FAFAF8] px-4 py-2.5 text-sm font-medium text-[#171918] hover:bg-[#F1F2EF] dark:border-[#2A312E] dark:bg-[#0D100F] dark:text-[#F1F3F2] dark:hover:bg-[#1A201D] transition-colors"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-[#22C55E]" />
                    Explore Demo Workspaces (Lagos +234 & London +44)
                  </button>
                  <p className="text-[11px] text-center text-[#5F6662] dark:text-[#9BA39F]">
                    Google Auth via Supabase activates automatically when Supabase OAuth credentials are configured.
                  </p>
                </div>

                <p className="mt-6 text-center text-xs text-[#5F6662] dark:text-[#9BA39F]">
                  {route === 'login' ? (
                    <>
                      Need a workspace?{' '}
                      <button type="button" onClick={() => setRoute('signup')} className="font-medium text-[#15803D] hover:underline dark:text-[#22C55E]">
                        Sign up
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button type="button" onClick={() => setRoute('login')} className="font-medium text-[#15803D] hover:underline dark:text-[#22C55E]">
                        Sign in
                      </button>
                    </>
                  )}
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
