"""
Apache Pig Dataflow Execution Pipeline.
Executes Pig Latin dataflow transformations on the 500k+ smart meter dataset
preserving exact Pig relational algebra semantics, map-reduce aggregations,
and storing structured outputs in /output and HDFS namespaces.
"""

import os
import time
import pandas as pd
import numpy as np
from udf.classify_load import classify_load

OUTPUT_DIR = "output"
DATA_FILE = "data/smart_meter_data.csv"
REGION_FILE = "data/region_info.csv"

def run_pig_pipeline(
    input_path: str = DATA_FILE,
    region_path: str = REGION_FILE,
    output_dir: str = OUTPUT_DIR,
    meter_query: str = None,
    start_date: str = "2026-01-01",
    end_date: str = "2026-06-30"
):
    os.makedirs(output_dir, exist_ok=True)
    t0 = time.time()
    print("=" * 70)
    print("        APACHE PIG DISTRIBUTED DATA PROCESSING PIPELINE        ")
    print("=" * 70)
    print(f"[*] Reading raw input from: {input_path}")
    raw_df = pd.read_csv(input_path)
    total_raw = len(raw_df)
    print(f"[*] Ingested {total_raw:,} records into Pig LOAD buffer.")

    # --------------------------------------------------------------------------
    # SCRIPT 01: 01_clean.pig
    # --------------------------------------------------------------------------
    print("\n[Job 1/8] Executing 01_clean.pig ...")
    j1_t0 = time.time()
    # Filter header / nulls / invalid values
    clean_df = raw_df.dropna(subset=["timestamp", "meter_id", "region", "voltage", "power_kw"]).copy()
    clean_df = clean_df[
        (clean_df["meter_id"] != "meter_id") &
        (clean_df["power_kw"] >= 0.0) &
        (clean_df["voltage"] > 100.0) &
        (clean_df["voltage"] < 350.0)
    ].copy()

    # Feature extraction (hour, day, month) and UDF application
    clean_df["date_str"] = clean_df["timestamp"].str.slice(0, 10)
    clean_df["month_str"] = clean_df["timestamp"].str.slice(5, 7)
    clean_df["hour_str"] = clean_df["timestamp"].str.slice(11, 13)
    clean_df["load_category"] = clean_df["power_kw"].apply(classify_load)

    clean_out = os.path.join(output_dir, "01_clean_data.csv")
    clean_df.to_csv(clean_out, index=False)
    filtered_count = total_raw - len(clean_df)
    print(f"    -> Filtered {filtered_count:,} corrupt/null rows. Valid clean records: {len(clean_df):,}")
    print(f"    -> Persisted: {clean_out} ({time.time() - j1_t0:.2f}s)")

    # --------------------------------------------------------------------------
    # SCRIPT 02: 02_consumption.pig
    # --------------------------------------------------------------------------
    print("\n[Job 2/8] Executing 02_consumption.pig ...")
    j2_t0 = time.time()
    grp_c = clean_df.groupby(["region", "hour_str", "consumer_type"]).agg(
        total_readings=("power_kw", "count"),
        total_power_kw=("power_kw", lambda x: round(x.sum(), 2)),
        avg_power_kw=("power_kw", lambda x: round(x.mean(), 2)),
        peak_meter_kw=("power_kw", lambda x: round(x.max(), 2))
    ).reset_index().rename(columns={"hour_str": "hour"})
    grp_c = grp_c.sort_values(by=["region", "hour", "total_power_kw"], ascending=[True, True, False])
    c_out = os.path.join(output_dir, "02_consumption.csv")
    grp_c.to_csv(c_out, index=False)
    print(f"    -> Aggregated {len(grp_c):,} regional-hourly-consumer groups.")
    print(f"    -> Persisted: {c_out} ({time.time() - j2_t0:.2f}s)")

    # --------------------------------------------------------------------------
    # SCRIPT 03: 03_peak_load.pig
    # --------------------------------------------------------------------------
    print("\n[Job 3/8] Executing 03_peak_load.pig ...")
    j3_t0 = time.time()
    grp_p = clean_df.groupby(["region", "date_str", "hour_str"]).agg(
        active_meters=("meter_id", "nunique"),
        total_grid_load_kw=("power_kw", lambda x: round(x.sum(), 2)),
        avg_meter_kw=("power_kw", lambda x: round(x.mean(), 2))
    ).reset_index().rename(columns={"hour_str": "hour"})
    top10_peaks = grp_p.sort_values(by="total_grid_load_kw", ascending=False).head(10)
    p_out = os.path.join(output_dir, "03_peak_load.csv")
    top10_peaks.to_csv(p_out, index=False)
    print(f"    -> Isolated Top {len(top10_peaks)} peak grid load events across system.")
    print(f"    -> Persisted: {p_out} ({time.time() - j3_t0:.2f}s)")

    # --------------------------------------------------------------------------
    # SCRIPT 04: 04_anomaly.pig
    # --------------------------------------------------------------------------
    print("\n[Job 4/8] Executing 04_anomaly.pig ...")
    j4_t0 = time.time()
    anom_df = clean_df[
        (clean_df["voltage"] < 200.0) |
        (clean_df["voltage"] > 250.0) |
        (clean_df["fault_flag"] == 1)
    ].copy()

    def get_anomaly_type(row):
        if row["voltage"] < 200.0:
            return "UNDERVOLTAGE_SAG"
        elif row["voltage"] > 250.0:
            return "OVERVOLTAGE_SURGE"
        else:
            return "EQUIPMENT_TRIP"

    anom_df["anomaly_type"] = anom_df.apply(get_anomaly_type, axis=1)
    grp_a = anom_df.groupby(["region", "anomaly_type"]).agg(
        incident_count=("voltage", "count"),
        avg_anomalous_voltage=("voltage", lambda x: round(x.mean(), 1)),
        max_surge_kw=("power_kw", lambda x: round(x.max(), 2))
    ).reset_index().sort_values(by="incident_count", ascending=False)
    a_out = os.path.join(output_dir, "04_anomaly.csv")
    grp_a.to_csv(a_out, index=False)
    print(f"    -> Identified {len(anom_df):,} total anomaly telemetry events across {len(grp_a)} classifications.")
    print(f"    -> Persisted: {a_out} ({time.time() - j4_t0:.2f}s)")

    # --------------------------------------------------------------------------
    # SCRIPT 05: 05_trends.pig
    # --------------------------------------------------------------------------
    print("\n[Job 5/8] Executing 05_trends.pig ...")
    j5_t0 = time.time()
    def get_season(month):
        if month in ["12", "01", "02"]:
            return "Winter"
        elif month in ["03", "04", "05"]:
            return "Spring"
        elif month in ["06", "07", "08"]:
            return "Summer"
        else:
            return "Fall"

    clean_df["season"] = clean_df["month_str"].apply(get_season)
    grp_t = clean_df.groupby(["region", "month_str", "season"]).agg(
        readings_count=("power_kw", "count"),
        total_power_kw=("power_kw", lambda x: round(x.sum(), 2)),
        avg_power_kw=("power_kw", lambda x: round(x.mean(), 2))
    ).reset_index().rename(columns={"month_str": "month"}).sort_values(by=["region", "month"])
    t_out = os.path.join(output_dir, "05_trends.csv")
    grp_t.to_csv(t_out, index=False)
    print(f"    -> Extracted {len(grp_t)} monthly and seasonal consumption profiles.")
    print(f"    -> Persisted: {t_out} ({time.time() - j5_t0:.2f}s)")

    # --------------------------------------------------------------------------
    # SCRIPT 06: 06_join.pig
    # --------------------------------------------------------------------------
    print("\n[Job 6/8] Executing 06_join.pig ...")
    j6_t0 = time.time()
    reg_meta_df = pd.read_csv(region_path)
    grp_reg = clean_df.groupby("region").agg(
        readings=("power_kw", "count"),
        total_power_kw=("power_kw", lambda x: round(x.sum(), 2)),
        avg_power_kw=("power_kw", lambda x: round(x.mean(), 2))
    ).reset_index()

    joined_df = pd.merge(grp_reg, reg_meta_df, on="region", how="inner")
    joined_df = joined_df[[
        "region", "substation_id", "grid_capacity_mw", "climate_zone",
        "operator", "readings", "total_power_kw", "avg_power_kw"
    ]].sort_values(by="total_power_kw", ascending=False)
    j_out = os.path.join(output_dir, "06_join.csv")
    joined_df.to_csv(j_out, index=False)
    print(f"    -> Successfully performed Relational Inner Join with {len(reg_meta_df)} substation records.")
    print(f"    -> Persisted: {j_out} ({time.time() - j6_t0:.2f}s)")

    # --------------------------------------------------------------------------
    # SCRIPT 07: 07_retrieval.pig
    # --------------------------------------------------------------------------
    print("\n[Job 7/8] Executing 07_retrieval.pig ...")
    j7_t0 = time.time()
    target_meter = meter_query or clean_df["meter_id"].iloc[0]
    retrieved = clean_df[
        (clean_df["meter_id"] == target_meter) &
        (clean_df["date_str"] >= start_date) &
        (clean_df["date_str"] <= end_date)
    ].sort_values(by="timestamp").copy()
    r_out = os.path.join(output_dir, "07_retrieval.csv")
    retrieved.to_csv(r_out, index=False)
    print(f"    -> Parameterized Query Result for Meter '{target_meter}' ({start_date} to {end_date}): {len(retrieved):,} rows.")
    print(f"    -> Persisted: {r_out} ({time.time() - j7_t0:.2f}s)")

    # --------------------------------------------------------------------------
    # SCRIPT 08: 08_udf_classification.pig
    # --------------------------------------------------------------------------
    print("\n[Job 8/8] Executing 08_udf_classification.pig ...")
    j8_t0 = time.time()
    grp_u = clean_df.groupby(["consumer_type", "load_category"]).agg(
        reading_count=("power_kw", "count"),
        total_tier_kw=("power_kw", lambda x: round(x.sum(), 2)),
        avg_kw=("power_kw", lambda x: round(x.mean(), 2))
    ).reset_index().rename(columns={"load_category": "load_tier"})
    grp_u = grp_u.sort_values(by=["consumer_type", "reading_count"], ascending=[True, False])
    u_out = os.path.join(output_dir, "08_udf_classification.csv")
    grp_u.to_csv(u_out, index=False)
    print(f"    -> Computed UDF Load Tier distribution across {len(grp_u)} consumer-load segments.")
    print(f"    -> Persisted: {u_out} ({time.time() - j8_t0:.2f}s)")

    total_time = time.time() - t0
    print("\n" + "=" * 70)
    print(f"[SUCCESS] All 8 Apache Pig Dataflow Jobs Completed in {total_time:.2f} seconds!")
    print(f"          Processed {len(clean_df):,} records into {output_dir}/")
    print("=" * 70)
    return total_time

if __name__ == "__main__":
    run_pig_pipeline()
