-- ====================================================================
-- Script 03: Average Consumption per Meter
-- Computes the mean energy usage for each individual smart meter.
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

-- Group by Meter ID
by_meter = GROUP energy_data BY meter_id;

-- Aggregate average, total, and readings per meter
meter_averages = FOREACH by_meter GENERATE
    group AS meter_id,
    COUNT(energy_data) AS total_days_recorded,
    ROUND_TO(AVG(energy_data.energy_kwh), 2) AS avg_daily_kwh,
    ROUND_TO(SUM(energy_data.energy_kwh), 2) AS total_kwh;

-- Order by average daily consumption descending
sorted_meter_averages = ORDER meter_averages BY avg_daily_kwh DESC;

DUMP sorted_meter_averages;
