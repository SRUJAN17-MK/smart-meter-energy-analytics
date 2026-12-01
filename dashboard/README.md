# Energy and Power Grid Web Dashboard

A modern, responsive web dashboard built on top of the Apache Pig Big Data processing pipeline.

## Architecture

```
[Smart Meter CSVs / HDFS]
           │
           ▼
[Apache Pig Latin Scripts (01 to 08)]
           │
           ▼
[/output CSV Datasets]
           │
           ▼
[FastAPI Backend (:8000)]
           │ (REST JSON APIs + Server-Sent Streaming)
           ▼
[React + Vite + Recharts + Tailwind Frontend (:5173)]
```

## Quick Start (One Command)

From the project root:

```powershell
# Windows
.\start_dashboard.bat
# or
powershell -ExecutionPolicy Bypass -File start_dashboard.ps1
```

Or manually:

```bash
# Terminal 1: Backend
python -m uvicorn dashboard.backend.main:app --port 8000 --reload

# Terminal 2: Frontend
cd dashboard/frontend
npm run dev
```

Then open `http://localhost:5173` in your browser.

## The 6 Dashboard Pages

1. **Overview**: KPI metrics (total power, peak load, active meters, fault counts), 24-hour diurnal load curve, and regional distribution bar chart.
2. **Consumption Explorer**: Interactive filters by region, consumer sector, and hour; toggle between chart and table views; export filtered data to CSV.
3. **Peak Load & Trends**: Ranked top-10 peak load events, monthly/seasonal trajectory, and diurnal intensity heatmap (Hour vs. Day of Week).
4. **Anomalies & Faults**: Power quality fault timeline, regional fault breakdown, critical alert banner, and severity-tagged records table.
5. **Meter Retrieval**: Parameterized query search by Meter ID with date range pushdown, consumption time-series chart, and meter statistics card.
6. **Pipeline & Performance**: HDFS storage status, MapReduce pipeline stepper with live streaming execution logs, and scalability benchmark chart across data slices.
