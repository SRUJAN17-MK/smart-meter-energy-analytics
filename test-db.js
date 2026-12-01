const db = require("./db");

console.log("Starting MySQL test...");

async function test() {
    try {
        const [result] = await db.query("SELECT NOW() AS time");
        console.log("MySQL connected successfully!");
        console.log(result);
    } catch (err) {
        console.log("MySQL connection error:", err.message);
    } finally {
        await db.end();
    }
}

test();