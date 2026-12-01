import React, { useState, useEffect } from 'react';
import { authFetch } from '../utils/api';
import {
  HardDrive,
  Cpu,
  Play,
  CheckCircle2,
  Clock,
  Layers,
  Terminal,
  Server,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { HDFSInfo, PipelineStage, PerformanceRow } from '../types';

interface PipelinePerformancePageProps {
  isDark: boolean;
}

export const PipelinePerformancePage: React.FC<PipelinePerformancePageProps> = ({ isDark }) => {
  const [hdfsInfo, setHdfsInfo] = useState<HDFSInfo | null>(null);
  const [stages, setStages] = useState<PipelineStage[]>([]);
  const [perfData, setPerfData] = useState<PerformanceRow[]>([]);
  const [running, setRunning] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchStatus = async () => {
      setLoading(true);
      try {
        const res = await authFetch('/api/pipeline-status');
        if (res.ok) {
          const json = await res.json();
          setHdfsInfo(json.hdfs_info);
          setStages(json.pipeline_stages || []);
          setPerfData(json.performance_scaling || []);
        }
      } catch (err) {
        console.error('Failed to fetch pipeline status:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
  }, []);

  const handleRunAnalysis = async () => {
    setRunning(true);
    setProgress(5);
    setLogs(['[START] Requesting Apache Pig batch execution from FastAPI engine...']);

    try {
      const response = await authFetch('/api/run-analysis', {
        method: 'POST',
      });

      if (!response.body) {
        throw new Error('ReadableStream not supported.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim()) {
            try {
              const event = JSON.parse(line.trim());
              setLogs((prev) => [...prev, `[${event.stage}] ${event.message}`]);
              if (event.progress) setProgress(event.progress);
            } catch (e) {
              setLogs((prev) => [...prev, line]);
            }
          }
        }
      }
    } catch (err: any) {
      setLogs((prev) => [...prev, `[ERROR] Analysis failed: ${err.message}`]);
    } finally {
      setRunning(false);
      setProgress(100);
    }
  };

  const chartTheme = {
    grid: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
    text: isDark ? '#94a3b8' : '#64748b',
    tooltipBg: isDark ? '#0B1F3A' : '#ffffff',
    tooltipBorder: isDark ? 'rgba(255,255,255,0.15)' : '#cbd5e1',
  };

  // Reshape perfData for BarChart
  const perfChartMap: { [key: string]: any } = {};
  perfData.forEach((row) => {
    if (!perfChartMap[row.Data_Slice]) {
      perfChartMap[row.Data_Slice] = { slice: row.Data_Slice };
    }
    perfChartMap[row.Data_Slice][`P${row.Parallel_Reducers}`] = row.Execution_Time_Sec;
  });
  const perfChartData = Object.values(perfChartMap);

  return (
    <div className="space-y-6">
      {/* 1. Distributed HDFS Architecture Status */}
      <div
        className={`p-5 rounded-[12px] border backdrop-blur-md ${
          isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#2EB67D]/15 text-[#2EB67D]">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Hadoop Distributed File System (HDFS) Namespace
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                {hdfsInfo?.namespace || '/user/bdt/grid_data/smart_meter_data.csv'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-[#2EB67D]/15 text-[#2EB67D] text-xs font-mono font-bold border border-[#2EB67D]/30">
              {hdfsInfo?.storage_health || '100% Healthy'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-3 rounded-lg bg-black/20 border border-white/5">
            <span className="text-slate-400 text-[11px]">Physical File Size</span>
            <div className="text-base font-bold text-white font-mono mt-0.5">
              {hdfsInfo?.file_size_mb || 31.01} MB
            </div>
          </div>

          <div className="p-3 rounded-lg bg-black/20 border border-white/5">
            <span className="text-slate-400 text-[11px]">Configured Block Size</span>
            <div className="text-base font-bold text-[#2F80ED] font-mono mt-0.5">
              {hdfsInfo?.configured_block_size_mb || 64} MB
            </div>
          </div>

          <div className="p-3 rounded-lg bg-black/20 border border-white/5">
            <span className="text-slate-400 text-[11px]">Replication Factor</span>
            <div className="text-base font-bold text-[#F5A623] font-mono mt-0.5">
              {hdfsInfo?.replication_factor || 3}x Replicas
            </div>
          </div>

          <div className="p-3 rounded-lg bg-black/20 border border-white/5">
            <span className="text-slate-400 text-[11px]">Allocated DataNodes</span>
            <div className="text-base font-bold text-[#2EB67D] font-mono mt-0.5">
              3 Nodes (2 Racks)
            </div>
          </div>
        </div>
      </div>

      {/* 2. Pipeline Execution Stepper & Live Run Analysis Trigger */}
      <div
        className={`p-6 rounded-[12px] border backdrop-blur-md ${
          isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Apache Pig Dataflow Pipeline Stepper
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Complete batch processing stages compiled into MapReduce DAG physical operators
            </p>
          </div>

          <button
            onClick={handleRunAnalysis}
            disabled={running}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md ${
              running
                ? 'bg-slate-600 text-slate-300 cursor-not-allowed'
                : 'bg-[#2F80ED] hover:bg-[#1E6FE0] text-white shadow-[#2F80ED]/30'
            }`}
          >
            <Play className={`w-3.5 h-3.5 ${running ? 'animate-spin' : 'fill-current'}`} />
            <span>{running ? 'Running Pig Pipeline...' : 'Run Analysis Pipeline'}</span>
          </button>
        </div>

        {/* Stepper Progress Bar */}
        {running && (
          <div className="mb-6 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>MapReduce Pipeline Execution Progress</span>
              <span className="font-mono font-bold text-[#2F80ED]">{progress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-black/30 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#2F80ED] to-[#2EB67D] transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Pipeline Stepper Nodes */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
          {stages.map((stage) => (
            <div
              key={stage.step}
              className={`p-4 rounded-xl border relative transition-all ${
                isDark ? 'bg-black/20 border-white/10' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#2EB67D]/20 text-[#2EB67D] text-xs font-bold">
                  {stage.step}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#2EB67D]/10 text-[#2EB67D] font-bold">
                  {stage.status}
                </span>
              </div>
              <h4 className="text-xs font-bold text-white mb-1">{stage.name}</h4>
              <p className="text-[11px] text-slate-400 font-mono mb-2">{stage.script}</p>
              <p className="text-[11px] text-slate-300">{stage.description}</p>
            </div>
          ))}
        </div>

        {/* Real-time Streaming Logs Box */}
        {logs.length > 0 && (
          <div className="rounded-xl border border-white/10 bg-black/50 p-4 font-mono text-xs text-slate-300">
            <div className="flex items-center gap-2 text-slate-400 mb-2 border-b border-white/10 pb-2">
              <Terminal className="w-4 h-4 text-[#2EB67D]" />
              <span className="font-bold text-white">Live Pipeline Execution Logs</span>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1 text-[11px]">
              {logs.map((log, i) => (
                <div key={i} className="text-slate-300 leading-relaxed">
                  {log}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Performance Scaling Benchmark Chart */}
      <div
        className={`p-6 rounded-[12px] border backdrop-blur-md ${
          isDark ? 'bg-[#0E2749]/70 border-white/10' : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Performance Benchmark: Execution Latency vs. Data Volume & Parallelism
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Comparison across 10% (50k), 50% (250k), and 100% (500k) slices under PARALLEL = 1, 2, 4
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-[#2EB67D] bg-[#2EB67D]/10 px-2 py-0.5 rounded">
            Up to 143k rec/s
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={perfChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
              <XAxis dataKey="slice" stroke={chartTheme.text} tick={{ fontSize: 11 }} />
              <YAxis stroke={chartTheme.text} tick={{ fontSize: 11 }} label={{ value: 'Seconds', angle: -90, position: 'insideLeft', style: { fill: chartTheme.text } }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: chartTheme.tooltipBg,
                  borderColor: chartTheme.tooltipBorder,
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend />
              <Bar dataKey="P1" name="PARALLEL = 1" fill="#2F80ED" radius={[4, 4, 0, 0]} />
              <Bar dataKey="P2" name="PARALLEL = 2" fill="#2EB67D" radius={[4, 4, 0, 0]} />
              <Bar dataKey="P4" name="PARALLEL = 4" fill="#7C3AED" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
