-- ==============================================================================
-- 04_anomaly.pig: Voltage Fluctuation & Grid Fault Anomaly Detection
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

-- 1. Filter electrical anomaly records: Voltage outside standard regulatory limits (200V - 250V) OR trip flag
anomalies = FILTER clean_data BY voltage < 200.0 OR voltage > 250.0 OR fault_flag == 1;

-- 2. Tag anomaly severity type
tagged_anomalies = FOREACH anomalies GENERATE
    meter_id,
    region,
    timestamp,
    voltage,
    power_kw,
    fault_flag,
    (voltage < 200.0 ? 'UNDERVOLTAGE_SAG' : (voltage > 250.0 ? 'OVERVOLTAGE_SURGE' : 'EQUIPMENT_TRIP')) AS anomaly_type:chararray;

-- 3. Group by region and anomaly type to generate fault count metrics
grp_region_fault = GROUP tagged_anomalies BY (region, anomaly_type);

fault_metrics = FOREACH grp_region_fault GENERATE
    group.region AS region,
    group.anomaly_type AS anomaly_type,
    COUNT(tagged_anomalies) AS incident_count,
    ROUND_TO(AVG(tagged_anomalies.voltage), 1) AS avg_anomalous_voltage,
    ROUND_TO(MAX(tagged_anomalies.power_kw), 2) AS max_surge_kw;

ordered_faults = ORDER fault_metrics BY incident_count DESC;

STORE ordered_faults INTO '$OUTPUT/04_anomaly' USING PigStorage(',');
