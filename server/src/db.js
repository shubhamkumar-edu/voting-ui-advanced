
import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL missing in server/.env");
}

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

export async function initDb() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'voter'
        CHECK(role IN ('voter', 'admin')),
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS candidates (
      id BIGSERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      group_name TEXT NOT NULL,
      manifesto TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS election (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      title TEXT NOT NULL,
      is_open BOOLEAN NOT NULL DEFAULT TRUE
    );

    CREATE TABLE IF NOT EXISTS votes (
      id BIGSERIAL PRIMARY KEY,
      user_id BIGINT NOT NULL UNIQUE REFERENCES users(id),
      candidate_id BIGINT NOT NULL REFERENCES candidates(id),
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await db.query(`
    INSERT INTO election (id, title, is_open)
    VALUES (1, 'Campus Student Council Demo Election', TRUE)
    ON CONFLICT (id) DO NOTHING
  `);

  console.log("Neon PostgreSQL database connected successfully.");
}

export default db;
