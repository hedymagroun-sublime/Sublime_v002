import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const usersPath = path.join(__dirname, "../data/users.json");

const hash = await bcrypt.hash("sublime2024", 10);
const users = [
  {
    id: "1",
    username: "admin",
    passwordHash: hash,
    role: "admin",
    createdAt: new Date().toISOString(),
  },
];

fs.writeFileSync(usersPath, JSON.stringify(users, null, 2));
console.log("users.json created — login: admin / sublime2024");
