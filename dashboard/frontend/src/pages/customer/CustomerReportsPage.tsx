import React, { useEffect, useState } from 'react';
import { FileText, Download, CheckCircle2 } from 'lucide-react';
import { authFetch } from '../../utils/api';

export const CustomerReportsPage: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloaded, setDownloaded] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [dRes, hRes] = await Promise.all([
          authFetch('/api/customer/dashboard'),
          authFetch('/api/customer/history?limit=500'),
        ]);
        if (dRes.ok) setDashboardData(await dRes.json());
        if (hRes.ok) {
          const hj = await hRes.json();
          setHistoryData(hj.records || []);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const downloadFile = (filename: string, content: string, mime: string, label: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded(label);
    setTimeout(() => setDownloaded(''), 3000);
  };

  const downloadDailyCsv = () => {
    if (!dashboardData) return;
    const rows = (dashboardData.daily_series || []).map((d: any) =>
      [d.date, dashboardData.meter_id, d.total_kwh, d.avg_kw, d.peak_kw, d.cost_usd].join(',')
    );
    const csv = ['Date,Meter ID,Total kWh,Avg kW,Peak kW,Estimated Cost USD', ...rows].join('\n');
    downloadFile(`daily_summary_${dashboardData.meter_id}.csv`, csv, 'text/csv', 'Daily Summary CSV');
  };

  const downloadTelemetryCsv = () => {
    if (!dashboardData) return;
    const rows = historyData.map((r) =>
      [r.timestamp, r.meter_id, r.voltage, r.current_amp, r.power_kw, r.estimated_cost_usd].join(',')
    );
    const csv = ['Timestamp,Meter ID,Voltage V,Current A,Power kW,Cost USD', ...rows].join('\n');
    downloadFile(`meter_telemetry_${dashboardData.meter_id}.csv`, csv, 'text/csv', 'Meter Telemetry CSV');
  };

  const downloadBillingJson = () => {
    if (!dashboardData) return;
    const report = {
      generated_at: new Date().toISOString(),
      meter_id: dashboardData.meter_id,
      region: dashboardData.region,
      consumer_type: dashboardData.consumer_type,
      total_kwh: dashboardData.total_kwh,
      rate_per_kwh_usd: dashboardData.rate_per_kwh,
      estimated_total_cost_usd: dashboardData.estimated_cost_usd,
      monthly_breakdown: dashboardData.monthly_series,
    };
    downloadFile(`billing_statement_${dashboardData.meter_id}.json`, JSON.stringify(report, null, 2), 'application/json', 'Billing Statement JSON');
  };

  const cardBg = isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm';

  if (loading) return <div className="h-52 rounded-2xl bg-white/5 animate-pulse border border-white/10" />;

  return (
    <div className="space-y-6">
      <div className={`p-5 rounded-2xl border ${cardBg}`}>
        <h2 className="text-base font-bold">My Personal Energy Reports</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Download reports scoped exclusively to your smart meter ({dashboardData?.meter_id || '—'}).
        </p>
      </div>

      {downloaded && (
        <div className="p-3 rounded-xl bg-[#2EB67D]/15 border border-[#2EB67D]/30 text-[#2EB67D] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Downloaded {downloaded}.</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 ${cardBg}`}>
          <div>
            <FileText className="w-6 h-6 text-[#2F80ED] mb-3" />
            <h3 className="text-sm font-bold">Daily Consumption &amp; Cost CSV</h3>
            <p className="text-xs text-slate-400 mt-1">
              Day-by-day kWh totals, peak kW, and estimated USD cost for your meter.
            </p>
          </div>
          <button
            onClick={downloadDailyCsv}
            className="w-full py-2.5 rounded-xl bg-[#2F80ED] hover:bg-[#1E6FE0] text-white text-xs font-semibold flex items-center justify-center gap-2 transition"
          >
            <Download className="w-4 h-4" />
            Download CSV
          </button>
        </div>

        <div className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 ${cardBg}`}>
          <div>
            <FileText className="w-6 h-6 text-[#2EB67D] mb-3" />
            <h3 className="text-sm font-bold">Full Meter Telemetry CSV</h3>
            <p className="text-xs text-slate-400 mt-1">
              Interval-level voltage, current, and kW readings ({historyData.length} records).
            </p>
          </div>
          <button
            onClick={downloadTelemetryCsv}
            className="w-full py-2.5 rounded-xl bg-[#2EB67D] hover:bg-[#259E6C] text-white text-xs font-semibold flex items-center justify-center gap-2 transition"
          >
            <Download className="w-4 h-4" />
            Download CSV
          </button>
        </div>

        <div className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 ${cardBg}`}>
          <div>
            <FileText className="w-6 h-6 text-[#F5A623] mb-3" />
            <h3 className="text-sm font-bold">Billing &amp; Usage Summary JSON</h3>
            <p className="text-xs text-slate-400 mt-1">
              Structured monthly billing statement and tariff summary for your account.
            </p>
          </div>
          <button
            onClick={downloadBillingJson}
            className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center justify-center gap-2 transition"
          >
            <Download className="w-4 h-4" />
            Download JSON
          </button>
        </div>
      </div>
    </div>
  );
};
