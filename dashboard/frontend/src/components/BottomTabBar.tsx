import React from 'react';
import { getNavItemsForRole } from './Sidebar';

interface BottomTabBarProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  isDark: boolean;
  currentUser?: { role: string } | null;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeTab,
  onSelectTab,
  isDark,
  currentUser,
}) => {
  const visibleItems = getNavItemsForRole(currentUser?.role).slice(0, 6);

  return (
    <div
      className={`md:hidden fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around h-16 border-t backdrop-blur-lg px-1 ${
        isDark
          ? 'bg-[#0B1F3A]/95 border-white/10 text-slate-300'
          : 'bg-white/95 border-slate-200 text-slate-600'
      }`}
    >
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onSelectTab(item.id)}
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
              isActive ? 'text-[#2F80ED]' : 'hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            <span className={`text-[10px] mt-0.5 truncate max-w-[56px] ${isActive ? 'font-bold' : 'font-normal'}`}>
              {item.label.split(' ')[0]}
            </span>
          </button>
        );
      })}
    </div>
  );
};
