import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config({
  path: "./server/.env",
  override: true
});

await mongoose.connect(process.env.MONGO_URI);

try {
  const db = mongoose.connection.db;

  const gridFiles = await db
    .collection("fs.files")
    .find({}, { projection: { filename: 1 } })
    .toArray();

  const storedFilenames = new Set(
    gridFiles.map(file => file.filename)
  );

  const checks = [
    { collection: "products", fields: ["image"] },
    { collection: "homeproducts", fields: ["image"] },
    { collection: "testimonials", fields: ["frontImage", "backImage"] }
  ];

  const existingCollections = new Set(
    (await db.listCollections({}, { nameOnly: true }).toArray())
      .map(item => item.name)
  );

  let totalReferences = 0;
  let totalFound = 0;
  let totalMissing = 0;

  console.log("\n--- EXISTING IMAGE REFERENCE CHECK ---");
  console.log("Database:", db.databaseName);

  for (const check of checks) {
    if (!existingCollections.has(check.collection)) {
      console.log(`\n[COLLECTION NOT FOUND] ${check.collection}`);
      continue;
    }

    const documents = await db
      .collection(check.collection)
      .find({})
      .toArray();

    let references = 0;
    let found = 0;
    const missing = [];

    for (const document of documents) {
      for (const field of check.fields) {
        const value = document[field];

        if (typeof value !== "string" || !value.startsWith("/uploads/")) {
          continue;
        }

        references++;

        const filename = decodeURIComponent(
          value.split("?")[0].split("/").pop()
        );

        if (storedFilenames.has(filename)) {
          found++;
        } else {
          missing.push({
            documentId: String(document._id),
            field,
            filename
          });
        }
      }
    }

    totalReferences += references;
    totalFound += found;
    totalMissing += missing.length;

    console.log(`\nCollection: ${check.collection}`);
    console.log("Documents:", documents.length);
    console.log("Image references:", references);
    console.log("Found in GridFS:", found);
    console.log("Missing:", missing.length);

    if (missing.length) {
      console.log("Missing files:", missing);
    }
  }

  console.log("\n--- FINAL SUMMARY ---");
  console.log("Total references:", totalReferences);
  console.log("Found:", totalFound);
  console.log("Missing:", totalMissing);
} finally {
  await mongoose.disconnect();
}
