-- ====================================================================
-- Script 02: Region-Wise Electricity Consumption
-- Aggregates total and average energy consumed grouped by region.
-- ====================================================================

-- 1. Load data
raw_data = LOAD '$INPUT' USING PigStorage(',') AS (
    meter_id:chararray,
    region:chararray,
    date:chararray,
    energy_kwh:double,
    voltage:double,
    current:double
);

-- 2. Clean header
energy_data = FILTER raw_data BY meter_id != 'meter_id';

-- 3. Group records by geographic region
by_region = GROUP energy_data BY region;

-- 4. Calculate total and average consumption per region
region_consumption = FOREACH by_region GENERATE
    group AS region,
    COUNT(energy_data) AS reading_count,
    ROUND_TO(SUM(energy_data.energy_kwh), 2) AS total_energy_kwh,
    ROUND_TO(AVG(energy_data.energy_kwh), 2) AS avg_energy_kwh;

-- 5. Order regions by total consumption descending
sorted_regions = ORDER region_consumption BY total_energy_kwh DESC;

-- 6. Display output
DUMP sorted_regions;
