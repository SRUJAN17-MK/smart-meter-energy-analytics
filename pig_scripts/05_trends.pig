-- ==============================================================================
-- 05_trends.pig: Monthly & Seasonal Electricity Consumption Trends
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

-- 1. Derive seasonal tags based on month (Winter: 12,01,02; Spring: 03,04,05; Summer: 06,07,08; Fall: 09,10,11)
seasonal_data = FOREACH clean_data GENERATE
    timestamp,
    meter_id,
    region,
    power_kw,
    month_str,
    ((month_str == '12' OR month_str == '01' OR month_str == '02') ? 'Winter' :
     ((month_str == '03' OR month_str == '04' OR month_str == '05') ? 'Spring' :
      ((month_str == '06' OR month_str == '07' OR month_str == '08') ? 'Summer' : 'Fall'))) AS season:chararray;

-- 2. Group by month and region
grp_month = GROUP seasonal_data BY (region, month_str, season);

monthly_trends = FOREACH grp_month GENERATE
    group.region AS region,
    group.month_str AS month,
    group.season AS season,
    COUNT(seasonal_data) AS readings_count,
    ROUND_TO(SUM(seasonal_data.power_kw), 2) AS total_power_kw,
    ROUND_TO(AVG(seasonal_data.power_kw), 2) AS avg_power_kw;

ordered_trends = ORDER monthly_trends BY region ASC, month ASC;

STORE ordered_trends INTO '$OUTPUT/05_trends' USING PigStorage(',');
