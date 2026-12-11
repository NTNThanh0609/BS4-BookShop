
import { Router } from "express";
import { pool } from "../db.js";
import {
  canCreatePayment,
  canConfirmOnline
} from "../services/paymentRules.js";
const router = Router();

const validId = (id) => /^[1-9]\d{0,18}$/.test(id);

function sendError(res, error) {
  console.error("ONLINE PAYMENT:", error.code, error.message);

  if (error.code === "23505") {
    return res.status(409).json({
      success: false,
      message: "Giao dich bi trung"
    });
  }

  return res.status(500).json({
    success: false,
    message: "Loi xu ly thanh toan ONLINE"
  });
}

// 1. Tao giao dich ONLINE cho don hang
router.post("/orders/:orderId/online-payments", async (req, res) => {
  const { orderId } = req.params;
  const { requestCode } = req.body || {};

  if (!validId(orderId)) {
    return res.status(400).json({
      success: false,
      message: "Ma don hang khong hop le"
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

    // Kiem tra gui lap cung requestCode
    const existing = await client.query(
      `SELECT payment_id, order_id, payment_method,
              payment_status, amount, request_code
       FROM bs4.payments
       WHERE request_code = $1`,
      [requestCode]
    );

    if (existing.rowCount > 0) {
      const payment = existing.rows[0];
      await client.query("ROLLBACK");

      if (
        String(payment.order_id) === orderId &&
        payment.payment_method === "ONLINE"
      ) {
        return res.json({
          success: true,
          reused: true,
          payment
        });
      }

      return res.status(409).json({
        success: false,
        message: "RequestCode da duoc su dung"
      });
    }

    if (!canCreatePayment(order.order_status)) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Don hang khong o trang thai NEW"
      });
    }

    // Chan tao them giao dich dang hieu luc
    const active = await client.query(
      `SELECT payment_id
       FROM bs4.payments
       WHERE order_id = $1
         AND payment_status IN (
           'PENDING', 'SUCCESS', 'COLLECTED', 'SETTLED'
         )
       LIMIT 1`,
      [orderId]
    );

    if (active.rowCount > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Don hang da co giao dich dang hieu luc"
      });
    }

    const inserted = await client.query(
      `INSERT INTO bs4.payments
         (order_id, payment_method, payment_status,
          amount, request_code)
       VALUES ($1, 'ONLINE', 'PENDING', $2, $3)
       RETURNING payment_id, order_id, payment_method,
                 payment_status, amount, request_code`,
      [orderId, order.total_amount, requestCode]
    );

    const payment = inserted.rows[0];

    await client.query(
      `INSERT INTO bs4.payment_status_history
         (payment_id, old_status, new_status,
          event_key, event_type)
       VALUES ($1, NULL, 'PENDING', $2, 'PAYMENT_CREATED')`,
      [payment.payment_id, `ONLINE_CREATED:${requestCode}`]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Da tao giao dich ONLINE mo phong",
      payment
    });

  } catch (error) {
    if (client) {
      try { await client.query("ROLLBACK"); }
      catch (e) { console.error(e.message); }
    }
    return sendError(res, error);
  } finally {
    if (client) client.release();
  }
});

// 2. Mo phong ket qua cong thanh toan
router.post("/demo/online-payments/:paymentId/result", async (req, res) => {
  // Khong cho phep endpoint demo tren production
  if (process.env.NODE_ENV === "production") {
    return res.status(403).json({
      success: false,
      message: "Demo endpoint bi vo hieu hoa"
    });
  }

  const { paymentId } = req.params;
  const { result } = req.body || {};

  if (!validId(paymentId) ||
      !["SUCCESS", "FAILED"].includes(result)) {
    return res.status(400).json({
      success: false,
      message: "Tham so ket qua khong hop le"
    });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // Lay order_id truoc khi khoa don hang
    const reference = await client.query(
      `SELECT order_id
       FROM bs4.payments
       WHERE payment_id = $1`,
      [paymentId]
    );

    if (reference.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Khong tim thay giao dich"
      });
    }

    // Khoa theo cung thu tu voi API tao giao dich
    const orderResult = await client.query(
      `SELECT order_id, order_status
       FROM bs4.orders
       WHERE order_id = $1
       FOR UPDATE`,
      [reference.rows[0].order_id]
    );

    const paymentResult = await client.query(
      `SELECT payment_id, order_id, payment_method,
              payment_status, amount
       FROM bs4.payments
       WHERE payment_id = $1
       FOR UPDATE`,
      [paymentId]
    );

    const payment = paymentResult.rows[0];

    if (payment.payment_method !== "ONLINE") {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Khong phai giao dich ONLINE"
      });
    }

    // Gui lai dung ket qua cu => khong xu ly lai
    if (payment.payment_status === result) {
      await client.query("ROLLBACK");
      return res.json({
        success: true,
        reused: true,
        payment
      });
    }

    if (!canConfirmOnline(payment.payment_status)) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Giao dich da co ket qua cuoi cung"
      });
    }

    if (
      orderResult.rowCount === 0 ||
      orderResult.rows[0].order_status !== "NEW"
    ) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Trang thai don hang khong hop le"
      });
    }

    
const updated = await client.query(
  `UPDATE bs4.payments
   SET payment_status = $2::varchar,
       paid_at = CASE
         WHEN $2::varchar = 'SUCCESS' THEN NOW()
         ELSE NULL
       END,
       updated_at = NOW()
   WHERE payment_id = $1
   RETURNING payment_id, order_id, payment_method,
             payment_status, amount, paid_at`,
  [paymentId, result]
);


    // Chi xac nhan don hang khi thanh toan thanh cong
    if (result === "SUCCESS") {
      await client.query(
        `UPDATE bs4.orders
         SET order_status = 'CONFIRMED'
         WHERE order_id = $1`,
        [payment.order_id]
      );
    }

    await client.query(
      `INSERT INTO bs4.payment_status_history
         (payment_id, old_status, new_status,
          event_key, event_type)
       VALUES ($1, 'PENDING', $2, $3, 'STATUS_CHANGE')`,
      [
        paymentId,
        result,
        `ONLINE_RESULT:${paymentId}:${result}`
      ]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Da ghi nhan ket qua ONLINE mo phong",
      payment: updated.rows[0]
    });

  } catch (error) {
    if (client) {
      try { await client.query("ROLLBACK"); }
      catch (e) { console.error(e.message); }
    }
    return sendError(res, error);
  } finally {
    if (client) client.release();
  }
});

export default router;
