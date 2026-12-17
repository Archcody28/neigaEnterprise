
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createReadStream } from "node:fs";
import { pipeline } from "node:stream/promises";

import dotenv from "dotenv";
import mongoose from "mongoose";
const { GridFSBucket } = mongoose.mongo;
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(scriptDir, "..");
const projectDir = path.resolve(serverDir, "..");
const uploadsDir = path.join(projectDir, "uploads");
const envPath = path.join(serverDir, ".env");

const execute = process.argv.includes("--execute");

const MIME_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp"
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

async function main() {
  dotenv.config({ path: envPath, override: true });

  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing.");
  }

  if (!fs.existsSync(uploadsDir)) {
    throw new Error("Uploads directory not found.");
  }

  await mongoose.connect(process.env.MONGO_URI);

  const db = mongoose.connection.db;

  if (!db || db.databaseName !== "nellyworld") {
    throw new Error("Connected to an unexpected database. Migration stopped.");
  }

  const bucket = new GridFSBucket(db, { bucketName: "fs" });

  const entries = await fs.promises.readdir(uploadsDir, {
    withFileTypes: true
  });

  const files = entries
    .filter(entry => entry.isFile())
    .map(entry => ({
      filename: entry.name,
      filepath: path.join(uploadsDir, entry.name),
      extension: path.extname(entry.name).toLowerCase()
    }))
    .sort((a, b) => a.filename.localeCompare(b.filename));

  let uploaded = 0;
  let skipped = 0;
  let failed = 0;
  let planned = 0;
  let totalBytes = 0;

  console.log("\nMongoDB GridFS Migration");
  console.log("Database:", db.databaseName);
  console.log("Bucket: fs");
  console.log("Mode:", execute ? "EXECUTE" : "DRY RUN");
  console.log("Local files:", files.length);

  for (const file of files) {
    try {
      const contentType = MIME_TYPES[file.extension];

      if (!contentType) {
        console.log("[SKIP] Unsupported:", file.filename);
        skipped++;
        continue;
      }

      const stats = await fs.promises.stat(file.filepath);

      if (stats.size === 0 || stats.size > MAX_FILE_SIZE) {
        console.log("[SKIP] Invalid size:", file.filename);
        skipped++;
        continue;
      }

      const existing = await bucket
        .find({ filename: file.filename })
        .hasNext();

      if (existing) {
        console.log("[SKIP] Already exists:", file.filename);
        skipped++;
        continue;
      }

      if (!execute) {
        console.log("[PLAN]", file.filename);
        planned++;
        totalBytes += stats.size;
        continue;
      }

      const uploadStream = bucket.openUploadStream(file.filename, {
        contentType,
        metadata: {
          originalName: file.filename,
          migratedAt: new Date(),
          source: "local-uploads"
        }
      });

      await pipeline(
        createReadStream(file.filepath),
        uploadStream
      );

      console.log("[UPLOADED]", file.filename);
      uploaded++;
      totalBytes += stats.size;

    } catch (error) {
      console.error("[FAILED]", file.filename, error.message);
      failed++;
    }
  }

  console.log("\n--- SUMMARY ---");
  console.log("Found:", files.length);
  console.log("Uploaded:", uploaded);
  console.log("Planned:", planned);
  console.log("Skipped:", skipped);
  console.log("Failed:", failed);
  console.log("Processed MB:", (totalBytes / 1024 / 1024).toFixed(2));

  if (!execute) {
    console.log("\nDRY RUN: Nothing was uploaded.");
  }

  if (failed > 0) {
    process.exitCode = 1;
  }
}

try {
  await main();
} catch (error) {
  console.error("Migration stopped:", error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
