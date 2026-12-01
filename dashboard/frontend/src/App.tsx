import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { BottomTabBar } from './components/BottomTabBar';
import { GlobalFilterBar } from './components/GlobalFilterBar';
import { OverviewPage } from './pages/OverviewPage';
import { ConsumptionPage } from './pages/ConsumptionPage';
import { PeakTrendsPage } from './pages/PeakTrendsPage';
import { AnomaliesPage } from './pages/AnomaliesPage';
import { MeterRetrievalPage } from './pages/MeterRetrievalPage';
import { PipelinePerformancePage } from './pages/PipelinePerformancePage';
import { CustomerManagementPage } from './pages/CustomerManagementPage';
import { SystemSettingsPage } from './pages/SystemSettingsPage';
import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage';
import { CustomerConsumptionPage } from './pages/customer/CustomerConsumptionPage';
import { CustomerMeterPage } from './pages/customer/CustomerMeterPage';
import { CustomerHistoryPage } from './pages/customer/CustomerHistoryPage';
import { CustomerReportsPage } from './pages/customer/CustomerReportsPage';
import { CustomerProfilePage } from './pages/customer/CustomerProfilePage';
import { LoginPage } from './pages/LoginPage';
import { FilterState } from './types';
import { authFetch } from './utils/api';

interface GridUser {
  id: number;
  name: string;
  username: string;
  email: string;
  role: string;
  assigned_meter_id?: string | null;
  created_at?: string;
}

const ADMIN_TABS = new Set([
  'overview',
  'consumption',
  'peak-trends',
  'anomalies',
  'retrieval',
  'customers',
  'pipeline',
  'settings',
]);

const CUSTOMER_TABS = new Set([
  'my-dashboard',
  'my-consumption',
  'my-meter',
  'my-history',
  'my-reports',
  'my-profile',
]);

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<GridUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(true);

  const getDefaultTabForRole = (role: string) =>
    role === 'admin' ? 'overview' : 'my-dashboard';

  const getRequestedTab = (role: string) => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const tabParam = urlParams.get('tab');
      if (tabParam) {
        if (role === 'admin' && ADMIN_TABS.has(tabParam)) return tabParam;
        if (role !== 'admin' && CUSTOMER_TABS.has(tabParam)) return tabParam;
      }
    } catch {}
    return getDefaultTabForRole(role);
  };

  // Validate session against MySQL backend on load (never trust localStorage role alone)
  useEffect(() => {
    (async () => {
      const token = localStorage.getItem('grid_token');
      if (!token) {
        setAuthLoading(false);
        return;
      }
      try {
        const res = await authFetch('/api/auth/me');
        if (!res.ok) {
          localStorage.removeItem('grid_token');
          localStorage.removeItem('grid_user');
          setCurrentUser(null);
        } else {
          const json = await res.json();
          localStorage.setItem('grid_user', JSON.stringify(json.user));
          setCurrentUser(json.user);
          setActiveTab(getRequestedTab(json.user.role));
        }
      } catch {
        setCurrentUser(null);
      } finally {
        setAuthLoading(false);
      }
    })();
  }, []);

  const handleLoginSuccess = (user: GridUser) => {
    setCurrentUser(user);
    const defaultTab = getDefaultTabForRole(user.role);
    setActiveTab(defaultTab);
    try {
      window.history.replaceState(null, '', `?tab=${defaultTab}`);
    } catch {}
  };

  const handleLogout = () => {
    localStorage.removeItem('grid_token');
    localStorage.removeItem('grid_user');
    setCurrentUser(null);
  };

  const handleSelectTab = (tab: string) => {
    if (!currentUser) return;
    const allowed =
      currentUser.role === 'admin' ? ADMIN_TABS.has(tab) : CUSTOMER_TABS.has(tab);
    if (!allowed) return;
    setActiveTab(tab);
    try {
      window.history.replaceState(null, '', `?tab=${tab}`);
    } catch {}
  };

  // Initialize theme based on system preference
  useEffect(() => {
    const prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    setIsDark(prefersDark);
    if (prefersDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return next;
    });
  };

  // Persistent Global Filter State (Admin only)
  const [filters, setFilters] = useState<FilterState>({
    region: 'All',
    consumerType: 'All',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  });

  const pageTitles: Record<string, string> = {
    overview: 'Power Grid System Overview',
    consumption: 'Electricity Consumption Explorer',
    'peak-trends': 'Peak Load & Seasonal Trends',
    anomalies: 'Power Quality Anomalies & Faults',
    retrieval: 'Smart Meter Data Retrieval',
    customers: 'Customer & Meter Management',
    pipeline: 'Apache Pig Pipeline & Scalability Benchmarks',
    settings: 'System Settings & Diagnostics',
    'my-dashboard': 'My Energy Dashboard',
    'my-consumption': 'My Energy Consumption',
    'my-meter': 'My Smart Meter',
    'my-history': 'Consumption History',
    'my-reports': 'My Personal Reports',
    'my-profile': 'My Profile',
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0B1F3A] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#2F80ED]/30 border-t-[#2F80ED] rounded-full animate-spin" />
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  const isAdmin = currentUser.role === 'admin';

  return (
    <div
      className={`min-h-screen flex transition-colors duration-200 ${
        isDark ? 'bg-[#0B1F3A] text-slate-100 dark' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        currentUser={currentUser}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 pb-20 md:pb-8 ${
          isCollapsed ? 'md:ml-20' : 'md:ml-64'
        }`}
      >
        <Navbar
          pageTitle={pageTitles[activeTab] || (isAdmin ? 'Admin Panel' : 'Customer Portal')}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          currentUser={currentUser}
          onLogout={handleLogout}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {/* System-wide filters are only shown to Admins */}
          {isAdmin && (activeTab === 'overview' || activeTab === 'consumption') && (
            <GlobalFilterBar
              filters={filters}
              onChange={(newFilters) => setFilters(newFilters)}
              isDark={isDark}
            />
          )}

          {/* ── ADMIN PORTAL PAGES ──────────────────────────────────────── */}
          {isAdmin && activeTab === 'overview' && (
            <OverviewPage filters={filters} isDark={isDark} onNavigate={handleSelectTab} />
          )}
          {isAdmin && activeTab === 'consumption' && (
            <ConsumptionPage filters={filters} isDark={isDark} />
          )}
          {isAdmin && activeTab === 'peak-trends' && <PeakTrendsPage isDark={isDark} />}
          {isAdmin && activeTab === 'anomalies' && <AnomaliesPage isDark={isDark} />}
          {isAdmin && activeTab === 'retrieval' && <MeterRetrievalPage isDark={isDark} />}
          {isAdmin && activeTab === 'customers' && (
            <CustomerManagementPage isDark={isDark} currentUserId={currentUser.id} />
          )}
          {isAdmin && activeTab === 'pipeline' && <PipelinePerformancePage isDark={isDark} />}
          {isAdmin && activeTab === 'settings' && <SystemSettingsPage isDark={isDark} />}

          {/* ── CUSTOMER PORTAL PAGES ───────────────────────────────────── */}
          {!isAdmin && activeTab === 'my-dashboard' && (
            <CustomerDashboardPage isDark={isDark} onNavigate={handleSelectTab} />
          )}
          {!isAdmin && activeTab === 'my-consumption' && (
            <CustomerConsumptionPage isDark={isDark} />
          )}
          {!isAdmin && activeTab === 'my-meter' && <CustomerMeterPage isDark={isDark} />}
          {!isAdmin && activeTab === 'my-history' && <CustomerHistoryPage isDark={isDark} />}
          {!isAdmin && activeTab === 'my-reports' && <CustomerReportsPage isDark={isDark} />}
          {!isAdmin && activeTab === 'my-profile' && (
            <CustomerProfilePage
              isDark={isDark}
              currentUser={currentUser}
              onUserUpdated={(u) => setCurrentUser(u)}
            />
          )}
        </main>
      </div>

      <BottomTabBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isDark={isDark}
        currentUser={currentUser}
      />
    </div>
  );
};

export default App;
