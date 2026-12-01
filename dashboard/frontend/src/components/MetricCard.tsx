import React from 'react';
import { LucideIcon, ArrowUpRight, ArrowDownRight, Info } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtext?: string;
  changePct?: number;
  changeLabel?: string;
  icon: LucideIcon;
  tooltip?: string;
  accentColor?: 'blue' | 'green' | 'amber' | 'red';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtext,
  changePct,
  changeLabel = 'vs prev period',
  icon: Icon,
  tooltip,
  accentColor = 'blue',
}) => {
  const accentStyles = {
    blue: {
      iconBg: 'bg-[#2F80ED]/15 text-[#2F80ED]',
      border: 'border-[#2F80ED]/20',
      glow: 'hover:shadow-[0_4px_20px_rgba(47,128,237,0.15)]',
    },
    green: {
      iconBg: 'bg-[#2EB67D]/15 text-[#2EB67D]',
      border: 'border-[#2EB67D]/20',
      glow: 'hover:shadow-[0_4px_20px_rgba(46,182,125,0.15)]',
    },
    amber: {
      iconBg: 'bg-[#F5A623]/15 text-[#F5A623]',
      border: 'border-[#F5A623]/20',
      glow: 'hover:shadow-[0_4px_20px_rgba(245,166,35,0.15)]',
    },
    red: {
      iconBg: 'bg-[#E5484D]/15 text-[#E5484D]',
      border: 'border-[#E5484D]/20',
      glow: 'hover:shadow-[0_4px_20px_rgba(229,72,77,0.15)]',
    },
  }[accentColor];

  return (
    <div
      className={`relative p-5 rounded-[12px] bg-[#0E2749]/70 dark:bg-[#0E2749]/70 bg-white border border-slate-200 dark:border-white/10 backdrop-blur-md shadow-sm transition-all duration-200 ${accentStyles.glow} group`}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
            {title}
          </span>
          {tooltip && (
            <div className="relative group/tip cursor-help">
              <Info className="w-3.5 h-3.5 text-slate-400 hover:text-slate-200 transition-colors" />
              <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 hidden group-hover/tip:flex flex-col items-center z-50 pointer-events-none">
                <div className="px-2.5 py-1 rounded-md bg-slate-900 border border-white/10 text-[11px] text-white whitespace-nowrap shadow-xl">
                  {tooltip}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className={`p-2 rounded-lg ${accentStyles.iconBg} flex-shrink-0`}>
          <Icon className="w-4 h-4 stroke-[2]" />
        </div>
      </div>

      <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-1">
        {value}
      </div>

      <div className="flex items-center justify-between text-xs">
        {subtext && (
          <span className="text-slate-500 dark:text-slate-400 truncate">
            {subtext}
          </span>
        )}

        {changePct !== undefined && (
          <span
            className={`inline-flex items-center font-medium ml-auto ${
              changePct >= 0
                ? changePct > 0 && accentColor === 'red'
                  ? 'text-[#E5484D]'
                  : 'text-[#2EB67D]'
                : 'text-[#E5484D]'
            }`}
          >
            {changePct >= 0 ? (
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
            )}
            {Math.abs(changePct)}% {changeLabel && <span className="opacity-70 ml-1 font-normal hidden sm:inline">{changeLabel}</span>}
          </span>
        )}
      </div>
    </div>
  );
};
