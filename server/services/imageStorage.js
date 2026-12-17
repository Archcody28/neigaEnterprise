
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

let bucket;

export function getImageBucket() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw new Error("MongoDB must be connected before accessing image storage");
  }

  if (!bucket) {
    const { GridFSBucket } = mongoose.mongo;

    bucket = new GridFSBucket(mongoose.connection.db, {
      bucketName: "fs"
    });
  }

  return bucket;
}

export function createImageFilename(originalName) {
  const safeName = originalName
    .replace(/\s+/g, "-")
    .replace(/[^\w.-]/g, "");

  return `${Date.now()}-${randomUUID()}-${safeName || "image"}`;
}

export function uploadImage(file) {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif"
  ];

  if (
    !file?.buffer ||
    !file.originalname ||
    !allowedTypes.includes(file.mimetype)
  ) {
    throw new Error("A valid image file is required");
  }

  const filename = createImageFilename(file.originalname);
  const bucket = getImageBucket();

  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(filename, {
      contentType: file.mimetype,
      metadata: {
        originalName: file.originalname,
        uploadedAt: new Date()
      }
    });

    uploadStream.once("error", reject);

    uploadStream.once("finish", () => {
      resolve({
        filename,
        imageUrl: `/uploads/${filename}`
      });
    });

    uploadStream.end(file.buffer);
  });
}
