-- ====================================================================
-- Script 07: Peak Consumption Identification
-- Identifies peak grid consumption incidents and anomalous surge spikes.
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

-- Project individual consumption records
projected_records = FOREACH energy_data GENERATE
    meter_id,
    region,
    date,
    energy_kwh,
    voltage,
    current;

-- Sort records in descending order of energy_kwh
ordered_peaks = ORDER projected_records BY energy_kwh DESC;

-- Retrieve the top 15 peak spike records across the grid
peak_records = LIMIT ordered_peaks 15;

DUMP peak_records;
