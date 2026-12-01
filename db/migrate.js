const fs = require("fs");
const path = require("path");
const db = require("../db");

async function migrate() {
  console.log("[*] Running MySQL schema migration...");
  const schemaPath = path.join(__dirname, "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");

  // Split statements by semicolon
  const statements = sql
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const stmt of statements) {
    await db.query(stmt);
  }

  // Ensure users table has auth columns even if pre-existing
  const [userCols] = await db.query("SHOW COLUMNS FROM users");
  const colNames = new Set(userCols.map((c) => c.Field));
  if (!colNames.has("name")) {
    await db.query("ALTER TABLE users ADD COLUMN name VARCHAR(120) NOT NULL DEFAULT '' AFTER id");
  }
  if (!colNames.has("username")) {
    await db.query("ALTER TABLE users ADD COLUMN username VARCHAR(64) UNIQUE AFTER name");
  }
  if (!colNames.has("password_hash")) {
    await db.query("ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NOT NULL DEFAULT '' AFTER email");
  }
  if (!colNames.has("role")) {
    await db.query("ALTER TABLE users ADD COLUMN role ENUM('admin', 'customer', 'operator', 'viewer') NOT NULL DEFAULT 'customer' AFTER password_hash");
  } else {
    await db.query("ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'customer', 'operator', 'viewer') NOT NULL DEFAULT 'customer'");
  }
  if (!colNames.has("assigned_meter_id")) {
    await db.query("ALTER TABLE users ADD COLUMN assigned_meter_id VARCHAR(32) NULL AFTER role");
  }
  // Ensure existing customer accounts without an assigned meter get a default real meter
  await db.query("UPDATE users SET assigned_meter_id = 'M10001' WHERE role = 'customer' AND (assigned_meter_id IS NULL OR assigned_meter_id = '')");

  console.log(`[OK] Executed ${statements.length} DDL statements on database '${process.env.DB_NAME || "myapp"}'.`);
}

if (require.main === module) {
  migrate()
    .then(() => db.end())
    .catch((err) => {
      console.error("[FAIL] Migration error:", err);
      process.exit(1);
    });
}

module.exports = migrate;
