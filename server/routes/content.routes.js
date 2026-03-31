import { Router } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";
import { requireAuth } from "../middleware/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = Router();
const contentPath = path.join(__dirname, "../data/content.json");

// --- Multer setup ---
function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const isVideo = file.mimetype.startsWith("video/");
    const dir = path.join(__dirname, "../../public/uploads", isVideo ? "videos" : "images");
    ensureDir(dir);
    cb(null, dir);
  },
  filename(req, file, cb) {
    const ts = Date.now();
    // sanitise original name
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${ts}-${safe}`);
  },
});

function fileFilter(req, file, cb) {
  if (file.mimetype.startsWith("image/") || file.mimetype.startsWith("video/")) {
    cb(null, true);
  } else {
    cb(new Error("Only image and video files are allowed"), false);
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB (applies to all; videos use this limit)
  },
});

// --- Helpers ---
function loadContent() {
  if (!fs.existsSync(contentPath)) return {};
  return JSON.parse(fs.readFileSync(contentPath, "utf-8"));
}

function saveContent(data) {
  const tmp = contentPath + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmp, contentPath);
}

// GET /api/content — public
router.get("/", (req, res) => {
  res.json(loadContent());
});

// PUT /api/content — protected
router.put("/", requireAuth, (req, res) => {
  const incoming = req.body;
  if (!incoming || typeof incoming !== "object") {
    return res.status(400).json({ error: "Invalid content body" });
  }
  const current = loadContent();
  const merged = { ...current, ...incoming };
  saveContent(merged);
  res.json(merged);
});

// POST /api/media/upload — protected, accepts image or video
router.post("/upload", requireAuth, (req, res) => {
  upload.single("file")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    const isVideo = req.file.mimetype.startsWith("video/");
    const subDir = isVideo ? "videos" : "images";
    const url = `/uploads/${subDir}/${req.file.filename}`;
    res.json({ url });
  });
});

export default router;
