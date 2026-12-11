
import { Router } from "express";
import { pool } from "../db.js";
import { canRefund } from "../services/paymentRules.js";

const router = Router();

const validId = (id) =>
  typeof id === "string" && /^[1-9]\d{0,18}$/.test(id);

// Chi cho phep kiem thu tren localhost
router.use((req, res, next) => {
  const ip = req.socket.remoteAddress;

  if (
    process.env.NODE_ENV === "production" ||
    !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(ip)
  ) {
    return res.status(403).json({
      success: false,
      message: "API demo chi cho phep tren localhost"
    });
  }

  next();
});

// 1. Tao yeu cau hoan tien
router.post("/payments/:paymentId/refunds", async (req, res) => {
  const { paymentId } = req.params;
  const { reason } = req.body || {};

  if (!validId(paymentId)) {
    return res.status(400).json({
      success: false,
      message: "Ma thanh toan khong hop le"
    });
  }

  if (
    typeof reason !== "string" ||
    reason.trim().length < 5 ||
    reason.trim().length > 500
  ) {
    return res.status(400).json({
      success: false,
      message: "Ly do hoan tien phai tu 5 den 500 ky tu"
    });
  }

  const cleanReason = reason.trim();
  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const paymentResult = await client.query(
      `SELECT payment_id, order_id, payment_method,
              payment_status, amount
       FROM bs4.payments
       WHERE payment_id = $1
       FOR UPDATE`,
      [paymentId]
    );

    if (paymentResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Khong tim thay thanh toan"
      });
    }

    const payment = paymentResult.rows[0];

    // Kiem tra yeu cau hoan tien da ton tai
    const existing = await client.query(
      `SELECT refund_id, payment_id, refund_amount,
              refund_status, reason
       FROM bs4.refunds
       WHERE payment_id = $1`,
      [paymentId]
    );

    if (existing.rowCount > 0) {
      await client.query("ROLLBACK");

      const refund = existing.rows[0];

      if (refund.reason !== cleanReason) {
        return res.status(409).json({
          success: false,
          message: "Giao dich da co yeu cau hoan tien khac"
        });
      }

      return res.json({
        success: true,
        reused: true,
        refund
      });
    }

    // Chi hoan giao dich ONLINE thanh cong
    if (!canRefund(payment.payment_method, payment.payment_status)) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Giao dich khong du dieu kien hoan tien"
      });
    }

    // Demo: khong hoan neu don da tao van don
    const shipment = await client.query(
      `SELECT shipment_id
       FROM bs4.shipments
       WHERE order_id = $1
       LIMIT 1`,
      [payment.order_id]
    );

    if (shipment.rowCount > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Don da co van don, can xu ly tra hang truoc"
      });
    }

    // Hoan toan bo so tien tu database
    const inserted = await client.query(
      `INSERT INTO bs4.refunds
         (payment_id, refund_amount, refund_status, reason)
       VALUES ($1, $2, 'PENDING', $3)
       RETURNING refund_id, payment_id, refund_amount,
                 refund_status, reason, created_at`,
      [paymentId, payment.amount, cleanReason]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Da tao yeu cau hoan tien",
      refund: inserted.rows[0]
    });

  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (e) {
        console.error("ROLLBACK:", e.message);
      }
    }

    console.error("REFUND ERROR:", error.code, error.message);

    return res.status(error.code === "23505" ? 409 : 500).json({
      success: false,
      message: error.code === "23505"
        ? "Giao dich da co yeu cau hoan tien"
        : "Khong the tao yeu cau hoan tien"
    });
  } finally {
    if (client) client.release();
  }
});

// 2. Mo phong ket qua hoan tien
router.post("/demo/refunds/:refundId/result", async (req, res) => {
  const { refundId } = req.params;
  const { result } = req.body || {};

  if (
    !validId(refundId) ||
    !["SUCCESS", "FAILED"].includes(result)
  ) {
    return res.status(400).json({
      success: false,
      message: "Tham so khong hop le"
    });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT refund_id, payment_id, refund_amount,
              refund_status, completed_at
       FROM bs4.refunds
       WHERE refund_id = $1
       FOR UPDATE`,
      [refundId]
    );

    if (existing.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Khong tim thay yeu cau hoan tien"
      });
    }

    const refund = existing.rows[0];

    if (refund.refund_status === result) {
      await client.query("ROLLBACK");
      return res.json({
        success: true,
        reused: true,
        refund
      });
    }

    if (refund.refund_status !== "PENDING") {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Yeu cau da co ket qua cuoi cung"
      });
    }

    let updated;

    if (result === "SUCCESS") {
      updated = await client.query(
        `UPDATE bs4.refunds
         SET refund_status = 'SUCCESS',
             completed_at = NOW(),
             gateway_refund_code =
               'DEMO-REFUND-' || refund_id::text
         WHERE refund_id = $1
         RETURNING *`,
        [refundId]
      );
    } else {
      updated = await client.query(
        `UPDATE bs4.refunds
         SET refund_status = 'FAILED'
         WHERE refund_id = $1
         RETURNING *`,
        [refundId]
      );
    }

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Da ghi nhan ket qua hoan tien mo phong",
      refund: updated.rows[0]
    });

  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (e) {
        console.error("ROLLBACK:", e.message);
      }
    }

    console.error("REFUND RESULT ERROR:", error.code, error.message);

    return res.status(500).json({
      success: false,
      message: "Khong the xu ly ket qua hoan tien"
    });
  } finally {
    if (client) client.release();
  }
});

export default router;
