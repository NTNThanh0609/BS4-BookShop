
import express from "express";
import cors from "cors";
import "dotenv/config";
import { pool } from "./db.js";

import paymentsRouter from "./routes/payments.js";
import onlinePaymentsRouter from "./routes/onlinePayments.js";
import shipmentsRouter from "./routes/shipments.js";
import codSettlementsRouter from "./routes/codSettlements.js";
import refundsRouter from "./routes/refunds.js";
import cancelOrdersRouter from "./routes/cancelOrders.js";
import workspaceRouter from "./routes/workspace.js";
import demoOrdersRouter from "./routes/demoOrders.js";

// Admin Authentication
import authRouter from "./routes/auth.js";
import { requireAdmin } from "./middleware/authMiddleware.js";

const app = express();

if (!process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET is missing or too short.");
}

app.use(cors({
  origin: "http://localhost:5173"
}));

app.use(express.json());

// API dang nhap Admin
app.use("/api/auth", authRouter);

// Bao ve cac API nghiep vu
app.use("/api", (req, res, next) => {
  if (
    req.method === "GET" &&
    ["/health", "/db-check"].includes(req.path)
  ) {
    return next();
  }

  return requireAdmin(req, res, next);
});

// Cac module nghiep vu hien tai
app.use("/api", paymentsRouter);
app.use("/api", onlinePaymentsRouter);
app.use("/api", shipmentsRouter);
app.use("/api", codSettlementsRouter);
app.use("/api", refundsRouter);
app.use("/api", cancelOrdersRouter);
app.use("/api", workspaceRouter);
app.use("/api", demoOrdersRouter);

// Kiem tra Backend
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "OK",
    module: "PAYMENT"
  });
});

// Kiem tra ket noi PostgreSQL
app.get("/api/db-check", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT current_database() AS database_name
    `);

    res.json({
      success: true,
      database: result.rows[0].database_name,
      message: "Ket noi PostgreSQL thanh cong"
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Khong the ket noi PostgreSQL"
    });
  }
});

// Lay danh sach don hang
app.get("/api/orders", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.order_id,
        c.full_name,
        o.subtotal,
        o.shipping_fee,
        o.total_amount,
        o.order_status
      FROM bs4.orders o
      JOIN bs4.customers c
        ON o.customer_id = c.customer_id
      ORDER BY o.order_id
    `);

    res.json({
      success: true,
      total: result.rowCount,
      orders: result.rows
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Khong the lay danh sach don hang"
    });
  }
});

const PORT = Number(process.env.PORT || 5000);

const server = app.listen(PORT, () => {
  console.log("================================");
  console.log("BS4 BOOK SHOP - BACKEND V1.3");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Process ID: ${process.pid}`);
  console.log("Admin Authentication: ENABLED");
  console.log("================================");
});

server.on("error", (error) => {
  console.error("SERVER ERROR:", error.code, error.message);
});

server.on("close", () => {
  console.log("SERVER CLOSED");
});
