
import "dotenv/config";
import bcrypt from "bcryptjs";
import db, { initDb } from "./db.js";

async function seed() {
  try {
    await initDb();

    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
      throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env");
    }

    const email = process.env.ADMIN_EMAIL.toLowerCase();

    const existing = await db.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (existing.rows.length === 0) {
      const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);

      await db.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, 'admin')`,
        [
          process.env.ADMIN_NAME || "Project Administrator",
          email,
          hash
        ]
      );

      console.log("Admin account created.");
    } else {
      console.log("Admin account already exists.");
    }

    const count = await db.query(
      "SELECT COUNT(*)::int AS count FROM candidates"
    );

    if (count.rows[0].count === 0) {
      await db.query(`
        INSERT INTO candidates (name, group_name, manifesto)
        VALUES
        ('Aarav Sharma', 'Progress Panel',
         'Focus on student facilities, clubs and campus activities.'),
        ('Diya Verma', 'Unity Panel',
         'Focus on student support, communication and inclusion.'),
        ('Kabir Singh', 'Future Panel',
         'Focus on innovation, events and learning resources.')
      `);

      console.log("Demo candidates added.");
    } else {
      console.log("Candidates already exist.");
    }

    console.log("Neon database seeding completed.");

  } catch (error) {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

seed();
