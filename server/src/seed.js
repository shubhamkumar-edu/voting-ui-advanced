import "dotenv/config";
import bcrypt from "bcryptjs";
import db from "./db.js";

if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env before seeding.");
}

const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(process.env.ADMIN_EMAIL.toLowerCase());
if (!existing) {
  const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')")
    .run(process.env.ADMIN_NAME || "Project Administrator", process.env.ADMIN_EMAIL.toLowerCase(), hash);
}

const count = db.prepare("SELECT COUNT(*) AS count FROM candidates").get().count;
if (count === 0) {
  const insert = db.prepare("INSERT INTO candidates (name, group_name, manifesto) VALUES (?, ?, ?)");
  const seedMany = db.transaction(() => {
    insert.run("Aarav Sharma", "Progress Panel", "Focus on student facilities, clubs and campus activities.");
    insert.run("Diya Verma", "Unity Panel", "Focus on student support, communication and inclusion.");
    insert.run("Kabir Singh", "Future Panel", "Focus on innovation, events and learning resources.");
  });
  seedMany();
}
console.log("Demo database is ready.");
db.close();
