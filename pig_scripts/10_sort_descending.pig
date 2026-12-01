-- ====================================================================
-- Script 10: Sorting Energy Consumption in Descending Order
-- Ranks all meter events from highest to lowest grid load.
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

-- Sort the dataset by energy_kwh in descending order
ranked_consumption = ORDER energy_data BY energy_kwh DESC;

-- Dump top records
DUMP ranked_consumption;
