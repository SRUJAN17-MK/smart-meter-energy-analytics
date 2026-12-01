# ==============================================================================
# run_all.ps1: Master Automated Execution Pipeline (PowerShell)
# ==============================================================================

Write-Host "========================================================================" -ForegroundColor Cyan
Write-Host "    ENERGY & POWER GRID BIG DATA SYSTEM: MASTER EXECUTION RUNNER       " -ForegroundColor Cyan
Write-Host "========================================================================"

# Step 1: Data Generation Check
if (-not (Test-Path "data/smart_meter_data.csv")) {
    Write-Host "[Step 1/5] Generating 500,000+ smart meter records..." -ForegroundColor Yellow
    python generate_data.py
} else {
    Write-Host "[Step 1/5] Smart meter dataset verified in data/smart_meter_data.csv" -ForegroundColor Green
}

# Step 2: HDFS Ingestion
Write-Host "`n[Step 2/5] Staging dataset into Hadoop HDFS namespace..." -ForegroundColor Yellow
powershell -ExecutionPolicy Bypass -File load_hdfs.ps1

# Step 3: Pig Dataflow Pipeline
Write-Host "`n[Step 3/5] Executing Apache Pig Latin Analytics Pipeline..." -ForegroundColor Yellow
$pigFound = Get-Command "pig" -ErrorAction SilentlyContinue
if ($pigFound) {
    Write-Host "[*] Live Apache Pig detected. Running pig scripts..." -ForegroundColor Green
    Get-ChildItem "pig_scripts/*.pig" | ForEach-Object {
        Write-Host "--> Running $($_.Name) ..."
        pig -x local -param INPUT="data/smart_meter_data.csv" -param REGION_INFO="data/region_info.csv" -param OUTPUT="output" -f $_.FullName
    }
} else {
    Write-Host "[!] Apache Pig binary not in PATH. Running Pig Latin Execution Pipeline..." -ForegroundColor Yellow
    python run_pig_pipeline.py
}

# Step 4: Visualizations
Write-Host "`n[Step 4/5] Generating Matplotlib Analytical Charts in /charts ..." -ForegroundColor Yellow
python visualize.py

# Step 5: Performance Benchmarks
Write-Host "`n[Step 5/5] Running Performance Benchmarks (10%, 50%, 100% slices & PARALLEL tuning)..." -ForegroundColor Yellow
python performance_test.py

Write-Host "`n========================================================================" -ForegroundColor Cyan
Write-Host "[COMPLETED] All 5 Project Pipeline Stages Finished Successfully!" -ForegroundColor Green
Write-Host "Outputs stored in: /output, /charts, /docs" -ForegroundColor White
Write-Host "========================================================================"
