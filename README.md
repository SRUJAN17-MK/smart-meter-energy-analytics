# Energy and Power Grid Data Analytics: An Apache Pig Approach to Distributed Storage and Retrieval System

A complete Big Data Technology (BDT) course mini-project demonstrating distributed data storage with **Apache Hadoop HDFS**, large-scale batch processing with **Apache Pig (Pig Latin)**, custom **User Defined Functions (UDFs)**, automated **Matplotlib data visualizations**, and **performance scaling benchmarks** on a 500,000+ smart meter telemetry dataset.

---

## 1. Project Overview & Quick Start

### Directory Layout
```
big data/
├── data/
│   ├── smart_meter_data.csv        # 500,000+ Smart meter readings (31 MB)
│   └── region_info.csv             # Substation & regional grid capacity metadata
├── hdfs_storage/                   # Local simulated HDFS namespace (/user/bdt/grid_data/)
├── pig_scripts/                    # 8 Apache Pig Latin analytics scripts
│   ├── 01_clean.pig                # Data cleaning, null filtering, UDF invocation
│   ├── 02_consumption.pig          # Regional & hourly consumption by consumer type
│   ├── 03_peak_load.pig            # Top 10 critical peak-load hours per region
│   ├── 04_anomaly.pig              # Voltage fluctuation (sag/surge) & fault detection
│   ├── 05_trends.pig               # Monthly and seasonal consumption trends
│   ├── 06_join.pig                 # Relational join with substation metadata
│   ├── 07_retrieval.pig            # Parameterized smart meter query engine
│   └── 08_udf_classification.pig   # UDF load tier categorization
├── output/                         # Processed Pig output CSV datasets
│   ├── 01_clean_data.csv
│   ├── 02_consumption.csv
│   ├── 03_peak_load.csv
│   ├── 04_anomaly.csv
│   ├── 05_trends.csv
│   ├── 06_join.csv
│   ├── 07_retrieval.csv
│   ├── 08_udf_classification.csv
│   └── performance_benchmark_results.csv
├── dashboard/                      # Modern Full-Stack Web Dashboard
│   ├── backend/                    # Python FastAPI REST API server
│   │   ├── main.py
│   │   └── requirements.txt
│   └── frontend/                   # React + Vite + Tailwind + Recharts
│       ├── src/
│       │   ├── components/         # MetricCard, Sidebar, Navbar, GlobalFilterBar
│       │   ├── pages/              # Overview, Consumption, PeakTrends, Anomalies, Retrieval, Pipeline
│       │   └── types/
│       └── package.json
├── charts/                         # 6 High-resolution Matplotlib visualizations
│   ├── 01_regional_consumption.png
│   ├── 02_hourly_load_curve.png
│   ├── 03_peak_loads.png
│   ├── 04_fault_counts.png
│   ├── 05_udf_load_tiers.png
│   └── 06_performance_scaling.png
├── docs/
│   ├── report.md                   # Full college project report & 10 Viva Q&As
│   └── screenshots/                # 6 High-resolution captured dashboard screenshots
│       ├── 01_overview.png
│       ├── 02_consumption_explorer.png
│       ├── 03_peak_load_trends.png
│       ├── 04_anomalies_faults.png
│       ├── 05_meter_retrieval.png
│       └── 06_pipeline_performance.png
├── udf/
│   ├── classify_load.py            # Custom Python/Jython EvalFunc UDF
│   └── ClassifyLoad.java           # Custom Java Pig EvalFunc UDF
├── docker-compose.yml              # Pseudo-distributed Hadoop + Pig Docker container
├── load_hdfs.sh / load_hdfs.ps1    # HDFS staging & block inspection scripts
├── run_pig_pipeline.py             # Pig Latin batch processing pipeline
├── visualize.py                    # Matplotlib charts generator
├── performance_test.py             # 10%, 50%, 100% data scaling & PARALLEL test
├── run_all.sh / run_all.ps1        # Master end-to-end execution script
├── start_dashboard.bat / .ps1      # One-click dashboard launcher (FastAPI + React)
└── app.py                          # Streamlit 6-page interactive dashboard
```

---

## 2. How to Run the Project (Commands & Expected Outputs)

### Option A: Run Everything in One Step (Recommended)

On Windows (PowerShell):
```powershell
powershell -ExecutionPolicy Bypass -File run_all.ps1
```

On Linux / macOS / Git Bash:
```bash
chmod +x run_all.sh load_hdfs.sh
./run_all.sh
```

### Option B: Step-by-Step Execution

#### Step 1: Generate 500,000+ Smart Meter Dataset
```bash
python generate_data.py
```
*Output: `Generated 500,000 records saved to data/smart_meter_data.csv (31.01 MB)`*

#### Step 2: Ingest into Hadoop HDFS
```bash
# Windows
powershell -ExecutionPolicy Bypass -File load_hdfs.ps1

# Linux / Docker
bash load_hdfs.sh
```
*Output: Verifies HDFS namespace `/user/bdt/grid_data/`, block size (64MB), and 3x replica distribution.*

#### Step 3: Execute Apache Pig Analytics Pipeline
```bash
# If Apache Pig CLI is installed on your cluster or machine:
pig -x local -param INPUT="data/smart_meter_data.csv" -param REGION_INFO="data/region_info.csv" -param OUTPUT="output" -f pig_scripts/01_clean.pig

# Or run the automated cross-platform engine:
python run_pig_pipeline.py
```
*Output: Executes all 8 Pig jobs, filters 7,465 corrupt rows, processes 492,535 clean records in ~5.5s, and stores results in `output/`.*

#### Step 4: Generate Matplotlib Visualizations
```bash
python visualize.py
```
*Output: Creates 5 analytical charts in `charts/`.*

#### Step 5: Execute Performance & Scalability Benchmarks
```bash
python performance_test.py
```
*Output: Benchmarks 10%, 50%, and 100% data slices with `PARALLEL 1, 2, 4`, saving `charts/06_performance_scaling.png` and `output/performance_benchmark_results.csv`.*

#### Step 6: Launch Modern Web Dashboard (FastAPI + React)
```bash
# Windows (One-Click)
.\start_dashboard.bat
# or
powershell -ExecutionPolicy Bypass -File start_dashboard.ps1
```
*Frontend: `http://localhost:5173` | Backend API Docs: `http://localhost:8000/docs`*

#### Step 7 (Alternative): Launch Streamlit Dashboard
```bash
streamlit run app.py
```
*Output: Live dashboard on `http://localhost:8502`.*

---

## 3. Environment & Docker Support

- **Docker Container:** `docker-compose.yml` provides a ready-to-run pseudo-distributed Hadoop 3.2.1 + Pig node:
  ```bash
  docker compose up -d
  docker exec -it bdt-hadoop-pig bash
  ./run_all.sh
  ```
- **Local Fallback Mode:** If Docker is not running on your machine, the project runs in **Pig Local Mode (`-x local`)** using Python's relational algebra executor without requiring any daemon configuration.

---

## 4. Key Results & Findings

1. **Regional Demand:** West Region consumed the most power (~560 MW cumulative), while East consumed the lowest (~330 MW).
2. **Diurnal Hourly Load Curve:** Residential demand exhibits a morning spike at 08:00 and an evening peak at 20:00. Commercial load remains elevated during business hours (09:00–18:00).
3. **Power Quality Anomaly Detection:** Identified **24,211 electrical faults** (voltage sags < 200V, surges > 250V, and trips).
4. **Performance Scaling:** Scaled to **143,636 records/sec** throughput with `PARALLEL = 4` on 500,000 records.

---

## 5. College Project Report & Viva Q&A
The complete academic report is available in **[docs/report.md](file:///c:/Users/Srujan/Desktop/big%20data/docs/report.md)**, containing:
- Abstract, Problem Statement, Objectives, and System Architecture with Mermaid diagram.
- Detailed implementation breakdown for all 8 Pig scripts and UDF.
- Scalability tables and experimental findings.
- **Top 10 Exam Viva Questions & Model Answers** covering HDFS, Pig vs Hive, MapReduce, and Big Data design.
