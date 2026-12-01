-- ====================================================================
-- Script 09: Filtering Consumption Above User-Defined Threshold
-- Isolates all readings that exceed a specified threshold parameter.
-- Default parameter: $THRESHOLD = 150.0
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

-- Filter records strictly greater than designated threshold
threshold_filtered = FILTER energy_data BY energy_kwh >= $THRESHOLD;

-- Sort by consumption descending
ordered_filtered = ORDER threshold_filtered BY energy_kwh DESC;

DUMP ordered_filtered;
