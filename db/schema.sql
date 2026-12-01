-- ============================================================================
-- MySQL 8.4 Schema for Energy & Power Grid Data Analytics (bigdata)
-- Integrates Apache Pig batch outputs with transactional CRUD & Auth
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL DEFAULT '',
    username VARCHAR(64) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'customer', 'operator', 'viewer') NOT NULL DEFAULT 'customer',
    assigned_meter_id VARCHAR(32) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS regions (
    region VARCHAR(50) PRIMARY KEY,
    substation_id VARCHAR(32) NOT NULL,
    grid_capacity_mw DECIMAL(10, 2) NOT NULL,
    climate_zone VARCHAR(50) NOT NULL,
    operator VARCHAR(120) NOT NULL,
    readings BIGINT DEFAULT 0,
    total_power_kw DECIMAL(16, 2) DEFAULT 0.00,
    avg_power_kw DECIMAL(10, 2) DEFAULT 0.00,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS consumption_aggregates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    region VARCHAR(50) NOT NULL,
    hour TINYINT NOT NULL,
    consumer_type VARCHAR(32) NOT NULL,
    total_readings INT NOT NULL,
    total_power_kw DECIMAL(16, 2) NOT NULL,
    avg_power_kw DECIMAL(10, 2) NOT NULL,
    peak_meter_kw DECIMAL(10, 2) NOT NULL,
    INDEX idx_cons_filter (region, consumer_type, hour)
);

CREATE TABLE IF NOT EXISTS peak_load_events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    region VARCHAR(50) NOT NULL,
    date_str VARCHAR(10) NOT NULL,
    hour TINYINT NOT NULL,
    active_meters INT NOT NULL,
    total_grid_load_kw DECIMAL(16, 2) NOT NULL,
    avg_meter_kw DECIMAL(10, 2) NOT NULL,
    INDEX idx_peak_load (total_grid_load_kw DESC)
);

CREATE TABLE IF NOT EXISTS anomaly_summary (
    id INT AUTO_INCREMENT PRIMARY KEY,
    region VARCHAR(50) NOT NULL,
    anomaly_type VARCHAR(40) NOT NULL,
    incident_count INT NOT NULL,
    avg_anomalous_voltage DECIMAL(6, 2) NOT NULL,
    max_surge_kw DECIMAL(10, 2) NOT NULL,
    INDEX idx_anom_region (region)
);

CREATE TABLE IF NOT EXISTS fault_incidents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    timestamp_str VARCHAR(25) NOT NULL,
    date_str VARCHAR(10) NOT NULL,
    meter_id VARCHAR(32) NOT NULL,
    region VARCHAR(50) NOT NULL,
    consumer_type VARCHAR(32) NOT NULL,
    voltage DECIMAL(7, 2) NOT NULL,
    power_kw DECIMAL(10, 3) NOT NULL,
    severity ENUM('Low', 'Medium', 'High', 'Critical') NOT NULL DEFAULT 'Medium',
    status ENUM('OPEN', 'ACKNOWLEDGED', 'RESOLVED') NOT NULL DEFAULT 'OPEN',
    notes VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_fault_date (date_str),
    INDEX idx_fault_region (region),
    INDEX idx_fault_status (status)
);

CREATE TABLE IF NOT EXISTS monthly_trends (
    id INT AUTO_INCREMENT PRIMARY KEY,
    region VARCHAR(50) NOT NULL,
    month VARCHAR(4) NOT NULL,
    season VARCHAR(20) NOT NULL,
    readings_count INT NOT NULL,
    total_power_kw DECIMAL(16, 2) NOT NULL,
    avg_power_kw DECIMAL(10, 2) NOT NULL,
    INDEX idx_trends_month (month, region)
);

CREATE TABLE IF NOT EXISTS meter_readings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    timestamp_str VARCHAR(25) NOT NULL,
    date_str VARCHAR(10) NOT NULL,
    meter_id VARCHAR(32) NOT NULL,
    region VARCHAR(50) NOT NULL,
    consumer_type VARCHAR(32) NOT NULL,
    voltage DECIMAL(7, 2) NOT NULL,
    current_amp DECIMAL(8, 2) NOT NULL,
    power_kw DECIMAL(10, 3) NOT NULL,
    fault_flag TINYINT NOT NULL DEFAULT 0,
    load_category VARCHAR(20) DEFAULT 'MEDIUM',
    INDEX idx_meter_lookup (meter_id, date_str)
);

CREATE TABLE IF NOT EXISTS performance_benchmarks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    data_slice VARCHAR(32) NOT NULL,
    records_count INT NOT NULL,
    parallel_reducers INT NOT NULL,
    execution_time_sec DECIMAL(8, 3) NOT NULL,
    throughput_records_per_sec INT NOT NULL
);

CREATE TABLE IF NOT EXISTS pipeline_runs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    status ENUM('RUNNING', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'COMPLETED',
    records_processed INT DEFAULT 0,
    duration_sec DECIMAL(8, 2) DEFAULT 0.00,
    triggered_by VARCHAR(64) DEFAULT 'system',
    logs TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
