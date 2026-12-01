import React, { useEffect, useState } from 'react';
import { Database, Server, HardDrive, FileCode, CheckCircle2 } from 'lucide-react';
import { authFetch } from '../utils/api';

export const SystemSettingsPage: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [info, setInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await authFetch('/api/admin/system-info');
        if (res.ok) setInfo(await res.json());
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const cardBg = isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm';

  if (loading) return <div className="h-64 rounded-2xl bg-white/5 animate-pulse border border-white/10" />;
  if (!info) return <div className="p-6 text-sm text-slate-400">Unable to load system diagnostics.</div>;

  const hdfsFiles = info.hdfs?.files ? Object.entries(info.hdfs.files) : [];

  return (
    <div className="space-y-6">
      {/* Top Architecture Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className={`p-5 rounded-2xl border ${cardBg}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400">MySQL Docker Engine</span>
            <Database className="w-4 h-4 text-[#2F80ED]" />
          </div>
          <div className="text-lg font-bold flex items-center gap-2">
            <span>MySQL {info.mysql?.version}</span>
            <CheckCircle2 className="w-4 h-4 text-[#2EB67D]" />
          </div>
          <div className="text-xs text-slate-400 mt-1 font-mono">
            Container: {info.docker_container} · {info.mysql?.host}:{info.mysql?.port} ({info.mysql?.database})
          </div>
        </div>

        <div className={`p-5 rounded-2xl border ${cardBg}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400">HDFS NameNode Storage</span>
            <HardDrive className="w-4 h-4 text-[#2EB67D]" />
          </div>
          <div className="text-lg font-bold">{hdfsFiles.length} Tracked Datasets</div>
          <div className="text-xs text-slate-400 mt-1">
            Block Size: 128 MB · Replication: 3x
          </div>
        </div>

        <div className={`p-5 rounded-2xl border ${cardBg}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400">Apache Pig Scripts</span>
            <FileCode className="w-4 h-4 text-[#F5A623]" />
          </div>
          <div className="text-lg font-bold">{(info.pig_scripts || []).length} Pig Latin Jobs</div>
          <div className="text-xs text-slate-400 mt-1 truncate">
            {(info.pig_scripts || []).slice(0, 3).join(', ')}
          </div>
        </div>
      </div>

      {/* MySQL Tables Inventory */}
      <div className={`rounded-2xl border overflow-hidden ${cardBg}`}>
        <div className="px-5 py-4 border-b border-white/10 flex items-center gap-2">
          <Server className="w-4 h-4 text-[#2F80ED]" />
          <h3 className="text-sm font-bold">MySQL Schema Tables ({info.mysql?.database})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-black/20 text-slate-400 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-5 py-3">Table Name</th>
                <th className="px-5 py-3">Estimated Rows</th>
                <th className="px-5 py-3">Storage Size (KB)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(info.mysql?.tables || []).map((t: any) => (
                <tr key={t.name} className="hover:bg-white/[0.03]">
                  <td className="px-5 py-2.5 font-mono text-[#2F80ED]">{t.name}</td>
                  <td className="px-5 py-2.5">{Number(t.estimated_rows || 0).toLocaleString()}</td>
                  <td className="px-5 py-2.5">{t.size_kb} KB</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Apache Pig Scripts List */}
      <div className={`p-5 rounded-2xl border ${cardBg}`}>
        <h3 className="text-sm font-bold mb-3">Registered Apache Pig Scripts (`pig_scripts/`)</h3>
        <div className="flex flex-wrap gap-2">
          {(info.pig_scripts || []).map((s: string) => (
            <span
              key={s}
              className="px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 font-mono text-xs text-slate-300"
            >
              {s}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
