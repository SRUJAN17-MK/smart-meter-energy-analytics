import React, { useState, useEffect } from 'react';
import { authFetch } from '../utils/api';
import {
  Search,
  Cpu,
  Calendar,
  Activity,
  Zap,
  Gauge,
  HelpCircle,
  AlertCircle,
  Plus,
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
import { MeterStats } from '../types';

interface MeterRetrievalPageProps {
  isDark: boolean;
}

export const MeterRetrievalPage: React.FC<MeterRetrievalPageProps> = ({ isDark }) => {
  const [meterInput, setMeterInput] = useState<string>('M10001');
  const [startDate, setStartDate] = useState<string>('2026-01-01');
  const [endDate, setEndDate] = useState<string>('2026-12-31');
  const [loading, setLoading] = useState<boolean>(false);
  const [stats, setStats] = useState<MeterStats | null>(null);
  const [timeseries, setTimeseries] = useState<any[]>([]);
  const [notFoundMsg, setNotFoundMsg] = useState<string | null>(null);
  const [showAddReading, setShowAddReading] = useState<boolean>(false);
  const [newReading, setNewReading] = useState({
    meter_id: 'M10001',
    region: 'North',
    consumer_type: 'Residential',
    voltage: '231.2',
    current_amp: '12.5',
    power_kw: '2.65',
  });

  const handleLogReading = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/meter-readings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newReading,
          voltage: Number(newReading.voltage),
          current_amp: Number(newReading.current_amp),
          power_kw: Number(newReading.power_kw),
        }),
      });
      if (res.ok) {
        setShowAddReading(false);
        setMeterInput(newReading.meter_id);
        executeSearch(newReading.meter_id, startDate, endDate);
      }
    } catch (err) {
      console.error('Failed to insert meter reading:', err);
    }
  };

  const executeSearch = async (targetId: string, sDate: string, eDate: string) => {
    setLoading(true);
    setNotFoundMsg(null);
    try {
      const query = new URLSearchParams({
        meter_id: targetId,
        start_date: sDate,
        end_date: eDate,
      });
      const res = await authFetch(`/api/meter-retrieval?${query.toString()}`);
      if (res.ok) {
        const json = await res.json();
        if (json.found) {
          setStats(json.stats);
          setTimeseries(json.timeseries || []);
        } else {
          setStats(null);
          setTimeseries([]);
          setNotFoundMsg(json.message || `No records found for meter '${targetId}'.`);
        }
      }
    } catch (err) {
      console.error('Failed to search meter:', err);
      setNotFoundMsg('Error connecting to backend meter retrieval API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    executeSearch('M10001', '2026-01-01', '2026-12-31');
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (meterInput.trim()) {
      executeSearch(meterInput.trim(), startDate, endDate);
    }
  };

  const chartTheme = {
    grid: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
    text: isDark ? '#94a3b8' : '#64748b',
    tooltipBg: isDark ? '#0B1F3A' : '#ffffff',
    tooltipBorder: isDark ? 'rgba(255,255,255,0.15)' : '#cbd5e1',
  };

  return (
    <div className="space-y-6">
      {/* Search Header Bar */}
      <div
        className={`p-5 rounded-[12px] border backdrop-blur-md ${
          isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="mb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Smart Meter Telemetry Query Engine (07_retrieval.pig)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Executes parameterized Pig Latin queries (`-param METER_ID=...`) with date range predicate pushdown
          </p>
        </div>

        <form onSubmit={handleFormSubmit} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={meterInput}
              onChange={(e) => setMeterInput(e.target.value)}
              placeholder="Enter Meter ID (e.g. M10001, M10015, M10025)..."
              className={`w-full pl-9 pr-3 py-2 rounded-lg text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#2F80ED] ${
                isDark
                  ? 'bg-[#0B1F3A] border-white/15 text-white placeholder-slate-500'
                  : 'bg-slate-50 border-slate-300 text-slate-800'
              }`}
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 text-[11px] font-medium">From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border focus:outline-none focus:ring-1 focus:ring-[#2F80ED] ${
                isDark ? 'bg-[#0B1F3A] border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-800'
              }`}
            />
            <span className="text-slate-400 text-[11px] font-medium">To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border focus:outline-none focus:ring-1 focus:ring-[#2F80ED] ${
                isDark ? 'bg-[#0B1F3A] border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-800'
              }`}
            />
          </div>

          <button
            type="submit"
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2F80ED] hover:bg-[#1E6FE0] text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Retrieve Telemetry</span>
          </button>
        </form>

        {/* Quick Suggestion Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span>Quick queries:</span>
            {['M10001', 'M10010', 'M10025', 'M10050', 'M10100'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMeterInput(m);
                  executeSearch(m, startDate, endDate);
                }}
                className="px-2 py-0.5 rounded bg-white/[0.04] hover:bg-[#2F80ED]/20 hover:text-[#2F80ED] border border-white/10 text-[11px] font-mono transition-colors"
              >
                {m}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAddReading((p) => !p)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2EB67D]/15 hover:bg-[#2EB67D]/25 text-[#2EB67D] border border-[#2EB67D]/30 font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Meter Reading</span>
          </button>
        </div>

        {showAddReading && (
          <form onSubmit={handleLogReading} className="mt-4 p-4 rounded-xl border border-white/10 bg-black/25 grid grid-cols-2 sm:grid-cols-7 gap-2 text-xs">
            <input
              type="text"
              placeholder="Meter ID"
              value={newReading.meter_id}
              onChange={(e) => setNewReading({ ...newReading, meter_id: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-white/15 text-white"
              required
            />
            <select
              value={newReading.region}
              onChange={(e) => setNewReading({ ...newReading, region: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-white/15 text-white"
            >
              {['North', 'South', 'East', 'West', 'Central'].map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <select
              value={newReading.consumer_type}
              onChange={(e) => setNewReading({ ...newReading, consumer_type: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-white/15 text-white"
            >
              {['Residential', 'Commercial', 'Industrial'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              type="number"
              step="0.1"
              placeholder="Voltage (V)"
              value={newReading.voltage}
              onChange={(e) => setNewReading({ ...newReading, voltage: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-white/15 text-white"
              required
            />
            <input
              type="number"
              step="0.1"
              placeholder="Current (A)"
              value={newReading.current_amp}
              onChange={(e) => setNewReading({ ...newReading, current_amp: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-white/15 text-white"
              required
            />
            <input
              type="number"
              step="0.01"
              placeholder="Power (kW)"
              value={newReading.power_kw}
              onChange={(e) => setNewReading({ ...newReading, power_kw: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] border border-white/15 text-white"
              required
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-[#2EB67D] hover:bg-[#269c6b] text-white font-semibold"
            >
              Save to MySQL
            </button>
          </form>
        )}
      </div>

      {/* Loading Skeleton State */}
      {loading && (
        <div className="p-8 rounded-[12px] border border-white/10 bg-[#0E2749]/40 text-center animate-pulse">
          <div className="w-8 h-8 rounded-full border-2 border-[#2F80ED] border-t-transparent animate-spin mx-auto mb-3"></div>
          <span className="text-xs text-slate-300">Searching smart meter distributed partitions...</span>
        </div>
      )}

      {/* No Results Empty State */}
      {!loading && notFoundMsg && (
        <div className="p-8 rounded-[12px] border border-amber-500/20 bg-amber-500/5 text-center">
          <AlertCircle className="w-8 h-8 text-[#F5A623] mx-auto mb-2" />
          <h4 className="text-sm font-semibold text-white">Meter Not Found</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">{notFoundMsg}</p>
        </div>
      )}

      {/* Results Content */}
      {!loading && stats && (
        <div className="space-y-6">
          {/* Details Card */}
          <div
            className={`p-5 rounded-[12px] border backdrop-blur-md ${
              isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-[#2F80ED]/15 text-[#2F80ED]">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Smart Meter: {stats.meter_id}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-400">
                    <span className="text-[#2EB67D] font-semibold">{stats.region} Region</span>
                    <span>•</span>
                    <span>{stats.consumer_type} Sector</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#2EB67D]/15 text-[#2EB67D] text-xs font-mono font-bold border border-[#2EB67D]/30">
                  {stats.readings_count} Readings Found
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-black/20 border border-white/5">
                <span className="text-slate-400 text-[11px]">Total Energy</span>
                <div className="text-base font-bold text-white font-mono mt-0.5">
                  {stats.total_kwh.toLocaleString()} kWh
                </div>
              </div>
              <div className="p-3 rounded-lg bg-black/20 border border-white/5">
                <span className="text-slate-400 text-[11px]">Average Power</span>
                <div className="text-base font-bold text-[#2F80ED] font-mono mt-0.5">
                  {stats.avg_kw} kW
                </div>
              </div>
              <div className="p-3 rounded-lg bg-black/20 border border-white/5">
                <span className="text-slate-400 text-[11px]">Peak Single Draw</span>
                <div className="text-base font-bold text-[#F5A623] font-mono mt-0.5">
                  {stats.peak_kw} kW
                </div>
              </div>
              <div className="p-3 rounded-lg bg-black/20 border border-white/5">
                <span className="text-slate-400 text-[11px]">Mean Voltage</span>
                <div className="text-base font-bold text-white font-mono mt-0.5">
                  {stats.avg_voltage} V
                </div>
              </div>
              <div className="p-3 rounded-lg bg-black/20 border border-white/5">
                <span className="text-slate-400 text-[11px]">Mean Current</span>
                <div className="text-base font-bold text-white font-mono mt-0.5">
                  {stats.avg_current} A
                </div>
              </div>
            </div>
          </div>

          {/* Time Series Telemetry Chart */}
          <div
            className={`p-5 rounded-[12px] border backdrop-blur-md ${
              isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Telemetry Profile: Active Power (kW) & Line Voltage (V)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Chronological telemetry readings retrieved via Apache Pig predicate filter
                </p>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Latest 100 intervals
              </span>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeseries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                  <XAxis dataKey="timestamp" stroke={chartTheme.text} tick={false} />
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
                    dataKey="power_kw"
                    name="Power (kW)"
                    stroke="#2F80ED"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="voltage"
                    name="Voltage (V)"
                    stroke="#F5A623"
                    strokeWidth={1.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
