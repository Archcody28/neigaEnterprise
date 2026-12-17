
import express from "express";
import { getImageBucket } from "../services/imageStorage.js";

const router = express.Router();

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
]);

// GET /uploads/:filename
router.get("/:filename", async (req, res, next) => {
  try {
    const bucket = getImageBucket();

    const files = await bucket
      .find({ filename: req.params.filename })
      .sort({ uploadDate: -1 })
      .limit(1)
      .toArray();

    if (!files.length) {
      return res.status(404).json({
        message: "Image not found"
      });
    }

    const file = files[0];
    const contentType = file.contentType || file.metadata?.contentType;

    if (!contentType || !ALLOWED_IMAGE_TYPES.has(contentType)) {
      return res.status(404).json({
        message: "Image not found"
      });
    }

    res.set({
      "Content-Type": contentType,
      "Content-Length": file.length,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=86400"
    });

    const downloadStream = bucket.openDownloadStream(file._id);

    downloadStream.on("error", (error) => {
      if (!res.headersSent) {
        next(error);
      } else {
        res.destroy(error);
      }
    });

    downloadStream.pipe(res);
  } catch (error) {
    next(error);
  }
});

export default router;
