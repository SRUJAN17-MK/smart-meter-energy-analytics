#!/usr/bin/env bash
# ==============================================================================
# run_all.sh: Master Automated Execution Pipeline for Big Data Technologies
# Mini-Project: "Energy and Power Grid Data Analytics: An Apache Pig Approach"
# ==============================================================================

set -e

echo "========================================================================"
echo "    ENERGY & POWER GRID BIG DATA SYSTEM: MASTER EXECUTION RUNNER       "
echo "========================================================================"

# Step 1: Generate synthetic smart meter dataset if not already present
if [ ! -f "data/smart_meter_data.csv" ]; then
    echo "[Step 1/5] Generating 500,000+ smart meter records..."
    python generate_data.py
else
    echo "[Step 1/5] Smart meter dataset verified in data/smart_meter_data.csv"
fi

# Step 2: Load into HDFS namespace
echo ""
echo "[Step 2/5] Staging dataset into Hadoop HDFS namespace..."
bash load_hdfs.sh

# Step 3: Run Pig Analytics Dataflow Pipeline
echo ""
echo "[Step 3/5] Executing Apache Pig Latin Analytics Scripts (01 to 08)..."
if command -v pig &> /dev/null; then
    echo "[*] Live Apache Pig Engine detected. Running scripts via 'pig -x local'..."
    mkdir -p output
    for script in pig_scripts/*.pig; do
        echo "--> Running $script ..."
        pig -x local -param INPUT="data/smart_meter_data.csv" -param REGION_INFO="data/region_info.csv" -param OUTPUT="output" -f "$script"
    done
else
    echo "[!] Apache Pig binary not in PATH. Running Pig Latin Execution Pipeline..."
    python run_pig_pipeline.py
fi

# Step 4: Generate Matplotlib Data Visualizations
echo ""
echo "[Step 4/5] Generating Matplotlib Analytical Charts in /charts ..."
python visualize.py

# Step 5: Execute Scalability & Performance Benchmarks
echo ""
echo "[Step 5/5] Running Performance Benchmarks (10%, 50%, 100% slices & PARALLEL tuning)..."
python performance_test.py

echo ""
echo "========================================================================"
echo "[COMPLETED] All 5 Project Pipeline Stages Finished Successfully!"
echo "Outputs stored in: /output, /charts, /docs"
echo "========================================================================"
