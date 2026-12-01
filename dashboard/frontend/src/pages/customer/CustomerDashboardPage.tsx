import React, { useEffect, useState } from 'react';
import {
  Zap,
  DollarSign,
  Gauge,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  ArrowRight,
  Cpu,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { authFetch } from '../../utils/api';

interface CustomerDashboardProps {
  isDark: boolean;
  onNavigate: (tab: string) => void;
}

export const CustomerDashboardPage: React.FC<CustomerDashboardProps> = ({ isDark, onNavigate }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await authFetch('/api/customer/dashboard');
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to load your energy summary.');
        setData(json);
      } catch (e: any) {
        setError(e.message || 'Unable to load personal dashboard.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-white/5 animate-pulse border border-white/10" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-[#E5484D]/10 border border-[#E5484D]/30 text-[#E5484D] text-sm">
        {error || 'No personal data available.'}
      </div>
    );
  }

  const cardBg = isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm';
  const activeAlerts = (data.personal_alerts || []).filter((a: any) => a.status !== 'Resolved');

  return (
    <div className="space-y-6">
      {/* Customer Welcome Banner */}
      <div className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardBg}`}>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#2EB67D]/15 text-[#2EB67D] border border-[#2EB67D]/30">
              Personal Energy Account
            </span>
            <span className="text-xs text-slate-400 font-mono">Meter: {data.meter_id}</span>
          </div>
          <h2 className="text-lg font-bold">Welcome to Your Customer Portal</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {data.region} Region · {data.consumer_type} Tariff · ${data.rate_per_kwh}/kWh
          </p>
        </div>
        <button
          onClick={() => onNavigate('my-meter')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2F80ED] hover:bg-[#1E6FE0] text-white text-xs font-semibold transition"
        >
          <Cpu className="w-4 h-4" />
          Inspect My Smart Meter
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Personal Alert Banner if unresolved */}
      {activeAlerts.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#F5A623]/10 border border-[#F5A623]/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-[#F5A623] flex-shrink-0" />
            <div className="text-xs">
              <span className="font-bold text-[#F5A623]">{activeAlerts.length} Personal Meter Alert(s): </span>
              <span className="text-slate-300">{activeAlerts[0].description || activeAlerts[0].fault_type}</span>
            </div>
          </div>
          <button
            onClick={() => onNavigate('my-meter')}
            className="text-xs font-semibold text-[#F5A623] hover:underline whitespace-nowrap"
          >
            View Details
          </button>
        </div>
      )}

      {/* 4 Personal KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`p-5 rounded-2xl border ${cardBg}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-medium">My Total Consumption</span>
            <Zap className="w-4 h-4 text-[#2F80ED]" />
          </div>
          <div className="text-2xl font-bold">{data.total_kwh.toLocaleString()} kWh</div>
          <div className="text-[11px] text-slate-400 mt-1">{data.readings_count} recorded meter intervals</div>
        </div>

        <div className={`p-5 rounded-2xl border ${cardBg}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-medium">Estimated Electricity Cost</span>
            <DollarSign className="w-4 h-4 text-[#2EB67D]" />
          </div>
          <div className="text-2xl font-bold text-[#2EB67D]">${data.estimated_cost_usd.toFixed(2)}</div>
          <div className="text-[11px] text-slate-400 mt-1">At ${data.rate_per_kwh}/kWh standard rate</div>
        </div>

        <div className={`p-5 rounded-2xl border ${cardBg}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-medium">My Peak Demand</span>
            <Gauge className="w-4 h-4 text-[#F5A623]" />
          </div>
          <div className="text-2xl font-bold">{data.peak_kw} kW</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Avg {data.avg_kw} kW (Regional avg: {data.region_avg_kw} kW)
          </div>
        </div>

        <div className={`p-5 rounded-2xl border ${cardBg}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-medium">Meter Health &amp; Alerts</span>
            {activeAlerts.length === 0 ? (
              <CheckCircle2 className="w-4 h-4 text-[#2EB67D]" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[#E5484D]" />
            )}
          </div>
          <div className="text-2xl font-bold">{activeAlerts.length} Active</div>
          <div className="text-[11px] text-slate-400 mt-1">Avg Voltage: {data.avg_voltage} V</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`p-5 rounded-2xl border ${cardBg}`}>
          <h3 className="text-sm font-bold mb-1">My Daily Energy Usage (kWh)</h3>
          <p className="text-xs text-slate-400 mb-4">Consumption recorded on Smart Meter {data.meter_id}</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.daily_series || []}>
                <defs>
                  <linearGradient id="custUsageGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2F80ED" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2F80ED" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E3A5F' : '#E2E8F0'} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0B1F3A' : '#fff',
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="total_kwh" name="Usage (kWh)" stroke="#2F80ED" fill="url(#custUsageGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`p-5 rounded-2xl border ${cardBg}`}>
          <h3 className="text-sm font-bold mb-1">My Typical Hourly Load Profile</h3>
          <p className="text-xs text-slate-400 mb-4">Average kW demand by hour of day</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.hourly_profile || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E3A5F' : '#E2E8F0'} />
                <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0B1F3A' : '#fff',
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="avg_kw" name="Avg Load (kW)" fill="#2EB67D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Energy-Saving Suggestions */}
      <div className={`p-5 rounded-2xl border ${cardBg}`}>
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb className="w-4 h-4 text-[#F5A623]" />
          <h3 className="text-sm font-bold">Personalized Energy-Saving Insights</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(data.energy_tips || []).map((tip: string, idx: number) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-slate-300 leading-relaxed"
            >
              {tip}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
