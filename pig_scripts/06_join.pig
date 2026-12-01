-- ==============================================================================
-- 06_join.pig: Relational Join of Smart Meter Telemetry with Substation Metadata
-- ==============================================================================

-- 1. Load cleaned telemetry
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

-- 2. Load Region & Substation Metadata table
-- Schema: region, substation_id, grid_capacity_mw, climate_zone, operator
region_meta_raw = LOAD '$REGION_INFO' USING PigStorage(',') AS (
    meta_region:chararray,
    substation_id:chararray,
    grid_capacity_mw:double,
    climate_zone:chararray,
    operator:chararray
);

region_meta = FILTER region_meta_raw BY meta_region != 'region';

-- 3. Calculate Regional Power Totals
grp_region = GROUP clean_data BY region;
region_totals = FOREACH grp_region GENERATE
    group AS region,
    COUNT(clean_data) AS readings,
    COUNT_DISTINCT(clean_data.meter_id) AS total_meters,
    ROUND_TO(SUM(clean_data.power_kw), 2) AS total_power_kw,
    ROUND_TO(AVG(clean_data.power_kw), 2) AS avg_power_kw;

-- 4. Perform Relational Inner Join on Region field
joined_grid = JOIN region_totals BY region, region_meta BY meta_region;

-- 5. Calculate Grid Capacity Utilization Factor: (Total kW / (Capacity MW * 1000)) * 100
final_joined = FOREACH joined_grid GENERATE
    region_totals::region AS region,
    region_meta::substation_id AS substation_id,
    region_meta::grid_capacity_mw AS grid_capacity_mw,
    region_meta::climate_zone AS climate_zone,
    region_meta::operator AS operator,
    region_totals::readings AS readings,
    region_totals::total_power_kw AS total_power_kw,
    region_totals::avg_power_kw AS avg_power_kw;

ordered_joined = ORDER final_joined BY total_power_kw DESC;

STORE ordered_joined INTO '$OUTPUT/06_join' USING PigStorage(',');
