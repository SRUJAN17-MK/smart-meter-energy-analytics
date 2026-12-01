-- ==============================================================================
-- 01_clean.pig: Smart Meter Data Ingestion, Cleaning & Feature Extraction
-- ==============================================================================
-- 1. Register Custom Python UDF for load category classification
REGISTER 'udf/classify_load.py' USING jython AS grid_udf;

-- 2. Load the raw telemetry CSV dataset from HDFS or local filesystem
-- Schema: timestamp, meter_id, region, consumer_type, voltage, current, power_kw, fault_flag
raw_data = LOAD '$INPUT' USING PigStorage(',') AS (
    raw_timestamp:chararray,
    raw_meter_id:chararray,
    raw_region:chararray,
    raw_consumer_type:chararray,
    raw_voltage:double,
    raw_current:double,
    raw_power_kw:double,
    raw_fault_flag:int
);

-- 3. Filter out CSV header row
no_header = FILTER raw_data BY raw_meter_id != 'meter_id' AND raw_meter_id IS NOT NULL;

-- 4. Data Cleaning: Filter out NULL values and invalid negative or extreme power records
clean_records = FILTER no_header BY 
    raw_timestamp IS NOT NULL AND
    raw_voltage IS NOT NULL AND
    raw_power_kw IS NOT NULL AND
    raw_power_kw >= 0.0 AND
    raw_voltage > 100.0 AND
    raw_voltage < 350.0;

-- 5. Feature Engineering: Extract Year, Month, Day, and Hour from ISO timestamp string
-- Timestamp format: YYYY-MM-DD HH:MM:SS
-- Positions: Year: 0-4, Month: 5-7, Day: 8-10, Hour: 11-13
projected_clean = FOREACH clean_records GENERATE
    raw_timestamp AS timestamp:chararray,
    raw_meter_id AS meter_id:chararray,
    raw_region AS region:chararray,
    raw_consumer_type AS consumer_type:chararray,
    raw_voltage AS voltage:double,
    raw_current AS current:double,
    raw_power_kw AS power_kw:double,
    raw_fault_flag AS fault_flag:int,
    SUBSTRING(raw_timestamp, 0, 10) AS date_str:chararray,
    SUBSTRING(raw_timestamp, 5, 7) AS month_str:chararray,
    SUBSTRING(raw_timestamp, 11, 13) AS hour_str:chararray,
    grid_udf.classify_load(raw_power_kw) AS load_category:chararray;

-- 6. Store cleaned dataset into output destination
STORE projected_clean INTO '$OUTPUT/01_clean_data' USING PigStorage(',');
