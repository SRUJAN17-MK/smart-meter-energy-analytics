import React, { useState, useEffect } from 'react';
import { authFetch } from '../utils/api';
import {
  AlertTriangle,
  ZapOff,
  ShieldAlert,
  Activity,
  CheckCircle2,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { AnomalyItem } from '../types';

interface AnomaliesPageProps {
  isDark: boolean;
}

export const AnomaliesPage: React.FC<AnomaliesPageProps> = ({ isDark }) => {
  const [summary, setSummary] = useState<any[]>([]);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [criticalAlert, setCriticalAlert] = useState<any>(null);
  const [faultRecords, setFaultRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newFault, setNewFault] = useState({
    meter_id: 'M10001',
    region: 'West',
    consumer_type: 'Industrial',
    voltage: '272.5',
    power_kw: '45.0',
    severity: 'Critical',
    notes: '',
  });

  const fetchAnomalies = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/anomalies');
      if (res.ok) {
        const json = await res.json();
        setSummary(json.summary_by_region || []);
        setTimeline(json.timeline || []);
        setCriticalAlert(json.critical_alert || null);
        setFaultRecords(json.fault_records || []);
      }
    } catch (err) {
      console.error('Failed to fetch anomalies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnomalies();
  }, []);

  const handleCreateFault = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/faults', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newFault,
          voltage: Number(newFault.voltage),
          power_kw: Number(newFault.power_kw),
        }),
      });
      if (res.ok) {
        setShowAddForm(false);
        fetchAnomalies();
      }
    } catch (err) {
      console.error('Failed to log fault:', err);
    }
  };

  const handleUpdateStatus = async (id: number, nextStatus: string) => {
    try {
      const res = await authFetch(`/api/faults/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setFaultRecords((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r))
        );
      }
    } catch (err) {
      console.error('Failed to update fault:', err);
    }
  };

  const handleDeleteFault = async (id: number) => {
    try {
      const res = await authFetch(`/api/faults/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setFaultRecords((prev) => prev.filter((r) => r.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete fault:', err);
    }
  };

  const chartTheme = {
    grid: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
    text: isDark ? '#94a3b8' : '#64748b',
    tooltipBg: isDark ? '#0B1F3A' : '#ffffff',
    tooltipBorder: isDark ? 'rgba(255,255,255,0.15)' : '#cbd5e1',
  };

  // Group summary by region
  const regionPivotMap: { [key: string]: any } = {};
  summary.forEach((item) => {
    if (!regionPivotMap[item.region]) {
      regionPivotMap[item.region] = { region: item.region, UNDERVOLTAGE_SAG: 0, OVERVOLTAGE_SURGE: 0, EQUIPMENT_TRIP: 0 };
    }
    regionPivotMap[item.region][item.anomaly_type] = item.incident_count;
  });
  const regionChartData = Object.values(regionPivotMap);

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'Critical':
        return 'bg-[#E5484D]/15 text-[#E5484D] border-[#E5484D]/30';
      case 'High':
        return 'bg-[#F5A623]/15 text-[#F5A623] border-[#F5A623]/30';
      case 'Medium':
        return 'bg-[#2F80ED]/15 text-[#2F80ED] border-[#2F80ED]/30';
      default:
        return 'bg-[#2EB67D]/15 text-[#2EB67D] border-[#2EB67D]/30';
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Critical Fault Alert Banner */}
      {criticalAlert && (
        <div className="p-4 rounded-xl border border-[#E5484D]/30 bg-[#E5484D]/10 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-[#E5484D] text-white flex-shrink-0 mt-0.5">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#E5484D]">
                  Critical Power Quality Alert
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E5484D]/20 text-white">
                  IMMEDIATE ACTION
                </span>
              </div>
              <h4 className="text-sm font-semibold text-white mt-0.5">
                {criticalAlert.title}
              </h4>
              <p className="text-xs text-slate-300 mt-1">
                {criticalAlert.recommendation}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 sm:self-center">
            <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-black/30 border border-white/10 text-white">
              Substations: {criticalAlert.impacted_substations?.join(', ')}
            </span>
          </div>
        </div>
      )}

      {/* 2. Charts Row: Timeline & Regional Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Voltage Fault Timeline */}
        <div
          className={`p-5 rounded-[12px] border backdrop-blur-md ${
            isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Voltage Fault & Trip Timeline (04_anomaly.pig)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily frequency of voltage sags (&lt;200V) and surges (&gt;250V)
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-[#F5A623] bg-[#F5A623]/10 px-2 py-0.5 rounded">
              Events / Day
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="faultGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E5484D" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#E5484D" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis dataKey="date_str" stroke={chartTheme.text} tick={{ fontSize: 10 }} />
                <YAxis stroke={chartTheme.text} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chartTheme.tooltipBg,
                    borderColor: chartTheme.tooltipBorder,
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="fault_count" stroke="#E5484D" fillOpacity={1} fill="url(#faultGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Faults by Region Bar Chart */}
        <div
          className={`p-5 rounded-[12px] border backdrop-blur-md ${
            isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Electrical Faults by Geographic Region
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Categorized into Undervoltage Sags, Overvoltage Surges, & Equipment Trips
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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
                <Legend />
                <Bar dataKey="UNDERVOLTAGE_SAG" name="Sags (<200V)" fill="#F5A623" stackId="a" />
                <Bar dataKey="OVERVOLTAGE_SURGE" name="Surges (>250V)" fill="#E5484D" stackId="a" />
                <Bar dataKey="EQUIPMENT_TRIP" name="Hardware Trips" fill="#7C3AED" stackId="a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3. Severity-Tagged Fault Table */}
      <div
        className={`p-5 rounded-[12px] border backdrop-blur-md ${
          isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#E5484D]" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Recent Power Quality Incident Telemetry (Sample Output)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Detailed voltage violations and load draw logged across grid endpoints
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">
              Showing top {faultRecords.length} incidents
            </span>
            <button
              onClick={() => setShowAddForm((prev) => !prev)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2F80ED] hover:bg-[#1E6FE0] text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Fault</span>
            </button>
          </div>
        </div>

        {showAddForm && (
          <form onSubmit={handleCreateFault} className="mb-4 p-4 rounded-xl border border-white/10 bg-black/25 grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-xs">
            <input
              type="text"
              placeholder="Meter ID"
              value={newFault.meter_id}
              onChange={(e) => setNewFault({ ...newFault, meter_id: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-white/15 text-white"
              required
            />
            <select
              value={newFault.region}
              onChange={(e) => setNewFault({ ...newFault, region: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-white/15 text-white"
            >
              {['North', 'South', 'East', 'West', 'Central'].map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <input
              type="number"
              step="0.1"
              placeholder="Voltage (V)"
              value={newFault.voltage}
              onChange={(e) => setNewFault({ ...newFault, voltage: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-white/15 text-white"
              required
            />
            <input
              type="number"
              step="0.1"
              placeholder="Power (kW)"
              value={newFault.power_kw}
              onChange={(e) => setNewFault({ ...newFault, power_kw: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-white/15 text-white"
              required
            />
            <select
              value={newFault.severity}
              onChange={(e) => setNewFault({ ...newFault, severity: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-white/15 text-white"
            >
              {['Low', 'Medium', 'High', 'Critical'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-[#2EB67D] hover:bg-[#269c6b] text-white font-semibold"
            >
              Save to MySQL
            </button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="pb-2.5">Severity</th>
                <th className="pb-2.5">Timestamp</th>
                <th className="pb-2.5">Meter ID</th>
                <th className="pb-2.5">Region</th>
                <th className="pb-2.5">Sector</th>
                <th className="pb-2.5 text-right">Line Voltage</th>
                <th className="pb-2.5 text-right">Active Draw</th>
                <th className="pb-2.5 text-center">Status</th>
                <th className="pb-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-mono">
              {faultRecords.map((row, i) => (
                <tr key={row.id || i} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${getSeverityBadge(
                        row.severity
                      )}`}
                    >
                      {row.severity}
                    </span>
                  </td>
                  <td className="py-2.5 text-slate-300 font-sans">{row.timestamp}</td>
                  <td className="py-2.5 font-bold text-[#2F80ED]">{row.meter_id}</td>
                  <td className="py-2.5 font-sans text-white">{row.region}</td>
                  <td className="py-2.5 font-sans">{row.consumer_type}</td>
                  <td
                    className={`py-2.5 text-right font-bold ${
                      row.voltage < 200 ? 'text-[#F5A623]' : 'text-[#E5484D]'
                    }`}
                  >
                    {row.voltage} V
                  </td>
                  <td className="py-2.5 text-right text-slate-200">{row.power_kw} kW</td>
                  <td className="py-2.5 text-center font-sans">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        row.status === 'RESOLVED'
                          ? 'bg-[#2EB67D]/15 text-[#2EB67D]'
                          : row.status === 'ACKNOWLEDGED'
                          ? 'bg-[#F5A623]/15 text-[#F5A623]'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {row.status || 'OPEN'}
                    </span>
                  </td>
                  <td className="py-2.5 text-right font-sans">
                    <div className="inline-flex items-center gap-1.5">
                      {row.id && row.status !== 'RESOLVED' && (
                        <button
                          onClick={() =>
                            handleUpdateStatus(
                              row.id,
                              row.status === 'OPEN' ? 'ACKNOWLEDGED' : 'RESOLVED'
                            )
                          }
                          className="px-2 py-0.5 rounded bg-[#2F80ED]/15 hover:bg-[#2F80ED]/30 text-[#2F80ED] text-[10px] font-semibold"
                        >
                          {row.status === 'OPEN' ? 'Ack' : 'Resolve'}
                        </button>
                      )}
                      {row.id && (
                        <button
                          onClick={() => handleDeleteFault(row.id)}
                          className="p-1 rounded hover:bg-[#E5484D]/20 text-slate-400 hover:text-[#E5484D]"
                          title="Delete incident"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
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
