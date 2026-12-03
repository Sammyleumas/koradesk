import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Calendar,
  ChevronDown,
  CreditCard,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Plug,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Sun,
  Target,
  Users,
  UserSquare2,
  Workflow,
  X,
} from 'lucide-react';
import { useApp, type DashboardSection } from '../../context/AppContext';
import type { AppNotification } from '../../types/saas';

const NAV_ITEMS: { id: DashboardSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'workforce', label: 'AI Workforce', icon: Bot },
  { id: 'inbox', label: 'WhatsApp Inbox', icon: MessageSquare },
  { id: 'voice', label: 'Voice Centre', icon: Phone },
  { id: 'customers', label: 'Customers', icon: UserSquare2 },
  { id: 'leads', label: 'Leads', icon: Target },
  { id: 'bookings', label: 'Bookings', icon: Calendar },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'knowledge', label: 'Knowledge Base', icon: BookOpen },
  { id: 'automations', label: 'Automations', icon: Workflow },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'billing', label: 'Billing', icon: CreditCard },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function DashboardShell({
  children,
  notifications = [],
  globalSearch,
  onGlobalSearchChange,
}: {
  children: React.ReactNode;
  notifications?: AppNotification[];
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
}) {
  const {
    theme,
    toggleTheme,
    section,
    setSection,
    user,
    organizations,
    activeOrg,
    selectOrganization,
    setRoute,
    logout,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const activeNav = NAV_ITEMS.find((n) => n.id === section) || NAV_ITEMS[0];

  const handleSelectNav = (id: DashboardSection) => {
    setSection(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#171918] dark:bg-[#0D100F] dark:text-[#F1F3F2] flex">
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Persistent Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#E5E7E4] bg-white dark:border-[#242A27] dark:bg-[#131715] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-[72px]' : 'w-64'}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E5E7E4] px-4 dark:border-[#242A27]">
          {!collapsed && (
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
              KoraDesk
            </span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar width"
            className="hidden lg:inline-flex p-1.5 rounded-lg text-[#5F6662] hover:bg-[#F3F4F2] hover:text-[#171918] dark:text-[#9BA39F] dark:hover:bg-[#1E2421] dark:hover:text-[#F1F3F2]"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-lg text-[#5F6662]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#15803D]/10 text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#22C55E]'
                    : 'text-[#5F6662] hover:bg-[#F3F4F2] hover:text-[#171918] dark:text-[#9BA39F] dark:hover:bg-[#1C221F] dark:hover:text-[#F1F3F2]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {!collapsed && activeOrg && (
          <div className="border-t border-[#E5E7E4] p-4 text-xs text-[#5F6662] dark:border-[#242A27] dark:text-[#9BA39F]">
            <p className="font-medium text-[#171918] dark:text-[#F1F3F2] truncate">{activeOrg.name}</p>
            <p className="mt-0.5 truncate">
              {activeOrg.country} · {activeOrg.countryCallingCode} · {activeOrg.currency}
            </p>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E5E7E4] bg-white/95 px-4 sm:px-6 backdrop-blur-sm dark:border-[#242A27] dark:bg-[#131715]/95">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg text-[#5F6662] hover:bg-[#F3F4F2] dark:hover:bg-[#1C221F]"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Organization Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOrgMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-lg border border-[#E5E7E4] bg-[#FAFAF8] px-3 py-1.5 text-xs sm:text-sm font-medium hover:bg-[#F3F4F2] dark:border-[#242A27] dark:bg-[#0D100F] dark:hover:bg-[#1C221F] max-w-[230px]"
              >
                <span className="truncate">{activeOrg?.name || 'Select Organization'}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#5F6662]" />
              </button>

              {orgMenuOpen && (
                <div className="absolute left-0 mt-2 w-72 rounded-xl border border-[#E5E7E4] bg-white p-2 shadow-lg dark:border-[#242A27] dark:bg-[#151917] z-50">
                  <p className="px-2.5 py-1.5 text-[11px] font-medium text-[#5F6662] dark:text-[#9BA39F]">
                    Your Organizations
                  </p>
                  <div className="space-y-1 max-h-60 overflow-y-auto">
                    {organizations.map((org) => (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() => {
                          selectOrganization(org.id);
                          setOrgMenuOpen(false);
                        }}
                        className={`w-full text-left rounded-lg px-2.5 py-2 text-xs transition-colors ${
                          org.id === activeOrg?.id
                            ? 'bg-[#15803D]/10 text-[#15803D] font-medium dark:bg-[#22C55E]/15 dark:text-[#22C55E]'
                            : 'hover:bg-[#F3F4F2] dark:hover:bg-[#1C221F]'
                        }`}
                      >
                        <div className="truncate">{org.name}</div>
                        <div className="text-[11px] text-[#5F6662] dark:text-[#9BA39F]">
                          {org.country} ({org.countryCallingCode}) · Role: {org.userRole}
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 border-t border-[#E5E7E4] pt-2 dark:border-[#242A27]">
                    <button
                      type="button"
                      onClick={() => {
                        setOrgMenuOpen(false);
                        setRoute('onboarding');
                      }}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#15803D] hover:bg-[#15803D]/10 dark:text-[#22C55E]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create New Organization
                    </button>
                  </div>
                </div>
              )}
            </div>

            <span className="hidden md:inline text-xs text-[#5F6662] dark:text-[#9BA39F]">
              / {activeNav.label}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Search */}
            <div className="hidden md:flex items-center gap-2 rounded-lg border border-[#E5E7E4] bg-[#FAFAF8] px-3 py-1.5 dark:border-[#242A27] dark:bg-[#0D100F]">
              <Search className="h-3.5 w-3.5 text-[#5F6662]" />
              <input
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="Search workspace..."
                className="w-40 bg-transparent text-xs outline-none placeholder:text-[#848B87]"
              />
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((n) => !n);
                  setHelpOpen(false);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-lg text-[#5F6662] hover:bg-[#F3F4F2] hover:text-[#171918] dark:text-[#9BA39F] dark:hover:bg-[#1C221F] dark:hover:text-[#F1F3F2]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#15803D] dark:bg-[#22C55E]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#E5E7E4] bg-white p-3 shadow-lg dark:border-[#242A27] dark:bg-[#151917] z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-[#E5E7E4] dark:border-[#242A27]">
                    <span className="text-xs font-semibold">Notifications</span>
                    <span className="text-[11px] text-[#5F6662] tabular-nums">{notifications.length} items</span>
                  </div>
                  <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#5F6662]">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="rounded-lg bg-[#FAFAF8] p-2.5 text-xs dark:bg-[#0D100F]">
                          <p className="font-medium">{n.title}</p>
                          <p className="mt-0.5 text-[#5F6662] dark:text-[#9BA39F]">{n.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Help */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setHelpOpen((h) => !h);
                  setNotifOpen(false);
                  setProfileOpen(false);
                }}
                aria-label="Help"
                className="p-2 rounded-lg text-[#5F6662] hover:bg-[#F3F4F2] hover:text-[#171918] dark:text-[#9BA39F] dark:hover:bg-[#1C221F] dark:hover:text-[#F1F3F2]"
              >
                <HelpCircle className="h-4 w-4" />
              </button>

              {helpOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#E5E7E4] bg-white p-4 shadow-lg dark:border-[#242A27] dark:bg-[#151917] z-50 text-xs">
                  <p className="font-semibold text-sm">KoraDesk Operations Guide</p>
                  <ul className="mt-2.5 space-y-2 text-[#5F6662] dark:text-[#9BA39F]">
                    <li>1. Connect Meta WhatsApp credentials under Integrations.</li>
                    <li>2. Upload policies & pricing in Knowledge Base before testing agents.</li>
                    <li>3. Use AI Workforce Playground to verify Gemini tool permissions.</li>
                    <li>4. Check Voice Centre for country-specific +234 vs international rules.</li>
                  </ul>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-[#5F6662] hover:bg-[#F3F4F2] hover:text-[#171918] dark:text-[#9BA39F] dark:hover:bg-[#1C221F] dark:hover:text-[#F1F3F2]"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* User Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                  setHelpOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-[#E5E7E4] px-2.5 py-1.5 text-xs font-medium hover:bg-[#F3F4F2] dark:border-[#242A27] dark:hover:bg-[#1C221F]"
              >
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#15803D] text-[10px] text-white">
                    {user?.fullName?.slice(0, 1) || 'U'}
                  </span>
                )}
                <span className="hidden sm:inline max-w-[110px] truncate">{user?.fullName}</span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[#E5E7E4] bg-white p-2 shadow-lg dark:border-[#242A27] dark:bg-[#151917] z-50 text-xs">
                  <div className="px-2.5 py-2 border-b border-[#E5E7E4] dark:border-[#242A27]">
                    <p className="font-semibold truncate">{user?.fullName}</p>
                    <p className="text-[#5F6662] dark:text-[#9BA39F] truncate">{user?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setSection('settings');
                    }}
                    className="mt-1 w-full text-left rounded-lg px-2.5 py-2 hover:bg-[#F3F4F2] dark:hover:bg-[#1C221F]"
                  >
                    Organization Settings
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="w-full flex items-center gap-2 text-left rounded-lg px-2.5 py-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Explicit Demo Mode Banner */}
        {activeOrg?.isDemo && (
          <div className="border-b border-amber-200 bg-amber-50/70 px-6 py-2 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Demo Mode Active:</strong> Viewing sample multi-tenant metrics for {activeOrg.name}. External Meta, Paystack, and Voice credentials are not simulated.
            </span>
            <button
              type="button"
              onClick={() => setRoute('onboarding')}
              className="font-medium underline hover:no-underline whitespace-nowrap"
            >
              Create Production Workspace
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
