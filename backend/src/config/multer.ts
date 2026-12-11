import multer from "multer";
import path from "path";
import fs from "fs";

// Render persistent disk should be mounted at /var/data.
// Set PROFILE_UPLOAD_DIR=/var/data/uploads/profiles in the Render service.
// Local development falls back to the repository's uploads/profiles folder.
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
