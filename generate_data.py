"""
Synthetic Power Grid Smart Meter Data Generator.
Generates 500,000+ realistic smart meter readings with injected faults, nulls,
and anomalies for Big Data Technology (BDT) Apache Pig analytics.
"""

import os
import random
import numpy as np
import pandas as pd
from datetime import datetime, timedelta

REGIONS = ["North", "South", "East", "West", "Central"]
CONSUMER_TYPES = ["Residential", "Commercial", "Industrial"]

# Base parameters per consumer type
CONSUMER_PROFILES = {
    "Residential": {"current_mean": 8.0, "current_std": 3.0, "power_factor": 0.92},
    "Commercial":  {"current_mean": 28.0, "current_std": 8.0, "power_factor": 0.88},
    "Industrial":  {"current_mean": 75.0, "current_std": 22.0, "power_factor": 0.85},
}

def generate_region_info(output_file: str = "data/region_info.csv"):
    """Creates secondary metadata table for Pig JOIN demonstrations."""
    os.makedirs(os.path.dirname(output_file), exist_ok=True)
    regions_data = [
        {"region": "North",   "substation_id": "SUB-N-01", "grid_capacity_mw": 850.0, "climate_zone": "Temperate",  "operator": "Northern Power Grid"},
        {"region": "South",   "substation_id": "SUB-S-02", "grid_capacity_mw": 1100.0, "climate_zone": "Tropical",  "operator": "Southern Energy Corp"},
        {"region": "East",    "substation_id": "SUB-E-03", "grid_capacity_mw": 620.0, "climate_zone": "Humid",      "operator": "Eastern Transmission"},
        {"region": "West",    "substation_id": "SUB-W-04", "grid_capacity_mw": 1350.0, "climate_zone": "Arid",      "operator": "Western Power System"},
        {"region": "Central", "substation_id": "SUB-C-05", "grid_capacity_mw": 980.0, "climate_zone": "Continental", "operator": "Central Grid Hub"},
    ]
    df_reg = pd.DataFrame(regions_data)
    df_reg.to_csv(output_file, index=False)
    print(f"[OK] Generated region metadata: {output_file} ({len(df_reg)} rows)")
    return df_reg

def generate_smart_meter_dataset(
    num_rows: int = 500000,
    output_file: str = "data/smart_meter_data.csv",
    seed: int = 42
):
    """
    Generates synthetic smart-meter telemetry.
    Fields:
      timestamp, meter_id, region, consumer_type, voltage, current, power_kw, fault_flag
    """
    print(f"[*] Generating {num_rows:,} smart meter records...")
    np.random.seed(seed)
    random.seed(seed)

    # 1. Meters pool
    num_meters = 2500
    meters = [f"M{10000 + i}" for i in range(num_meters)]
    meter_regions = np.random.choice(REGIONS, size=num_meters)
    # 70% residential, 20% commercial, 10% industrial
    meter_types = np.random.choice(CONSUMER_TYPES, size=num_meters, p=[0.70, 0.20, 0.10])

    meter_region_map = dict(zip(meters, meter_regions))
    meter_type_map = dict(zip(meters, meter_types))

    # 2. Pick random meters for each reading row
    sampled_meter_indices = np.random.randint(0, num_meters, size=num_rows)
    row_meters = [meters[i] for i in sampled_meter_indices]
    row_regions = [meter_region_map[m] for m in row_meters]
    row_types = [meter_type_map[m] for m in row_meters]

    # 3. Timestamps spanning 2026 (Jan 1, 2026 to Dec 31, 2026)
    start_ts = int(datetime(2026, 1, 1, 0, 0, 0).timestamp())
    end_ts = int(datetime(2026, 12, 31, 23, 59, 59).timestamp())
    random_seconds = np.random.randint(start_ts, end_ts, size=num_rows)
    timestamps = [datetime.fromtimestamp(int(ts)).strftime("%Y-%m-%d %H:%M:%S") for ts in random_seconds]

    # 4. Realistic baseline electrical parameters
    # Standard nominal voltage: 230V with normal distribution std=4V
    voltages = np.random.normal(230.0, 4.0, size=num_rows)

    # Currents depending on consumer type
    currents = np.zeros(num_rows, dtype=float)
    type_arr = np.array(row_types)

    res_mask = (type_arr == "Residential")
    com_mask = (type_arr == "Commercial")
    ind_mask = (type_arr == "Industrial")

    currents[res_mask] = np.random.normal(CONSUMER_PROFILES["Residential"]["current_mean"], CONSUMER_PROFILES["Residential"]["current_std"], size=res_mask.sum())
    currents[com_mask] = np.random.normal(CONSUMER_PROFILES["Commercial"]["current_mean"], CONSUMER_PROFILES["Commercial"]["current_std"], size=com_mask.sum())
    currents[ind_mask] = np.random.normal(CONSUMER_PROFILES["Industrial"]["current_mean"], CONSUMER_PROFILES["Industrial"]["current_std"], size=ind_mask.sum())

    currents = np.clip(currents, 0.5, 300.0)

    # Calculate active power: P(kW) = (V * I * PF) / 1000
    power_factors = np.ones(num_rows, dtype=float) * 0.90
    power_factors[res_mask] = CONSUMER_PROFILES["Residential"]["power_factor"]
    power_factors[com_mask] = CONSUMER_PROFILES["Commercial"]["power_factor"]
    power_factors[ind_mask] = CONSUMER_PROFILES["Industrial"]["power_factor"]

    power_kw = (voltages * currents * power_factors) / 1000.0
    fault_flag = np.zeros(num_rows, dtype=int)

    # 5. Inject deliberate anomalies and faults:
    # A. Voltage Sags (< 200V) in ~2% of readings
    sag_indices = np.random.choice(num_rows, size=int(num_rows * 0.02), replace=False)
    voltages[sag_indices] = np.random.uniform(160.0, 198.5, size=len(sag_indices))
    fault_flag[sag_indices] = 1

    # B. Voltage Surges (> 250V) in ~2% of readings
    surge_indices = np.random.choice(num_rows, size=int(num_rows * 0.02), replace=False)
    voltages[surge_indices] = np.random.uniform(252.0, 285.0, size=len(surge_indices))
    fault_flag[surge_indices] = 1

    # Re-evaluate power with voltage fluctuations
    power_kw = (voltages * currents * power_factors) / 1000.0

    # C. Severe hardware/grid trip faults (fault_flag=1 with zero or extreme spike draw)
    trip_indices = np.random.choice(num_rows, size=int(num_rows * 0.01), replace=False)
    fault_flag[trip_indices] = 1

    # Round to realistic precision
    voltages = np.round(voltages, 1)
    currents = np.round(currents, 2)
    power_kw = np.round(power_kw, 3)

    # D. Inject dirty data for 01_clean.pig:
    # - Nulls / empty values in ~1% of rows
    null_voltage_idx = np.random.choice(num_rows, size=int(num_rows * 0.005), replace=False)
    null_power_idx = np.random.choice(num_rows, size=int(num_rows * 0.005), replace=False)

    # - Negative / corrupt outliers in ~0.5% of rows
    corrupt_idx = np.random.choice(num_rows, size=int(num_rows * 0.005), replace=False)
    power_kw[corrupt_idx] = -99.9  # Invalid negative readings to be filtered by Pig

    df = pd.DataFrame({
        "timestamp": timestamps,
        "meter_id": row_meters,
        "region": row_regions,
        "consumer_type": row_types,
        "voltage": voltages,
        "current": currents,
        "power_kw": power_kw,
        "fault_flag": fault_flag
    })

    # Set nulls
    df.loc[null_voltage_idx, "voltage"] = np.nan
    df.loc[null_power_idx, "power_kw"] = np.nan

    os.makedirs(os.path.dirname(output_file), exist_ok=True)
    df.to_csv(output_file, index=False)
    file_size_mb = os.path.getsize(output_file) / (1024 * 1024)
    print(f"[OK] Generated {len(df):,} records saved to {output_file} ({file_size_mb:.2f} MB)")
    print(f"     - Normal rows: {(df['fault_flag'] == 0).sum():,}")
    print(f"     - Fault/Anomaly rows: {(df['fault_flag'] == 1).sum():,}")
    print(f"     - Injected null voltages: {len(null_voltage_idx):,}")
    print(f"     - Injected invalid negative powers: {len(corrupt_idx):,}")
    return df

if __name__ == "__main__":
    generate_region_info("data/region_info.csv")
    generate_smart_meter_dataset(num_rows=500000, output_file="data/smart_meter_data.csv")
