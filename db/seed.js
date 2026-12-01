const fs = require("fs");
const path = require("path");
const readline = require("readline");
const bcrypt = require("bcryptjs");
const db = require("../db");
const migrate = require("./migrate");

const ROOT_DIR = path.resolve(__dirname, "..");
const OUTPUT_DIR = path.join(ROOT_DIR, "output");

function parseCsvFile(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, "utf8").trim();
  if (!raw) return [];
  const lines = raw.split(/\r?\n/);
  const headers = lines[0].split(",").map((h) => h.trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const cols = lines[i].split(",");
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] !== undefined ? cols[idx].trim() : "";
    });
    rows.push(obj);
  }
  return rows;
}

async function seed() {
  console.log("[*] Seeding MySQL database from Apache Pig outputs...");
  await migrate();

  // 1. Seed default demo users (hashed with bcryptjs)
  const adminHash = await bcrypt.hash("admin123", 10);
  const customerHash = await bcrypt.hash("customer123", 10);

  await db.query(
    `INSERT INTO users (name, username, email, password_hash, role, assigned_meter_id)
     VALUES (?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       username = VALUES(username),
       password_hash = VALUES(password_hash),
       role = VALUES(role),
       assigned_meter_id = COALESCE(assigned_meter_id, VALUES(assigned_meter_id))`,
    [
      "Grid Admin", "admin", "admin@gridanalytics.local", adminHash, "admin", null,
      "Grid Customer", "customer", "customer@gridanalytics.local", customerHash, "customer", "M10001"
    ]
  );
  console.log("[OK] Seeded default users (admin / customer with bcrypt hashes).");

  // 2. Regions (from 06_join.csv)
  const joinRows = parseCsvFile(path.join(OUTPUT_DIR, "06_join.csv"));
  if (joinRows.length > 0) {
    await db.query("TRUNCATE TABLE regions");
    for (const r of joinRows) {
      await db.query(
        `INSERT INTO regions (region, substation_id, grid_capacity_mw, climate_zone, operator, readings, total_power_kw, avg_power_kw)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          r.region,
          r.substation_id,
          Number(r.grid_capacity_mw || 0),
          r.climate_zone,
          r.operator,
          Number(r.readings || 0),
          Number(r.total_power_kw || 0),
          Number(r.avg_power_kw || 0),
        ]
      );
    }
    console.log(`[OK] Seeded ${joinRows.length} regions.`);
  }

  // 3. Consumption Aggregates (from 02_consumption.csv)
  const consRows = parseCsvFile(path.join(OUTPUT_DIR, "02_consumption.csv"));
  if (consRows.length > 0) {
    await db.query("TRUNCATE TABLE consumption_aggregates");
    const values = consRows.map((c) => [
      c.region,
      Number(c.hour),
      c.consumer_type,
      Number(c.total_readings),
      Number(c.total_power_kw),
      Number(c.avg_power_kw),
      Number(c.peak_meter_kw),
    ]);
    await db.query(
      `INSERT INTO consumption_aggregates (region, hour, consumer_type, total_readings, total_power_kw, avg_power_kw, peak_meter_kw) VALUES ?`,
      [values]
    );
    console.log(`[OK] Seeded ${consRows.length} consumption_aggregates.`);
  }

  // 4. Peak Load Events (from 03_peak_load.csv)
  const peakRows = parseCsvFile(path.join(OUTPUT_DIR, "03_peak_load.csv"));
  if (peakRows.length > 0) {
    await db.query("TRUNCATE TABLE peak_load_events");
    const values = peakRows.map((p) => [
      p.region,
      p.date_str,
      Number(p.hour),
      Number(p.active_meters),
      Number(p.total_grid_load_kw),
      Number(p.avg_meter_kw),
    ]);
    await db.query(
      `INSERT INTO peak_load_events (region, date_str, hour, active_meters, total_grid_load_kw, avg_meter_kw) VALUES ?`,
      [values]
    );
    console.log(`[OK] Seeded ${peakRows.length} peak_load_events.`);
  }

  // 5. Anomaly Summary (from 04_anomaly.csv)
  const anomRows = parseCsvFile(path.join(OUTPUT_DIR, "04_anomaly.csv"));
  if (anomRows.length > 0) {
    await db.query("TRUNCATE TABLE anomaly_summary");
    const values = anomRows.map((a) => [
      a.region,
      a.anomaly_type,
      Number(a.incident_count),
      Number(a.avg_anomalous_voltage),
      Number(a.max_surge_kw),
    ]);
    await db.query(
      `INSERT INTO anomaly_summary (region, anomaly_type, incident_count, avg_anomalous_voltage, max_surge_kw) VALUES ?`,
      [values]
    );
    console.log(`[OK] Seeded ${anomRows.length} anomaly_summary rows.`);
  }

  // 6. Monthly Trends (from 05_trends.csv)
  const trendRows = parseCsvFile(path.join(OUTPUT_DIR, "05_trends.csv"));
  if (trendRows.length > 0) {
    await db.query("TRUNCATE TABLE monthly_trends");
    const values = trendRows.map((t) => [
      t.region,
      t.month,
      t.season,
      Number(t.readings_count),
      Number(t.total_power_kw),
      Number(t.avg_power_kw),
    ]);
    await db.query(
      `INSERT INTO monthly_trends (region, month, season, readings_count, total_power_kw, avg_power_kw) VALUES ?`,
      [values]
    );
    console.log(`[OK] Seeded ${trendRows.length} monthly_trends.`);
  }

  // 7. Performance Benchmarks (from performance_benchmark_results.csv)
  const perfRows = parseCsvFile(path.join(OUTPUT_DIR, "performance_benchmark_results.csv"));
  if (perfRows.length > 0) {
    await db.query("TRUNCATE TABLE performance_benchmarks");
    const values = perfRows.map((p) => [
      p.Data_Slice,
      Number(p.Records_Count),
      Number(p.Parallel_Reducers),
      Number(p.Execution_Time_Sec),
      Number(p.Throughput_Records_Per_Sec),
    ]);
    await db.query(
      `INSERT INTO performance_benchmarks (data_slice, records_count, parallel_reducers, execution_time_sec, throughput_records_per_sec) VALUES ?`,
      [values]
    );
    console.log(`[OK] Seeded ${perfRows.length} performance_benchmarks.`);
  }

  // 8. Stream 01_clean_data.csv to seed meter_readings (sample + key meters) & fault_incidents
  const cleanCsvPath = path.join(OUTPUT_DIR, "01_clean_data.csv");
  if (fs.existsSync(cleanCsvPath)) {
    await db.query("TRUNCATE TABLE meter_readings");
    await db.query("TRUNCATE TABLE fault_incidents");

    const rl = readline.createInterface({
      input: fs.createReadStream(cleanCsvPath),
      crlfDelay: Infinity,
    });

    let headers = null;
    const meterBatch = [];
    const faultBatch = [];
    const keyMeters = new Set(["M10001", "M10010", "M10025", "M10050", "M10100"]);
    let lineCount = 0;
    let meterInserted = 0;

    for await (const line of rl) {
      if (!line.trim()) continue;
      const cols = line.split(",");
      if (!headers) {
        headers = cols;
        continue;
      }
      lineCount++;

      const ts = cols[0];
      const meterId = cols[1];
      const region = cols[2];
      const consumerType = cols[3];
      const voltage = Number(cols[4]);
      const currentAmp = Number(cols[5]);
      const powerKw = Number(cols[6]);
      const faultFlag = Number(cols[7]);
      const dateStr = cols[8];
      const loadCategory = cols[11] || "MEDIUM";

      // Store first 15,000 rows + all key meters for fast MySQL retrieval
      if (meterInserted < 15000 || keyMeters.has(meterId)) {
        meterBatch.push([ts, dateStr, meterId, region, consumerType, voltage, currentAmp, powerKw, faultFlag, loadCategory]);
        meterInserted++;
        if (meterBatch.length >= 1000) {
          await db.query(
            `INSERT INTO meter_readings (timestamp_str, date_str, meter_id, region, consumer_type, voltage, current_amp, power_kw, fault_flag, load_category) VALUES ?`,
            [meterBatch.splice(0, meterBatch.length)]
          );
        }
      }

      // Collect up to 200 fault incidents for Faults Management CRUD
      if (faultBatch.length < 200 && (voltage < 200 || voltage > 250 || faultFlag === 1)) {
        let severity = "Medium";
        if (voltage < 180 || voltage > 270) severity = "Critical";
        else if (voltage < 195 || voltage > 255) severity = "High";
        faultBatch.push([ts, dateStr, meterId, region, consumerType, voltage, powerKw, severity, "OPEN", null]);
      }

      if (lineCount >= 120000 && faultBatch.length >= 200) {
        // We already have plenty of representative data + faults
        break;
      }
    }

    if (meterBatch.length > 0) {
      await db.query(
        `INSERT INTO meter_readings (timestamp_str, date_str, meter_id, region, consumer_type, voltage, current_amp, power_kw, fault_flag, load_category) VALUES ?`,
        [meterBatch]
      );
    }
    if (faultBatch.length > 0) {
      await db.query(
        `INSERT INTO fault_incidents (timestamp_str, date_str, meter_id, region, consumer_type, voltage, power_kw, severity, status, notes) VALUES ?`,
        [faultBatch]
      );
    }
    console.log(`[OK] Seeded ${meterInserted} meter_readings and ${faultBatch.length} fault_incidents.`);
  }

  // 9. Initial pipeline run log
  const [existingRuns] = await db.query("SELECT COUNT(*) AS cnt FROM pipeline_runs");
  if (existingRuns[0].cnt === 0) {
    await db.query(
      `INSERT INTO pipeline_runs (status, records_processed, duration_sec, triggered_by, logs) VALUES (?, ?, ?, ?, ?)`,
      [
        "COMPLETED",
        492535,
        5.5,
        "initial-seed",
        "[INIT] Apache Pig pipeline seeded initial 492,535 clean records into MySQL."
      ]
    );
  }

  console.log("[SUCCESS] MySQL database seeding complete!");
}

if (require.main === module) {
  seed()
    .then(() => db.end())
    .catch((err) => {
      console.error("[FAIL] Seed error:", err);
      process.exit(1);
    });
}

module.exports = seed;
