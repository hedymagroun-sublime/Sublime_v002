import { Router } from "express";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = Router();
const usersPath = path.join(__dirname, "../data/users.json");

// All users routes require auth + admin role
router.use(requireAuth, requireAdmin);

function loadUsers() {
  if (!fs.existsSync(usersPath)) return [];
  return JSON.parse(fs.readFileSync(usersPath, "utf-8"));
}

function saveUsers(users) {
  const tmp = usersPath + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(users, null, 2), "utf-8");
  fs.renameSync(tmp, usersPath);
}

function stripHash(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

// GET /api/users
router.get("/", (req, res) => {
  const users = loadUsers();
  res.json(users.map(stripHash));
});

// POST /api/users
router.post("/", async (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "username and password are required" });
  }
  const allowedRoles = ["admin", "editor"];
  const userRole = allowedRoles.includes(role) ? role : "editor";

  const users = loadUsers();
  if (users.find((u) => u.username === username)) {
    return res.status(409).json({ error: "Username already exists" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = {
    id: randomUUID(),
    username,
    passwordHash,
    role: userRole,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  saveUsers(users);
  res.status(201).json(stripHash(newUser));
});

// DELETE /api/users/:id
router.delete("/:id", (req, res) => {
  const { id } = req.params;
  if (req.user.id === id) {
    return res.status(400).json({ error: "Cannot delete your own account" });
  }
  const users = loadUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) return res.status(404).json({ error: "User not found" });

  users.splice(idx, 1);
  saveUsers(users);
  res.json({ message: "User deleted" });
});

// PUT /api/users/:id/password
router.put("/:id/password", async (req, res) => {
  const { id } = req.params;
  const { password } = req.body;
  if (!password) {
    return res.status(400).json({ error: "password is required" });
  }
  const users = loadUsers();
  const user = users.find((u) => u.id === id);
  if (!user) return res.status(404).json({ error: "User not found" });

  user.passwordHash = await bcrypt.hash(password, 10);
  saveUsers(users);
  res.json({ message: "Password updated" });
});

export default router;
