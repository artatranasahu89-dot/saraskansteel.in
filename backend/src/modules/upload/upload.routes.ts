import { Router } from "express";
import { createHash } from "crypto";
import { upload, profileUpload } from "../../config/multer";

const router = Router();

router.post("/product-image", upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No image uploaded",
    });
  }

  return res.json({
    success: true,
    imageUrl: `https://saraskansteel-in.onrender.com/uploads/products/${req.file.filename}`,
  });
});

router.post("/offer-image", upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No image uploaded",
    });
  }

  return res.json({
    success: true,
    imageUrl: `https://saraskansteel-in.onrender.com/uploads/offers/${req.file.filename}`,
  });
});

// Profile photos are uploaded directly to Cloudinary, not Render's temporary disk.
router.post("/profile-image", profileUpload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No image uploaded",
    });
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return res.status(500).json({
      success: false,
      message: "Cloudinary is not configured on the server",
    });
  }

  try {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const folder = "saraskana-steel";
    const signatureBase = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = createHash("sha1").update(signatureBase).digest("hex");

    const formData = new FormData();
    formData.append(
      "file",
      new Blob([new Uint8Array(req.file.buffer).buffer as ArrayBuffer], { type: req.file.mimetype }),
      req.file.originalname
    );
    formData.append("api_key", apiKey);
    formData.append("timestamp", timestamp);
    formData.append("folder", folder);
    formData.append("signature", signature);

    const cloudinaryResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    const cloudinaryData = (await cloudinaryResponse.json()) as {
      secure_url?: string;
      error?: { message?: string };
    };

    if (!cloudinaryResponse.ok || !cloudinaryData.secure_url) {
      console.error("Cloudinary profile upload failed:", cloudinaryData.error);
      return res.status(502).json({
        success: false,
        message: "Unable to save profile image to Cloudinary",
      });
    }

    return res.json({
      success: true,
      imageUrl: cloudinaryData.secure_url,
    });
  } catch (error) {
    console.error("Profile image upload error:", error);
    return res.status(500).json({
      success: false,
      message: "Profile image upload failed",
    });
  }
});

router.post("/gallery-image", upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No image uploaded",
    });
  }

  return res.json({
    success: true,
    imageUrl: `https://saraskansteel-in.onrender.com/uploads/gallery/${req.file.filename}`,
  });
});

export default router;
