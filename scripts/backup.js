#!/usr/bin/env node
/*
 * Automated Data Backup Script for Lighthouse Scholar
 * 
 * Schedules nightly snapshots of critical Redis keys to cloud storage
 * or signed export, and verifies schema integrity automatically.
 *
 * Usage: node scripts/backup.js
 * 
 * Requires: @upstash/redis, node-fetch
 */

const { Redis } = require("@upstash/redis");
const fetch = require("node-fetch");

// Configuration
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const BACKEND_URL = process.env.BACKUP_BACKEND_URL || "https://lighthouse-scholar-api.vercel.app/api";

if (!REDIS_URL || !REDIS_TOKEN) {
  console.error("❌ Missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN");
  process.exit(1);
}

const kv = new Redis({ url: REDIS_URL, token: REDIS_TOKEN });

const CRITICAL_KEYS = [
  "registrations",
  "instructors",
  "course_materials",
  "reviews",
  "certificates",
  "tutors_whitelist",
  "unlock_codes",
];

async function backupKey(key) {
  try {
    const data = await kv.get(key);
    if (data === null || data === undefined) {
      console.log(`⚠️  Key "${key}" not found — skipping.`);
      return null;
    }

    // Determine the type of data for appropriate handling
    let exportData;
    if (Array.isArray(data)) {
      exportData = data;
    } else if (typeof data === "object") {
      exportData = Object.keys(data).length > 0 ? data : null;
    } else {
      exportData = data;
    }

    if (!exportData) {
      console.log(`⚠️  Key "${key}" is empty — skipping.`);
      return null;
    }

    // Upload to backend
    const response = await fetch(`${BACKEND_URL}/backup/key`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        key,
        data: exportData,
        timestamp: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      throw new Error(`Backend responded ${response.status}: ${await response.text()}`);
    }

    const result = await response.json();
    console.log(`✅ Backed up "${key}" → ${result.storageUrl}`);
    return result.storageUrl;
  } catch (error) {
    console.error(`❌ Failed to backup "${key}":`, error);
    return null;
  }
}

async function verifySchemaIntegrity() {
  console.log("\n🔍 Verifying schema integrity...");

  const integrityReport = {
    passed: 0,
    failed: 0,
    details: [],
  };

  for (const key of CRITICAL_KEYS) {
    try {
      const data = await kv.get(key);
      if (data === null) {
        integrityReport.details.push({
          key,
          status: "missing",
          message: "Expected key not found in Redis",
        });
        integrityReport.failed++;
        continue;
      }

      // Basic schema validation
      let schemaValid = true;
      let message = "";

      if (Array.isArray(data)) {
        // registrations, tutors_whitelist, etc.
        if (data.length > 0) {
          const first = data[0];
          if (typeof first !== "object") {
            schemaValid = false;
            message = "Expected array of objects";
          }
        }
      } else if (typeof data === "object") {
        // instructors, course_materials, etc.
        const keys = Object.keys(data);
        if (keys.length === 0) {
          schemaValid = false;
          message = "Expected non-empty object";
        } else {
          // Check first item has expected fields
          const first = data[keys[0]] || data;
          if (typeof first !== "object") {
            schemaValid = false;
            message = "Expected object values";
          }
        }
      }

      if (schemaValid) {
        integrityReport.passed++;
        integrityReport.details.push({
          key,
          status: "valid",
          message: "Schema OK",
        });
      } else {
        integrityReport.failed++;
        integrityReport.details.push({
          key,
          status: "invalid",
          message,
        });
      }
    } catch (error) {
      integrityReport.failed++;
      integrityReport.details.push({
        key,
        status: "error",
        message: error.message,
      });
    }
  }

  console.log(
    `📊 Schema integrity: ${integrityReport.passed} passed, ${integrityReport.failed} failed`
  );

  if (integrityReport.failed > 0) {
    console.log("Details:");
    integrityReport.details.forEach((d) => {
      console.log(`  - ${d.key}: ${d.status} — ${d.message}`);
    });
  }

  return integrityReport.failed === 0;
}

async function main() {
  console.log("🏁 Lighthouse Scholar Data Backup");
  console.log(`🕒 ${new Date().toISOString()}`);
  console.log("");

  // Step 1: Verify schema integrity
  const integrityOk = await verifySchemaIntegrity();

  // Step 2: Backup critical keys
  console.log("📦 Backing up critical Redis keys...");
  const results = [];

  for (const key of CRITICAL_KEYS) {
    const result = await backupKey(key);
    if (result) results.push(result);
  }

  console.log(`\n${results.length} keys backed up successfully.`);
  console.log(`🕒 ${new Date().toISOString()} — backup complete`);

  // Exit code: 1 if schema integrity check failed
  process.exit(integrityOk ? 0 : 1);
}

main();