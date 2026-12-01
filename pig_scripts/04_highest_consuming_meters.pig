-- ====================================================================
-- Script 04: Highest Energy-Consuming Meters
-- Identifies top energy consumers (e.g. industrial/heavy load meters).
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

-- Group by meter
by_meter = GROUP energy_data BY (meter_id, region);

meter_totals = FOREACH by_meter GENERATE
    group.meter_id AS meter_id,
    group.region AS region,
    ROUND_TO(SUM(energy_data.energy_kwh), 2) AS total_kwh,
    ROUND_TO(AVG(energy_data.energy_kwh), 2) AS avg_kwh,
    ROUND_TO(MAX(energy_data.energy_kwh), 2) AS peak_day_kwh;

-- Order in descending order to surface top consumers
ordered_meters = ORDER meter_totals BY total_kwh DESC;

-- Limit to Top 10 heavy consumers
top_consumers = LIMIT ordered_meters 10;

DUMP top_consumers;
