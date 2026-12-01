-- ====================================================================
-- Script 08: Region Comparison
-- Cross-regional comparative analytics: total, avg, max, min, active meter count.
-- ====================================================================

raw_data = LOAD '$INPUT' USING PigStorage(',') AS (
    meter_id:chararray,
    region:chararray,
    date:chararray,
    energy_kwh:double,
    voltage:double,
    current:double
);

energy_data = FILTER raw_data BY meter_id != 'meter_id';

-- Group by region
by_region = GROUP energy_data BY region;

-- Calculate comprehensive grid distribution metrics
region_metrics = FOREACH by_region GENERATE
    group AS region,
    COUNT(energy_data) AS total_readings,
    ROUND_TO(SUM(energy_data.energy_kwh), 2) AS total_kwh,
    ROUND_TO(AVG(energy_data.energy_kwh), 2) AS avg_kwh,
    ROUND_TO(MAX(energy_data.energy_kwh), 2) AS max_kwh,
    ROUND_TO(MIN(energy_data.energy_kwh), 2) AS min_kwh,
    ROUND_TO(AVG(energy_data.voltage), 1) AS avg_voltage,
    ROUND_TO(AVG(energy_data.current), 2) AS avg_current;

ordered_region_comparison = ORDER region_metrics BY total_kwh DESC;

DUMP ordered_region_comparison;
