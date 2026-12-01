-- ==============================================================================
-- 02_consumption.pig: Consumption Aggregation by Region, Hour, & Consumer Type
-- ==============================================================================

-- 1. Load cleaned data from HDFS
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

-- 2. Group records by Region, Hour, and Consumer Type
grp_region_hour_type = GROUP clean_data BY (region, hour_str, consumer_type);

-- 3. Compute Total and Average active power demand (kW)
consumption_summary = FOREACH grp_region_hour_type GENERATE
    group.region AS region,
    group.hour_str AS hour,
    group.consumer_type AS consumer_type,
    COUNT(clean_data) AS total_readings,
    ROUND_TO(SUM(clean_data.power_kw), 2) AS total_power_kw,
    ROUND_TO(AVG(clean_data.power_kw), 2) AS avg_power_kw,
    ROUND_TO(MAX(clean_data.power_kw), 2) AS peak_meter_kw;

-- 4. Order results by region and hour
ordered_consumption = ORDER consumption_summary BY region ASC, hour ASC, total_power_kw DESC;

-- 5. Store aggregated consumption results
STORE ordered_consumption INTO '$OUTPUT/02_consumption' USING PigStorage(',');
