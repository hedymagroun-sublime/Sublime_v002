import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes.js";
import contentRoutes from "./routes/content.routes.js";
import usersRoutes from "./routes/users.routes.js";

dotenv.config();

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is required in environment variables");
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "../public/uploads")));

app.use("/api/auth",    authRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/users",   usersRoutes);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Admin API → http://localhost:${PORT}`));
