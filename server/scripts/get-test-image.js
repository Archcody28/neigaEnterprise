import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config({
  path: "./server/.env",
  override: true
});

await mongoose.connect(process.env.MONGO_URI);

try {
  const db = mongoose.connection.db;

  const file = await db.collection("fs.files").findOne(
    {},
    { sort: { uploadDate: 1 } }
  );

  if (!file) {
    throw new Error("No GridFS image found.");
  }

  console.log("Test filename:", file.filename);
  console.log("Test URL:", `http://localhost:5000/uploads/${encodeURIComponent(file.filename)}`);
} finally {
  await mongoose.disconnect();
}
