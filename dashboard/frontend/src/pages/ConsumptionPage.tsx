import React, { useState, useEffect } from 'react';
import { authFetch } from '../utils/api';
import {
  Download,
  Table as TableIcon,
  BarChart2,
  Filter,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { ConsumptionItem, FilterState } from '../types';

interface ConsumptionPageProps {
  filters: FilterState;
  isDark: boolean;
}

export const ConsumptionPage: React.FC<ConsumptionPageProps> = ({
  filters,
  isDark,
}) => {
  const [data, setData] = useState<ConsumptionItem[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [selectedHour, setSelectedHour] = useState<string>('All');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchConsumption = async () => {
      setLoading(true);
      try {
        const query = new URLSearchParams();
        if (filters.region !== 'All') query.append('region', filters.region);
        if (filters.consumerType !== 'All') query.append('consumer_type', filters.consumerType);
        if (selectedHour !== 'All') query.append('hour', selectedHour);

        const res = await authFetch(`/api/consumption?${query.toString()}`);
        if (res.ok) {
          const json = await res.json();
          setData(json.data || []);
          setSummary(json.summary || {});
        }
      } catch (err) {
        console.error('Failed to fetch consumption data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchConsumption();
  }, [filters.region, filters.consumerType, selectedHour]);

  // Download CSV
  const handleExportCSV = () => {
    if (!data.length) return;
    const headers = ['region', 'hour', 'consumer_type', 'total_readings', 'total_power_kw', 'avg_power_kw', 'peak_meter_kw'];
    const csvRows = [headers.join(',')];
    data.forEach((row) => {
      csvRows.push([
        row.region,
        row.hour,
        row.consumer_type,
        row.total_readings,
        row.total_power_kw,
        row.avg_power_kw,
        row.peak_meter_kw,
      ].join(','));
    });
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consumption_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const chartTheme = {
    grid: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
    text: isDark ? '#94a3b8' : '#64748b',
    tooltipBg: isDark ? '#0B1F3A' : '#ffffff',
    tooltipBorder: isDark ? 'rgba(255,255,255,0.15)' : '#cbd5e1',
  };

  return (
    <div className="space-y-6">
      {/* Top Controls Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl border backdrop-blur-md ${
          isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 font-medium">Hour Filter:</span>
            <select
              value={selectedHour}
              onChange={(e) => setSelectedHour(e.target.value)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border focus:outline-none focus:ring-1 focus:ring-[#2F80ED] ${
                isDark ? 'bg-[#0B1F3A] border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-800'
              }`}
            >
              <option value="All">All 24 Hours</option>
              {Array.from({ length: 24 }).map((_, h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')}:00
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-slate-400 hidden sm:block">
            Showing <strong className="text-white">{data.length}</strong> aggregated group tuples
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Chart / Table Toggle */}
          <div className="flex items-center p-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.04]">
            <button
              onClick={() => setViewMode('chart')}
              className={`flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'chart'
                  ? 'bg-[#2F80ED] text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-white'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Chart</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-[#2F80ED] text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-white'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>

          {/* Export CSV Button */}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2EB67D] hover:bg-[#28a16e] text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#0E2749]/50 border-white/10' : 'bg-white border-slate-200'}`}>
          <div className="text-[11px] font-semibold text-slate-400 uppercase">Filtered Total</div>
          <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {summary.total_kwh ? `${(summary.total_kwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })} MW` : '0 MW'}
          </div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#0E2749]/50 border-white/10' : 'bg-white border-slate-200'}`}>
          <div className="text-[11px] font-semibold text-slate-400 uppercase">Average Draw</div>
          <div className="text-xl font-bold text-[#2F80ED] mt-1">
            {summary.avg_kwh ? `${summary.avg_kwh} kW` : '0 kW'}
          </div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#0E2749]/50 border-white/10' : 'bg-white border-slate-200'}`}>
          <div className="text-[11px] font-semibold text-slate-400 uppercase">Peak Meter Draw</div>
          <div className="text-xl font-bold text-[#F5A623] mt-1">
            {summary.max_kwh ? `${summary.max_kwh} kW` : '0 kW'}
          </div>
        </div>
        <div className={`p-4 rounded-xl border ${isDark ? 'bg-[#0E2749]/50 border-white/10' : 'bg-white border-slate-200'}`}>
          <div className="text-[11px] font-semibold text-slate-400 uppercase">Sector Scope</div>
          <div className="text-xl font-bold text-[#2EB67D] mt-1">{filters.consumerType}</div>
        </div>
      </div>

      {/* Main Content Area: Chart or Table */}
      <div
        className={`p-6 rounded-[12px] border backdrop-blur-md ${
          isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        {viewMode === 'chart' ? (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Power Demand by Region and Consumer Sector
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Aggregated active load values calculated by Apache Pig (02_consumption.pig)
                </p>
              </div>
            </div>

            <div className="h-96 w-full">
              {loading ? (
                <div className="flex items-center justify-center h-full text-slate-400 text-xs">
                  Loading consumption data...
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.slice(0, 40)} margin={{ top: 10, right: 10, left: -10, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                    <XAxis
                      dataKey="region"
                      stroke={chartTheme.text}
                      tick={{ fontSize: 11 }}
                      interval={0}
                    />
                    <YAxis stroke={chartTheme.text} tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: chartTheme.tooltipBg,
                        borderColor: chartTheme.tooltipBorder,
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ paddingTop: '15px' }} />
                    <Bar dataKey="total_power_kw" name="Total Load (kW)" fill="#2F80ED" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="avg_power_kw" name="Mean Draw (kW)" fill="#2EB67D" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="pb-3">Region</th>
                  <th className="pb-3">Hour</th>
                  <th className="pb-3">Consumer Type</th>
                  <th className="pb-3 text-right">Readings Count</th>
                  <th className="pb-3 text-right">Total Power (kW)</th>
                  <th className="pb-3 text-right">Average (kW)</th>
                  <th className="pb-3 text-right">Peak Meter (kW)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
                {data.slice(0, 100).map((row, i) => (
                  <tr key={i} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-2.5 font-bold font-sans text-slate-900 dark:text-white">{row.region}</td>
                    <td className="py-2.5 text-[#2F80ED]">{String(row.hour).padStart(2, '0')}:00</td>
                    <td className="py-2.5 font-sans">
                      <span className="px-2 py-0.5 rounded text-[11px] bg-white/[0.05] border border-white/10">
                        {row.consumer_type}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">{row.total_readings.toLocaleString()}</td>
                    <td className="py-2.5 text-right font-bold text-white">{row.total_power_kw.toLocaleString()}</td>
                    <td className="py-2.5 text-right text-[#2EB67D]">{row.avg_power_kw}</td>
                    <td className="py-2.5 text-right text-[#F5A623]">{row.peak_meter_kw}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
