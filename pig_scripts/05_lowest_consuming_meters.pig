-- ====================================================================
-- Script 05: Lowest Energy-Consuming Meters
-- Identifies lowest energy consumers (e.g. vacant premises or low-draw meters).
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

by_meter = GROUP energy_data BY (meter_id, region);

meter_totals = FOREACH by_meter GENERATE
    group.meter_id AS meter_id,
    group.region AS region,
    ROUND_TO(SUM(energy_data.energy_kwh), 2) AS total_kwh,
    ROUND_TO(AVG(energy_data.energy_kwh), 2) AS avg_kwh,
    ROUND_TO(MIN(energy_data.energy_kwh), 2) AS min_day_kwh;

-- Order in ascending order for lowest consumption
ordered_meters = ORDER meter_totals BY total_kwh ASC;

-- Retrieve lowest 10 meters
bottom_consumers = LIMIT ordered_meters 10;

DUMP bottom_consumers;
