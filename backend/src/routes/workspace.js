import { Router } from "express";
import { pool } from "../db.js";

// Read-only endpoints for the local BS4 teaching/demo workspace.
// No schema migration is required. Add authentication before public deployment.
const router = Router();

router.get("/workspace", async (req, res) => {
  const ip = req.socket.remoteAddress;
  if (process.env.NODE_ENV === "production" ||
      !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(ip)) {
    return res.status(403).json({ success: false, message: "Workspace demo chi cho phep tren localhost" });
  }
  try {
    const [payments, shipments, refunds, partners, history] = await Promise.all([
      pool.query(`
        SELECT p.payment_id, p.order_id, p.payment_method,
               p.payment_status, p.amount, p.request_code,
               p.created_at, p.paid_at, o.order_status, c.full_name
        FROM bs4.payments p
        JOIN bs4.orders o ON o.order_id = p.order_id
        JOIN bs4.customers c ON c.customer_id = o.customer_id
        ORDER BY p.payment_id DESC
        LIMIT 500
      `),
      pool.query(`
        SELECT s.shipment_id, s.order_id, s.partner_id, s.tracking_code,
               s.shipping_status, s.created_at, s.handed_over_at,
               s.delivered_at, sp.partner_name, c.full_name,
               cs.settlement_id, cs.settlement_status,
               cs.collected_amount, cs.remitted_amount, cs.carrier_reference,
               cp.payment_status AS cod_payment_status
        FROM bs4.shipments s
        JOIN bs4.orders o ON o.order_id = s.order_id
        JOIN bs4.customers c ON c.customer_id = o.customer_id
        JOIN bs4.shipping_partners sp ON sp.partner_id = s.partner_id
        LEFT JOIN bs4.cod_settlements cs ON cs.shipment_id = s.shipment_id
        LEFT JOIN LATERAL (
          SELECT p.payment_status
          FROM bs4.payments p
          WHERE p.order_id = s.order_id AND p.payment_method = 'COD'
            AND p.payment_status IN ('PENDING','COLLECTED','SETTLED')
          ORDER BY p.payment_id DESC LIMIT 1
        ) cp ON TRUE
        ORDER BY s.shipment_id DESC
        LIMIT 500
      `),
      pool.query(`
        SELECT r.refund_id, r.payment_id, r.refund_amount,
               r.refund_status, r.reason, r.created_at, r.completed_at,
               p.order_id, c.full_name
        FROM bs4.refunds r
        JOIN bs4.payments p ON p.payment_id = r.payment_id
        JOIN bs4.orders o ON o.order_id = p.order_id
        JOIN bs4.customers c ON c.customer_id = o.customer_id
        ORDER BY r.refund_id DESC
        LIMIT 500
      `),
      pool.query(`
        SELECT partner_id, partner_name, is_active
        FROM bs4.shipping_partners
        ORDER BY partner_id
      `),
      pool.query(`
        SELECT h.history_id, h.payment_id, h.old_status, h.new_status,
               h.event_type, h.created_at
        FROM bs4.payment_status_history h
        ORDER BY h.history_id DESC
        LIMIT 500
      `),
    ]);

    return res.json({
      success: true,
      payments: payments.rows,
      shipments: shipments.rows,
      refunds: refunds.rows,
      partners: partners.rows,
      history: history.rows,
    });
  } catch (error) {
    console.error("WORKSPACE ERROR:", error.message);
    return res.status(500).json({
      success: false,
      message: "Khong the tai du lieu khong gian quan ly",
    });
  }
});

export default router;
