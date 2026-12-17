
import { protectAdmin } from "../middleware/auth.js";
import express from "express";
import multer from "multer";

import HomeProduct from "../models/HomeProduct.js";
import Testimonial from "../models/Testimonial.js";
import { uploadImage } from "../services/imageStorage.js";

const router = express.Router();

const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
];

const upload = multer({
  storage: multer.memoryStorage(),

  fileFilter(req, file, cb) {
    if (allowedImageTypes.includes(file.mimetype)) {
      return cb(null, true);
    }

    cb(new Error("Only JPEG, PNG, WEBP, and GIF images are allowed"));
  },

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 2
  }
});

// ================= HOME PRODUCTS =================

// Public
router.get("/products", async (req, res) => {
  try {
    const items = await HomeProduct.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// Admin only
router.post(
  "/products",
  protectAdmin,
  upload.single("image"),
  async (req, res) => {
    try {
      let imageUrl = "";

      if (req.file) {
        const uploadedImage = await uploadImage(req.file);
        imageUrl = uploadedImage.imageUrl;
      }

      const item = await HomeProduct.create({
        name: req.body.name,
        price: req.body.price,
        description: req.body.description,
        image: imageUrl
      });

      res.status(201).json(item);
    } catch (error) {
      res.status(500).json({
        message: error.message
      });
    }
  }
);

// Admin only
router.delete("/products/:id", protectAdmin, async (req, res) => {
  try {
    const item = await HomeProduct.findByIdAndDelete(req.params.id);

    if (!item) {
      return res.status(404).json({
        message: "Homepage product not found"
      });
    }

    res.json({
      message: "Deleted"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ================= TESTIMONIALS =================

// Public
router.get("/testimonials", async (req, res) => {
  try {
    const items = await Testimonial.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// Admin only
router.post(
  "/testimonials",
  protectAdmin,
  upload.fields([
    { name: "frontImage", maxCount: 1 },
    { name: "backImage", maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const frontFile = req.files?.frontImage?.[0];
      const backFile = req.files?.backImage?.[0];

      const [frontUpload, backUpload] = await Promise.all([
        frontFile ? uploadImage(frontFile) : null,
        backFile ? uploadImage(backFile) : null
      ]);

      const item = await Testimonial.create({
        frontImage: frontUpload?.imageUrl || "",
        backImage: backUpload?.imageUrl || "",
        quote: req.body.quote,
        author: req.body.author
      });

      res.status(201).json(item);
    } catch (error) {
      res.status(500).json({
        message: error.message
      });
    }
  }
);

// Admin only
router.delete("/testimonials/:id", protectAdmin, async (req, res) => {
  try {
    const item = await Testimonial.findByIdAndDelete(req.params.id);

    if (!item) {
      return res.status(404).json({
        message: "Testimonial not found"
      });
    }

    res.json({
      message: "Deleted"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

export default router;
