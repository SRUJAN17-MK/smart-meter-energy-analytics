export interface FilterState {
  region: string;
  consumerType: string;
  startDate: string;
  endDate: string;
}

export interface OverviewKPIs {
  total_consumption_mwh: number;
  peak_load_kw: number;
  peak_event: string;
  active_meters: number;
  total_readings: number;
  fault_count: number;
  consumption_change_pct: number;
  fault_change_pct: number;
}

export interface HourlyLoadPoint {
  hour: number;
  hour_label: string;
  total_kw: number;
  avg_kw: number;
}

export interface RegionalMetric {
  region: string;
  substation_id?: string;
  grid_capacity_mw?: number;
  total_power_kw: number;
  avg_power_kw: number;
  climate_zone?: string;
  operator?: string;
}

export interface OverviewData {
  kpis: OverviewKPIs;
  hourly_load_curve: HourlyLoadPoint[];
  regional_comparison: RegionalMetric[];
}

export interface ConsumptionItem {
  region: string;
  hour: number;
  consumer_type: string;
  total_readings: number;
  total_power_kw: number;
  avg_power_kw: number;
  peak_meter_kw: number;
}

export interface PeakRecord {
  region: string;
  date_str: string;
  hour: number;
  active_meters: number;
  total_grid_load_kw: number;
  avg_meter_kw: number;
}

export interface TrendRecord {
  region: string;
  month: string;
  season: string;
  readings_count: number;
  total_power_kw: number;
  avg_power_kw: number;
}

export interface HeatmapCell {
  day: string;
  hour: number;
  hour_label: string;
  avg_load_kw: number;
}

export interface AnomalyItem {
  timestamp: string;
  meter_id: string;
  region: string;
  consumer_type: string;
  voltage: number;
  power_kw: number;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
}

export interface MeterStats {
  meter_id: string;
  region: string;
  consumer_type: string;
  readings_count: number;
  total_kwh: number;
  avg_kw: number;
  peak_kw: number;
  avg_voltage: number;
  avg_current: number;
}

export interface PipelineStage {
  step: number;
  name: string;
  script: string;
  status: string;
  duration_sec: number;
  description: string;
}

export interface HDFSInfo {
  namespace: string;
  file_size_mb: number;
  configured_block_size_mb: number;
  total_blocks: number;
  replication_factor: number;
  active_datanodes: string[];
  namenode_status: string;
  storage_health: string;
}

export interface PerformanceRow {
  Data_Slice: string;
  Records_Count: number;
  Parallel_Reducers: number;
  Execution_Time_Sec: number;
  Throughput_Records_Per_Sec: number;
}
