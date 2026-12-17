import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config({
  path: "./server/.env",
  override: true
});

await mongoose.connect(process.env.MONGO_URI);

try {
  const db = mongoose.connection.db;

  const files = await db
    .collection("fs.files")
    .find({})
    .toArray();

  const totalBytes = files.reduce(
    (sum, file) => sum + file.length,
    0
  );

  console.log("\n--- GRIDFS VERIFICATION ---");
  console.log("Database:", db.databaseName);
  console.log("GridFS files:", files.length);
  console.log(
    "Total size (MB):",
    (totalBytes / 1024 / 1024).toFixed(2)
  );
  console.log(
    "Unique filenames:",
    new Set(files.map(file => file.filename)).size
  );
  console.log(
    "Empty files:",
    files.filter(file => file.length === 0).length
  );
} finally {
  await mongoose.disconnect();
}
