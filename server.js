/* ============================================
   ST. MARY'S KIBABII BOYS NATIONAL SCHOOL (KIBA)
   MAIN BACKEND SERVER - Express.js API
   ============================================ */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 5000;

// ========== MIDDLEWARE ==========
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  }),
);

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:5500",
      "http://localhost:5000",
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: "Too many requests, please try again later." },
});
app.use("/api/", limiter);

// ========== DATABASE INITIALIZATION ==========
const db = require("./database");

// ========== ROUTES ==========
app.use("/api/contact", require("./routes/contact"));
app.use("/api/newsletter", require("./routes/newsletter"));
app.use("/api/admissions", require("./routes/admissions"));
app.use("/api/alumni", require("./routes/alumni"));
app.use("/api/gallery", require("./routes/gallery"));
app.use("/api/calendar", require("./routes/calendar"));
app.use("/api/admin", require("./routes/admin-auth"));

// ========== VISITOR COUNTER ==========
app.get("/api/counter", (req, res) => {
  db.get("SELECT count FROM visitors WHERE id = 1", (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ count: row ? row.count : 0 });
  });
});

app.post("/api/counter/increment", (req, res) => {
  db.run("UPDATE visitors SET count = count + 1 WHERE id = 1", (err) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ success: true });
  });
});

// ========== SCHOOL INFO ENDPOINT ==========
app.get("/api/school-info", (req, res) => {
  const schoolInfo = {
    name: "St. Mary's Kibabii Boys National School",
    motto: "Orare et Laborare",
    founded: 1952,
    students: 1600,
    staff: 85,
    counties: 47,
    kcse_mean: 8.93,
    kcse_rank: 85,
    website: "https://www.stmaryskibabii.ac.ke",
    email: "info@stmaryskibabii.ac.ke",
    phone: ["0734-741162", "0753 028407"],
    address: "P.O. Box 85, Bungoma 50200, Kenya",
    location: "Kibabii, Bungoma County, Kenya",
  };
  res.json({ success: true, data: schoolInfo });
});

// ========== SERVE STATIC FRONTEND FILES ==========
const frontendPath = path.join(__dirname, "../frontend");
app.use(express.static(frontendPath));

// ========== FALLBACK FOR SPA ROUTES ==========
app.get("*", (req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});

// ========== ERROR HANDLING MIDDLEWARE ==========
app.use((err, req, res, next) => {
  console.error("Server error:", err.stack);
  res.status(500).json({ error: "Something went wrong on the server" });
});

// ========== START SERVER ==========
app.listen(PORT, () => {
  console.log(`
    ╔══════════════════════════════════════════════════════════════╗
    ║                                                              ║
    ║   🏫 St. Mary's Kibabii Boys National School (KIBA) API     ║
    ║                                                              ║
    ║   📡 Server running on: http://localhost:${PORT}              ║
    ║   🌐 Frontend: ${frontendPath}                               ║
    ║                                                              ║
    ║   📧 API Endpoints:                                          ║
    ║      POST /api/contact      - Contact form                   ║
    ║      POST /api/newsletter   - Newsletter signup              ║
    ║      POST /api/admissions   - Admissions applications        ║
    ║      POST /api/alumni/register - Alumni registration         ║
    ║      GET  /api/gallery/images - Gallery images               ║
    ║      GET  /api/calendar/events - Calendar events             ║
    ║      POST /api/admin/login  - Admin login                    ║
    ║                                                              ║
    ║   🎓 Orare et Laborare - Pray and Work                       ║
    ║                                                              ║
    ╚══════════════════════════════════════════════════════════════╝
    `);
});

// ========== GRACEFUL SHUTDOWN ==========
process.on("SIGINT", () => {
  db.close((err) => {
    if (err) console.error("Error closing database:", err);
    console.log("📦 Database closed. Server shutting down.");
    process.exit(0);
  });
});

module.exports = app;
