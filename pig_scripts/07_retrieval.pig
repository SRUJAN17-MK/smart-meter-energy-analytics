-- ==============================================================================
-- 07_retrieval.pig: Parameterized Smart Meter Query & Retrieval Engine
-- Parameters:
--   -param METER_ID='M10001'
--   -param START_DATE='2026-01-01'
--   -param END_DATE='2026-06-30'
-- ==============================================================================

clean_data = LOAD '$INPUT' USING PigStorage(',') AS (
    timestamp:chararray,
    meter_id:chararray,
    region:chararray,
    consumer_type:chararray,
    voltage:double,
    current:double,
    power_kw:double,
    fault_flag:int,
    date_str:chararray,
    month_str:chararray,
    hour_str:chararray,
    load_category:chararray
);

-- 1. Apply parameterized predicates (Meter ID matching & Date Range boundary)
retrieved_records = FILTER clean_data BY 
    meter_id == '$METER_ID' AND 
    date_str >= '$START_DATE' AND 
    date_str <= '$END_DATE';

-- 2. Sort chronology
ordered_retrieval = ORDER retrieved_records BY timestamp ASC;

-- 3. Persist retrieved query results
STORE ordered_retrieval INTO '$OUTPUT/07_retrieval' USING PigStorage(',');
