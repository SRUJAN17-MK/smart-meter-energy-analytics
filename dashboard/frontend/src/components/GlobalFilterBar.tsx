import React from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { FilterState } from '../types';

interface GlobalFilterBarProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  isDark: boolean;
}

const REGIONS = ['All', 'North', 'South', 'East', 'West', 'Central'];
const CONSUMER_TYPES = ['All', 'Residential', 'Commercial', 'Industrial'];

export const GlobalFilterBar: React.FC<GlobalFilterBarProps> = ({
  filters,
  onChange,
  isDark,
}) => {
  const handleReset = () => {
    onChange({
      region: 'All',
      consumerType: 'All',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    });
  };

  const isFiltered = filters.region !== 'All' || filters.consumerType !== 'All';

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border backdrop-blur-md mb-6 transition-colors ${
        isDark
          ? 'bg-[#0E2749]/60 border-white/10 text-slate-200'
          : 'bg-white border-slate-200 text-slate-700 shadow-sm'
      }`}
    >
      <div className="flex items-center gap-2">
        <div className="p-1.5 rounded-lg bg-[#2F80ED]/15 text-[#2F80ED]">
          <Filter className="w-4 h-4" />
        </div>
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Global Filters
        </span>
        {isFiltered && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#2F80ED] text-white">
            Active
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Region Selector */}
        <div className="flex items-center gap-1.5 text-xs">
          <label className="text-slate-400 text-[11px] font-medium">Region:</label>
          <select
            value={filters.region}
            onChange={(e) => onChange({ ...filters, region: e.target.value })}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border focus:outline-none focus:ring-1 focus:ring-[#2F80ED] ${
              isDark
                ? 'bg-[#0B1F3A] border-white/15 text-white'
                : 'bg-slate-50 border-slate-300 text-slate-800'
            }`}
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r === 'All' ? 'All Regions' : `${r} Grid`}
              </option>
            ))}
          </select>
        </div>

        {/* Consumer Type Selector */}
        <div className="flex items-center gap-1.5 text-xs">
          <label className="text-slate-400 text-[11px] font-medium">Sector:</label>
          <select
            value={filters.consumerType}
            onChange={(e) => onChange({ ...filters, consumerType: e.target.value })}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border focus:outline-none focus:ring-1 focus:ring-[#2F80ED] ${
              isDark
                ? 'bg-[#0B1F3A] border-white/15 text-white'
                : 'bg-slate-50 border-slate-300 text-slate-800'
            }`}
          >
            {CONSUMER_TYPES.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Sectors' : c}
              </option>
            ))}
          </select>
        </div>

        {/* Date Timeline */}
        <div className="flex items-center gap-1.5 text-xs">
          <label className="text-slate-400 text-[11px] font-medium">Date Range:</label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
            className={`px-2 py-1 rounded-lg text-xs font-medium border focus:outline-none focus:ring-1 focus:ring-[#2F80ED] ${
              isDark
                ? 'bg-[#0B1F3A] border-white/15 text-white'
                : 'bg-slate-50 border-slate-300 text-slate-800'
            }`}
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
            className={`px-2 py-1 rounded-lg text-xs font-medium border focus:outline-none focus:ring-1 focus:ring-[#2F80ED] ${
              isDark
                ? 'bg-[#0B1F3A] border-white/15 text-white'
                : 'bg-slate-50 border-slate-300 text-slate-800'
            }`}
          />
        </div>

        {/* Reset Button */}
        {isFiltered && (
          <button
            onClick={handleReset}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            title="Reset filters to default"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
};
