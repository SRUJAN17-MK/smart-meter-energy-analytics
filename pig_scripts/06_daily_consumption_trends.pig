-- ====================================================================
-- Script 06: Daily Energy Consumption Trends
-- Analyzes temporal electricity consumption across timeline.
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

-- Group readings by date
by_date = GROUP energy_data BY date;

-- Calculate daily metrics
daily_trends = FOREACH by_date GENERATE
    group AS date,
    COUNT(energy_data) AS active_meters,
    ROUND_TO(SUM(energy_data.energy_kwh), 2) AS total_kwh,
    ROUND_TO(AVG(energy_data.energy_kwh), 2) AS avg_kwh,
    ROUND_TO(MAX(energy_data.energy_kwh), 2) AS max_single_meter_kwh;

-- Chronological sorting
sorted_trends = ORDER daily_trends BY date ASC;

DUMP sorted_trends;
