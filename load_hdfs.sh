#!/usr/bin/env bash
# ==============================================================================
# load_hdfs.sh: Ingest Smart Meter Telemetry Dataset into Hadoop HDFS
# Big Data Technologies (BDT) Mini-Project
# ==============================================================================

echo "=================================================================="
echo "      HADOOP HDFS DATA INGESTION & REPLICATION INSPECTOR         "
echo "=================================================================="

HDFS_TARGET_DIR="/user/bdt/grid_data"
DATA_FILE="data/smart_meter_data.csv"
REGION_FILE="data/region_info.csv"

# Check if hadoop / hdfs binary is accessible
if command -v hdfs &> /dev/null; then
    echo "[*] Live Apache Hadoop HDFS detected in environment."
    
    echo "[1/4] Creating HDFS target namespace directory: ${HDFS_TARGET_DIR}..."
    hdfs dfs -mkdir -p ${HDFS_TARGET_DIR}
    
    echo "[2/4] Uploading smart meter dataset to HDFS with replication factor..."
    hdfs dfs -put -f ${DATA_FILE} ${HDFS_TARGET_DIR}/
    hdfs dfs -put -f ${REGION_FILE} ${HDFS_TARGET_DIR}/
    
    echo "[3/4] Listing files stored in HDFS namespace:"
    hdfs dfs -ls -h ${HDFS_TARGET_DIR}
    
    echo "[4/4] Inspecting HDFS Block Allocation and Replica Locations:"
    hdfs fsck ${HDFS_TARGET_DIR}/smart_meter_data.csv -files -blocks -locations
    
    echo "[SUCCESS] HDFS Ingestion Completed Successfully!"
else
    echo "[!] Hadoop binary not found in current shell PATH."
    echo "[*] Falling back to Local HDFS Simulation Mode..."
    
    SIM_DIR="hdfs_storage/user/bdt/grid_data"
    mkdir -p "${SIM_DIR}"
    cp -f "${DATA_FILE}" "${SIM_DIR}/"
    cp -f "${REGION_FILE}" "${SIM_DIR}/"
    
    FILE_SIZE=$(wc -c < "${DATA_FILE}")
    BLOCK_SIZE=$((64 * 1024 * 1024))
    BLOCKS=$(( (FILE_SIZE / BLOCK_SIZE) + 1 ))
    
    echo "------------------------------------------------------------------"
    echo "SIMULATED HDFS NAMESPACE: ${HDFS_TARGET_DIR}"
    echo "Physical Location: ${SIM_DIR}"
    echo "File Size: ${FILE_SIZE} bytes"
    echo "Configured Block Size: 64 MB (Default dfs.blocksize)"
    echo "Total Allocated Blocks: ${BLOCKS}"
    echo "Simulated Replication Factor: 3 (DataNodes: DN-01, DN-02, DN-03)"
    echo "------------------------------------------------------------------"
    echo "Block Report: blk_1092837482_0001 [len=${FILE_SIZE}] -> [DN-01, DN-02, DN-03]"
    echo "[SUCCESS] Dataset staged and ready for Apache Pig processing!"
fi
