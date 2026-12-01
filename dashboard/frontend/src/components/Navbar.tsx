import React from 'react';
import { Zap, Sun, Moon, User, LogOut, ShieldCheck } from 'lucide-react';

interface GridUser {
  id: number;
  name: string;
  username: string;
  email: string;
  role: string;
  assigned_meter_id?: string | null;
}

interface NavbarProps {
  pageTitle: string;
  isDark: boolean;
  onToggleTheme: () => void;
  currentUser: GridUser | null;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  pageTitle,
  isDark,
  onToggleTheme,
  currentUser,
  onLogout,
}) => {
  const isAdmin = currentUser?.role === 'admin';

  return (
    <header
      className={`sticky top-0 z-30 flex items-center justify-between px-6 py-3.5 border-b backdrop-blur-md transition-colors ${
        isDark
          ? 'bg-[#0B1F3A]/85 border-white/10 text-white'
          : 'bg-white/90 border-slate-200 text-slate-900 shadow-sm'
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="md:hidden p-1.5 rounded-lg bg-[#2F80ED] text-white">
          <Zap className="w-4 h-4 fill-current" />
        </div>
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-base sm:text-lg font-bold tracking-tight">
              {pageTitle}
            </h1>
            <span
              className={`hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                isAdmin
                  ? 'bg-[#2F80ED]/15 text-[#2F80ED] border-[#2F80ED]/30'
                  : 'bg-[#2EB67D]/15 text-[#2EB67D] border-[#2EB67D]/30'
              }`}
            >
              {isAdmin ? 'ADMIN PANEL' : 'CUSTOMER PORTAL'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 hidden sm:block">
            {isAdmin
              ? 'Apache Pig Smart Meter Analytics & MySQL 8.4 System Control'
              : `Personal Energy Usage & Smart Meter (${currentUser?.assigned_meter_id || 'M10001'})`}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {isAdmin ? (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-[#2EB67D]/15 border border-[#2EB67D]/30 text-[#2EB67D] text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#2EB67D] animate-pulse" />
            <span>MySQL + HDFS Synced</span>
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-[#2F80ED]/15 border border-[#2F80ED]/30 text-[#2F80ED] text-xs font-semibold font-mono">
            <span className="w-2 h-2 rounded-full bg-[#2F80ED]" />
            <span>Meter: {currentUser?.assigned_meter_id || 'M10001'}</span>
          </div>
        )}

        {currentUser && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-white/15 bg-white/[0.05] text-xs">
            {isAdmin ? (
              <ShieldCheck className="w-3.5 h-3.5 text-[#2F80ED]" />
            ) : (
              <User className="w-3.5 h-3.5 text-[#2EB67D]" />
            )}
            <span className="font-semibold hidden sm:inline">{currentUser.username}</span>
            <span
              className={`text-[10px] uppercase px-1.5 py-0.5 rounded font-bold ${
                isAdmin
                  ? 'bg-[#2F80ED]/20 text-[#2F80ED]'
                  : 'bg-[#2EB67D]/20 text-[#2EB67D]'
              }`}
            >
              {currentUser.role}
            </span>
            <button
              onClick={onLogout}
              className="ml-1 text-slate-400 hover:text-[#E5484D] transition-colors"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <button
          onClick={onToggleTheme}
          className="p-2 rounded-xl border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition-colors"
          title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-[#F5A623]" />
          ) : (
            <Moon className="w-4 h-4 text-slate-700" />
          )}
        </button>
      </div>
    </header>
  );
};
