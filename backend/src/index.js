const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const pool = require("./config/db");
const categoryRoutes = require("./Categories/categoryRoute");
const transactionRoutes = require("./Transactions/transactionRoute");
const dashboardRoutes = require("./Dashboard/dashboardRoute");
const accountRoutes = require("./Accounts/accountRoute");
const allocationRoutes = require("./Allocations/allocationRoute");
const calendarRoutes = require("./Calendars/calendarRoute")

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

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

// Routes
app.use("/accounts", accountRoutes);
app.use("/allocations", allocationRoutes);
app.use("/categories", categoryRoutes);
app.use("/transfers", require("./Transfer/transferRoute"));
app.use("/transactions", transactionRoutes);
app.use("/chat", require("./Chat/chatRoute"));
app.use("/dashboard", dashboardRoutes);
app.use("/calendar", require("./Calendars/calendarRoute"));

// Always start the server on Render / Local
app.listen(PORT, "0.0.0.0", () => {
  console.log(`[SERVER SUCCESS] Server is running on port ${PORT}`);
});

module.exports = app;