
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// Tao giao dich thanh toan COD
router.post("/orders/:orderId/payments", async (req, res) => {
  const { orderId } = req.params;
  const { method, requestCode } = req.body || {};

  if (!/^[1-9]\d{0,18}$/.test(orderId)) {
    return res.status(400).json({
      success: false,
      message: "Ma don hang khong hop le"
    });
  }

  if (method !== "COD") {
    return res.status(400).json({
      success: false,
      message: "API hien tai chi ho tro COD"
    });
  }

  if (
    typeof requestCode !== "string" ||
    !/^[A-Za-z0-9_-]{8,100}$/.test(requestCode)
  ) {
    return res.status(400).json({
      success: false,
      message: "RequestCode khong hop le"
    });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // Khoa don hang de tranh hai yeu cau dong thoi
    const orderResult = await client.query(
      `SELECT order_id, total_amount, order_status
       FROM bs4.orders
       WHERE order_id = $1
       FOR UPDATE`,
      [orderId]
    );

    if (orderResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Khong tim thay don hang"
      });
    }

    const order = orderResult.rows[0];

    // Kiem tra yeu cau da duoc xu ly hay chua
    const existingResult = await client.query(
      `SELECT payment_id, order_id, payment_method,
              payment_status, amount, request_code
       FROM bs4.payments
       WHERE request_code = $1`,
      [requestCode]
    );

    if (existingResult.rowCount > 0) {
      const existing = existingResult.rows[0];

      await client.query("ROLLBACK");

      if (
        String(existing.order_id) === orderId &&
        existing.payment_method === "COD"
      ) {
        return res.status(200).json({
          success: true,
          reused: true,
          payment: existing
        });
      }

      return res.status(409).json({
        success: false,
        message: "RequestCode da duoc su dung"
      });
    }

    if (!["NEW", "CONFIRMED"].includes(order.order_status)) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Trang thai don hang khong cho phep thanh toan"
      });
    }

    // Khong cho tao hai giao dich dang hieu luc
    const activeResult = await client.query(
      `SELECT payment_id
       FROM bs4.payments
       WHERE order_id = $1
         AND payment_status IN (
           'PENDING', 'SUCCESS', 'COLLECTED', 'SETTLED'
         )
       LIMIT 1`,
      [orderId]
    );

    if (activeResult.rowCount > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Don hang da co giao dich dang hieu luc"
      });
    }

    // Lay so tien tu database, khong tin so tien client gui
    const paymentResult = await client.query(
      `INSERT INTO bs4.payments
         (order_id, payment_method, payment_status,
          amount, request_code)
       VALUES ($1, 'COD', 'PENDING', $2, $3)
       RETURNING payment_id, order_id,
                 payment_method, payment_status,
                 amount, request_code`,
      [orderId, order.total_amount, requestCode]
    );

    const payment = paymentResult.rows[0];

    // Luu su kien tao giao dich
    await client.query(
      `INSERT INTO bs4.payment_status_history
         (payment_id, old_status, new_status,
          event_key, event_type)
       VALUES ($1, NULL, 'PENDING', $2, 'PAYMENT_CREATED')`,
      [payment.payment_id, `COD_CREATED:${requestCode}`]
    );

    // Xac nhan don hang
    await client.query(
      `UPDATE bs4.orders
       SET order_status = 'CONFIRMED'
       WHERE order_id = $1`,
      [orderId]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Tao thanh toan COD thanh cong",
      payment
    });

  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Rollback error:", rollbackError.message);
      }
    }

    console.error("Payment error:", error.code, error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Giao dich bi trung"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Khong the tao giao dich thanh toan"
    });
  } finally {
    if (client) client.release();
  }
});

export default router;
