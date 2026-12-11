
import { Router } from "express";
import { pool } from "../db.js";
import { canCollectCOD } from "../services/paymentRules.js";

const router = Router();

function validId(value) {
  return /^[1-9]\d{0,18}$/.test(String(value ?? ""));
}

// Tao van don cho mot don hang COD
router.post("/shipments", async (req, res) => {
  const { orderId, partnerId, trackingCode } = req.body || {};

  if (!validId(orderId) || !validId(partnerId)) {
    return res.status(400).json({
      success: false,
      message: "Ma don hang hoac doi tac khong hop le"
    });
  }

  if (
    typeof trackingCode !== "string" ||
    !/^[A-Za-z0-9_-]{6,80}$/.test(trackingCode)
  ) {
    return res.status(400).json({
      success: false,
      message: "Ma van don khong hop le"
    });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // Khoa don hang de tranh tao van don dong thoi
    const orderResult = await client.query(
      `SELECT order_id, order_status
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

    // Kiem tra neu van don da ton tai
    const existing = await client.query(
      `SELECT shipment_id, order_id, partner_id,
              tracking_code, shipping_status
       FROM bs4.shipments
       WHERE order_id = $1
       ORDER BY shipment_id
       LIMIT 1`,
      [orderId]
    );

    if (existing.rowCount > 0) {
      const shipment = existing.rows[0];

      await client.query("ROLLBACK");

      if (
        String(shipment.partner_id) === String(partnerId) &&
        shipment.tracking_code === trackingCode
      ) {
        return res.json({
          success: true,
          reused: true,
          shipment
        });
      }

      return res.status(409).json({
        success: false,
        message: "Don hang da co van don"
      });
    }

    if (orderResult.rows[0].order_status !== "CONFIRMED") {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Don hang chua duoc xac nhan"
      });
    }

    // Kiem tra thanh toan COD dang cho thu tien
    const paymentResult = await client.query(
      `SELECT payment_id
       FROM bs4.payments
       WHERE order_id = $1
         AND payment_method = 'COD'
         AND payment_status = 'PENDING'
       LIMIT 1`,
      [orderId]
    );

    if (paymentResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "Don hang khong co thanh toan COD hop le"
      });
    }

    // Kiem tra doi tac van chuyen
    const partnerResult = await client.query(
      `SELECT partner_id
       FROM bs4.shipping_partners
       WHERE partner_id = $1
         AND is_active = TRUE`,
      [partnerId]
    );

    if (partnerResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Doi tac van chuyen khong hoat dong"
      });
    }

    // Tao van don, de database tu gan trang thai READY
    const result = await client.query(
      `INSERT INTO bs4.shipments
         (order_id, partner_id, tracking_code)
       VALUES ($1, $2, $3)
       RETURNING shipment_id, order_id, partner_id,
                 tracking_code, shipping_status`,
      [orderId, partnerId, trackingCode]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Tao van don thanh cong",
      shipment: result.rows[0]
    });

  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("ROLLBACK:", rollbackError.message);
      }
    }

    console.error("SHIPMENT ERROR:", error.code, error.message);

    return res.status(error.code === "23505" ? 409 : 500).json({
      success: false,
      message: error.code === "23505"
        ? "Ma van don hoac don hang bi trung"
        : "Khong the tao van don"
    });

  } finally {
    if (client) client.release();
  }
});

/**
 * API: Ban giao van don cho don vi van chuyen
 * PATCH /api/shipments/:shipmentId/handover
 */
router.patch("/shipments/:shipmentId/handover", async (req, res) => {
  const { shipmentId } = req.params;

  // Kiem tra ma van don
  if (!validId(shipmentId)) {
    return res.status(400).json({
      success: false,
      message: "Ma van don khong hop le"
    });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // 1. Tim va khoa van don
    const existing = await client.query(
      `SELECT shipment_id, order_id, partner_id,
              tracking_code, shipping_status
       FROM bs4.shipments
       WHERE shipment_id = $1
       FOR UPDATE`,
      [shipmentId]
    );

    if (existing.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Khong tim thay van don"
      });
    }

    const shipment = existing.rows[0];

    // 2. Neu da ban giao thi khong xu ly lai
    if (shipment.shipping_status === "HANDED_OVER") {
      await client.query("ROLLBACK");

      return res.json({
        success: true,
        reused: true,
        message: "Van don da duoc ban giao truoc do",
        shipment
      });
    }

    // 3. Chi cho phep READY -> HANDED_OVER
    if (shipment.shipping_status !== "READY") {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "Trang thai van don khong cho phep ban giao"
      });
    }

    // 4. Cap nhat trang thai van don
    const updated = await client.query(
      `UPDATE bs4.shipments
       SET shipping_status = 'HANDED_OVER'
       WHERE shipment_id = $1
       RETURNING shipment_id, order_id, partner_id,
                 tracking_code, shipping_status`,
      [shipmentId]
    );

    // 5. Luu thay doi
    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Ban giao van don thanh cong",
      shipment: updated.rows[0]
    });

  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("ROLLBACK ERROR:", rollbackError.message);
      }
    }

    console.error("HANDOVER ERROR:", error.code, error.message);

    return res.status(500).json({
      success: false,
      message: "Khong the ban giao van don"
    });

  } finally {
    if (client) {
      client.release();
    }
  }
});

/**
 * API: Xac nhan giao hang va thu ho COD
 * POST /api/shipments/:shipmentId/collect-cod
 */
router.post("/shipments/:shipmentId/collect-cod", async (req, res) => {
  const { shipmentId } = req.params;

  if (!validId(shipmentId)) {
    return res.status(400).json({
      success: false,
      message: "Ma van don khong hop le"
    });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // 1. Khoa van don
    const shipmentResult = await client.query(
      `SELECT shipment_id, order_id, shipping_status
       FROM bs4.shipments
       WHERE shipment_id = $1
       FOR UPDATE`,
      [shipmentId]
    );

    if (shipmentResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Khong tim thay van don"
      });
    }

    const shipment = shipmentResult.rows[0];

    // 2. Tim giao dich COD
    const paymentResult = await client.query(
      `SELECT payment_id, order_id, payment_method,
              payment_status, amount
       FROM bs4.payments
       WHERE order_id = $1
         AND payment_method = 'COD'
         AND payment_status IN (
           'PENDING', 'COLLECTED', 'SETTLED'
         )
       FOR UPDATE`,
      [shipment.order_id]
    );

    if (paymentResult.rowCount !== 1) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "Khong tim thay giao dich COD hop le"
      });
    }

    const payment = paymentResult.rows[0];

    // 3. Kiem tra da thu COD hay chua
    const settlementResult = await client.query(
      `SELECT settlement_id, shipment_id, payment_id,
              collected_amount, remitted_amount,
              settlement_status
       FROM bs4.cod_settlements
       WHERE shipment_id = $1
         AND payment_id = $2`,
      [shipmentId, payment.payment_id]
    );

    // Neu da thu truoc do, tra ve giao dich cu
    if (
      shipment.shipping_status === "DELIVERED" &&
      ["COLLECTED", "SETTLED"].includes(payment.payment_status) &&
      settlementResult.rowCount === 1
    ) {
      await client.query("ROLLBACK");

      return res.json({
        success: true,
        reused: true,
        message: "Tien COD da duoc ghi nhan truoc do",
        settlement: settlementResult.rows[0]
      });
    }

    // 4. Chi cho phep thu khi van don da ban giao
   if (
  !canCollectCOD(
    shipment.shipping_status,
    payment.payment_status
  ) ||
  settlementResult.rowCount !== 0
) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "Trang thai khong cho phep thu COD"
      });
    }

    // 5. Tao ban ghi thu ho
    const inserted = await client.query(
      `INSERT INTO bs4.cod_settlements
         (shipment_id, payment_id, collected_amount,
          remitted_amount, settlement_status)
       VALUES ($1, $2, $3, 0, 'COLLECTED')
       RETURNING settlement_id, shipment_id, payment_id,
                 collected_amount, remitted_amount,
                 settlement_status`,
      [shipmentId, payment.payment_id, payment.amount]
    );

    // 6. Cap nhat trang thai van don
    await client.query(
      `UPDATE bs4.shipments
       SET shipping_status = 'DELIVERED'
       WHERE shipment_id = $1`,
      [shipmentId]
    );

    // 7. Cap nhat thanh toan COD
    await client.query(
      `UPDATE bs4.payments
       SET payment_status = 'COLLECTED',
           paid_at = NOW(),
           updated_at = NOW()
       WHERE payment_id = $1`,
      [payment.payment_id]
    );

    // 8. Ghi lich su thanh toan
    await client.query(
      `INSERT INTO bs4.payment_status_history
         (payment_id, old_status, new_status,
          event_key, event_type)
       VALUES ($1, 'PENDING', 'COLLECTED',
               $2, 'STATUS_CHANGE')`,
      [
        payment.payment_id,
        `COD_COLLECTED:${payment.payment_id}`
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Giao hang va thu ho COD thanh cong",
      shipment_status: "DELIVERED",
      payment_status: "COLLECTED",
      settlement: inserted.rows[0]
    });

  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("ROLLBACK ERROR:", rollbackError.message);
      }
    }

    console.error(
      "COLLECT COD ERROR:",
      error.code,
      error.message
    );

    return res.status(error.code === "23505" ? 409 : 500).json({
      success: false,
      message: "Khong the ghi nhan thu ho COD"
    });

  } finally {
    if (client) client.release();
  }
});

export default router;

/**
 * Xac nhan ban giao van don cho doi tac van chuyen
 * PATCH /api/shipments/:shipmentId/handover
 */
router.patch("/shipments/:shipmentId/handover", async (req, res) => {
  const { shipmentId } = req.params;

  if (!validId(shipmentId)) {
    return res.status(400).json({
      success: false,
      message: "Ma van don khong hop le"
    });
  }

  let client;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // Khoa van don de tranh cap nhat dong thoi
    const existing = await client.query(
      `SELECT shipment_id, order_id, partner_id,
              tracking_code, shipping_status
       FROM bs4.shipments
       WHERE shipment_id = $1
       FOR UPDATE`,
      [shipmentId]
    );

    if (existing.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Khong tim thay van don"
      });
    }

    const shipment = existing.rows[0];

    // Neu da ban giao thi khong xu ly lai
    if (shipment.shipping_status === "HANDED_OVER") {
      await client.query("ROLLBACK");

      return res.json({
        success: true,
        reused: true,
        message: "Van don da duoc ban giao truoc do",
        shipment
      });
    }

    // Chi van don READY moi duoc ban giao
    if (shipment.shipping_status !== "READY") {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "Trang thai van don khong cho phep ban giao"
      });
    }

    // Cap nhat trang thai
    const updated = await client.query(
      `UPDATE bs4.shipments
       SET shipping_status = 'HANDED_OVER'
       WHERE shipment_id = $1
       RETURNING shipment_id, order_id, partner_id,
                 tracking_code, shipping_status`,
      [shipmentId]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Ban giao van don thanh cong",
      shipment: updated.rows[0]
    });

  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (e) {
        console.error("ROLLBACK:", e.message);
      }
    }

    console.error("HANDOVER ERROR:", error.code, error.message);

    return res.status(500).json({
      success: false,
      message: "Khong the ban giao van don"
    });
  } finally {
    if (client) client.release();
  }
});
