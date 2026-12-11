import multer from "multer";
import path from "node:path";
const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const fileExtension = path.extname(file.originalname).toLowerCase();
    if (file.mimetype !== "application/pdf" || fileExtension !== ".pdf") {
      return cb(null, false);
    }
    cb(null, true);
  },
});

export default upload;
