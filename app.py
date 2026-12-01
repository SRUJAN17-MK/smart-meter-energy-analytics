"""
Energy and Power Grid Data Analytics:
An Apache Pig Approach to Distributed Storage and Retrieval System.
Streamlit Application for Big Data Technology Mini-Project Demonstration.
"""

import os
import io
import time
import pandas as pd
import numpy as np
import streamlit as st
import plotly.express as px
import plotly.graph_objects as go

from modules.data_generator import generate_energy_dataset, REGIONS
from modules.validator import validate_energy_dataset, clean_energy_dataset
from modules.hdfs_client import HDFSManager
from modules.pig_engine import PigEngine, TASKS
from modules.report_generator import generate_executive_report


# ==============================================================================
# Page Configuration & Styling
# ==============================================================================
st.set_page_config(
    page_title="Energy & Power Grid Analytics | Apache Pig & HDFS",
    page_icon="⚡",
    layout="wide",
    initial_sidebar_state="expanded"
)

CUSTOM_CSS = """
<style>
    /* Clean Light Theme with Grid Green accents */
    :root {
        --primary-green: #1b5e20;
        --accent-green: #2e7d32;
        --light-green: #e8f5e9;
        --border-color: #e0e0e0;
        --text-dark: #1e293b;
    }
    
    .main {
        background-color: #fafbfc;
    }
    
    .stApp {
        color: #1e293b;
    }

    /* Metric Card Styling */
    .metric-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 16px 20px;
        box-shadow: 0 1px 3px rgba(0,0,0,0.04);
        margin-bottom: 12px;
        border-left: 4px solid #2e7d32;
    }
    .metric-card h4 {
        margin: 0;
        font-size: 0.85rem;
        color: #64748b;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }
    .metric-card .metric-val {
        font-size: 1.7rem;
        font-weight: 700;
        color: #0f172a;
        margin: 6px 0;
    }
    .metric-card .metric-sub {
        font-size: 0.8rem;
        color: #475569;
    }

    /* Engine Status Badges */
    .badge-live {
        background-color: #dcfce7;
        color: #166534;
        padding: 4px 10px;
        border-radius: 6px;
        font-size: 0.8rem;
        font-weight: 600;
        display: inline-block;
        border: 1px solid #86efac;
    }
    .badge-simulated {
        background-color: #fef3c7;
        color: #92400e;
        padding: 4px 10px;
        border-radius: 6px;
        font-size: 0.8rem;
        font-weight: 600;
        display: inline-block;
        border: 1px solid #fcd34d;
    }

    /* Section Headers */
    .section-title {
        font-size: 1.3rem;
        font-weight: 600;
        color: #0f172a;
        border-bottom: 2px solid #e2e8f0;
        padding-bottom: 8px;
        margin-top: 18px;
        margin-bottom: 16px;
    }

    /* Code block container */
    .pig-code-box {
        background-color: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        padding: 12px;
        font-family: 'Courier New', monospace;
    }

    /* ============================================================
       Glassmorphism Effect — Sidebar Navigation Radio Buttons ONLY
       ============================================================ */

    /* Target each radio option label inside the sidebar */
    [data-testid="stSidebar"] [role="radiogroup"] label[data-baseweb="radio"] {
        background: rgba(255, 255, 255, 0.06) !important;
        backdrop-filter: blur(18px) !important;
        -webkit-backdrop-filter: blur(18px) !important;
        border: 1px solid rgba(255, 255, 255, 0.10) !important;
        border-radius: 10px !important;
        transition: transform 250ms cubic-bezier(0.22, 1, 0.36, 1),
                    background 250ms ease,
                    border-color 250ms ease,
                    box-shadow 250ms ease !important;
        position: relative !important;
        cursor: pointer !important;
    }

    /* Hover: gentle lift + glass shine + soft glow */
    [data-testid="stSidebar"] [role="radiogroup"] label[data-baseweb="radio"]:hover {
        transform: translateY(-2px) !important;
        background: rgba(255, 255, 255, 0.11) !important;
        border-color: rgba(46, 125, 50, 0.30) !important;
        box-shadow: 0 6px 20px -4px rgba(46, 125, 50, 0.12),
                    0 2px 8px rgba(0, 0, 0, 0.06),
                    inset 0 1px 0 rgba(255, 255, 255, 0.15) !important;
    }

    /* Active / Click press-down spring effect */
    [data-testid="stSidebar"] [role="radiogroup"] label[data-baseweb="radio"]:active {
        transform: translateY(0px) scale(0.98) !important;
        transition-duration: 80ms !important;
    }

    /* Selected / Active button: subtle glass highlight with left accent */
    [data-testid="stSidebar"] [role="radiogroup"] label[data-baseweb="radio"]:has(input:checked) {
        background: rgba(46, 125, 50, 0.10) !important;
        border-color: rgba(46, 125, 50, 0.28) !important;
        box-shadow: inset 3.5px 0 0 0 #2e7d32,
                    0 4px 16px -3px rgba(46, 125, 50, 0.14),
                    inset 0 1px 0 rgba(255, 255, 255, 0.12) !important;
    }

    /* Smooth reduced-motion fallback */
    @media (prefers-reduced-motion: reduce) {
        [data-testid="stSidebar"] [role="radiogroup"] label[data-baseweb="radio"],
        [data-testid="stSidebar"] [role="radiogroup"] label[data-baseweb="radio"]:hover,
        [data-testid="stSidebar"] [role="radiogroup"] label[data-baseweb="radio"]:active {
            transform: none !important;
            transition-duration: 0ms !important;
        }
    }
</style>
"""
st.markdown(CUSTOM_CSS, unsafe_allow_html=True)


# ==============================================================================
# Initialize Session State
# ==============================================================================
@st.cache_resource
def get_hdfs_manager():
    return HDFSManager()

@st.cache_resource
def get_pig_engine():
    return PigEngine()

hdfs_mgr = get_hdfs_manager()
pig_engine = get_pig_engine()

# Load default sample dataset if not present
SAMPLE_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "data", "energy_consumption_sample.csv"))

if "dataset" not in st.session_state:
    if os.path.exists(SAMPLE_PATH):
        df_init = pd.read_csv(SAMPLE_PATH)
        st.session_state["dataset"] = df_init
        st.session_state["dataset_name"] = "energy_consumption_sample.csv"
        st.session_state["dataset_path"] = SAMPLE_PATH
    else:
        df_init = generate_energy_dataset(output_path=SAMPLE_PATH)
        st.session_state["dataset"] = df_init
        st.session_state["dataset_name"] = "energy_consumption_sample.csv"
        st.session_state["dataset_path"] = SAMPLE_PATH

if "dataset_valid" not in st.session_state:
    is_v, rep = validate_energy_dataset(st.session_state["dataset"])
    st.session_state["dataset_valid"] = is_v
    st.session_state["validation_report"] = rep


# ==============================================================================
# Sidebar Navigation
# ==============================================================================
with st.sidebar:
    st.markdown("### ⚡ Grid Analytics System")
    st.caption("College BDT Mini-Project (Apache Pig & HDFS)")
    st.markdown("---")

    page = st.radio(
        "Navigation Menu",
        [
            "📊 Dashboard",
            "📁 Dataset Management",
            "🗄️ HDFS Storage",
            "🐷 Pig Analytics",
            "🔍 Data Retrieval",
            "📑 Reports"
        ],
        index=0
    )

    st.markdown("---")
    st.markdown("#### ⚙️ Cluster Architecture Status")
    
    # HDFS status badge
    if hdfs_mgr.is_live:
        st.markdown('<span class="badge-live">● Live Hadoop HDFS Active</span>', unsafe_allow_html=True)
    else:
        st.markdown('<span class="badge-simulated">⚠ Local HDFS Simulation</span>', unsafe_allow_html=True)
        st.caption("Hadoop binary not in PATH. Running transparent local block simulation.")

    # Pig status badge
    if pig_engine.is_live:
        st.markdown('<span class="badge-live">● Live Apache Pig Active</span>', unsafe_allow_html=True)
    else:
        st.markdown('<span class="badge-simulated">⚠ Pig Latin Simulator</span>', unsafe_allow_html=True)
        st.caption("Educational relational engine executing authentic Pig Latin semantics.")

    st.markdown("---")
    st.caption("Energy & Power Grid Data Analytics v1.0\nBig Data Technology Mini-Project")


# ==============================================================================
# Helper UI functions
# ==============================================================================
def render_metric_card(title: str, value: str, subtext: str = ""):
    return f"""
    <div class="metric-card">
        <h4>{title}</h4>
        <div class="metric-val">{value}</div>
        <div class="metric-sub">{subtext}</div>
    </div>
    """


# ==============================================================================
# PAGE 1: DASHBOARD
# ==============================================================================
if page == "📊 Dashboard":
    st.title("⚡ Power Grid Electricity Consumption Dashboard")
    st.caption("Real-time distributed analytics summary across smart meter infrastructure.")

    df = st.session_state["dataset"].copy()

    # --- Global Dashboard Filters ---
    st.markdown('<div class="section-title">🔍 Interactive Filters</div>', unsafe_allow_html=True)
    f_col1, f_col2, f_col3 = st.columns([1.5, 2, 1.5])
    
    all_regions = sorted(df["region"].dropna().unique().tolist())
    with f_col1:
        selected_regions = st.multiselect("Select Regions", all_regions, default=all_regions)
    
    min_date = pd.to_datetime(df["date"]).min()
    max_date = pd.to_datetime(df["date"]).max()
    with f_col2:
        date_range = st.date_input(
            "Select Date Range",
            value=(min_date, max_date),
            min_value=min_date,
            max_value=max_date
        )

    # Apply filters
    filtered_df = df[df["region"].isin(selected_regions)].copy()
    if isinstance(date_range, (tuple, list)) and len(date_range) == 2:
        start_d, end_d = date_range
        filtered_df["date_dt"] = pd.to_datetime(filtered_df["date"])
        filtered_df = filtered_df[
            (filtered_df["date_dt"] >= pd.to_datetime(start_d)) &
            (filtered_df["date_dt"] <= pd.to_datetime(end_d))
        ]

    with f_col3:
        st.metric(
            label="Active Records in Scope",
            value=f"{len(filtered_df):,} / {len(df):,}",
            delta=f"{round((len(filtered_df)/len(df))*100, 1)}% of total"
        )

    if filtered_df.empty:
        st.warning("No records match the selected filter criteria. Please broaden your selection.")
        st.stop()

    # --- KPI Metric Cards ---
    st.markdown('<div class="section-title">📈 Grid Core Performance Indicators</div>', unsafe_allow_html=True)
    
    tot_kwh = filtered_df["energy_kwh"].sum()
    tot_meters = filtered_df["meter_id"].nunique()
    avg_kwh = filtered_df["energy_kwh"].mean()
    
    # Regional max
    reg_grp = filtered_df.groupby("region")["energy_kwh"].sum()
    highest_reg = reg_grp.idxmax() if not reg_grp.empty else "N/A"
    highest_reg_val = reg_grp.max() if not reg_grp.empty else 0
    
    # Peak usage record
    peak_record = filtered_df.loc[filtered_df["energy_kwh"].idxmax()]

    m1, m2, m3, m4, m5 = st.columns(5)
    with m1:
        st.markdown(render_metric_card("Total Consumption", f"{tot_kwh:,.1f} kWh", f"{len(filtered_df):,} meter days recorded"), unsafe_allow_html=True)
    with m2:
        st.markdown(render_metric_card("Monitored Meters", f"{tot_meters:,}", f"Across {len(selected_regions)} regions"), unsafe_allow_html=True)
    with m3:
        st.markdown(render_metric_card("Average Consumption", f"{avg_kwh:.2f} kWh", "Per meter-day reading"), unsafe_allow_html=True)
    with m4:
        st.markdown(render_metric_card("Top Region", f"{highest_reg}", f"{highest_reg_val:,.1f} kWh total"), unsafe_allow_html=True)
    with m5:
        st.markdown(render_metric_card("Peak Usage Record", f"{peak_record['energy_kwh']:.1f} kWh", f"Meter {peak_record['meter_id']} ({peak_record['date']})"), unsafe_allow_html=True)

    # --- Visualizations ---
    st.markdown('<div class="section-title">📊 Visual Energy Analytics</div>', unsafe_allow_html=True)

    v_col1, v_col2 = st.columns(2)
    
    with v_col1:
        st.markdown("##### 1. Region-Wise Total & Average Consumption")
        reg_df = filtered_df.groupby("region").agg(
            total_kwh=("energy_kwh", "sum"),
            avg_kwh=("energy_kwh", "mean"),
            meters=("meter_id", "nunique")
        ).reset_index().sort_values(by="total_kwh", ascending=False)

        fig_bar = px.bar(
            reg_df,
            x="region",
            y="total_kwh",
            color="avg_kwh",
            color_continuous_scale="Greens",
            text="total_kwh",
            labels={"region": "Grid Region", "total_kwh": "Total Energy (kWh)", "avg_kwh": "Avg kWh"},
            title="Total Consumption by Region (Bar Color = Average Daily Draw)"
        )
        fig_bar.update_traces(texttemplate='%{text:,.0f} kWh', textposition='outside')
        fig_bar.update_layout(height=380, margin=dict(l=20, r=20, t=40, b=20), plot_bgcolor="#ffffff")
        st.plotly_chart(fig_bar, use_container_width=True)

    with v_col2:
        st.markdown("##### 2. Daily Grid Consumption Trend")
        daily_df = filtered_df.groupby("date").agg(
            total_kwh=("energy_kwh", "sum"),
            avg_kwh=("energy_kwh", "mean"),
            peak_kwh=("energy_kwh", "max")
        ).reset_index().sort_values(by="date")

        fig_line = go.Figure()
        fig_line.add_trace(go.Scatter(
            x=daily_df["date"],
            y=daily_df["total_kwh"],
            mode="lines+markers",
            name="Daily Total kWh",
            line=dict(color="#1b5e20", width=3),
            marker=dict(size=6)
        ))
        fig_line.add_trace(go.Scatter(
            x=daily_df["date"],
            y=daily_df["avg_kwh"] * tot_meters,
            mode="lines",
            name="Baseline Baseline Expected",
            line=dict(color="#94a3b8", dash="dot")
        ))
        fig_line.update_layout(
            title="Temporal Grid Load Profile Across Monitored Days",
            xaxis_title="Date",
            yaxis_title="Energy (kWh)",
            height=380,
            margin=dict(l=20, r=20, t=40, b=20),
            plot_bgcolor="#ffffff",
            legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1)
        )
        st.plotly_chart(fig_line, use_container_width=True)

    v_col3, v_col4 = st.columns(2)
    
    with v_col3:
        st.markdown("##### 3. Top 10 Highest-Consuming Meters")
        top_meters = filtered_df.groupby(["meter_id", "region"]).agg(
            total_kwh=("energy_kwh", "sum")
        ).reset_index().sort_values(by="total_kwh", ascending=False).head(10)

        fig_top = px.bar(
            top_meters,
            x="total_kwh",
            y="meter_id",
            color="region",
            orientation="h",
            text="total_kwh",
            labels={"meter_id": "Smart Meter ID", "total_kwh": "Total Consumption (kWh)", "region": "Region"},
            title="Top 10 Heavy Load Consumers (Ranked by Pig ORDER BY DESC)"
        )
        fig_top.update_traces(texttemplate='%{text:,.1f} kWh', textposition='outside')
        fig_top.update_layout(
            yaxis=dict(autorange="reversed"),
            height=380,
            margin=dict(l=20, r=20, t=40, b=20),
            plot_bgcolor="#ffffff"
        )
        st.plotly_chart(fig_top, use_container_width=True)

    with v_col4:
        st.markdown("##### 4. Energy Consumption Distribution")
        fig_hist = px.histogram(
            filtered_df,
            x="energy_kwh",
            nbins=30,
            color="region",
            marginal="box",
            labels={"energy_kwh": "Energy Consumption (kWh)"},
            title="Histogram & Boxplot Distribution of Meter Readings"
        )
        fig_hist.update_layout(
            height=380,
            margin=dict(l=20, r=20, t=40, b=20),
            plot_bgcolor="#ffffff",
            barmode="overlay"
        )
        fig_hist.update_traces(opacity=0.75)
        st.plotly_chart(fig_hist, use_container_width=True)


# ==============================================================================
# PAGE 2: DATASET MANAGEMENT
# ==============================================================================
elif page == "📁 Dataset Management":
    st.title("📁 Energy Dataset Management")
    st.caption("Upload, validate, inspect, and prepare electricity consumption datasets for HDFS ingestion.")

    tab_upload, tab_generate, tab_preview = st.tabs(["📤 Upload Dataset", "🎲 Generate Sample Dataset", "📋 Active Dataset Preview"])

    with tab_upload:
        st.markdown("#### Upload Smart Meter CSV Dataset")
        uploaded_file = st.file_uploader("Choose a CSV file", type=["csv"])
        
        if uploaded_file is not None:
            try:
                uploaded_df = pd.read_csv(uploaded_file)
                st.success(f"File uploaded successfully: {uploaded_file.name} ({len(uploaded_df):,} rows)")
                
                # Validation check
                is_valid, report = validate_energy_dataset(uploaded_df)
                
                if is_valid:
                    st.success("✅ Dataset Schema Validation Passed!")
                else:
                    st.error("❌ Dataset Schema Validation Failed!")
                    for err in report["errors"]:
                        st.markdown(f"- 🔴 {err}")

                if report["warnings"]:
                    with st.expander("⚠️ View Validation Warnings"):
                        for w in report["warnings"]:
                            st.markdown(f"- {w}")

                # Button to set as active
                if st.button("Set as Active Working Dataset", key="btn_set_active"):
                    cleaned_df = clean_energy_dataset(uploaded_df)
                    st.session_state["dataset"] = cleaned_df
                    st.session_state["dataset_name"] = uploaded_file.name
                    st.session_state["dataset_valid"] = is_valid
                    st.session_state["validation_report"] = report
                    # Save local copy
                    saved_path = os.path.join(os.path.dirname(SAMPLE_PATH), uploaded_file.name)
                    cleaned_df.to_csv(saved_path, index=False)
                    st.session_state["dataset_path"] = saved_path
                    st.success("Active dataset updated successfully!")
                    st.rerun()

            except Exception as e:
                st.error(f"Error parsing uploaded file: {str(e)}")

    with tab_generate:
        st.markdown("#### Generate Synthetic Power Grid Dataset")
        st.caption("Create a new calibrated dataset with custom meters and monitoring durations.")
        
        g_c1, g_c2, g_c3 = st.columns(3)
        with g_c1:
            gen_meters = st.slider("Number of Smart Meters", min_value=10, max_value=150, value=50, step=5)
        with g_c2:
            gen_days = st.slider("Monitoring Duration (Days)", min_value=7, max_value=60, value=14, step=1)
        with g_c3:
            gen_seed = st.number_input("Random Seed", value=42, step=1)

        if st.button("Generate & Apply Dataset", key="btn_gen"):
            with st.spinner("Simulating smart meter load and power grid telemetry..."):
                gen_df = generate_energy_dataset(
                    num_meters=gen_meters,
                    days=gen_days,
                    output_path=SAMPLE_PATH,
                    seed=int(gen_seed)
                )
                is_v, rep = validate_energy_dataset(gen_df)
                st.session_state["dataset"] = gen_df
                st.session_state["dataset_name"] = f"synthetic_grid_{gen_meters}m_{gen_days}d.csv"
                st.session_state["dataset_path"] = SAMPLE_PATH
                st.session_state["dataset_valid"] = is_v
                st.session_state["validation_report"] = rep
                st.success(f"Generated {len(gen_df):,} records across {gen_meters} meters and {gen_days} days!")
                st.rerun()

    with tab_preview:
        st.markdown(f"#### Active Dataset: `{st.session_state.get('dataset_name', 'energy_consumption_sample.csv')}`")
        curr_df = st.session_state["dataset"]

        # Quick stats summary
        info_c1, info_c2, info_c3, info_c4 = st.columns(4)
        with info_c1:
            st.metric("Total Records", f"{len(curr_df):,}")
        with info_c2:
            st.metric("Unique Meters", f"{curr_df['meter_id'].nunique():,}")
        with info_c3:
            st.metric("Covered Regions", f"{curr_df['region'].nunique():,}")
        with info_c4:
            st.metric("Date Span", f"{curr_df['date'].min()} to {curr_df['date'].max()}")

        st.markdown("##### First 50 Records Preview")
        st.dataframe(curr_df.head(50), use_container_width=True)

        st.markdown("##### Column Specifications and Data Quality")
        col_summary = []
        for col in curr_df.columns:
            col_summary.append({
                "Column Name": col,
                "Data Type": str(curr_df[col].dtype),
                "Missing Values": int(curr_df[col].isna().sum()),
                "Unique Values": int(curr_df[col].nunique()),
                "Sample Value": str(curr_df[col].iloc[0]) if len(curr_df) > 0 else ""
            })
        st.table(pd.DataFrame(col_summary))


# ==============================================================================
# PAGE 3: HDFS STORAGE
# ==============================================================================
elif page == "🗄️ HDFS Storage":
    st.title("🗄️ Distributed Storage Module (Hadoop HDFS)")
    st.caption("Demonstrating distributed file storage, block replication, and NameNode/DataNode operations.")

    status = hdfs_mgr.get_cluster_status()

    # Transparent status banner
    if hdfs_mgr.is_live:
        st.success(f"✅ **Connected to Live Apache Hadoop Cluster**: {status['version']}")
    else:
        st.warning(
            "⚠️ **Local HDFS Simulation Engine Active**: "
            "Native Hadoop CLI binary (`hdfs`/`hadoop`) is not installed or configured in system PATH. "
            "This module performs an honest, fully traceable local simulation of HDFS storage, block partitioning (64MB), "
            "and 3x replication across virtual DataNodes (`DN-01`, `DN-02`, `DN-03`)."
        )

    # Storage Metadata & Overview Cards
    sc1, sc2, sc3, sc4 = st.columns(4)
    with sc1:
        st.markdown(render_metric_card("Storage Engine", status["mode"], status.get("storage_backend", "HDFS")), unsafe_allow_html=True)
    with sc2:
        st.markdown(render_metric_card("NameNode URI", status.get("namenode_uri", "hdfs://localhost:9000"), "Cluster Master Endpoint"), unsafe_allow_html=True)
    with sc3:
        st.markdown(render_metric_card("DataNodes Active", f"{len(status.get('datanodes', [])) or 3} Nodes", "Rack-aware topology"), unsafe_allow_html=True)
    with sc4:
        st.markdown(render_metric_card("Simulated Files", f"{status.get('total_files', 0)} Files", f"{status.get('total_storage_used_kb', 0)} KB managed"), unsafe_allow_html=True)

    st.markdown('<div class="section-title">📤 Upload Active Dataset to HDFS</div>', unsafe_allow_html=True)
    
    u_col1, u_col2 = st.columns([2, 1])
    with u_col1:
        hdfs_target_filename = st.text_input(
            "HDFS Target Filename",
            value=st.session_state.get("dataset_name", "energy_consumption_sample.csv")
        )
        replication_factor = st.slider("HDFS Replication Factor (-Ddfs.replication)", min_value=1, max_value=3, value=3)

    with u_col2:
        st.markdown("<br>", unsafe_allow_html=True)
        if st.button("🚀 Ingest Dataset into HDFS", key="btn_hdfs_upload"):
            with st.spinner("Executing HDFS storage pipeline..."):
                local_path = st.session_state.get("dataset_path", SAMPLE_PATH)
                try:
                    res = hdfs_mgr.upload_file(local_path, hdfs_target_filename, replication=replication_factor)
                    st.success(res["message"])
                    st.json(res)
                except Exception as e:
                    st.error(f"HDFS Ingestion failed: {str(e)}")

    st.markdown('<div class="section-title">📂 Distributed Files Stored in HDFS Namespace (`/user/bdt/energy_data/`)</div>', unsafe_allow_html=True)

    files = hdfs_mgr.list_files()
    if not files:
        st.info("No files found in HDFS namespace. Click 'Ingest Dataset into HDFS' above to store your first dataset.")
    else:
        file_df = pd.DataFrame(files)
        display_cols = [c for c in ["filename", "hdfs_uri", "size_kb", "replication", "owner", "permissions", "uploaded_at", "mode"] if c in file_df.columns]
        st.dataframe(file_df[display_cols], use_container_width=True)

        # File actions: Inspect blocks & Retrieve
        st.markdown("##### 🔍 HDFS File Inspection & Retrieval")
        selected_file = st.selectbox("Select file to inspect/retrieve", [f["filename"] for f in files])
        
        target_info = next((f for f in files if f["filename"] == selected_file), None)
        if target_info:
            act_col1, act_col2 = st.columns(2)
            with act_col1:
                st.markdown(f"**URI:** `{target_info.get('hdfs_uri')}`")
                st.markdown(f"**Size:** {target_info.get('size_kb', 0)} KB | **Replication:** {target_info.get('replication', 3)}")
                st.markdown(f"**Permissions:** `{target_info.get('permissions', 'rw-r--r--')}` | **Owner:** `{target_info.get('owner', 'hadoop')}`")
                
                # Show simulated blocks if present
                blocks = target_info.get("blocks", [])
                if blocks:
                    st.markdown("**HDFS Block Allocation & Replica Distribution:**")
                    st.json(blocks)

            with act_col2:
                st.markdown("**Retrieve Dataset from HDFS (`hdfs dfs -get`)**")
                if st.button("📥 Retrieve & Preview Data", key="btn_retrieve_hdfs"):
                    try:
                        retrieved_df = hdfs_mgr.retrieve_file(selected_file)
                        st.success(f"Successfully retrieved {len(retrieved_df):,} records from HDFS storage!")
                        st.dataframe(retrieved_df.head(10), use_container_width=True)
                    except Exception as e:
                        st.error(f"Failed to retrieve file: {str(e)}")

                if st.button("🗑️ Delete from HDFS (`hdfs dfs -rm`)", key="btn_del_hdfs"):
                    if hdfs_mgr.delete_file(selected_file):
                        st.warning(f"Deleted `{selected_file}` from HDFS.")
                        st.rerun()
                    else:
                        st.error("Delete operation failed.")


# ==============================================================================
# PAGE 4: PIG ANALYTICS
# ==============================================================================
elif page == "🐷 Pig Analytics":
    st.title("🐷 Apache Pig Analytics Engine")
    st.caption("Perform distributed transformations and aggregations using authentic Pig Latin relational queries.")

    # Status notice
    if pig_engine.is_live:
        st.success(f"✅ **Connected to Live Apache Pig Engine**: {pig_engine.version_str}")
    else:
        st.info(
            "ℹ️ **Pig Latin Relational Simulator Mode Active**: "
            "Apache Pig CLI binary is not detected in system PATH. "
            "This engine executes the exact Pig Latin algebraic semantics (LOAD, FILTER, GROUP BY, FOREACH, ORDER BY, LIMIT), "
            "simulating MapReduce stage execution, records counts, and runtime counters with full transparency."
        )

    # Task selector
    task_keys = list(TASKS.keys())
    task_labels = [f"Task {TASKS[k]['id']}: {TASKS[k]['title']}" for k in task_keys]
    
    selected_idx = st.selectbox(
        "Select Apache Pig Analytics Task to Execute:",
        range(len(task_keys)),
        format_func=lambda i: task_labels[i]
    )
    current_task_key = task_keys[selected_idx]
    current_task_info = TASKS[current_task_key]

    st.markdown(f"### {current_task_info['title']}")
    st.write(current_task_info["description"])

    # Task parameters (e.g. threshold for Task 9)
    threshold_val = 150.0
    if current_task_key == "09_filter_threshold":
        threshold_val = st.slider("Energy Consumption Threshold ($THRESHOLD kWh)", min_value=50.0, max_value=300.0, value=160.0, step=5.0)

    # Pig Latin Script Viewer
    with st.expander("📄 View Authentic Pig Latin Script (.pig)", expanded=True):
        script_code = pig_engine.get_script_content(current_task_key)
        script_display = script_code.replace("$INPUT", st.session_state.get("dataset_name", "energy_consumption_sample.csv"))
        script_display = script_display.replace("$THRESHOLD", str(threshold_val))
        st.code(script_display, language="sql")
        
        st.markdown(f"**MapReduce Architecture:** `{current_task_info['mr_stages']}`")
        st.markdown(f"**Pig Latin Relational Operators:** `{' → '.join(current_task_info['pig_operators'])}`")

    # Execution Button
    if st.button(f"▶️ Execute Pig Script: {current_task_info['title']}", type="primary"):
        with st.spinner("Executing Pig Latin script through MapReduce engine..."):
            active_df = st.session_state["dataset"]
            active_path = st.session_state.get("dataset_path", SAMPLE_PATH)
            
            res = pig_engine.execute_task(
                task_key=current_task_key,
                df=active_df,
                input_csv_path=active_path,
                threshold=threshold_val
            )
            st.session_state["last_pig_result"] = res

    # Display execution results
    if "last_pig_result" in st.session_state and st.session_state["last_pig_result"]["task_key"] == current_task_key:
        res = st.session_state["last_pig_result"]
        
        st.markdown('<div class="section-title">📊 Execution Results & Output Tuples</div>', unsafe_allow_html=True)
        
        r1, r2, r3 = st.columns(3)
        with r1:
            st.markdown(render_metric_card("Status", res["status"], res["engine_label"]), unsafe_allow_html=True)
        with r2:
            st.markdown(render_metric_card("Execution Latency", f"{res['elapsed_seconds']} sec", "MapReduce pipeline duration"), unsafe_allow_html=True)
        with r3:
            st.markdown(render_metric_card("Output Tuples (DUMP)", f"{res['row_count']:,} rows", "Records generated by Reduce stage"), unsafe_allow_html=True)

        # Output Data Table
        result_df = res["data"]
        st.dataframe(result_df, use_container_width=True)

        # Contextual Visualizations for Pig Output
        st.markdown("##### Visual Result Interpretation")
        if current_task_key == "02_region_wise_consumption" or current_task_key == "08_region_comparison":
            fig_p = px.bar(
                result_df,
                x="region",
                y="total_energy_kwh" if "total_energy_kwh" in result_df.columns else "total_kwh",
                color="avg_energy_kwh" if "avg_energy_kwh" in result_df.columns else "avg_kwh",
                title="Pig Script Output: Regional Aggregation"
            )
            st.plotly_chart(fig_p, use_container_width=True)
        elif current_task_key in ["04_highest_consuming_meters", "05_lowest_consuming_meters"]:
            fig_p = px.bar(
                result_df,
                x="meter_id",
                y="total_kwh",
                color="region",
                title=f"Pig Script Output: {res['task_title']}"
            )
            st.plotly_chart(fig_p, use_container_width=True)
        elif current_task_key == "06_daily_consumption_trends":
            fig_p = px.line(
                result_df,
                x="date",
                y="total_kwh",
                markers=True,
                title="Pig Script Output: Chronological Daily Trends"
            )
            st.plotly_chart(fig_p, use_container_width=True)
        elif current_task_key in ["07_peak_consumption", "09_filter_threshold", "10_sort_descending"]:
            fig_p = px.scatter(
                result_df.head(50),
                x="meter_id",
                y="energy_kwh",
                color="region",
                size="energy_kwh",
                title=f"Pig Script Output: {res['task_title']} (Top Records)"
            )
            st.plotly_chart(fig_p, use_container_width=True)

        # Download button
        csv_buffer = io.StringIO()
        result_df.to_csv(csv_buffer, index=False)
        st.download_button(
            label="💾 Download Pig Output as CSV",
            data=csv_buffer.getvalue(),
            file_name=f"pig_output_{current_task_key}.csv",
            mime="text/csv"
        )

        # MapReduce Execution Logs
        with st.expander("🖥️ MapReduce Job Execution Logs & Counters", expanded=False):
            st.code(res["logs"], language="text")


# ==============================================================================
# PAGE 5: DATA RETRIEVAL
# ==============================================================================
elif page == "🔍 Data Retrieval":
    st.title("🔍 Smart Meter Data Retrieval System")
    st.caption("Query, filter, and extract specific energy consumption telemetry records with multi-dimensional criteria.")

    df = st.session_state["dataset"].copy()

    r_c1, r_c2 = st.columns(2)
    with r_c1:
        search_meter = st.text_input("Search by Meter ID (e.g., M1001 or 100)", placeholder="Leave blank for all meters")
        selected_regions = st.multiselect("Filter by Region", sorted(df["region"].unique()), default=sorted(df["region"].unique()))
    with r_c2:
        threshold_filter = st.slider("Filter by Minimum Consumption (kWh)", min_value=0.0, max_value=float(df["energy_kwh"].max()), value=0.0, step=5.0)
        dates = sorted(df["date"].unique())
        selected_date_range = st.select_slider("Filter by Date Timeline", options=dates, value=(dates[0], dates[-1]))

    # Perform query
    query_df = df.copy()
    if search_meter.strip():
        query_df = query_df[query_df["meter_id"].str.contains(search_meter.strip(), case=False, na=False)]
    if selected_regions:
        query_df = query_df[query_df["region"].isin(selected_regions)]
    if threshold_filter > 0:
        query_df = query_df[query_df["energy_kwh"] >= threshold_filter]
    if selected_date_range:
        query_df = query_df[
            (query_df["date"] >= selected_date_range[0]) &
            (query_df["date"] <= selected_date_range[1])
        ]

    st.markdown('<div class="section-title">📋 Retrieved Results</div>', unsafe_allow_html=True)
    
    q1, q2, q3, q4 = st.columns(4)
    with q1:
        st.metric("Retrieved Records", f"{len(query_df):,}")
    with q2:
        st.metric("Meters in Result", f"{query_df['meter_id'].nunique():,}")
    with q3:
        st.metric("Total Consumption", f"{query_df['energy_kwh'].sum():,.1f} kWh")
    with q4:
        st.metric("Average Consumption", f"{query_df['energy_kwh'].mean():.2f} kWh" if len(query_df) > 0 else "0.00 kWh")

    st.dataframe(query_df, use_container_width=True)

    # Download retrieved records
    csv_retrieved = io.StringIO()
    query_df.to_csv(csv_retrieved, index=False)
    st.download_button(
        label="📥 Download Retrieved Query Dataset (CSV)",
        data=csv_retrieved.getvalue(),
        file_name="retrieved_energy_query_records.csv",
        mime="text/csv"
    )


# ==============================================================================
# PAGE 6: REPORTS
# ==============================================================================
elif page == "📑 Reports":
    st.title("📑 Grid Analytics & Project Architecture Report")
    st.caption("Generate formal BDT mini-project documentation, executive summaries, and defense review material.")

    df = st.session_state["dataset"]
    hdfs_status = hdfs_mgr.get_cluster_status()

    tab_exec, tab_arch, tab_viva = st.tabs(["📊 Executive Summary Report", "🏗️ Big Data Architecture", "🎓 Viva Questions & Answers"])

    with tab_exec:
        st.markdown("#### Automated Grid Analytics Executive Summary")
        report_text = generate_executive_report(
            df=df,
            hdfs_status=hdfs_status,
            dataset_name=st.session_state.get("dataset_name", "energy_consumption_sample.csv")
        )
        st.code(report_text, language="markdown")
        
        st.download_button(
            label="📄 Export Executive Report (.md)",
            data=report_text,
            file_name="Energy_Grid_Analytics_Report.md",
            mime="text/markdown"
        )

    with tab_arch:
        st.markdown("#### End-to-End Big Data Technology Architecture")
        st.markdown("""
```
+-----------------------------------------------------------------------------+
|              ENERGY AND POWER GRID SMART METER DATA SOURCES                 |
| (Meters M1001-M1060 across North, South, East, West, Central Sub-stations)  |
+-----------------------------------------------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|                          1. DATA INGESTION & VALIDATION                     |
| - CSV Schema Check (meter_id, region, date, energy_kwh, voltage, current)   |
| - Missing value imputation & anomaly detection                              |
+-----------------------------------------------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|                      2. HADOOP HDFS DISTRIBUTED STORAGE                     |
| - Path: /user/bdt/energy_data/energy_consumption_data.csv                   |
| - Block Partitioning (64MB/128MB chunks)                                    |
| - Replication Factor: 3x across DataNodes (DN-01, DN-02, DN-03)             |
| - NameNode manages FSImage and block metadata                               |
+-----------------------------------------------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|                        3. APACHE PIG ANALYTICS ENGINE                       |
| - Pig Latin Scripts (LOAD -> FILTER -> GROUP BY -> FOREACH -> ORDER BY)     |
| - Compilation to MapReduce Physical Pipeline                                |
| - Map Stage: Tokenization, field projection, emission of key-value tuples   |
| - Shuffle & Sort: Hash partitioning and combiner level partial aggregation  |
| - Reduce Stage: Final aggregation (SUM, AVG, MIN, MAX, COUNT, ORDER)        |
+-----------------------------------------------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|                  4. DATA RETRIEVAL & PRESENTATION LAYER                     |
| - Interactive Streamlit Dashboard with dynamic KPIs and Plotly charts       |
| - Multi-dimensional search and filtering (Meter ID, Region, Date, Threshold)|
| - Automated Executive and Technical Report Generation                       |
+-----------------------------------------------------------------------------+
```
        """)

    with tab_viva:
        st.markdown("#### BDT Mini-Project Viva Q&A Guide")
        
        with st.expander("Q1: Why use Apache Pig instead of native MapReduce in Java for this project?", expanded=True):
            st.markdown("""
            **Answer:**
            Native MapReduce requires writing hundreds of lines of complex Java boilerplate code (Mappers, Reducers, Writable comparators, Combiners, Driver classes) even for simple operations like `GROUP BY` and `AVG`.
            Apache Pig introduces **Pig Latin**, a high-level procedural dataflow language that reduces 200 lines of Java code into 5-10 lines of declarative statements. Pig's compiler automatically optimizes the execution plan and translates Pig Latin into directed acyclic graphs (DAGs) of MapReduce or Tez jobs.
            """)

        with st.expander("Q2: How does HDFS ensure fault tolerance for smart meter energy datasets?"):
            st.markdown("""
            **Answer:**
            HDFS achieves fault tolerance through **data block replication** (default replication factor of 3) and rack awareness:
            1. Files are sliced into independent blocks (e.g. 64 MB or 128 MB).
            2. For each block, the first replica is placed on a local DataNode in Rack 1.
            3. The second replica is stored on a different node in the same rack.
            4. The third replica is stored on a node in an entirely separate rack (Rack 2).
            If any DataNode experiences hardware failure, the NameNode detects missed heartbeats and automatically re-replicates missing blocks from surviving nodes.
            """)

        with st.expander("Q3: Explain the role of `GROUP BY` and `FOREACH ... GENERATE` in Script 02 (Region-wise consumption)."):
            st.markdown("""
            **Answer:**
            - `by_region = GROUP energy_data BY region;` triggers a MapReduce shuffle and sort phase where the mapper outputs the `region` as key and the tuple as value. The reducer then gathers all tuples belonging to the same region into a bag.
            - `FOREACH by_region GENERATE group, SUM(energy_data.energy_kwh), AVG(energy_data.energy_kwh);` iterates over each grouped bag, invoking built-in Pig aggregate functions (`SUM`, `AVG`, `COUNT`) inside the Reducer phase to produce the final summary tuple.
            """)

        with st.expander("Q4: How does the system handle execution when Hadoop/Pig is not installed on the presentation PC?"):
            st.markdown("""
            **Answer:**
            The application incorporates an honest, dual-mode architecture:
            1. It proactively probes for native `hadoop`, `hdfs`, and `pig` commands in the host system PATH.
            2. If binaries are absent (common on Windows college lab laptops), it seamlessly activates the **Local HDFS & Pig Latin Relational Simulator**.
            3. Rather than disguising or falsifying execution, the UI displays clear, educational badges (`⚠ Local Simulation`) and demonstrates the exact relational algebra, block distribution, replication policies, and MapReduce execution logs.
            """)
