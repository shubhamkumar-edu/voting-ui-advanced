import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "./db.js";
import { requireAuth, requireAdmin } from "./middleware.js";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function makeToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: "4h" }
  );
}

router.post("/auth/register", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (name.length < 2 || name.length > 60) return res.status(400).json({ message: "Name must be 2–60 characters." });
  if (!emailPattern.test(email) || email.length > 120) return res.status(400).json({ message: "Enter a valid email address." });
  if (password.length < 8) return res.status(400).json({ message: "Password must contain at least 8 characters." });

  try {
    const hash = await bcrypt.hash(password, 12);
    const result = db.prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)").run(name, email, hash);
    const user = db.prepare("SELECT id, name, email, role FROM users WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json({ token: makeToken(user), user, hasVoted: false });
  } catch (error) {
    if (String(error.message).includes("UNIQUE")) return res.status(409).json({ message: "An account with this email already exists." });
    res.status(500).json({ message: "Could not create the account." });
  }
});

router.post("/auth/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: "Email or password is incorrect." });
  }

  const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role };
  const hasVoted = Boolean(db.prepare("SELECT id FROM votes WHERE user_id = ?").get(user.id));
  res.json({ token: makeToken(safeUser), user: safeUser, hasVoted });
});

router.get("/me", requireAuth, (req, res) => {
  const user = db.prepare("SELECT id, name, email, role FROM users WHERE id = ?").get(req.user.id);
  if (!user) return res.status(404).json({ message: "Account not found." });
  const hasVoted = Boolean(db.prepare("SELECT id FROM votes WHERE user_id = ?").get(user.id));
  res.json({ user, hasVoted });
});

router.get("/election", (req, res) => {
  const election = db.prepare("SELECT title, is_open AS isOpen FROM election WHERE id = 1").get();
  res.json(election);
});

router.get("/candidates", (req, res) => {
  const candidates = db.prepare("SELECT id, name, group_name AS groupName, manifesto FROM candidates ORDER BY id").all();
  res.json(candidates);
});

router.post("/votes", requireAuth, (req, res) => {
  const candidateId = Number(req.body.candidateId);
  if (!Number.isInteger(candidateId) || candidateId < 1) return res.status(400).json({ message: "Choose a valid candidate." });

  const election = db.prepare("SELECT is_open FROM election WHERE id = 1").get();
  if (!election?.is_open) return res.status(403).json({ message: "The demo election is currently closed." });

  const candidate = db.prepare("SELECT id FROM candidates WHERE id = ?").get(candidateId);
  if (!candidate) return res.status(404).json({ message: "Candidate not found." });

  try {
    db.prepare("INSERT INTO votes (user_id, candidate_id) VALUES (?, ?)").run(req.user.id, candidateId);
    res.status(201).json({ message: "Your demo vote has been recorded." });
  } catch (error) {
    if (String(error.message).includes("UNIQUE")) return res.status(409).json({ message: "This account has already voted." });
    res.status(500).json({ message: "Could not record the vote." });
  }
});

router.get("/results", (req, res) => {
  const rows = db.prepare(`
    SELECT c.id, c.name, c.group_name AS groupName, COUNT(v.id) AS votes
    FROM candidates c LEFT JOIN votes v ON v.candidate_id = c.id
    GROUP BY c.id ORDER BY votes DESC, c.id ASC
  `).all();
  const totalVotes = rows.reduce((sum, row) => sum + row.votes, 0);
  res.json({ totalVotes, results: rows.map(row => ({ ...row, percentage: totalVotes ? Math.round(row.votes / totalVotes * 100) : 0 })) });
});

router.post("/admin/candidates", requireAuth, requireAdmin, (req, res) => {
  const name = String(req.body.name || "").trim();
  const groupName = String(req.body.groupName || "").trim();
  const manifesto = String(req.body.manifesto || "").trim();
  if (name.length < 2 || groupName.length < 2) return res.status(400).json({ message: "Candidate and group names are required." });
  if (name.length > 80 || groupName.length > 80 || manifesto.length > 300) return res.status(400).json({ message: "One or more fields are too long." });

  const result = db.prepare("INSERT INTO candidates (name, group_name, manifesto) VALUES (?, ?, ?)").run(name, groupName, manifesto);
  res.status(201).json({ id: result.lastInsertRowid, name, groupName, manifesto });
});

router.patch("/admin/election", requireAuth, requireAdmin, (req, res) => {
  const isOpen = req.body.isOpen;
  if (typeof isOpen !== "boolean") return res.status(400).json({ message: "isOpen must be true or false." });
  db.prepare("UPDATE election SET is_open = ? WHERE id = 1").run(isOpen ? 1 : 0);
  res.json({ message: `Demo election ${isOpen ? "opened" : "closed"}.`, isOpen });
});

export default router;
