
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// API doi soat COD - demo noi bo
router.post(
  "/cod-settlements/:shipmentId/settle",
  async (req, res) => {
    if (process.env.NODE_ENV === "production") {
      return res.status(403).json({
        success: false,
        message: "API demo khong duoc phep tren production"
      });
    }

    const { shipmentId } = req.params;
    const { carrierReference } = req.body || {};

    if (!/^[1-9]\d{0,18}$/.test(shipmentId)) {
      return res.status(400).json({
        success: false,
        message: "Ma van don khong hop le"
      });
    }

    if (
      typeof carrierReference !== "string" ||
      !/^[A-Za-z0-9_-]{8,100}$/.test(carrierReference)
    ) {
      return res.status(400).json({
        success: false,
        message: "Ma tham chieu chuyen tien khong hop le"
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

      if (shipment.shipping_status !== "DELIVERED") {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "Van don chua giao thanh cong"
        });
      }

      // 2. Khoa giao dich COD
      const paymentResult = await client.query(
        `SELECT payment_id, payment_status, amount
         FROM bs4.payments
         WHERE order_id = $1
           AND payment_method = 'COD'
           AND payment_status IN ('COLLECTED', 'SETTLED')
         FOR UPDATE`,
        [shipment.order_id]
      );

      if (paymentResult.rowCount !== 1) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "Giao dich COD khong hop le"
        });
      }

      const payment = paymentResult.rows[0];

      // 3. Khoa ban ghi doi soat
      const settlementResult = await client.query(
        `SELECT settlement_id, shipment_id, payment_id,
                collected_amount, remitted_amount,
                settlement_status, carrier_reference
         FROM bs4.cod_settlements
         WHERE shipment_id = $1
           AND payment_id = $2
         FOR UPDATE`,
        [shipmentId, payment.payment_id]
      );

      if (settlementResult.rowCount !== 1) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "Khong tim thay dung mot ban ghi thu ho"
        });
      }

      const settlement = settlementResult.rows[0];

      // 4. Chong xu ly doi soat trung
      if (
        settlement.settlement_status === "SETTLED" &&
        payment.payment_status === "SETTLED"
      ) {
        await client.query("ROLLBACK");

        if (settlement.carrier_reference !== carrierReference) {
          return res.status(409).json({
            success: false,
            message: "Giao dich da doi soat voi ma tham chieu khac"
          });
        }

        return res.json({
          success: true,
          reused: true,
          message: "Giao dich da doi soat truoc do",
          settlement
        });
      }

      if (
        settlement.settlement_status !== "COLLECTED" ||
        payment.payment_status !== "COLLECTED"
      ) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "Trang thai khong cho phep doi soat"
        });
      }

      // 5. Xac nhan da chuyen du tien
      // Doi chieu so tien ngay trong PostgreSQL
      const updated = await client.query(
        `UPDATE bs4.cod_settlements AS c
         SET remitted_amount = c.collected_amount,
             settlement_status = 'SETTLED',
             remitted_at = NOW(),
             carrier_reference = $2
         FROM bs4.payments AS p
         WHERE c.shipment_id = $1
           AND c.payment_id = $3
           AND p.payment_id = c.payment_id
           AND c.collected_amount = p.amount
           AND c.settlement_status = 'COLLECTED'
         RETURNING c.settlement_id,
                   c.shipment_id,
                   c.payment_id,
                   c.collected_amount,
                   c.remitted_amount,
                   c.settlement_status,
                   c.remitted_at,
                   c.carrier_reference`,
        [shipmentId, carrierReference, payment.payment_id]
      );

      if (updated.rowCount !== 1) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          success: false,
          message: "So tien thu ho khong khop giao dich COD"
        });
      }

      // 6. Cap nhat trang thai thanh toan
      await client.query(
        `UPDATE bs4.payments
         SET payment_status = 'SETTLED',
             updated_at = NOW()
         WHERE payment_id = $1`,
        [payment.payment_id]
      );

      // 7. Luu lich su thanh toan
      await client.query(
        `INSERT INTO bs4.payment_status_history
           (payment_id, old_status, new_status,
            event_key, event_type)
         VALUES ($1, 'COLLECTED', 'SETTLED',
                 $2, 'STATUS_CHANGE')`,
        [
          payment.payment_id,
          `COD_SETTLED:${payment.payment_id}`
        ]
      );

      await client.query("COMMIT");

      return res.json({
        success: true,
        message: "Doi soat COD thanh cong",
        payment_status: "SETTLED",
        settlement: updated.rows[0]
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
        "COD SETTLEMENT ERROR:",
        error.code,
        error.message
      );

      return res.status(500).json({
        success: false,
        message: "Khong the doi soat COD"
      });

    } finally {
      if (client) client.release();
    }
  }
);

export default router;
