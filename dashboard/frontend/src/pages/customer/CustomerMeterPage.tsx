import React, { useEffect, useState } from 'react';
import { Cpu, Zap, Activity, ShieldAlert, CheckCircle2 } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { authFetch } from '../../utils/api';

export const CustomerMeterPage: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await authFetch('/api/customer/meter');
        if (res.ok) setData(await res.json());
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const cardBg = isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm';

  if (loading) return <div className="h-72 rounded-2xl bg-white/5 animate-pulse border border-white/10" />;
  if (!data) return <div className="p-6 text-sm text-slate-400">Unable to load smart meter details.</div>;

  const latest = data.latest_reading;

  return (
    <div className="space-y-6">
      {/* Meter Hardware Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`p-5 rounded-2xl border ${cardBg}`}>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
            <Cpu className="w-4 h-4 text-[#2F80ED]" />
            <span>Assigned Smart Meter</span>
          </div>
          <div className="text-2xl font-bold font-mono text-[#2F80ED]">{data.meter_id}</div>
          <div className="text-xs text-slate-400 mt-1">
            {data.region} Region · {data.consumer_type}
          </div>
        </div>

        <div className={`p-5 rounded-2xl border ${cardBg}`}>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
            <Zap className="w-4 h-4 text-[#2EB67D]" />
            <span>Latest Reading</span>
          </div>
          <div className="text-2xl font-bold">{latest ? `${latest.power_kw} kW` : 'N/A'}</div>
          <div className="text-xs text-slate-400 mt-1">
            {latest ? `${latest.voltage} V · ${latest.current_amp} A (${latest.timestamp})` : 'No readings'}
          </div>
        </div>

        <div className={`p-5 rounded-2xl border ${cardBg}`}>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
            <Activity className="w-4 h-4 text-[#F5A623]" />
            <span>Connected Substation</span>
          </div>
          <div className="text-xl font-bold">{data.substation?.substation_id || 'SUB-01'}</div>
          <div className="text-xs text-slate-400 mt-1">
            {data.substation?.operator || 'Grid Operator'} · {data.substation?.climate_zone || 'Standard'}
          </div>
        </div>
      </div>

      {/* Voltage & Power Chart */}
      <div className={`p-5 rounded-2xl border ${cardBg}`}>
        <h3 className="text-sm font-bold mb-1">My Meter Voltage &amp; Power Telemetry</h3>
        <p className="text-xs text-slate-400 mb-4">Most recent 60 intervals from MySQL</p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.recent_readings || []}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E3A5F' : '#E2E8F0'} />
              <XAxis dataKey="timestamp" tick={{ fontSize: 10, fill: '#94A3B8' }} />
              <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#94A3B8' }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: '#94A3B8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#0B1F3A' : '#fff',
                  borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Line yAxisId="left" type="monotone" dataKey="power_kw" name="Power (kW)" stroke="#2F80ED" strokeWidth={2} dot={false} />
              <Line yAxisId="right" type="monotone" dataKey="voltage" name="Voltage (V)" stroke="#F5A623" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Personal Alerts */}
      <div className={`p-5 rounded-2xl border ${cardBg}`}>
        <div className="flex items-center gap-2 mb-4">
          <ShieldAlert className="w-4 h-4 text-[#F5A623]" />
          <h3 className="text-sm font-bold">Personal Meter Alerts</h3>
        </div>
        {(data.alerts || []).length === 0 ? (
          <div className="flex items-center gap-2 text-xs text-[#2EB67D]">
            <CheckCircle2 className="w-4 h-4" />
            <span>No power quality faults recorded on your smart meter.</span>
          </div>
        ) : (
          <div className="space-y-2">
            {data.alerts.map((a: any) => (
              <div
                key={a.id}
                className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-white">{a.fault_type}</span>
                  <span className="text-slate-400 ml-2">({a.timestamp})</span>
                  <p className="text-slate-400 mt-0.5">{a.description}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    a.severity === 'High'
                      ? 'bg-[#E5484D]/20 text-[#E5484D]'
                      : a.severity === 'Medium'
                      ? 'bg-[#F5A623]/20 text-[#F5A623]'
                      : 'bg-[#2EB67D]/20 text-[#2EB67D]'
                  }`}
                >
                  {a.severity} · {a.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
