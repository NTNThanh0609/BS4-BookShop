
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

function validId(value) {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return false;
  }

  try {
    return BigInt(value) <= 9223372036854775807n;
  } catch {
    return false;
  }
}

// API demo: chi cho phep su dung tren localhost.
// He thong thuc te phai co xac thuc va phan quyen.
router.use((req, res, next) => {
  const ip = req.socket.remoteAddress;

  const allowed = [
    "127.0.0.1",
    "::1",
    "::ffff:127.0.0.1"
  ];

  if (
    process.env.NODE_ENV === "production" ||
    !allowed.includes(ip)
  ) {
    return res.status(403).json({
      success: false,
      message: "API demo chi cho phep tren localhost"
    });
  }

  next();
});

router.patch("/orders/:orderId/cancel", async (req, res) => {
  const { orderId } = req.params;

  if (!validId(orderId)) {
    return res.status(400).json({
      success: false,
      message: "Ma don hang khong hop le"
    });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // 1. Khoa don hang trong transaction
    const orderResult = await client.query(
      `SELECT order_id, order_status, total_amount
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

    // 2. Chong huy trung
    if (order.order_status === "CANCELLED") {
      await client.query("ROLLBACK");

      return res.json({
        success: true,
        reused: true,
        message: "Don hang da duoc huy truoc do",
        order
      });
    }

    // 3. Chi huy don o trang thai NEW
    if (order.order_status !== "NEW") {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "Chi duoc huy don hang o trang thai NEW"
      });
    }

    // 4. Kiem tra giao dich thanh toan
    const paymentResult = await client.query(
      `SELECT payment_id
       FROM bs4.payments
       WHERE order_id = $1
       LIMIT 1`,
      [orderId]
    );

    if (paymentResult.rowCount > 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "Don hang da co giao dich thanh toan"
      });
    }

    // 5. Kiem tra van don
    const shipmentResult = await client.query(
      `SELECT shipment_id
       FROM bs4.shipments
       WHERE order_id = $1
       LIMIT 1`,
      [orderId]
    );

    if (shipmentResult.rowCount > 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "Don hang da co van don"
      });
    }

    // 6. Cap nhat trang thai huy don
    const updated = await client.query(
      `UPDATE bs4.orders
       SET order_status = 'CANCELLED'
       WHERE order_id = $1
       RETURNING order_id, order_status, total_amount`,
      [orderId]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Huy don hang thanh cong",
      order: updated.rows[0]
    });

  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("ROLLBACK ERROR:", rollbackError.message);
      }
    }

    console.error("CANCEL ORDER ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: "Khong the huy don hang"
    });

  } finally {
    if (client) {
      client.release();
    }
  }
});

export default router;
