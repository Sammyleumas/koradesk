import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, setActiveOrgId, setAuthToken } from '../lib/api';
import type { Organization, ThemeMode, UserProfile } from '../types/saas';

export type LegalRoute =
  | 'privacy'
  | 'terms'
  | 'data-deletion'
  | 'cookies'
  | 'contact'
  | 'acceptable-use';

export type AppRoute =
  | 'marketing'
  | LegalRoute
  | 'login'
  | 'signup'
  | 'forgot-password'
  | 'reset-password'
  | 'verify-email'
  | 'onboarding'
  | 'dashboard';

export type DashboardSection =
  | 'overview'
  | 'workforce'
  | 'inbox'
  | 'voice'
  | 'customers'
  | 'leads'
  | 'bookings'
  | 'orders'
  | 'knowledge'
  | 'automations'
  | 'analytics'
  | 'team'
  | 'integrations'
  | 'billing'
  | 'settings';

const PATH_TO_ROUTE: Record<string, AppRoute> = {
  '/': 'marketing',
  '/privacy': 'privacy',
  '/terms': 'terms',
  '/data-deletion': 'data-deletion',
  '/cookies': 'cookies',
  '/contact': 'contact',
  '/acceptable-use': 'acceptable-use',
  '/login': 'login',
  '/signup': 'signup',
};

const ROUTE_TO_PATH: Partial<Record<AppRoute, string>> = {
  marketing: '/',
  privacy: '/privacy',
  terms: '/terms',
  'data-deletion': '/data-deletion',
  cookies: '/cookies',
  contact: '/contact',
  'acceptable-use': '/acceptable-use',
  login: '/login',
  signup: '/signup',
};

const ROUTE_TITLES: Partial<Record<AppRoute, string>> = {
  marketing: 'KoraDesk — WhatsApp AI Business Automation',
  privacy: 'Privacy Policy — KoraDesk',
  terms: 'Terms of Service — KoraDesk',
  'data-deletion': 'User Data Deletion Instructions — KoraDesk',
  cookies: 'Cookie Policy — KoraDesk',
  contact: 'Contact & Privacy Enquiries — KoraDesk',
  'acceptable-use': 'Acceptable Use Policy — KoraDesk',
  login: 'Sign In — KoraDesk',
  signup: 'Create Account — KoraDesk',
  dashboard: 'Dashboard — KoraDesk',
};

function resolveInitialRoute(): AppRoute {
  if (typeof window === 'undefined') return 'marketing';
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_ROUTE[cleanPath] || 'marketing';
}

interface AppContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  section: DashboardSection;
  setSection: (section: DashboardSection) => void;
  user: UserProfile | null;
  organizations: Organization[];
  activeOrg: Organization | null;
  selectOrganization: (orgId: string) => void;
  login: (email: string, password: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  verifyEmail: () => Promise<void>;
  createOrganization: (payload: {
    name: string;
    industry: string;
    country: string;
    countryCallingCode: string;
    timezone: string;
    currency?: string;
    businessEmail: string;
    description: string;
    sizeBand: string;
    primaryObjective: string;
  }) => Promise<Organization>;
  refreshOrganizations: () => Promise<void>;
  logout: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [route, setRouteState] = useState<AppRoute>(resolveInitialRoute);
  const [section, setSection] = useState<DashboardSection>('overview');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrgIdState, setActiveOrgIdState] = useState<string | null>(null);

  const setRoute = (nextRoute: AppRoute) => {
    setRouteState(nextRoute);
    if (typeof window !== 'undefined') {
      const targetPath = ROUTE_TO_PATH[nextRoute];
      if (targetPath && window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      if (ROUTE_TITLES[nextRoute]) {
        document.title = ROUTE_TITLES[nextRoute]!;
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (ROUTE_TITLES[route]) {
      document.title = ROUTE_TITLES[route]!;
    }
    const onPopState = () => {
      const next = resolveInitialRoute();
      setRouteState(next);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const selectOrganization = (orgId: string) => {
    setActiveOrgIdState(orgId);
    setActiveOrgId(orgId);
  };

  const applyAuthSession = (res: { user: UserProfile; token: string; organizations: Organization[] }) => {
    setAuthToken(res.token);
    setUser(res.user);
    setOrganizations(res.organizations);
    if (res.organizations.length > 0) {
      selectOrganization(res.organizations[0].id);
      setRoute('dashboard');
      setSection('overview');
    } else {
      selectOrganization('');
      setRoute(res.user.emailVerified ? 'onboarding' : 'verify-email');
    }
  };

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ user: UserProfile; token: string; organizations: Organization[] }>(
      '/api/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) }
    );
    applyAuthSession(res);
  };

  const demoLogin = async () => {
    const res = await apiFetch<{ user: UserProfile; token: string; organizations: Organization[] }>(
      '/api/auth/demo-login',
      { method: 'POST' }
    );
    applyAuthSession(res);
  };

  const register = async (fullName: string, email: string, password: string) => {
    const res = await apiFetch<{ user: UserProfile; token: string; organizations: Organization[] }>(
      '/api/auth/register',
      { method: 'POST', body: JSON.stringify({ fullName, email, password }) }
    );
    setAuthToken(res.token);
    setUser(res.user);
    setOrganizations([]);
    setRoute('verify-email');
  };

  const verifyEmail = async () => {
    const res = await apiFetch<{ user: UserProfile }>('/api/auth/verify-email', { method: 'POST' });
    setUser(res.user);
    setRoute(organizations.length > 0 ? 'dashboard' : 'onboarding');
  };

  const createOrganization: AppContextValue['createOrganization'] = async (payload) => {
    const res = await apiFetch<{ organization: Organization }>('/api/organizations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const nextOrgs = [res.organization, ...organizations];
    setOrganizations(nextOrgs);
    selectOrganization(res.organization.id);
    setRoute('dashboard');
    setSection('integrations');
    return res.organization;
  };

  const refreshOrganizations = async () => {
    const res = await apiFetch<{ organizations: Organization[] }>('/api/organizations');
    setOrganizations(res.organizations);
  };

  const logout = () => {
    setAuthToken(null);
    setActiveOrgId(null);
    setUser(null);
    setOrganizations([]);
    setActiveOrgIdState(null);
    setRoute('marketing');
  };

  const activeOrg = organizations.find((o) => o.id === activeOrgIdState) || organizations[0] || null;

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        route,
        setRoute,
        section,
        setSection,
        user,
        organizations,
        activeOrg,
        selectOrganization,
        login,
        demoLogin,
        register,
        verifyEmail,
        createOrganization,
        refreshOrganizations,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
