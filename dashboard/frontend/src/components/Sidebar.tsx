import React from 'react';
import {
  LayoutDashboard,
  Zap,
  TrendingUp,
  AlertTriangle,
  Search,
  Cpu,
  Users,
  Settings,
  History,
  FileText,
  UserCircle,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  currentUser?: { role: string; assigned_meter_id?: string | null } | null;
}

export const ADMIN_NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'consumption', label: 'Consumption Explorer', icon: Zap },
  { id: 'peak-trends', label: 'Peak Load & Trends', icon: TrendingUp },
  { id: 'anomalies', label: 'Anomalies & Faults', icon: AlertTriangle, badge: 'Alerts' },
  { id: 'retrieval', label: 'Meter Retrieval', icon: Search },
  { id: 'customers', label: 'Customer Management', icon: Users },
  { id: 'pipeline', label: 'Pipeline & Performance', icon: Cpu },
  { id: 'settings', label: 'System Settings', icon: Settings },
];

export const CUSTOMER_NAV_ITEMS = [
  { id: 'my-dashboard', label: 'My Dashboard', icon: LayoutDashboard },
  { id: 'my-consumption', label: 'My Energy Consumption', icon: Zap },
  { id: 'my-meter', label: 'My Meter', icon: Cpu },
  { id: 'my-history', label: 'Consumption History', icon: History },
  { id: 'my-reports', label: 'My Reports', icon: FileText },
  { id: 'my-profile', label: 'My Profile', icon: UserCircle },
];

export function getNavItemsForRole(role?: string) {
  return role === 'admin' ? ADMIN_NAV_ITEMS : CUSTOMER_NAV_ITEMS;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isCollapsed,
  onToggleCollapse,
  isDark,
  onToggleTheme,
  currentUser,
}) => {
  const isAdmin = currentUser?.role === 'admin';
  const visibleItems = getNavItemsForRole(currentUser?.role);

  return (
    <aside
      className={`hidden md:flex flex-col h-screen fixed left-0 top-0 z-40 transition-all duration-300 border-r ${
        isDark
          ? 'bg-[#0B1F3A]/95 border-white/10 text-slate-100 shadow-[4px_0_24px_rgba(0,0,0,0.3)]'
          : 'bg-white border-slate-200 text-slate-800 shadow-sm'
      } ${isCollapsed ? 'w-20' : 'w-64'}`}
    >
      {/* Brand Header */}
      <div className="flex items-center h-16 px-4 border-b border-inherit flex-shrink-0">
        <div className="flex items-center gap-3 overflow-hidden w-full">
          <div
            className={`flex items-center justify-center w-10 h-10 rounded-xl text-white flex-shrink-0 ${
              isAdmin
                ? 'bg-[#2F80ED] shadow-[0_0_15px_rgba(47,128,237,0.4)]'
                : 'bg-[#2EB67D] shadow-[0_0_15px_rgba(46,182,125,0.4)]'
            }`}
          >
            <Zap className="w-5 h-5 fill-current" />
          </div>

          {!isCollapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate">
                Grid Intelligence
              </span>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  isAdmin ? 'text-[#2F80ED]' : 'text-[#2EB67D]'
                }`}
              >
                {isAdmin ? 'ADMIN PANEL' : 'CUSTOMER PORTAL'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {!isCollapsed && (
          <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {isAdmin ? 'Operator Controls' : 'My Energy Menu'}
          </div>
        )}

        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const badge = 'badge' in item && typeof item.badge === 'string' ? item.badge : undefined;

          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`relative flex items-center w-full rounded-xl transition-all duration-200 group text-left ${
                isCollapsed ? 'justify-center p-3' : 'px-3.5 py-2.5'
              } ${
                isActive
                  ? 'bg-[#2F80ED] text-white shadow-md shadow-[#2F80ED]/25 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white'
              }`}
              title={isCollapsed ? item.label : undefined}
            >
              <Icon
                className={`w-5 h-5 flex-shrink-0 transition-transform ${
                  isActive ? 'scale-105 stroke-[2.2]' : 'stroke-[1.8] group-hover:scale-110'
                }`}
              />

              {!isCollapsed && (
                <div className="ml-3 flex-1 flex items-center justify-between min-w-0">
                  <span className="text-xs truncate">{item.label}</span>
                  {badge && (
                    <span
                      className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-[#E5484D]/15 text-[#E5484D] border border-[#E5484D]/30'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Controls */}
      <div className="p-3 border-t border-inherit flex flex-col gap-2 flex-shrink-0 bg-slate-50/50 dark:bg-black/15">
        {!isCollapsed && isAdmin && (
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08]">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2EB67D] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#2EB67D]"></span>
              </span>
              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                HDFS Engine
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold text-[#2EB67D] bg-[#2EB67D]/10 px-1.5 py-0.5 rounded">
              READY
            </span>
          </div>
        )}

        {!isCollapsed && !isAdmin && (
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08]">
            <span className="text-[11px] font-medium text-slate-400">My Meter</span>
            <span className="text-[10px] font-mono font-bold text-[#2F80ED]">
              {currentUser?.assigned_meter_id || 'M10001'}
            </span>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            onClick={onToggleTheme}
            className="flex-1 flex items-center justify-center p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
          >
            {isDark ? <Sun className="w-4 h-4 text-[#F5A623]" /> : <Moon className="w-4 h-4 text-slate-700" />}
            {!isCollapsed && <span className="text-xs ml-2 font-medium">{isDark ? 'Light Mode' : 'Dark Mode'}</span>}
          </button>

          <button
            onClick={onToggleCollapse}
            className="p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </aside>
  );
};
