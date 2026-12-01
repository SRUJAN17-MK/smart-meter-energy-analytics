-- ====================================================================
-- Script 01: Total Electricity Consumption
-- Calculates the grand total of energy consumed across all meters.
-- ====================================================================

-- 1. Load the raw dataset from HDFS or local storage
raw_data = LOAD '$INPUT' USING PigStorage(',') AS (
    meter_id:chararray,
    region:chararray,
    date:chararray,
    energy_kwh:double,
    voltage:double,
    current:double
);

-- 2. Filter out CSV header record
energy_data = FILTER raw_data BY meter_id != 'meter_id';

-- 3. Group all records together into a single bag
all_records = GROUP energy_data ALL;

-- 4. Aggregate sum, average, min, max, and total meter readings
total_stats = FOREACH all_records GENERATE
    'System_Wide' AS scope,
    COUNT(energy_data) AS total_readings,
    ROUND_TO(SUM(energy_data.energy_kwh), 2) AS total_consumption_kwh,
    ROUND_TO(AVG(energy_data.energy_kwh), 2) AS avg_consumption_kwh;

-- 5. Display the result
DUMP total_stats;

-- 6. Store result to HDFS/output path (optional)
-- STORE total_stats INTO '$OUTPUT/01_total_consumption' USING PigStorage(',');
