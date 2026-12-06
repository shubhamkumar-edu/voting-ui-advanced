
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "./db.js";
import { requireAuth, requireAdmin } from "./middleware.js";

const router = Router();

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function makeToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    },
    process.env.JWT_SECRET,
    { expiresIn: "4h" }
  );
}

// REGISTER
router.post("/auth/register", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (name.length < 2 || name.length > 60)
    return res.status(400).json({ message: "Name must be 2–60 characters." });

  if (!emailPattern.test(email) || email.length > 120)
    return res.status(400).json({ message: "Enter a valid email address." });

  if (password.length < 8)
    return res.status(400).json({ message: "Password must contain at least 8 characters." });

  try {
    const hash = await bcrypt.hash(password, 12);

    const result = await db.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, role`,
      [name, email, hash]
    );

    const user = result.rows[0];

    res.status(201).json({
      token: makeToken(user),
      user,
      hasVoted: false
    });
  } catch (error) {
    if (error.code === "23505")
      return res.status(409).json({
        message: "An account with this email already exists."
      });

    console.error(error);
    res.status(500).json({ message: "Could not create the account." });
  }
});

// LOGIN
router.post("/auth/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  try {
    const result = await db.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({
        message: "Email or password is incorrect."
      });
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    const voteResult = await db.query(
      "SELECT id FROM votes WHERE user_id = $1",
      [user.id]
    );

    res.json({
      token: makeToken(safeUser),
      user: safeUser,
      hasVoted: voteResult.rows.length > 0
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Login failed." });
  }
});

// CURRENT USER
router.get("/me", requireAuth, async (req, res) => {
  try {
    const result = await db.query(
      "SELECT id, name, email, role FROM users WHERE id = $1",
      [req.user.id]
    );

    const user = result.rows[0];

    if (!user)
      return res.status(404).json({ message: "Account not found." });

    const voteResult = await db.query(
      "SELECT id FROM votes WHERE user_id = $1",
      [user.id]
    );

    res.json({
      user,
      hasVoted: voteResult.rows.length > 0
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load account." });
  }
});

// ELECTION
router.get("/election", async (req, res) => {
  try {
    const result = await db.query(
      "SELECT title, is_open AS \"isOpen\" FROM election WHERE id = 1"
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load election." });
  }
});

// CANDIDATES
router.get("/candidates", async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, name, group_name AS "groupName", manifesto
       FROM candidates ORDER BY id`
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load candidates." });
  }
});

// CAST VOTE
router.post("/votes", requireAuth, async (req, res) => {
  const candidateId = Number(req.body.candidateId);

  if (!Number.isInteger(candidateId) || candidateId < 1) {
    return res.status(400).json({
      message: "Choose a valid candidate."
    });
  }

  try {
    const election = await db.query(
      "SELECT is_open FROM election WHERE id = 1"
    );

    if (!election.rows[0]?.is_open) {
      return res.status(403).json({
        message: "The demo election is currently closed."
      });
    }

    const candidate = await db.query(
      "SELECT id FROM candidates WHERE id = $1",
      [candidateId]
    );

    if (!candidate.rows.length) {
      return res.status(404).json({
        message: "Candidate not found."
      });
    }

    await db.query(
      "INSERT INTO votes (user_id, candidate_id) VALUES ($1, $2)",
      [req.user.id, candidateId]
    );

    res.status(201).json({
      message: "Your demo vote has been recorded."
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "This account has already voted."
      });
    }

    console.error(error);
    res.status(500).json({
      message: "Could not record the vote."
    });
  }
});

// RESULTS
router.get("/results", async (req, res) => {
  try {
    const result = await db.query(`
      SELECT
        c.id,
        c.name,
        c.group_name AS "groupName",
        COUNT(v.id)::int AS votes
      FROM candidates c
      LEFT JOIN votes v ON v.candidate_id = c.id
      GROUP BY c.id
      ORDER BY votes DESC, c.id ASC
    `);

    const rows = result.rows;
    const totalVotes = rows.reduce(
      (sum, row) => sum + row.votes,
      0
    );

    res.json({
      totalVotes,
      results: rows.map(row => ({
        ...row,
        percentage: totalVotes
          ? Math.round(row.votes / totalVotes * 100)
          : 0
      }))
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not load results." });
  }
});

// ADD CANDIDATE
router.post("/admin/candidates", requireAuth, requireAdmin, async (req, res) => {
  const name = String(req.body.name || "").trim();
  const groupName = String(req.body.groupName || "").trim();
  const manifesto = String(req.body.manifesto || "").trim();

  if (name.length < 2 || groupName.length < 2) {
    return res.status(400).json({
      message: "Candidate and group names are required."
    });
  }

  if (name.length > 80 || groupName.length > 80 || manifesto.length > 300) {
    return res.status(400).json({
      message: "One or more fields are too long."
    });
  }

  try {
    const result = await db.query(
      `INSERT INTO candidates (name, group_name, manifesto)
       VALUES ($1, $2, $3)
       RETURNING id, name, group_name AS "groupName", manifesto`,
      [name, groupName, manifesto]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not add candidate." });
  }
});

// OPEN / CLOSE ELECTION
router.patch("/admin/election", requireAuth, requireAdmin, async (req, res) => {
  const isOpen = req.body.isOpen;

  if (typeof isOpen !== "boolean") {
    return res.status(400).json({
      message: "isOpen must be true or false."
    });
  }

  try {
    await db.query(
      "UPDATE election SET is_open = $1 WHERE id = 1",
      [isOpen]
    );

    res.json({
      message: `Demo election ${isOpen ? "opened" : "closed"}.`,
      isOpen
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update election." });
  }
});

export default router;
