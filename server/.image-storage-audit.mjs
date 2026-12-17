import "dotenv/config";
import mongoose from "mongoose";
import Product from "./models/product.js";
import HomeProduct from "./models/HomeProduct.js";
import Testimonial from "./models/Testimonial.js";

async function audit() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const collections = [
      ["Products", Product, ["image"]],
      ["Home products", HomeProduct, ["image"]],
      ["Testimonials", Testimonial, ["frontImage", "backImage"]],
    ];

    for (const [name, Model, fields] of collections) {
      const documents = await Model.find({}, fields).lean();

      console.log(`\n--- ${name} (${documents.length} documents) ---`);

      for (const field of fields) {
        const values = documents.map(doc => doc[field]).filter(Boolean);
        const uploads = values.filter(value => value.startsWith("/uploads/"));
        const other = values.filter(value => !value.startsWith("/uploads/"));

        console.log(`${field}:`);
        console.log(`  Total populated: ${values.length}`);
        console.log(`  /uploads/ references: ${uploads.length}`);
        console.log(`  Other references: ${other.length}`);
        console.log("  Referenced filenames:");

        for (const value of uploads) {
          console.log(`    ${value}`);
        }
      }
    }

    const bucketFiles = await mongoose.connection.db
      .collection("fs.files")
      .countDocuments();

    console.log(`\nGridFS files currently stored: ${bucketFiles}`);
  } catch (error) {
    console.error("Audit failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

audit();
