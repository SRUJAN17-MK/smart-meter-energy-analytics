import React, { useState, useEffect } from 'react';
import {
  Zap,
  TrendingUp,
  Cpu,
  AlertTriangle,
  Layers,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import { MetricCard } from '../components/MetricCard';
import { authFetch } from '../utils/api';
import { OverviewData, FilterState } from '../types';

interface OverviewPageProps {
  filters: FilterState;
  isDark: boolean;
  onNavigate: (page: string) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  filters,
  isDark,
  onNavigate,
}) => {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchOverview = async () => {
      setLoading(true);
      try {
        const query = new URLSearchParams();
        if (filters.region !== 'All') query.append('region', filters.region);
        if (filters.consumerType !== 'All') query.append('consumer_type', filters.consumerType);

        const res = await authFetch(`/api/overview?${query.toString()}`);
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error('Failed to fetch overview API:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOverview();
  }, [filters.region, filters.consumerType]);

  const chartTheme = {
    grid: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
    text: isDark ? '#94a3b8' : '#64748b',
    tooltipBg: isDark ? '#0B1F3A' : '#ffffff',
    tooltipBorder: isDark ? 'rgba(255,255,255,0.15)' : '#cbd5e1',
  };

  const REGION_COLORS = ['#2F80ED', '#2EB67D', '#F5A623', '#7C3AED', '#EC4899'];

  return (
    <div className="space-y-6">
      {/* 1. KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Grid Consumption"
          value={loading ? '...' : `${data?.kpis.total_consumption_mwh.toLocaleString()} MWh`}
          subtext="Cumulative power recorded"
          changePct={data?.kpis.consumption_change_pct}
          icon={Zap}
          tooltip="Total active electric energy consumed across all monitored smart meters"
          accentColor="blue"
        />

        <MetricCard
          title="Critical Peak Load"
          value={loading ? '...' : `${data?.kpis.peak_load_kw.toLocaleString()} kW`}
          subtext={data?.kpis.peak_event || 'Peak surge event'}
          icon={TrendingUp}
          tooltip="Highest instantaneous aggregate power demand recorded across grid"
          accentColor="amber"
        />

        <MetricCard
          title="Active Smart Meters"
          value={loading ? '...' : `${data?.kpis.active_meters.toLocaleString()} Meters`}
          subtext={`Across ${data?.regional_comparison.length || 5} grid regions`}
          icon={Cpu}
          tooltip="Count of distinct smart meters transmitting telemetry"
          accentColor="green"
        />

        <MetricCard
          title="Grid Faults & Anomalies"
          value={loading ? '...' : `${data?.kpis.fault_count.toLocaleString()} Events`}
          subtext="Voltage sags, surges, & trips"
          changePct={data?.kpis.fault_change_pct}
          icon={AlertTriangle}
          tooltip="Total anomalous readings filtered or flagged by Apache Pig"
          accentColor="red"
        />
      </div>

      {/* 2. Charts Section: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hourly Load Curve */}
        <div
          className={`p-5 rounded-[12px] border backdrop-blur-md ${
            isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                24-Hour Diurnal Load Profile
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hourly aggregate power demand across timeline (00:00 to 23:00)
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-[#2F80ED] bg-[#2F80ED]/10 px-2 py-0.5 rounded">
              kW / Hour
            </span>
          </div>

          <div className="h-72 w-full">
            {loading ? (
              <div className="flex items-center justify-center h-full text-slate-400 text-xs">
                Loading hourly load curve...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data?.hourly_load_curve || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                  <XAxis dataKey="hour_label" stroke={chartTheme.text} tick={{ fontSize: 11 }} />
                  <YAxis stroke={chartTheme.text} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartTheme.tooltipBg,
                      borderColor: chartTheme.tooltipBorder,
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="total_kw"
                    name="Total Power (kW)"
                    stroke="#2F80ED"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#2F80ED' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Region Comparison Bar Chart */}
        <div
          className={`p-5 rounded-[12px] border backdrop-blur-md ${
            isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Regional Grid Consumption Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Comparative active demand grouped by geographic distribution zones
              </p>
            </div>
            <button
              onClick={() => onNavigate('consumption')}
              className="flex items-center gap-1 text-xs font-semibold text-[#2F80ED] hover:underline"
            >
              <span>Explore</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-72 w-full">
            {loading ? (
              <div className="flex items-center justify-center h-full text-slate-400 text-xs">
                Loading regional comparison...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.regional_comparison || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                  <XAxis dataKey="region" stroke={chartTheme.text} tick={{ fontSize: 11 }} />
                  <YAxis stroke={chartTheme.text} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartTheme.tooltipBg,
                      borderColor: chartTheme.tooltipBorder,
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="total_power_kw" name="Total Power (kW)" radius={[6, 6, 0, 0]}>
                    {(data?.regional_comparison || []).map((_, index) => (
                      <Cell key={`cell-${index}`} fill={REGION_COLORS[index % REGION_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* 3. Substation Information Cards */}
      <div
        className={`p-5 rounded-[12px] border backdrop-blur-md ${
          isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#2EB67D]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Substation Capacity & Grid Topology Metadata (Apache Pig JOIN Output)
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">06_join.pig</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="pb-2.5">Region</th>
                <th className="pb-2.5">Substation ID</th>
                <th className="pb-2.5">Grid Capacity</th>
                <th className="pb-2.5">Climate Zone</th>
                <th className="pb-2.5">Operator</th>
                <th className="pb-2.5 text-right">Total Power (kW)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {(data?.regional_comparison || []).map((r, idx) => (
                <tr key={idx} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-2.5 font-bold text-slate-900 dark:text-white">{r.region}</td>
                  <td className="py-2.5 font-mono text-[#2F80ED]">{r.substation_id || `SUB-${r.region.slice(0, 1)}-01`}</td>
                  <td className="py-2.5 font-mono">{r.grid_capacity_mw ? `${r.grid_capacity_mw} MW` : '950.0 MW'}</td>
                  <td className="py-2.5">{r.climate_zone || 'Continental'}</td>
                  <td className="py-2.5 text-slate-400">{r.operator || 'National Grid Corp'}</td>
                  <td className="py-2.5 text-right font-mono font-bold text-[#2EB67D]">
                    {r.total_power_kw.toLocaleString()} kW
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
