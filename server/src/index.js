
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import router from "./routes.js";
import { initDb } from "./db.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
  throw new Error("Set a valid JWT_SECRET in server/.env");
}

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173"
}));
app.use(express.json({ limit: "20kb" }));

app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false
  })
);

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    project: "Voting UI Demo API"
  });
});

app.use("/api", router);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({
    message: "Unexpected server error."
  });
});

const port = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await initDb();

    app.listen(port, () => {
      console.log(`Voting API running at http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Database initialization failed:", error);
    process.exit(1);
  }
}

startServer();
