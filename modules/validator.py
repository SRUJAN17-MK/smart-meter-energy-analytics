"""
Dataset Validation Module for Energy and Smart Meter Data.
Validates schemas, data types, missing records, and anomalous values.
"""

from typing import Dict, Any, Tuple
import pandas as pd
import numpy as np


REQUIRED_COLUMNS = ["meter_id", "region", "date", "energy_kwh"]
OPTIONAL_COLUMNS = ["voltage", "current"]


def validate_energy_dataset(df: pd.DataFrame) -> Tuple[bool, Dict[str, Any]]:
    """
    Validates an uploaded or selected DataFrame.
    Returns:
        (is_valid: bool, report: dict)
    """
    report = {
        "is_valid": True,
        "errors": [],
        "warnings": [],
        "total_rows": len(df),
        "total_columns": len(df.columns),
        "column_info": {},
        "missing_values": {},
        "summary": {}
    }
    
    # 1. Row count check
    if len(df) == 0:
        report["is_valid"] = False
        report["errors"].append("The dataset is empty (0 rows).")
        return False, report
        
    # 2. Check required columns
    missing_cols = [col for col in REQUIRED_COLUMNS if col not in df.columns]
    if missing_cols:
        report["is_valid"] = False
        report["errors"].append(f"Missing mandatory column(s): {', '.join(missing_cols)}")
        return False, report
        
    # 3. Check data types and parse dates
    try:
        pd.to_datetime(df["date"])
    except Exception as e:
        report["warnings"].append(f"Some dates could not be parsed standardly: {str(e)}")

    # 4. Numeric check for energy_kwh
    non_numeric_energy = pd.to_numeric(df["energy_kwh"], errors="coerce").isna().sum()
    if non_numeric_energy > 0:
        report["errors"].append(f"Found {non_numeric_energy} non-numeric values in 'energy_kwh'.")
        report["is_valid"] = False

    # 5. Missing values scan
    for col in df.columns:
        null_count = int(df[col].isna().sum())
        report["missing_values"][col] = null_count
        report["column_info"][col] = {
            "dtype": str(df[col].dtype),
            "null_count": null_count,
            "unique_count": int(df[col].nunique())
        }
        if null_count > 0 and col in REQUIRED_COLUMNS:
            report["warnings"].append(f"Column '{col}' has {null_count} missing (NULL/NaN) values.")

    # 6. Negative values check
    numeric_energy = pd.to_numeric(df["energy_kwh"], errors="coerce").dropna()
    negative_energy = (numeric_energy < 0).sum()
    if negative_energy > 0:
        report["warnings"].append(f"Found {negative_energy} negative values in energy consumption (energy_kwh).")

    # 7. Voltage / Current checks
    if "voltage" in df.columns:
        v_numeric = pd.to_numeric(df["voltage"], errors="coerce").dropna()
        anomalous_v = ((v_numeric < 150) | (v_numeric > 300)).sum()
        if anomalous_v > 0:
            report["warnings"].append(f"{anomalous_v} readings have unusual voltage levels outside 150V-300V range.")
            
    # 8. Summary statistics
    report["summary"] = {
        "distinct_meters": int(df["meter_id"].nunique()),
        "distinct_regions": int(df["region"].nunique()),
        "date_range": [str(df["date"].min()), str(df["date"].max())],
        "total_kwh": float(numeric_energy.sum()),
        "avg_kwh": float(numeric_energy.mean()) if len(numeric_energy) > 0 else 0.0,
        "max_kwh": float(numeric_energy.max()) if len(numeric_energy) > 0 else 0.0,
        "min_kwh": float(numeric_energy.min()) if len(numeric_energy) > 0 else 0.0,
    }
    
    return report["is_valid"], report


def clean_energy_dataset(df: pd.DataFrame) -> pd.DataFrame:
    """
    Cleans dataset by dropping completely null rows and coercing types.
    """
    cleaned = df.copy()
    cleaned = cleaned.dropna(subset=["meter_id", "energy_kwh", "date"])
    cleaned["energy_kwh"] = pd.to_numeric(cleaned["energy_kwh"], errors="coerce").fillna(0.0)
    if "voltage" in cleaned.columns:
        cleaned["voltage"] = pd.to_numeric(cleaned["voltage"], errors="coerce")
    if "current" in cleaned.columns:
        cleaned["current"] = pd.to_numeric(cleaned["current"], errors="coerce")
    cleaned["date"] = cleaned["date"].astype(str)
    cleaned["region"] = cleaned["region"].astype(str).str.strip().str.title()
    cleaned["meter_id"] = cleaned["meter_id"].astype(str).str.strip().str.upper()
    return cleaned
