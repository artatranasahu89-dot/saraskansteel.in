import multer from "multer";
import path from "path";
import fs from "fs";

// Existing disk uploads remain in place for products, offers, and gallery.
export const profileUploadDir =
  process.env.PROFILE_UPLOAD_DIR ||
  path.join(process.cwd(), "uploads", "profiles");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let folder = "uploads/products";

    if (req.originalUrl.includes("offer-image")) {
      folder = "uploads/offers";
    }

    if (req.originalUrl.includes("profile-image")) {
      folder = profileUploadDir;
    }

    if (req.originalUrl.includes("gallery-image")) {
      folder = "uploads/gallery";
    }

    fs.mkdirSync(folder, { recursive: true });
    cb(null, folder);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() + "-" + Math.round(Math.random() * 1000000000);

    cb(null, uniqueName + path.extname(file.originalname));
  },
});

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

// Profile photos use memory storage so they can be sent directly to Cloudinary.
// The other upload endpoints continue using the existing disk storage above.
export const profileUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"));
    }
    cb(null, true);
  },
});
