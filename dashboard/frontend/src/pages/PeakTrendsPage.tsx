import React, { useState, useEffect } from 'react';
import { authFetch } from '../utils/api';
import {
  TrendingUp,
  Flame,
  Calendar,
  Grid,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { PeakRecord, TrendRecord, HeatmapCell } from '../types';

interface PeakTrendsPageProps {
  isDark: boolean;
}

export const PeakTrendsPage: React.FC<PeakTrendsPageProps> = ({ isDark }) => {
  const [peakHours, setPeakHours] = useState<PeakRecord[]>([]);
  const [trends, setTrends] = useState<TrendRecord[]>([]);
  const [heatmap, setHeatmap] = useState<HeatmapCell[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchPeakAndTrends = async () => {
      setLoading(true);
      try {
        const res = await authFetch('/api/peak-and-trends');
        if (res.ok) {
          const json = await res.json();
          setPeakHours(json.top_peak_hours || []);
          setTrends(json.monthly_trends || []);
          setHeatmap(json.heatmap || []);
        }
      } catch (err) {
        console.error('Failed to fetch peak and trends data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPeakAndTrends();
  }, []);

  const chartTheme = {
    grid: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
    text: isDark ? '#94a3b8' : '#64748b',
    tooltipBg: isDark ? '#0B1F3A' : '#ffffff',
    tooltipBorder: isDark ? 'rgba(255,255,255,0.15)' : '#cbd5e1',
  };

  // Group trends by month for line chart
  const monthlyAgg = Array.from({ length: 12 }).map((_, idx) => {
    const mStr = String(idx + 1).padStart(2, '0');
    const monthRecords = trends.filter((t) => t.month === mStr);
    const total = monthRecords.reduce((acc, curr) => acc + (curr.total_power_kw || 0), 0);
    const avg = monthRecords.length
      ? monthRecords.reduce((acc, curr) => acc + (curr.avg_power_kw || 0), 0) / monthRecords.length
      : 0;
    return {
      month: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][idx],
      total_mw: Math.round(total / 1000),
      avg_kw: Math.round(avg * 10) / 10,
    };
  });

  // Dynamic min-max normalized heatmap color intensity across the 168 weekly buckets
  const loads = heatmap.map((c) => Number(c.avg_load_kw || 0));
  const minLoad = loads.length ? Math.min(...loads) : 0;
  const maxLoad = loads.length ? Math.max(...loads) : 1;
  const loadRange = maxLoad - minLoad;

  const getHeatmapColor = (load: number) => {
    const ratio = loadRange > 0 ? (load - minLoad) / loadRange : 0;
    if (ratio >= 0.75) return 'bg-[#E5484D] text-white font-semibold';
    if (ratio >= 0.5) return 'bg-[#F5A623] text-slate-950 font-semibold';
    if (ratio >= 0.25) return 'bg-[#2F80ED] text-white';
    return 'bg-[#2EB67D]/85 text-white';
  };

  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="space-y-6">
      {/* 1. Top 10 Critical Peak Load Hours Table */}
      <div
        className={`p-6 rounded-[12px] border backdrop-blur-md ${
          isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[#E5484D]/15 text-[#E5484D]">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Top 10 Critical Peak-Load Grid Hours (03_peak_load.pig)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Highest recorded aggregate system power draws across all regional substations
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-[#E5484D] font-bold px-2 py-0.5 rounded bg-[#E5484D]/10 border border-[#E5484D]/20">
            CRITICAL SURGES
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="pb-2.5">Rank</th>
                <th className="pb-2.5">Region</th>
                <th className="pb-2.5">Incident Date</th>
                <th className="pb-2.5">Surge Hour</th>
                <th className="pb-2.5 text-right">Active Meters</th>
                <th className="pb-2.5 text-right">Total Surge Load</th>
                <th className="pb-2.5 text-right">Avg Meter Draw</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
              {peakHours.map((row, idx) => (
                <tr key={idx} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-2.5">
                    <span
                      className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${
                        idx < 3
                          ? 'bg-[#E5484D] text-white shadow-sm'
                          : 'bg-white/[0.08] text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </td>
                  <td className="py-2.5 font-bold font-sans text-slate-900 dark:text-white">{row.region}</td>
                  <td className="py-2.5 text-slate-300">{row.date_str}</td>
                  <td className="py-2.5 text-[#F5A623] font-bold">{String(row.hour).padStart(2, '0')}:00</td>
                  <td className="py-2.5 text-right">{row.active_meters} meters</td>
                  <td className="py-2.5 text-right font-bold text-[#E5484D]">{row.total_grid_load_kw.toLocaleString()} kW</td>
                  <td className="py-2.5 text-right text-[#2EB67D]">{row.avg_meter_kw} kW</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Monthly Trends Line Chart */}
      <div
        className={`p-6 rounded-[12px] border backdrop-blur-md ${
          isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#2F80ED]" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Monthly & Seasonal Energy Consumption Trajectory (05_trends.pig)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                12-Month aggregate trend highlighting seasonal summer air-conditioning and winter heating peaks
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-semibold text-[#2F80ED] bg-[#2F80ED]/10 px-2 py-0.5 rounded">
            Megawatts (MW)
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyAgg} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
              <XAxis dataKey="month" stroke={chartTheme.text} tick={{ fontSize: 11 }} />
              <YAxis stroke={chartTheme.text} tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: chartTheme.tooltipBg,
                  borderColor: chartTheme.tooltipBorder,
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="total_mw"
                name="Total Consumption (MW)"
                stroke="#2F80ED"
                strokeWidth={3}
                dot={{ r: 4, fill: '#2F80ED' }}
              />
              <Line
                type="monotone"
                dataKey="avg_kw"
                name="Average Meter Draw (kW)"
                stroke="#2EB67D"
                strokeWidth={2}
                dot={{ r: 3, fill: '#2EB67D' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Heatmap of Hour vs Day-of-Week Load */}
      <div
        className={`p-6 rounded-[12px] border backdrop-blur-md ${
          isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Grid className="w-4 h-4 text-[#F5A623]" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Diurnal Grid Intensity Heatmap (Hour of Day vs. Day of Week)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Visual matrix of power draw intensity across 168 weekly operational time buckets
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span className="text-slate-400">Low ({minLoad.toFixed(1)} kW):</span>
            <span className="w-3 h-3 rounded bg-[#2EB67D]" title="Low (<25%)"></span>
            <span className="w-3 h-3 rounded bg-[#2F80ED]" title="Moderate (25-50%)"></span>
            <span className="w-3 h-3 rounded bg-[#F5A623]" title="High (50-75%)"></span>
            <span className="w-3 h-3 rounded bg-[#E5484D]" title="Surge (>=75%)"></span>
            <span className="text-slate-400">:Surge ({maxLoad.toFixed(1)} kW)</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[650px] space-y-1.5">
            {/* Header: Hours 00 to 23 */}
            <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
              <div className="w-10 text-right pr-2">Day</div>
              {Array.from({ length: 24 }).map((_, h) => (
                <div key={h} className="flex-1 text-center">
                  {h % 3 === 0 ? String(h).padStart(2, '0') : ''}
                </div>
              ))}
            </div>

            {/* Matrix Rows */}
            {daysOfWeek.map((day) => {
              const dayCells = heatmap.filter((c) => c.day === day);
              return (
                <div key={day} className="flex items-center gap-1">
                  <div className="w-10 text-xs font-semibold text-slate-300 font-mono text-right pr-2">
                    {day}
                  </div>
                  {Array.from({ length: 24 }).map((_, h) => {
                    const cell = dayCells.find((c) => c.hour === h) || { avg_load_kw: 10 };
                    return (
                      <div
                        key={h}
                        className={`flex-1 h-6 rounded flex items-center justify-center text-[10px] font-mono transition-transform hover:scale-110 cursor-pointer ${getHeatmapColor(
                          cell.avg_load_kw
                        )}`}
                        title={`${day} ${String(h).padStart(2, '0')}:00 - Avg: ${cell.avg_load_kw} kW`}
                      >
                        {Number(cell.avg_load_kw).toFixed(1)}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
