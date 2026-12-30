const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

dotenv.config();

const pool = require("./config/db");
const categoryRoutes = require("./Categories/categoryRoute");
const transactionRoutes = require("./Transactions/transactionRoute");
const dashboardRoutes = require("./Dashboard/dashboardRoute");
const accountRoutes = require("./Accounts/accountRoute");
const allocationRoutes = require("./Allocations/allocationRoute");
const transfeRoutes = require("./Transfer/transferRoute");
const calendarRoutes = require("./Calendars/calendarRoute");
const treeRoutes = require("./Tree/treeRoute");
const chatRoutes = require("./Chat/chatRoute");
const workspaceRoutes = require("./Workspaces/workspaceRoute");
const profileRoutes = require("./Profile/profileRoute");
const planningRoutes = require("./Planning/planningRoute");
const inboundRoutes = require("./Inbound/inboundRoute");
const { router: pushRoutes, sendReminders } = require("./Push/push");
const authMiddleware = require("./middleware/authMiddleware");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Swagger API Documentation
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health Check Endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Finora API is running",
  });
});

// Database Health Check Endpoint
app.get("/health/database", async (req, res) => {
  try {
    await pool.query("SELECT 1 FROM categories LIMIT 1");
    return res.status(200).json({
      success: true,
      message: "Database connection is working",
    });
  } catch (error) {
    console.error("[DB ERROR]", error.message);
    return res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

app.post("/cron/reminder", (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.get("x-cron-secret") !== secret) return res.sendStatus(401);
  res.sendStatus(202);
  sendReminders().catch((err) => console.error("[PUSH]", err.message));
});

// Webhook Inbound Email (Resend) — sebelum authMiddleware
app.use("/inbound", inboundRoutes);

app.use(authMiddleware);

app.put("/profile", async (req, res) => {
  const username = String(req.body?.username || "").trim().slice(0, 30);
  if (!req.auth || !username) {
    return res.status(400).json({ success: false, message: "Username is required" });
  }
  await pool.query(
    `INSERT INTO user_profiles (user_id, username) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET username = $2, updated_at = now()`,
    [req.auth.uid, username]
  );
  res.json({ success: true });
});

// Routes
app.use("/accounts", accountRoutes);
app.use("/allocations", allocationRoutes);
app.use("/categories", categoryRoutes);
app.use("/transfers", transfeRoutes);
app.use("/transactions", transactionRoutes);
app.use("/chat", chatRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/tree", treeRoutes);
app.use("/calendar", calendarRoutes);
app.use("/workspaces", workspaceRoutes);
app.use("/profile", profileRoutes);
app.use("/push", pushRoutes);
app.use("/planning", planningRoutes);

// Always start the server on Render / Local
app.listen(PORT, "0.0.0.0", () => {
  console.log(`[SERVER SUCCESS] Server is running on port ${PORT}`);
});

module.exports = app;