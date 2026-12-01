"""
visualize.py: Generates Publication-Quality Matplotlib Analytical Charts
for Energy and Power Grid Big Data Project.
Generates:
  1. Regional Power Consumption & Grid Capacity
  2. 24-Hour Diurnal Hourly Load Curve by Consumer Type
  3. Top Peak Grid Load Incidents
  4. Regional Voltage Fluctuation & Fault Anomaly Distribution
  5. UDF Load Tier Distribution
"""

import os
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.ticker as ticker

# Configure matplotlib aesthetic styling
plt.rcParams['font.family'] = 'sans-serif'
plt.rcParams['font.sans-serif'] = ['DejaVu Sans', 'Arial', 'Helvetica']
plt.rcParams['axes.edgecolor'] = '#cbd5e1'
plt.rcParams['axes.linewidth'] = 1.0
plt.rcParams['grid.color'] = '#f1f5f9'
plt.rcParams['grid.linestyle'] = '--'

CHARTS_DIR = "charts"
OUTPUT_DIR = "output"

def plot_regional_consumption():
    path = os.path.join(OUTPUT_DIR, "06_join.csv")
    if not os.path.exists(path):
        path = os.path.join(OUTPUT_DIR, "02_consumption.csv")
        df_raw = pd.read_csv(path)
        df = df_raw.groupby("region")["total_power_kw"].sum().reset_index()
    else:
        df = pd.read_csv(path)

    fig, ax1 = plt.subplots(figsize=(9, 5.5), dpi=300)
    
    colors = ['#1b5e20', '#2e7d32', '#388e3c', '#43a047', '#66bb6a']
    bars = ax1.bar(df["region"], df["total_power_kw"] / 1000.0, color=colors, width=0.55, edgecolor='#0f3813', linewidth=1.2, zorder=3)
    
    ax1.set_title("Total Regional Active Power Demand (Apache Pig Output)", fontsize=13, fontweight='bold', pad=14, color='#0f172a')
    ax1.set_xlabel("Electrical Grid Region", fontsize=11, fontweight='semibold', labelpad=8, color='#334155')
    ax1.set_ylabel("Total Consumed Power (Megawatts - MW)", fontsize=11, fontweight='semibold', labelpad=8, color='#334155')
    ax1.grid(True, axis='y', zorder=0)

    # Bar value labels
    for bar in bars:
        h = bar.get_height()
        ax1.annotate(f"{h:,.1f} MW",
                     xy=(bar.get_x() + bar.get_width() / 2, h),
                     xytext=(0, 4), textcoords="offset points",
                     ha='center', va='bottom', fontsize=9.5, fontweight='bold', color='#1e293b')

    # Secondary line for average power if available
    if "grid_capacity_mw" in df.columns:
        ax2 = ax1.twinx()
        ax2.plot(df["region"], df["grid_capacity_mw"], color='#dc2626', marker='s', linewidth=2.0, label='Substation Capacity (MW)', zorder=4)
        ax2.set_ylabel("Substation Rated Capacity (MW)", color='#dc2626', fontsize=10, fontweight='semibold')
        ax2.tick_params(axis='y', labelcolor='#dc2626')
        ax2.legend(loc='upper right', frameon=True, facecolor='#ffffff', edgecolor='#cbd5e1')

    plt.tight_layout()
    out_file = os.path.join(CHARTS_DIR, "01_regional_consumption.png")
    plt.savefig(out_file)
    plt.close()
    print(f"[OK] Generated: {out_file}")

def plot_hourly_load_curve():
    path = os.path.join(OUTPUT_DIR, "02_consumption.csv")
    df = pd.read_csv(path)

    # Aggregate total power per hour and consumer type
    hourly = df.groupby(["hour", "consumer_type"])["total_power_kw"].sum().reset_index()
    hourly["hour"] = hourly["hour"].astype(int)
    hourly = hourly.sort_values(by="hour")

    fig, ax = plt.subplots(figsize=(10, 5.5), dpi=300)
    
    palette = {"Residential": "#2563eb", "Commercial": "#d97706", "Industrial": "#16a34a"}
    markers = {"Residential": "o", "Commercial": "^", "Industrial": "s"}

    for ctype in ["Residential", "Commercial", "Industrial"]:
        sub = hourly[hourly["consumer_type"] == ctype]
        ax.plot(sub["hour"], sub["total_power_kw"] / 1000.0,
                label=f"{ctype} Load", color=palette.get(ctype, "#000"),
                marker=markers.get(ctype, "o"), linewidth=2.2, markersize=5.5)

    ax.set_title("24-Hour Diurnal Grid Load Curve by Consumer Type", fontsize=13, fontweight='bold', pad=14, color='#0f172a')
    ax.set_xlabel("Hour of Day (00:00 to 23:00)", fontsize=11, fontweight='semibold', labelpad=8, color='#334155')
    ax.set_ylabel("Aggregated Load (Megawatts - MW)", fontsize=11, fontweight='semibold', labelpad=8, color='#334155')
    ax.set_xticks(range(0, 24, 2))
    ax.set_xticklabels([f"{h:02d}:00" for h in range(0, 24, 2)])
    ax.grid(True)
    ax.legend(title="Consumer Sector", frameon=True, facecolor='#ffffff', edgecolor='#cbd5e1')

    plt.tight_layout()
    out_file = os.path.join(CHARTS_DIR, "02_hourly_load_curve.png")
    plt.savefig(out_file)
    plt.close()
    print(f"[OK] Generated: {out_file}")

def plot_peak_loads():
    path = os.path.join(OUTPUT_DIR, "03_peak_load.csv")
    df = pd.read_csv(path)
    df["label"] = df["region"] + " (" + df["date_str"] + " " + df["hour"].astype(str).str.zfill(2) + ":00)"
    df = df.sort_values(by="total_grid_load_kw", ascending=True)

    fig, ax = plt.subplots(figsize=(10, 5.5), dpi=300)
    y_pos = range(len(df))
    bars = ax.barh(y_pos, df["total_grid_load_kw"], color='#b91c1c', edgecolor='#7f1d1d', height=0.6, zorder=3)
    
    ax.set_yticks(y_pos)
    ax.set_yticklabels(df["label"], fontsize=9.5, color='#1e293b')
    ax.set_title("Top 10 Critical Peak-Load Grid Incidents", fontsize=13, fontweight='bold', pad=14, color='#0f172a')
    ax.set_xlabel("Total System Surge Load (Kilowatts - kW)", fontsize=11, fontweight='semibold', labelpad=8, color='#334155')
    ax.grid(True, axis='x', zorder=0)

    for bar in bars:
        w = bar.get_width()
        ax.annotate(f"{w:,.0f} kW",
                    xy=(w, bar.get_y() + bar.get_height() / 2),
                    xytext=(5, 0), textcoords="offset points",
                    ha='left', va='center', fontsize=9, fontweight='bold', color='#1e293b')

    plt.tight_layout()
    out_file = os.path.join(CHARTS_DIR, "03_peak_loads.png")
    plt.savefig(out_file)
    plt.close()
    print(f"[OK] Generated: {out_file}")

def plot_fault_counts():
    path = os.path.join(OUTPUT_DIR, "04_anomaly.csv")
    df = pd.read_csv(path)

    # Pivot for stacked or grouped bar
    piv = df.pivot(index="region", columns="anomaly_type", values="incident_count").fillna(0)
    
    fig, ax = plt.subplots(figsize=(9.5, 5.5), dpi=300)
    color_map = {
        "UNDERVOLTAGE_SAG": "#eab308",
        "OVERVOLTAGE_SURGE": "#ef4444",
        "EQUIPMENT_TRIP": "#6366f1"
    }
    col_colors = [color_map.get(c, "#94a3b8") for c in piv.columns]
    
    piv.plot(kind="bar", stacked=True, ax=ax, color=col_colors, edgecolor='#1e293b', width=0.55, zorder=3)
    
    ax.set_title("Regional Electrical Anomaly & Fault Telemetry Breakdown", fontsize=13, fontweight='bold', pad=14, color='#0f172a')
    ax.set_xlabel("Grid Substation Region", fontsize=11, fontweight='semibold', labelpad=8, color='#334155')
    ax.set_ylabel("Anomaly Events Count", fontsize=11, fontweight='semibold', labelpad=8, color='#334155')
    ax.grid(True, axis='y', zorder=0)
    ax.legend(title="Anomaly Classification", frameon=True, facecolor='#ffffff', edgecolor='#cbd5e1')
    plt.xticks(rotation=0)

    plt.tight_layout()
    out_file = os.path.join(CHARTS_DIR, "04_fault_counts.png")
    plt.savefig(out_file)
    plt.close()
    print(f"[OK] Generated: {out_file}")

def plot_udf_load_tiers():
    path = os.path.join(OUTPUT_DIR, "08_udf_classification.csv")
    if not os.path.exists(path):
        return
    df = pd.read_csv(path)
    piv = df.pivot(index="consumer_type", columns="load_tier", values="reading_count").fillna(0)

    fig, ax = plt.subplots(figsize=(8.5, 5.0), dpi=300)
    colors = {"LOW": "#10b981", "MEDIUM": "#f59e0b", "HIGH": "#ef4444"}
    use_cols = [c for c in ["LOW", "MEDIUM", "HIGH"] if c in piv.columns]
    
    piv[use_cols].plot(kind="bar", stacked=True, ax=ax, color=[colors[c] for c in use_cols], edgecolor='#0f172a', width=0.5, zorder=3)
    ax.set_title("Load Tier Distribution Categorized by Custom Pig UDF", fontsize=13, fontweight='bold', pad=14, color='#0f172a')
    ax.set_xlabel("Consumer Profile", fontsize=11, fontweight='semibold', labelpad=8, color='#334155')
    ax.set_ylabel("Reading Events Count", fontsize=11, fontweight='semibold', labelpad=8, color='#334155')
    ax.grid(True, axis='y', zorder=0)
    ax.legend(title="UDF Load Category", frameon=True, facecolor='#ffffff', edgecolor='#cbd5e1')
    plt.xticks(rotation=0)

    plt.tight_layout()
    out_file = os.path.join(CHARTS_DIR, "05_udf_load_tiers.png")
    plt.savefig(out_file)
    plt.close()
    print(f"[OK] Generated: {out_file}")

def generate_all_visualizations():
    os.makedirs(CHARTS_DIR, exist_ok=True)
    print("[*] Generating Analytical Visualizations...")
    plot_regional_consumption()
    plot_hourly_load_curve()
    plot_peak_loads()
    plot_fault_counts()
    plot_udf_load_tiers()
    print("[SUCCESS] All 5 Visualizations Successfully Generated in charts/!")

if __name__ == "__main__":
    generate_all_visualizations()
