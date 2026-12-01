-- ==============================================================================
-- 08_udf_classification.pig: Custom UDF Load Tier Analytics & Distribution
-- Evaluates custom Python/Java UDF (classify_load) across Consumer Profiles
-- ==============================================================================

REGISTER 'udf/classify_load.py' USING jython AS grid_udf;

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

-- 1. Apply UDF to categorize each reading into LOW, MEDIUM, or HIGH operational tier
with_udf_tier = FOREACH clean_data GENERATE
    consumer_type,
    region,
    power_kw,
    grid_udf.classify_load(power_kw) AS evaluated_tier:chararray;

-- 2. Group by Consumer Type and Evaluated Load Tier
grp_consumer_tier = GROUP with_udf_tier BY (consumer_type, evaluated_tier);

tier_distribution = FOREACH grp_consumer_tier GENERATE
    group.consumer_type AS consumer_type,
    group.evaluated_tier AS load_tier,
    COUNT(with_udf_tier) AS reading_count,
    ROUND_TO(SUM(with_udf_tier.power_kw), 2) AS total_tier_kw,
    ROUND_TO(AVG(with_udf_tier.power_kw), 2) AS avg_kw;

ordered_tiers = ORDER tier_distribution BY consumer_type ASC, reading_count DESC;

STORE ordered_tiers INTO '$OUTPUT/08_udf_classification' USING PigStorage(',');
