"""
Data Generator for Energy and Power Grid Smart Meter Readings.
Generates realistic electricity consumption datasets across multiple regions.
"""

import os
import random
from datetime import datetime, timedelta
import pandas as pd


REGIONS = ["North", "South", "East", "West", "Central"]

# Profile characteristics for realistic data variance
REGION_PROFILES = {
    "North": {"base_kwh": 140, "variance": 45, "voltage_nom": 230, "voltage_var": 5},
    "South": {"base_kwh": 165, "variance": 50, "voltage_nom": 225, "voltage_var": 6},
    "East":  {"base_kwh": 110, "variance": 35, "voltage_nom": 235, "voltage_var": 4},
    "West":  {"base_kwh": 190, "variance": 60, "voltage_nom": 220, "voltage_var": 7},
    "Central": {"base_kwh": 175, "variance": 55, "voltage_nom": 228, "voltage_var": 5},
}


def generate_energy_dataset(
    num_meters: int = 50,
    days: int = 14,
    start_date: str = "2026-01-01",
    output_path: str = None,
    seed: int = 42
) -> pd.DataFrame:
    """
    Generate synthetic smart meter records.
    Fields:
      - meter_id (e.g., M1001 to M1050)
      - region (North, South, East, West, Central)
      - date (YYYY-MM-DD)
      - energy_kwh (kWh consumed that day)
      - voltage (Nominal AC voltage in Volts)
      - current (Current draw in Amperes)
    """
    random.seed(seed)
    start_dt = datetime.strptime(start_date, "%Y-%m-%d")
    
    # Assign meters to regions
    meter_region_map = {}
    for i in range(1, num_meters + 1):
        mid = f"M{1000 + i}"
        meter_region_map[mid] = random.choice(REGIONS)
    
    records = []
    
    for day_offset in range(days):
        current_dt = start_dt + timedelta(days=day_offset)
        date_str = current_dt.strftime("%Y-%m-%d")
        
        # Weekend or weekday seasonal factor
        is_weekend = current_dt.weekday() >= 5
        day_factor = 1.15 if is_weekend else 1.0
        
        for mid, region in meter_region_map.items():
            profile = REGION_PROFILES[region]
            
            # Meter personality (some meters are heavy commercial, some light residential)
            meter_factor = 0.7 + (int(mid[1:]) % 10) * 0.08
            
            # Base kWh with noise
            noise = random.gauss(0, profile["variance"] * 0.25)
            kwh = round(max(15.0, (profile["base_kwh"] * day_factor * meter_factor) + noise), 2)
            
            # Voltage fluctuation
            voltage = round(profile["voltage_nom"] + random.uniform(-profile["voltage_var"], profile["voltage_var"]), 1)
            
            # Current calculation approximated from power: P = V * I * pf * hours, or direct current draw
            # For a daily active load, average current draw:
            current = round(max(1.2, (kwh * 1000) / (voltage * 24 * 0.9)), 2)
            
            records.append({
                "meter_id": mid,
                "region": region,
                "date": date_str,
                "energy_kwh": kwh,
                "voltage": voltage,
                "current": current
            })
            
    df = pd.DataFrame(records)
    
    if output_path:
        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        df.to_csv(output_path, index=False)
        print(f"Generated {len(df)} records and saved to {output_path}")
        
    return df


if __name__ == "__main__":
    out_dir = os.path.join(os.path.dirname(__file__), "..", "data")
    out_file = os.path.join(out_dir, "energy_consumption_sample.csv")
    df = generate_energy_dataset(num_meters=60, days=12, output_path=out_file)
    print(df.head())
