import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Calendar, TrendingUp, DollarSign } from 'lucide-react';
import { authFetch } from '../../utils/api';

export const CustomerConsumptionPage: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [data, setData] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'daily' | 'monthly'>('daily');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await authFetch('/api/customer/dashboard');
        if (res.ok) setData(await res.json());
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const cardBg = isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm';

  if (loading) {
    return <div className="h-72 rounded-2xl bg-white/5 animate-pulse border border-white/10" />;
  }

  if (!data) {
    return <div className="p-6 text-sm text-slate-400">No consumption data available.</div>;
  }

  const series = viewMode === 'daily' ? data.daily_series || [] : data.monthly_series || [];
  const xKey = viewMode === 'daily' ? 'date' : 'month';

  return (
    <div className="space-y-6">
      <div className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardBg}`}>
        <div>
          <h2 className="text-base font-bold">My Energy Consumption &amp; Cost Trends</h2>
          <p className="text-xs text-slate-400">
            Personal usage breakdown for Smart Meter <span className="font-mono text-[#2F80ED]">{data.meter_id}</span>
          </p>
        </div>
        <div className="flex rounded-xl overflow-hidden border border-white/10 bg-black/20">
          <button
            onClick={() => setViewMode('daily')}
            className={`px-4 py-2 text-xs font-semibold transition ${
              viewMode === 'daily' ? 'bg-[#2F80ED] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Daily View
          </button>
          <button
            onClick={() => setViewMode('monthly')}
            className={`px-4 py-2 text-xs font-semibold transition ${
              viewMode === 'monthly' ? 'bg-[#2F80ED] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Monthly View
          </button>
        </div>
      </div>

      {/* Main Usage & Cost Chart */}
      <div className={`p-5 rounded-2xl border ${cardBg}`}>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-[#2F80ED]" />
          <h3 className="text-sm font-bold">
            {viewMode === 'daily' ? 'Daily Electricity Consumption (kWh)' : 'Monthly Electricity Consumption (kWh)'}
          </h3>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E3A5F' : '#E2E8F0'} />
              <XAxis dataKey={xKey} tick={{ fontSize: 10, fill: '#94A3B8' }} />
              <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#0B1F3A' : '#fff',
                  borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="total_kwh" name="Consumption (kWh)" fill="#2F80ED" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Estimated Cost Chart */}
      <div className={`p-5 rounded-2xl border ${cardBg}`}>
        <div className="flex items-center gap-2 mb-4">
          <DollarSign className="w-4 h-4 text-[#2EB67D]" />
          <h3 className="text-sm font-bold">Estimated Electricity Cost Trend (USD)</h3>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E3A5F' : '#E2E8F0'} />
              <XAxis dataKey={xKey} tick={{ fontSize: 10, fill: '#94A3B8' }} />
              <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#0B1F3A' : '#fff',
                  borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Line type="monotone" dataKey="cost_usd" name="Est. Cost ($)" stroke="#2EB67D" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary Comparison Card */}
      <div className={`p-5 rounded-2xl border flex items-center justify-between ${cardBg}`}>
        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-[#2F80ED]" />
          <div className="text-xs">
            <div className="font-bold">Regional Peer Benchmark ({data.region} · {data.consumer_type})</div>
            <div className="text-slate-400">
              Your average demand is <span className="font-semibold text-white">{data.avg_kw} kW</span> vs regional average{' '}
              <span className="font-semibold text-white">{data.region_avg_kw} kW</span> ({data.comparison_pct > 0 ? `+${data.comparison_pct}%` : `${data.comparison_pct}%`})
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
