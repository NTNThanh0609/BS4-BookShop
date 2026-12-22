import { Router } from "express";
import { pool } from "../db.js";
import { validateDemoOrder } from "../services/demoOrderRules.js";

const router = Router();

// These endpoints are strictly for local demonstrations. They must not be publicly exposed.
router.use("/demo", (req, res, next) => {
  const ip = req.socket.remoteAddress;
  if (process.env.NODE_ENV === "production" ||
      !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(ip)) {
    return res.status(403).json({ success: false, message: "Chỉ cho phép demo trên localhost" });
  }
  next();
});

router.get("/demo/customers", async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT customer_id, full_name FROM bs4.customers ORDER BY customer_id
    `);
    return res.json({ success: true, customers: result.rows });
  } catch (error) {
    console.error("DEMO CUSTOMERS:", error.code, error.message);
    return res.status(500).json({ success: false, message: "Không thể tải khách hàng demo" });
  }
});

router.post("/demo/orders", async (req, res) => {
  const input = validateDemoOrder(req.body);
  if (!input.ok) return res.status(400).json({ success: false, message: input.message });
  try {
    const customer = await pool.query(
      `SELECT customer_id FROM bs4.customers WHERE customer_id = $1`, [input.customerId]
    );
    if (customer.rowCount !== 1) {
      return res.status(404).json({ success: false, message: "Không tìm thấy khách hàng demo" });
    }
    const inserted = await pool.query(
      `INSERT INTO bs4.orders (customer_id, subtotal, shipping_fee, order_status)
       VALUES ($1, $2, $3, 'NEW')
       RETURNING order_id, customer_id, subtotal, shipping_fee, total_amount, order_status`,
      [input.customerId, input.subtotal, input.shippingFee]
    );
    return res.status(201).json({ success: true, order: inserted.rows[0], message: "Đã tạo đơn demo" });
  } catch (error) {
    console.error("DEMO CREATE ORDER:", error.code, error.message);
    return res.status(500).json({ success: false, message: "Không thể tạo đơn hàng demo" });
  }
});

export default router;
