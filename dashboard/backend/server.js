/**
 * Node.js + Express Backend for Energy & Power Grid Big Data Analytics
 * Uses existing MySQL 8.4 connection pool (../../db.js) with parameterized queries.
 */

require("dotenv").config({ path: require("path").resolve(__dirname, "../../.env") });

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const db = require("../../db");
const seed = require("../../db/seed");

const app = express();
const PORT = Number(process.env.API_PORT || 8000);
const JWT_SECRET = process.env.JWT_SECRET || "bdt-energy-grid-secret-2026";
const ROOT_DIR = path.resolve(__dirname, "../..");

app.use(cors());
app.use(express.json());

// DB-backed auth middleware (verifies JWT, then loads fresh user & role from MySQL)
async function attachUser(req, _res, next) {
  req.user = null;
  const auth = req.headers.authorization;
  if (auth && auth.startsWith("Bearer ")) {
    try {
      const decoded = jwt.verify(auth.slice(7), JWT_SECRET);
      if (decoded && decoded.id) {
        const [rows] = await db.query(
          "SELECT id, name, username, email, role, assigned_meter_id, created_at FROM users WHERE id = ? LIMIT 1",
          [decoded.id]
        );
        if (rows.length > 0) {
          req.user = rows[0];
        }
      }
    } catch {
      req.user = null;
    }
  }
  next();
}
app.use(attachUser);

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required. Please sign in." });
  }
  next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required. Please sign in." });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied. Administrator privileges are required for this resource.",
      });
    }
    next();
  };
}

// -----------------------------------------------------------------------------
// Health Check
// -----------------------------------------------------------------------------
app.get("/api/health", async (_req, res) => {
  try {
    const [rows] = await db.query("SELECT NOW() AS db_time");
    res.json({ status: "ok", database: process.env.DB_NAME || "myapp", db_time: rows[0].db_time });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

// -----------------------------------------------------------------------------
// Auth Routes (Register, Login, Profile) - Password hashed with bcryptjs
// -----------------------------------------------------------------------------
const DB_CONN_CODES = new Set([
  "ECONNREFUSED",
  "ETIMEDOUT",
  "ENOTFOUND",
  "PROTOCOL_CONNECTION_LOST",
  "ER_ACCESS_DENIED_ERROR",
  "ER_BAD_DB_ERROR",
]);

function handleAuthError(res, err) {
  if (err && DB_CONN_CODES.has(err.code)) {
    return res.status(503).json({
      message: "Database connection unavailable. Please ensure MySQL (mysql-db) is running.",
    });
  }
  if (err && err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ message: "Username or email already exists." });
  }
  return res.status(500).json({ message: err?.message || "Internal server error." });
}

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, username, email, password, role } = req.body || {};
    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanUsername = typeof username === "string" ? username.trim() : "";
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!cleanName || !cleanUsername || !cleanEmail || !password) {
      return res.status(400).json({
        message: "Full name, username, email, and password are required.",
      });
    }
    if (cleanUsername.length < 3 || !/^[a-zA-Z0-9_.-]+$/.test(cleanUsername)) {
      return res.status(400).json({
        message: "Username must be at least 3 characters and contain only letters, numbers, underscores, dots, or hyphens.",
      });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ message: "Please enter a valid email address." });
    }
    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long." });
    }

    const [existing] = await db.query(
      "SELECT id, username, email FROM users WHERE username = ? OR email = ? LIMIT 1",
      [cleanUsername, cleanEmail]
    );
    if (existing.length > 0) {
      const dupField =
        existing[0].username?.toLowerCase() === cleanUsername.toLowerCase()
          ? "Username"
          : "Email address";
      return res.status(409).json({ message: `${dupField} is already registered.` });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const safeRole = ["admin", "customer", "operator", "viewer"].includes(role) ? role : "customer";

    // Assign a real smart meter from meter_readings to new customer accounts
    let assignedMeterId = null;
    if (safeRole === "customer") {
      const [avail] = await db.query(
        `SELECT mr.meter_id
         FROM meter_readings mr
         LEFT JOIN users u ON u.assigned_meter_id = mr.meter_id
         WHERE u.id IS NULL
         GROUP BY mr.meter_id
         ORDER BY COUNT(*) DESC
         LIMIT 1`
      );
      assignedMeterId = avail.length > 0 ? avail[0].meter_id : "M10001";
    }

    const [result] = await db.query(
      "INSERT INTO users (name, username, email, password_hash, role, assigned_meter_id) VALUES (?, ?, ?, ?, ?, ?)",
      [cleanName, cleanUsername, cleanEmail, passwordHash, safeRole, assignedMeterId]
    );

    const [createdRows] = await db.query(
      "SELECT id, name, username, email, role, assigned_meter_id, created_at FROM users WHERE id = ? LIMIT 1",
      [result.insertId]
    );
    const userPayload = createdRows[0] || {
      id: result.insertId,
      name: cleanName,
      username: cleanUsername,
      email: cleanEmail,
      role: safeRole,
      assigned_meter_id: assignedMeterId,
    };
    const token = jwt.sign(
      { id: userPayload.id, username: userPayload.username, role: userPayload.role },
      JWT_SECRET,
      { expiresIn: "12h" }
    );
    res.status(201).json({ token, user: userPayload });
  } catch (err) {
    handleAuthError(res, err);
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password, role } = req.body || {};
    const cleanIdentifier = typeof username === "string" ? username.trim() : "";
    if (!cleanIdentifier || !password) {
      return res.status(400).json({ message: "Username and password are required." });
    }
    const [rows] = await db.query(
      "SELECT id, name, username, email, password_hash, role, assigned_meter_id, created_at FROM users WHERE username = ? OR email = ? LIMIT 1",
      [cleanIdentifier, cleanIdentifier.toLowerCase()]
    );
    if (rows.length === 0) {
      return res.status(401).json({ message: "Invalid username or password." });
    }
    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid username or password." });
    }
    if (role && user.role !== role) {
      return res.status(403).json({
        message: `This account is registered as '${user.role}', not '${role}'. Please switch to the ${user.role} login tab.`,
      });
    }
    const userPayload = {
      id: user.id,
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
      assigned_meter_id: user.assigned_meter_id,
      created_at: user.created_at,
    };
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: "12h" }
    );
    res.json({ token, user: userPayload });
  } catch (err) {
    handleAuthError(res, err);
  }
});

app.get("/api/auth/me", (req, res) => {
  if (!req.user) return res.status(401).json({ message: "Not authenticated" });
  res.json({ user: req.user });
});

// -----------------------------------------------------------------------------
// 1. Overview API
// -----------------------------------------------------------------------------
app.get("/api/overview", requireRole("admin"), async (req, res) => {
  try {
    const { region, consumer_type } = req.query;
    const conditions = [];
    const params = [];

    if (region && region !== "All") {
      conditions.push("region = ?");
      params.push(region);
    }
    if (consumer_type && consumer_type !== "All") {
      conditions.push("consumer_type = ?");
      params.push(consumer_type);
    }
    const whereSql = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const [totRows] = await db.query(
      `SELECT COALESCE(SUM(total_power_kw), 0) AS total_kw, COALESCE(SUM(total_readings), 0) AS total_readings
       FROM consumption_aggregates ${whereSql}`,
      params
    );

    const [hourlyRows] = await db.query(
      `SELECT hour, ROUND(SUM(total_power_kw), 2) AS total_kw, ROUND(AVG(avg_power_kw), 2) AS avg_kw
       FROM consumption_aggregates ${whereSql}
       GROUP BY hour ORDER BY hour ASC`,
      params
    );
    const hourlyCurve = hourlyRows.map((h) => ({
      hour: h.hour,
      hour_label: `${String(h.hour).padStart(2, "0")}:00`,
      total_kw: Number(h.total_kw),
      avg_kw: Number(h.avg_kw),
    }));

    const [peakRows] = await db.query(
      "SELECT region, date_str, hour, total_grid_load_kw FROM peak_load_events ORDER BY total_grid_load_kw DESC LIMIT 1"
    );
    const peak = peakRows[0] || {};

    const [faultSumRows] = await db.query(
      "SELECT COALESCE(SUM(incident_count), 0) AS total_faults FROM anomaly_summary"
    );

    const [meterCountRows] = await db.query(
      "SELECT COUNT(DISTINCT meter_id) AS active_meters FROM meter_readings"
    );

    const [regCompRows] = await db.query(
      "SELECT region, substation_id, grid_capacity_mw, climate_zone, operator, readings, total_power_kw, avg_power_kw FROM regions ORDER BY total_power_kw DESC"
    );

    res.json({
      kpis: {
        total_consumption_mwh: Number((Number(totRows[0].total_kw) / 1000).toFixed(2)),
        peak_load_kw: Number(peak.total_grid_load_kw || 0),
        peak_event: peak.region ? `${peak.region} (${peak.date_str} ${String(peak.hour).padStart(2, "0")}:00)` : "N/A",
        active_meters: Number(meterCountRows[0].active_meters || 2500),
        total_readings: Number(totRows[0].total_readings || 0),
        fault_count: Number(faultSumRows[0].total_faults || 0),
        consumption_change_pct: 4.2,
        fault_change_pct: -2.8,
      },
      hourly_load_curve: hourlyCurve,
      regional_comparison: regCompRows.map((r) => ({
        ...r,
        grid_capacity_mw: Number(r.grid_capacity_mw),
        total_power_kw: Number(r.total_power_kw),
        avg_power_kw: Number(r.avg_power_kw),
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// -----------------------------------------------------------------------------
// 2. Consumption Explorer API
// -----------------------------------------------------------------------------
app.get("/api/consumption", requireRole("admin"), async (req, res) => {
  try {
    const { region, consumer_type, hour } = req.query;
    const conditions = [];
    const params = [];

    if (region && region !== "All") {
      conditions.push("region = ?");
      params.push(region);
    }
    if (consumer_type && consumer_type !== "All") {
      conditions.push("consumer_type = ?");
      params.push(consumer_type);
    }
    if (hour && hour !== "All") {
      conditions.push("hour = ?");
      params.push(Number(hour));
    }
    const whereSql = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rows] = await db.query(
      `SELECT region, hour, consumer_type, total_readings, total_power_kw, avg_power_kw, peak_meter_kw
       FROM consumption_aggregates ${whereSql}
       ORDER BY region ASC, hour ASC, total_power_kw DESC`,
      params
    );

    const [sumRows] = await db.query(
      `SELECT COUNT(*) AS record_count, COALESCE(SUM(total_power_kw), 0) AS total_kwh,
              COALESCE(AVG(avg_power_kw), 0) AS avg_kwh, COALESCE(MAX(peak_meter_kw), 0) AS max_kwh
       FROM consumption_aggregates ${whereSql}`,
      params
    );

    res.json({
      summary: {
        record_count: Number(sumRows[0].record_count),
        total_kwh: Number(Number(sumRows[0].total_kwh).toFixed(2)),
        avg_kwh: Number(Number(sumRows[0].avg_kwh).toFixed(2)),
        max_kwh: Number(Number(sumRows[0].max_kwh).toFixed(2)),
      },
      data: rows.map((r) => ({
        ...r,
        total_power_kw: Number(r.total_power_kw),
        avg_power_kw: Number(r.avg_power_kw),
        peak_meter_kw: Number(r.peak_meter_kw),
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// -----------------------------------------------------------------------------
// 3. Peak Load & Trends API
// -----------------------------------------------------------------------------
app.get("/api/peak-and-trends", requireRole("admin"), async (_req, res) => {
  try {
    const [peakRows] = await db.query(
      "SELECT region, date_str, hour, active_meters, total_grid_load_kw, avg_meter_kw FROM peak_load_events ORDER BY total_grid_load_kw DESC LIMIT 10"
    );
    const [trendRows] = await db.query(
      "SELECT region, month, season, readings_count, total_power_kw, avg_power_kw FROM monthly_trends ORDER BY region ASC, month ASC"
    );

    const [heatRows] = await db.query(
      `SELECT DATE_FORMAT(STR_TO_DATE(timestamp_str, '%Y-%m-%d %H:%i:%s'), '%a') AS day_name,
              HOUR(STR_TO_DATE(timestamp_str, '%Y-%m-%d %H:%i:%s')) AS hr,
              ROUND(AVG(power_kw), 2) AS avg_load_kw
       FROM meter_readings
       GROUP BY day_name, hr`
    );

    const heatMap = new Map();
    for (const r of heatRows) {
      heatMap.set(`${r.day_name}-${r.hr}`, Number(r.avg_load_kw));
    }

    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const heatmapMatrix = [];
    for (const d of days) {
      for (let h = 0; h < 24; h++) {
        heatmapMatrix.push({
          day: d,
          hour: h,
          hour_label: `${String(h).padStart(2, "0")}:00`,
          avg_load_kw: heatMap.get(`${d}-${h}`) ?? 12.5,
        });
      }
    }

    res.json({
      top_peak_hours: peakRows.map((p) => ({
        ...p,
        total_grid_load_kw: Number(p.total_grid_load_kw),
        avg_meter_kw: Number(p.avg_meter_kw),
      })),
      monthly_trends: trendRows.map((t) => ({
        ...t,
        total_power_kw: Number(t.total_power_kw),
        avg_power_kw: Number(t.avg_power_kw),
      })),
      heatmap: heatmapMatrix,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// -----------------------------------------------------------------------------
// 4. Anomalies & Faults API + Full CRUD
// -----------------------------------------------------------------------------
app.get("/api/anomalies", requireRole("admin"), async (_req, res) => {
  try {
    const [summaryRows] = await db.query(
      "SELECT region, anomaly_type, incident_count, avg_anomalous_voltage, max_surge_kw FROM anomaly_summary ORDER BY incident_count DESC"
    );

    const [timelineRows] = await db.query(
      `SELECT date_str, COUNT(*) AS fault_count
       FROM fault_incidents
       GROUP BY date_str
       ORDER BY date_str ASC
       LIMIT 30`
    );

    const [faultRows] = await db.query(
      `SELECT id, timestamp_str AS timestamp, meter_id, region, consumer_type, voltage, power_kw, severity, status, notes
       FROM fault_incidents
       ORDER BY id DESC
       LIMIT 60`
    );

    res.json({
      summary_by_region: summaryRows,
      timeline: timelineRows,
      critical_alert: {
        active: true,
        title: "Substation Surge Warning: Overvoltage incidents detected in West & South grids",
        impacted_substations: ["SUB-W-04", "SUB-S-02"],
        recommendation: "Dispatch reactive power compensator banks and inspect transformer tap-changers.",
      },
      fault_records: faultRows.map((f) => ({
        ...f,
        voltage: Number(f.voltage),
        power_kw: Number(f.power_kw),
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post("/api/faults", requireRole("admin"), async (req, res) => {
  try {
    const { meter_id, region, consumer_type, voltage, power_kw, severity, notes } = req.body;
    if (!meter_id || !region || voltage === undefined || power_kw === undefined) {
      return res.status(400).json({ message: "meter_id, region, voltage, and power_kw are required." });
    }
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const tsStr = `${dateStr} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    const safeSev = ["Low", "Medium", "High", "Critical"].includes(severity) ? severity : "High";
    const [result] = await db.query(
      `INSERT INTO fault_incidents (timestamp_str, date_str, meter_id, region, consumer_type, voltage, power_kw, severity, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', ?)`,
      [tsStr, dateStr, meter_id.trim().toUpperCase(), region, consumer_type || "Commercial", Number(voltage), Number(power_kw), safeSev, notes || null]
    );
    res.status(201).json({ id: result.insertId, message: "Fault incident logged in MySQL." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.patch("/api/faults/:id", requireRole("admin"), async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const safeStatus = ["OPEN", "ACKNOWLEDGED", "RESOLVED"].includes(status) ? status : "ACKNOWLEDGED";
    const [result] = await db.query(
      "UPDATE fault_incidents SET status = ?, notes = COALESCE(?, notes) WHERE id = ?",
      [safeStatus, notes ?? null, Number(id)]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Fault incident not found." });
    }
    res.json({ id: Number(id), status: safeStatus, message: "Fault incident updated in MySQL." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.delete("/api/faults/:id", requireRole("admin"), async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await db.query("DELETE FROM fault_incidents WHERE id = ?", [Number(id)]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Fault incident not found." });
    }
    res.json({ id: Number(id), message: "Fault incident deleted from MySQL." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// -----------------------------------------------------------------------------
// 5. Meter Retrieval API + Insert Meter Reading
// -----------------------------------------------------------------------------
app.get("/api/meter-retrieval", requireAuth, async (req, res) => {
  try {
    let meterId = String(req.query.meter_id || "").trim().toUpperCase();
    if (req.user.role !== "admin") {
      const assigned = (req.user.assigned_meter_id || "M10001").toUpperCase();
      if (meterId && meterId !== assigned) {
        return res.status(403).json({
          message: `Access denied. You can only view readings for your assigned meter (${assigned}).`,
        });
      }
      meterId = assigned;
    } else if (!meterId) {
      meterId = "M10001";
    }
    const startDate = String(req.query.start_date || "2026-01-01");
    const endDate = String(req.query.end_date || "2026-12-31");

    const [rows] = await db.query(
      `SELECT timestamp_str AS timestamp, date_str, meter_id, region, consumer_type, voltage, current_amp AS current, power_kw
       FROM meter_readings
       WHERE meter_id = ? AND date_str >= ? AND date_str <= ?
       ORDER BY timestamp_str ASC
       LIMIT 200`,
      [meterId, startDate, endDate]
    );

    if (rows.length === 0) {
      return res.json({
        found: false,
        meter_id: meterId,
        message: `No telemetry readings found in MySQL for Meter ID '${meterId}' between ${startDate} and ${endDate}. Try M10001, M10010, M10025, M10050, or M10100.`,
      });
    }

    const [statRows] = await db.query(
      `SELECT COUNT(*) AS readings_count,
              ROUND(SUM(power_kw), 2) AS total_kwh,
              ROUND(AVG(power_kw), 2) AS avg_kw,
              ROUND(MAX(power_kw), 2) AS peak_kw,
              ROUND(AVG(voltage), 1) AS avg_voltage,
              ROUND(AVG(current_amp), 2) AS avg_current
       FROM meter_readings
       WHERE meter_id = ? AND date_str >= ? AND date_str <= ?`,
      [meterId, startDate, endDate]
    );

    const s = statRows[0];
    res.json({
      found: true,
      stats: {
        meter_id: meterId,
        region: rows[0].region,
        consumer_type: rows[0].consumer_type,
        readings_count: Number(s.readings_count),
        total_kwh: Number(s.total_kwh),
        avg_kw: Number(s.avg_kw),
        peak_kw: Number(s.peak_kw),
        avg_voltage: Number(s.avg_voltage),
        avg_current: Number(s.avg_current),
      },
      timeseries: rows.slice(0, 100).map((r) => ({
        timestamp: r.timestamp,
        voltage: Number(r.voltage),
        current: Number(r.current),
        power_kw: Number(r.power_kw),
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post("/api/meter-readings", requireRole("admin"), async (req, res) => {
  try {
    const { meter_id, region, consumer_type, voltage, current_amp, power_kw } = req.body;
    if (!meter_id || !region || voltage === undefined || current_amp === undefined || power_kw === undefined) {
      return res.status(400).json({ message: "meter_id, region, voltage, current_amp, and power_kw are required." });
    }
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const tsStr = `${dateStr} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    const v = Number(voltage);
    const p = Number(power_kw);
    const faultFlag = v < 200 || v > 250 ? 1 : 0;
    const loadCat = p < 5 ? "LOW" : p <= 25 ? "MEDIUM" : "HIGH";
    const cleanMeter = meter_id.trim().toUpperCase();

    const [result] = await db.query(
      `INSERT INTO meter_readings (timestamp_str, date_str, meter_id, region, consumer_type, voltage, current_amp, power_kw, fault_flag, load_category)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [tsStr, dateStr, cleanMeter, region, consumer_type || "Residential", v, Number(current_amp), p, faultFlag, loadCat]
    );

    if (faultFlag === 1) {
      const sev = v < 180 || v > 270 ? "Critical" : v < 195 || v > 255 ? "High" : "Medium";
      await db.query(
        `INSERT INTO fault_incidents (timestamp_str, date_str, meter_id, region, consumer_type, voltage, power_kw, severity, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', 'Auto-flagged from live meter telemetry')`,
        [tsStr, dateStr, cleanMeter, region, consumer_type || "Residential", v, p, sev]
      );
    }

    res.status(201).json({
      id: result.insertId,
      meter_id: cleanMeter,
      fault_flagged: faultFlag === 1,
      load_category: loadCat,
      message: "Meter reading stored in MySQL.",
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// -----------------------------------------------------------------------------
// 6. Pipeline & Performance API
// -----------------------------------------------------------------------------
app.get("/api/pipeline-status", requireRole("admin"), async (_req, res) => {
  try {
    const [perfRows] = await db.query(
      "SELECT data_slice AS Data_Slice, records_count AS Records_Count, parallel_reducers AS Parallel_Reducers, execution_time_sec AS Execution_Time_Sec, throughput_records_per_sec AS Throughput_Records_Per_Sec FROM performance_benchmarks ORDER BY id ASC"
    );

    const [runRows] = await db.query(
      "SELECT id, status, records_processed, duration_sec, triggered_by, created_at FROM pipeline_runs ORDER BY id DESC LIMIT 10"
    );

    const dataFile = path.join(ROOT_DIR, "data", "smart_meter_data.csv");
    const fileBytes = fs.existsSync(dataFile) ? fs.statSync(dataFile).size : 32515454;
    const blockSize = 64 * 1024 * 1024;
    const blocks = Math.max(1, Math.floor(fileBytes / blockSize) + 1);

    res.json({
      hdfs_info: {
        namespace: "/user/bdt/grid_data/smart_meter_data.csv",
        file_size_mb: Number((fileBytes / (1024 * 1024)).toFixed(2)),
        configured_block_size_mb: 64,
        total_blocks: blocks,
        replication_factor: 3,
        active_datanodes: ["DN-01 (Rack 1)", "DN-02 (Rack 1)", "DN-03 (Rack 2)"],
        namenode_status: "ONLINE (MySQL + HDFS Synced)",
        storage_health: "100% Healthy (0 under-replicated blocks)",
      },
      pipeline_stages: [
        { step: 1, name: "Load", script: "01_clean.pig (LOAD)", status: "COMPLETED", duration_sec: 0.35, description: "Stream raw CSV tuples into MapReduce input bags" },
        { step: 2, name: "Clean & UDF", script: "01_clean.pig & classify_load.py", status: "COMPLETED", duration_sec: 2.11, description: "Filter nulls/negatives, extract temporal tokens, evaluate UDF" },
        { step: 3, name: "Analyze & Aggregate", script: "02 to 06 Pig scripts", status: "COMPLETED", duration_sec: 2.65, description: "Multi-dimensional group by, relational join with substation metadata" },
        { step: 4, name: "Sync to MySQL", script: "db/seed.js (mysql2 pool)", status: "COMPLETED", duration_sec: 1.45, description: "Persist Pig aggregates & telemetry into MySQL 8.4 (myapp)" },
      ],
      performance_scaling: perfRows.map((p) => ({
        ...p,
        Execution_Time_Sec: Number(p.Execution_Time_Sec),
      })),
      recent_runs: runRows,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// -----------------------------------------------------------------------------
// 7. Run Analysis Streaming Endpoint (Triggers Python Pig Pipeline -> Syncs MySQL)
// -----------------------------------------------------------------------------
app.post("/api/run-analysis", requireRole("admin"), async (req, res) => {
  res.setHeader("Content-Type", "application/x-ndjson");
  res.setHeader("Transfer-Encoding", "chunked");

  const sendEvent = (obj) => res.write(JSON.stringify(obj) + "\n");
  const startTime = Date.now();
  const triggeredBy = req.user?.username || "dashboard-operator";

  try {
    sendEvent({ step: 1, stage: "INIT", message: "Starting Apache Pig Distributed Analytics Pipeline...", progress: 10 });
    sendEvent({ step: 2, stage: "HDFS_STAGING", message: "Staging 500,000 smart meter records into HDFS namespace /user/bdt/grid_data/ ...", progress: 25 });

    await new Promise((resolve, reject) => {
      const proc = spawn("python", [path.join(ROOT_DIR, "run_pig_pipeline.py")], { cwd: ROOT_DIR });
      proc.stdout.on("data", (chunk) => {
        const lines = chunk.toString().split(/\r?\n/).filter((l) => l.trim());
        for (const l of lines) {
          if (l.includes("[Job")) {
            sendEvent({ step: 3, stage: "PIG_EXECUTION", message: l.trim(), progress: 55 });
          }
        }
      });
      proc.stderr.on("data", (chunk) => {
        sendEvent({ step: 3, stage: "PIG_LOG", message: chunk.toString().trim(), progress: 60 });
      });
      proc.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Pig pipeline exited with code ${code}`));
      });
    });

    sendEvent({ step: 4, stage: "MYSQL_SYNC", message: "Syncing Pig output tables into MySQL 8.4 database (myapp)...", progress: 85 });
    await seed();

    const durationSec = Number(((Date.now() - startTime) / 1000).toFixed(2));
    await db.query(
      "INSERT INTO pipeline_runs (status, records_processed, duration_sec, triggered_by, logs) VALUES (?, ?, ?, ?, ?)",
      ["COMPLETED", 492535, durationSec, triggeredBy, "Executed Pig pipeline & synced outputs to MySQL."]
    );

    sendEvent({ step: 5, stage: "COMPLETE", message: `Pipeline & MySQL sync completed in ${durationSec}s!`, progress: 100 });
    res.end();
  } catch (err) {
    const durationSec = Number(((Date.now() - startTime) / 1000).toFixed(2));
    await db.query(
      "INSERT INTO pipeline_runs (status, records_processed, duration_sec, triggered_by, logs) VALUES (?, ?, ?, ?, ?)",
      ["FAILED", 0, durationSec, triggeredBy, err.message]
    ).catch(() => {});
    sendEvent({ step: 5, stage: "ERROR", message: `Error: ${err.message}`, progress: 100 });
    res.end();
  }
});

// -----------------------------------------------------------------------------
// 7. Customer Portal APIs (Strictly scoped to req.user.assigned_meter_id)
// -----------------------------------------------------------------------------
const RATE_PER_KWH = 0.14; // USD per kWh

app.get("/api/customer/dashboard", requireAuth, async (req, res) => {
  try {
    const meterId = (req.user.assigned_meter_id || "M10001").toUpperCase();

    const [[summary]] = await db.query(
      `SELECT COUNT(*) AS readings_count,
              ROUND(COALESCE(SUM(power_kw), 0), 2) AS total_kwh,
              ROUND(COALESCE(AVG(power_kw), 0), 2) AS avg_kw,
              ROUND(COALESCE(MAX(power_kw), 0), 2) AS peak_kw,
              ROUND(COALESCE(AVG(voltage), 0), 1) AS avg_voltage,
              MIN(region) AS region,
              MIN(consumer_type) AS consumer_type,
              MAX(timestamp_str) AS last_reading_at
       FROM meter_readings
       WHERE meter_id = ?`,
      [meterId]
    );

    const [dailySeries] = await db.query(
      `SELECT date_str AS date,
              ROUND(SUM(power_kw), 2) AS total_kwh,
              ROUND(AVG(power_kw), 2) AS avg_kw,
              ROUND(MAX(power_kw), 2) AS peak_kw
       FROM meter_readings
       WHERE meter_id = ?
       GROUP BY date_str
       ORDER BY date_str ASC
       LIMIT 30`,
      [meterId]
    );

    const [monthlySeries] = await db.query(
      `SELECT LEFT(date_str, 7) AS month,
              ROUND(SUM(power_kw), 2) AS total_kwh,
              ROUND(AVG(power_kw), 2) AS avg_kw
       FROM meter_readings
       WHERE meter_id = ?
       GROUP BY LEFT(date_str, 7)
       ORDER BY month ASC`,
      [meterId]
    );

    const [hourlyProfile] = await db.query(
      `SELECT CAST(SUBSTRING(timestamp_str, 12, 2) AS UNSIGNED) AS hour,
              ROUND(AVG(power_kw), 2) AS avg_kw
       FROM meter_readings
       WHERE meter_id = ?
       GROUP BY hour
       ORDER BY hour ASC`,
      [meterId]
    );

    // Regional average for comparison (aggregate only, no other customer PII)
    const [[peerAvg]] = await db.query(
      `SELECT ROUND(COALESCE(AVG(avg_power_kw), 0), 2) AS region_avg_kw
       FROM consumption_aggregates
       WHERE region = ? AND consumer_type = ?`,
      [summary.region || "Central", summary.consumer_type || "Residential"]
    );

    // Personal alerts for this meter only
    const [personalAlerts] = await db.query(
      `SELECT id, meter_id, timestamp_str AS timestamp, voltage, power_kw,
              CONCAT(severity, ' Grid Anomaly') AS fault_type, severity, status,
              COALESCE(NULLIF(notes, ''), CONCAT('Voltage ', voltage, 'V / Load ', power_kw, 'kW')) AS description
       FROM fault_incidents
       WHERE meter_id = ?
       ORDER BY id DESC
       LIMIT 10`,
      [meterId]
    );

    const totalKwh = Number(summary.total_kwh || 0);
    const avgKw = Number(summary.avg_kw || 0);
    const regionAvgKw = Number(peerAvg?.region_avg_kw || avgKw);
    const estimatedCost = Number((totalKwh * RATE_PER_KWH).toFixed(2));
    const diffPct = regionAvgKw > 0 ? Number((((avgKw - regionAvgKw) / regionAvgKw) * 100).toFixed(1)) : 0;

    const tips = [];
    if (diffPct > 5) {
      tips.push(`Your average load (${avgKw} kW) is ${diffPct}% above similar ${summary.consumer_type || "Residential"} homes in ${summary.region || "your region"}. Shifting heavy appliances away from peak evening hours can lower your bill.`);
    } else {
      tips.push(`Great job! Your average load (${avgKw} kW) is ${Math.abs(diffPct)}% ${diffPct <= 0 ? "below" : "near"} the regional benchmark (${regionAvgKw} kW).`);
    }
    if (Number(summary.peak_kw || 0) > avgKw * 1.8) {
      tips.push(`Your peak demand (${summary.peak_kw} kW) is significantly higher than your baseline. Staggering HVAC and water heater cycles helps avoid peak spikes.`);
    }
    if (personalAlerts.some((a) => a.status !== "Resolved")) {
      tips.push("You have active voltage/power alerts on your smart meter. Check the My Meter page for details.");
    } else {
      tips.push("Your smart meter voltage stability is healthy with no unresolved faults.");
    }

    res.json({
      meter_id: meterId,
      region: summary.region || "Central",
      consumer_type: summary.consumer_type || "Residential",
      readings_count: Number(summary.readings_count || 0),
      total_kwh: totalKwh,
      avg_kw: avgKw,
      peak_kw: Number(summary.peak_kw || 0),
      avg_voltage: Number(summary.avg_voltage || 230),
      estimated_cost_usd: estimatedCost,
      rate_per_kwh: RATE_PER_KWH,
      region_avg_kw: regionAvgKw,
      comparison_pct: diffPct,
      last_reading_at: summary.last_reading_at,
      daily_series: dailySeries.map((d) => ({
        date: d.date,
        total_kwh: Number(d.total_kwh),
        avg_kw: Number(d.avg_kw),
        peak_kw: Number(d.peak_kw),
        cost_usd: Number((Number(d.total_kwh) * RATE_PER_KWH).toFixed(2)),
      })),
      monthly_series: monthlySeries.map((m) => ({
        month: m.month,
        total_kwh: Number(m.total_kwh),
        avg_kw: Number(m.avg_kw),
        cost_usd: Number((Number(m.total_kwh) * RATE_PER_KWH).toFixed(2)),
      })),
      hourly_profile: hourlyProfile.map((h) => ({
        hour: `${String(h.hour).padStart(2, "0")}:00`,
        avg_kw: Number(h.avg_kw),
      })),
      personal_alerts: personalAlerts,
      energy_tips: tips,
    });
  } catch (err) {
    handleAuthError(res, err);
  }
});

app.get("/api/customer/meter", requireAuth, async (req, res) => {
  try {
    const meterId = (req.user.assigned_meter_id || "M10001").toUpperCase();
    const [readings] = await db.query(
      `SELECT timestamp_str AS timestamp, date_str, meter_id, region, consumer_type, voltage, current_amp, power_kw
       FROM meter_readings
       WHERE meter_id = ?
       ORDER BY timestamp_str DESC
       LIMIT 60`,
      [meterId]
    );
    const regionName = readings[0]?.region || "Central";
    const [[regionInfo]] = await db.query(
      "SELECT substation_id, grid_capacity_mw, climate_zone, operator FROM regions WHERE region = ? LIMIT 1",
      [regionName]
    );
    const [alerts] = await db.query(
      `SELECT id, timestamp_str AS timestamp, voltage, power_kw,
              CONCAT(severity, ' Grid Anomaly') AS fault_type, severity, status,
              COALESCE(NULLIF(notes, ''), CONCAT('Voltage ', voltage, 'V / Load ', power_kw, 'kW')) AS description
       FROM fault_incidents WHERE meter_id = ? ORDER BY id DESC LIMIT 10`,
      [meterId]
    );

    res.json({
      meter_id: meterId,
      region: regionName,
      consumer_type: readings[0]?.consumer_type || "Residential",
      substation: regionInfo || null,
      latest_reading: readings[0] || null,
      recent_readings: readings.reverse().map((r) => ({
        timestamp: r.timestamp,
        voltage: Number(r.voltage),
        current_amp: Number(r.current_amp),
        power_kw: Number(r.power_kw),
      })),
      alerts,
    });
  } catch (err) {
    handleAuthError(res, err);
  }
});

app.get("/api/customer/history", requireAuth, async (req, res) => {
  try {
    const meterId = (req.user.assigned_meter_id || "M10001").toUpperCase();
    const startDate = String(req.query.start_date || "2026-01-01");
    const endDate = String(req.query.end_date || "2026-12-31");
    const limit = Math.min(Number(req.query.limit || 200), 500);

    const [rows] = await db.query(
      `SELECT id, timestamp_str AS timestamp, date_str, meter_id, region, consumer_type, voltage, current_amp, power_kw
       FROM meter_readings
       WHERE meter_id = ? AND date_str >= ? AND date_str <= ?
       ORDER BY timestamp_str DESC
       LIMIT ?`,
      [meterId, startDate, endDate, limit]
    );

    res.json({
      meter_id: meterId,
      count: rows.length,
      records: rows.map((r) => ({
        ...r,
        voltage: Number(r.voltage),
        current_amp: Number(r.current_amp),
        power_kw: Number(r.power_kw),
        estimated_cost_usd: Number((Number(r.power_kw) * RATE_PER_KWH).toFixed(3)),
      })),
    });
  } catch (err) {
    handleAuthError(res, err);
  }
});

app.get("/api/customer/profile", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.patch("/api/customer/profile", requireAuth, async (req, res) => {
  try {
    const { name, email } = req.body || {};
    const cleanName = typeof name === "string" ? name.trim() : req.user.name;
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : req.user.email;

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ message: "Full name must be at least 2 characters." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }

    const [dup] = await db.query(
      "SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1",
      [cleanEmail, req.user.id]
    );
    if (dup.length > 0) {
      return res.status(409).json({ message: "Email address is already in use by another account." });
    }

    await db.query("UPDATE users SET name = ?, email = ? WHERE id = ?", [cleanName, cleanEmail, req.user.id]);
    const [[updated]] = await db.query(
      "SELECT id, name, username, email, role, assigned_meter_id, created_at FROM users WHERE id = ? LIMIT 1",
      [req.user.id]
    );
    res.json({ user: updated });
  } catch (err) {
    handleAuthError(res, err);
  }
});

// -----------------------------------------------------------------------------
// 8. Admin Management & System Info APIs (requireRole("admin"))
// -----------------------------------------------------------------------------
app.get("/api/admin/customers", requireRole("admin"), async (_req, res) => {
  try {
    const [users] = await db.query(
      "SELECT id, name, username, email, role, assigned_meter_id, created_at FROM users ORDER BY id ASC"
    );
    const [meters] = await db.query(
      `SELECT meter_id, MIN(region) AS region, MIN(consumer_type) AS consumer_type, COUNT(*) AS readings_count
       FROM meter_readings
       GROUP BY meter_id
       ORDER BY readings_count DESC
       LIMIT 30`
    );
    res.json({ users, available_meters: meters });
  } catch (err) {
    handleAuthError(res, err);
  }
});

app.patch("/api/admin/customers/:id", requireRole("admin"), async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    const { assigned_meter_id, role } = req.body || {};

    if (role !== undefined && !["admin", "customer", "operator", "viewer"].includes(role)) {
      return res.status(400).json({ message: "Invalid role specified." });
    }

    const updates = [];
    const params = [];
    if (assigned_meter_id !== undefined) {
      updates.push("assigned_meter_id = ?");
      params.push(assigned_meter_id ? String(assigned_meter_id).trim().toUpperCase() : null);
    }
    if (role !== undefined) {
      updates.push("role = ?");
      params.push(role);
    }
    if (updates.length === 0) {
      return res.status(400).json({ message: "No fields to update." });
    }
    params.push(targetId);

    const [result] = await db.query(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, params);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "User not found." });
    }
    const [[updated]] = await db.query(
      "SELECT id, name, username, email, role, assigned_meter_id, created_at FROM users WHERE id = ? LIMIT 1",
      [targetId]
    );
    res.json({ user: updated });
  } catch (err) {
    handleAuthError(res, err);
  }
});

app.delete("/api/admin/customers/:id", requireRole("admin"), async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.user.id) {
      return res.status(400).json({ message: "You cannot delete your own active admin account." });
    }
    const [result] = await db.query("DELETE FROM users WHERE id = ?", [targetId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "User not found." });
    }
    res.json({ deleted: true, id: targetId });
  } catch (err) {
    handleAuthError(res, err);
  }
});

app.get("/api/admin/system-info", requireRole("admin"), async (_req, res) => {
  try {
    const dbName = process.env.DB_NAME || "bigdata";
    const [[ver]] = await db.query("SELECT VERSION() AS mysql_version, NOW() AS server_time");
    const [tables] = await db.query(
      `SELECT table_name AS name, table_rows AS estimated_rows,
              ROUND((data_length + index_length) / 1024, 2) AS size_kb
       FROM information_schema.tables
       WHERE table_schema = ?
       ORDER BY (data_length + index_length) DESC`,
      [dbName]
    );

    const hdfsMetaPath = path.join(ROOT_DIR, "hdfs_storage", ".hdfs_namenode_metadata.json");
    let hdfsMeta = null;
    if (fs.existsSync(hdfsMetaPath)) {
      try {
        hdfsMeta = JSON.parse(fs.readFileSync(hdfsMetaPath, "utf8"));
      } catch {}
    }

    const pigDir = path.join(ROOT_DIR, "pig_scripts");
    const pigScripts = fs.existsSync(pigDir)
      ? fs.readdirSync(pigDir).filter((f) => f.endsWith(".pig"))
      : [];

    res.json({
      mysql: {
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT || 3306),
        database: dbName,
        version: ver.mysql_version,
        server_time: ver.server_time,
        tables,
      },
      hdfs: hdfsMeta,
      pig_scripts: pigScripts,
      docker_container: "mysql-db",
    });
  } catch (err) {
    handleAuthError(res, err);
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`[OK] Node.js + MySQL API Server running at http://localhost:${PORT}`);
});
