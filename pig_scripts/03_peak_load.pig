-- ==============================================================================
-- 03_peak_load.pig: Identification of Top Peak-Load Hours per Region
-- ==============================================================================

clean_data = LOAD '$INPUT' USING PigStorage(',') AS (
    timestamp:chararray,
    meter_id:chararray,
    region:chararray,
    consumer_type:chararray,
    voltage:double,
    current:double,
    power_kw:double,
    fault_flag:int,
    date_str:chararray,
    month_str:chararray,
    hour_str:chararray,
    load_category:chararray
);

-- 1. Group hourly grid load by Region and Date-Hour timestamp
hourly_grid = GROUP clean_data BY (region, date_str, hour_str);

-- 2. Aggregate aggregate grid load across all meters for each hour
hourly_load = FOREACH hourly_grid GENERATE
    group.region AS region,
    group.date_str AS date_str,
    group.hour_str AS hour,
    COUNT(clean_data) AS active_meters,
    ROUND_TO(SUM(clean_data.power_kw), 2) AS total_grid_load_kw,
    ROUND_TO(AVG(clean_data.power_kw), 2) AS avg_meter_kw;

-- 3. Order overall records by total grid load descending
ordered_peaks = ORDER hourly_load BY total_grid_load_kw DESC;

-- 4. Limit to top peak hours across the electrical network
top_peaks = LIMIT ordered_peaks 10;

STORE top_peaks INTO '$OUTPUT/03_peak_load' USING PigStorage(',');
