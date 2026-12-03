import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { PublicWebsite } from './components/PublicWebsite';
import { LegalPages } from './components/LegalPages';
import { AuthOnboarding } from './components/AuthOnboarding';
import { DashboardShell } from './components/dashboard/DashboardShell';
import { OverviewModule } from './components/dashboard/OverviewModule';
import { WorkforceModule } from './components/dashboard/WorkforceModule';
import { InboxModule } from './components/dashboard/InboxModule';
import { VoiceModule } from './components/dashboard/VoiceModule';
import {
  BookingsModule,
  CustomersModule,
  LeadsModule,
  OrdersModule,
} from './components/dashboard/OperationsModules';
import {
  AnalyticsModule,
  AutomationsModule,
  KnowledgeModule,
  TeamModule,
} from './components/dashboard/PlatformModules';
import {
  BillingModule,
  IntegrationsModule,
  SettingsModule,
} from './components/dashboard/AdminModules';
import type { AppNotification } from './types/saas';

const LEGAL_ROUTES = new Set(['privacy', 'terms', 'data-deletion', 'cookies', 'contact', 'acceptable-use']);

function AppRouter() {
  const { route, section } = useApp();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [globalSearch, setGlobalSearch] = useState('');

  if (route === 'marketing') {
    return <PublicWebsite />;
  }

  if (LEGAL_ROUTES.has(route)) {
    return <LegalPages activeRoute={route as any} />;
  }

  if (route !== 'dashboard') {
    return <AuthOnboarding />;
  }

  const renderSection = () => {
    switch (section) {
      case 'overview':
        return <OverviewModule onNotificationsLoaded={setNotifications} />;
      case 'workforce':
        return <WorkforceModule />;
      case 'inbox':
        return <InboxModule />;
      case 'voice':
        return <VoiceModule />;
      case 'customers':
        return <CustomersModule />;
      case 'leads':
        return <LeadsModule />;
      case 'bookings':
        return <BookingsModule />;
      case 'orders':
        return <OrdersModule />;
      case 'knowledge':
        return <KnowledgeModule />;
      case 'automations':
        return <AutomationsModule />;
      case 'analytics':
        return <AnalyticsModule />;
      case 'team':
        return <TeamModule />;
      case 'integrations':
        return <IntegrationsModule />;
      case 'billing':
        return <BillingModule />;
      case 'settings':
        return <SettingsModule />;
      default:
        return <OverviewModule onNotificationsLoaded={setNotifications} />;
    }
  };

  return (
    <DashboardShell
      notifications={notifications}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
    >
      {renderSection()}
    </DashboardShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
