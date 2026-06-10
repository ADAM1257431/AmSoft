/**
 * AM Soft — Modular Express API (Clean Architecture)
 * Robust backend for AM Soft booking platform.
 */
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const requestRoutes = require("./routes/requestRoutes");

const app = express();

// ── Database ──────────────────────────────────────────────
connectDB();

// ── Middleware ─────────────────────────────────────────────
app.use(cors()); // Permissive for debugging
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// ── Routes ────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/requests", requestRoutes);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ 
    status: "online", 
    message: "AM Soft API is up and running.", 
    timestamp: new Date().toISOString() 
  });
});

// ── Server Start ──────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 Server listening on port ${PORT}`);
  console.log(`📡 API Base URL: http://localhost:${PORT}/api\n`);
});
