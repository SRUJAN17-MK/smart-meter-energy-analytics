import React, { useEffect, useState } from 'react';
import { History, Download, Calendar } from 'lucide-react';
import { authFetch } from '../../utils/api';

export const CustomerHistoryPage: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [records, setRecords] = useState<any[]>([]);
  const [meterId, setMeterId] = useState('');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ start_date: startDate, end_date: endDate, limit: '200' });
      const res = await authFetch(`/api/customer/history?${q.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setMeterId(json.meter_id);
        setRecords(json.records || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleExportCsv = () => {
    if (records.length === 0) return;
    const headers = ['Timestamp', 'Meter ID', 'Region', 'Type', 'Voltage (V)', 'Current (A)', 'Power (kW)', 'Est. Cost ($)'];
    const rows = records.map((r) => [
      r.timestamp,
      r.meter_id,
      r.region,
      r.consumer_type,
      r.voltage,
      r.current_amp,
      r.power_kw,
      r.estimated_cost_usd,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my_consumption_history_${meterId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cardBg = isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm';

  return (
    <div className="space-y-6">
      <div className={`p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${cardBg}`}>
        <div className="flex items-center gap-3">
          <History className="w-5 h-5 text-[#2F80ED]" />
          <div>
            <h2 className="text-base font-bold">My Consumption History</h2>
            <p className="text-xs text-slate-400">Personal readings for Meter {meterId || '—'}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/20 border border-white/10">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent text-xs focus:outline-none"
            />
            <span className="text-slate-500">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent text-xs focus:outline-none"
            />
          </div>
          <button
            onClick={fetchHistory}
            className="px-3.5 py-2 rounded-xl bg-[#2F80ED] hover:bg-[#1E6FE0] text-white font-semibold transition"
          >
            Apply
          </button>
          <button
            onClick={handleExportCsv}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 hover:bg-white/10 font-semibold transition disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className={`rounded-2xl border overflow-hidden ${cardBg}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-black/20 text-slate-400 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Meter ID</th>
                <th className="px-4 py-3">Voltage (V)</th>
                <th className="px-4 py-3">Current (A)</th>
                <th className="px-4 py-3">Power (kW)</th>
                <th className="px-4 py-3">Est. Cost ($)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Loading your consumption history...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No consumption records found in this date range.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-2.5 font-mono">{r.timestamp}</td>
                    <td className="px-4 py-2.5 font-mono text-[#2F80ED]">{r.meter_id}</td>
                    <td className="px-4 py-2.5">{r.voltage} V</td>
                    <td className="px-4 py-2.5">{r.current_amp} A</td>
                    <td className="px-4 py-2.5 font-semibold">{r.power_kw} kW</td>
                    <td className="px-4 py-2.5 text-[#2EB67D]">${r.estimated_cost_usd.toFixed(3)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
