
import mongoose from "mongoose";

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected");

    // Temporary production diagnostic.
    // Enable only through the Render environment variable.
    if (process.env.RUN_DB_DIAGNOSTICS === "true") {
      const db = mongoose.connection.db;

      const collections = [
        "products",
        "homeproducts",
        "testimonials",
        "fs.files"
      ];

      console.log("\n--- MONGODB DIAGNOSTIC ---");
      console.log("Database:", mongoose.connection.name);

      for (const collectionName of collections) {
        const count = await db
          .collection(collectionName)
          .countDocuments();

        console.log(`${collectionName}: ${count}`);
      }

      console.log("--- END DIAGNOSTIC ---\n");
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

export default connectDB;
