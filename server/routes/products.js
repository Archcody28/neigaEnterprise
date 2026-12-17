
import { protect, adminOnly } from "../middleware/auth.js";
import express from "express";
import multer from "multer";
import Product from "../models/product.js";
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
    files: 1
  }
});

// Health check
router.get("/", (req, res) => {
  res.send("Products API working");
});

// Get all products
router.get("/all", async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// Create product
router.post(
  "/",
  protect,
  adminOnly,
  upload.single("image"),
  async (req, res) => {
    try {
      let imageUrl = "";

      if (req.file) {
        const uploadedImage = await uploadImage(req.file);
        imageUrl = uploadedImage.imageUrl;
      }

      const product = await Product.create({
        name: req.body.name,
        price: req.body.price,
        image: imageUrl,
        description: req.body.description,
        category: req.body.category,
        stock: req.body.stock,
        featured: req.body.featured === "true"
      });

      res.status(201).json(product);
    } catch (error) {
      res.status(500).json({
        message: error.message
      });
    }
  }
);

// Delete product
router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.json({
      message: "Product deleted"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

export default router;
