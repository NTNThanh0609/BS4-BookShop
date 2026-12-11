
-- BS4 BOOK SHOP - SAMPLE DATA
-- Chi chay tren database moi, da nap schema.sql.
-- Du lieu hoan toan gia lap.

BEGIN;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM bs4.customers)
       OR EXISTS (SELECT 1 FROM bs4.shipping_partners)
    THEN
        RAISE EXCEPTION
            'Database da co du lieu. Khong chay lai seed.sql.';
    END IF;
END $$;

-- 1. Khach hang
INSERT INTO bs4.customers
    (customer_id, full_name, email)
OVERRIDING SYSTEM VALUE
VALUES
    (1, 'Khach Hang Demo A', 'demo.a@bs4.example'),
    (2, 'Khach Hang Demo B', 'demo.b@bs4.example');

-- 2. Doi tac van chuyen
INSERT INTO bs4.shipping_partners
    (partner_id, partner_name, contact_phone)
OVERRIDING SYSTEM VALUE
VALUES
    (1, 'Don Vi Van Chuyen Demo A', '0900000001'),
    (2, 'Don Vi Van Chuyen Demo B', '0900000002');

-- 3. Don hang
-- Don 1, 2, 3: CONFIRMED
-- Don 4: CANCELLED (phuc vu Integration Test)
-- Don 5, 6: NEW (phuc vu thao tac demo moi)

INSERT INTO bs4.orders
    (order_id, customer_id, subtotal,
     shipping_fee, order_status)
OVERRIDING SYSTEM VALUE
VALUES
    (1, 1, 200000, 25000, 'CONFIRMED'),
    (2, 2, 350000, 20000, 'CONFIRMED'),
    (3, 2, 350000, 20000, 'CONFIRMED'),
    (4, 1, 200000, 25000, 'CANCELLED'),
    (5, 1, 140000, 15000, 'NEW'),
    (6, 2, 260000, 20000, 'NEW');

-- 4. Thanh toan
INSERT INTO bs4.payments
    (payment_id, order_id, payment_method,
     payment_status, amount, request_code,
     gateway_transaction_code, paid_at)
OVERRIDING SYSTEM VALUE
VALUES
    (1, 1, 'COD', 'SETTLED', 225000,
     'SEED-COD-001', NULL, NULL),

    (2, 2, 'ONLINE', 'SUCCESS', 370000,
     'SEED-ONLINE-002', 'SEED-GATEWAY-002', NOW()),

    (3, 3, 'ONLINE', 'FAILED', 370000,
     'SEED-ONLINE-003', NULL, NULL),

    (4, 3, 'ONLINE', 'SUCCESS', 370000,
     'SEED-ONLINE-004', 'SEED-GATEWAY-004', NOW());

-- 5. Lich su thanh toan
INSERT INTO bs4.payment_status_history
    (history_id, payment_id, old_status,
     new_status, event_key, event_type)
OVERRIDING SYSTEM VALUE
VALUES
    (1, 1, 'COLLECTED', 'SETTLED',
     'SEED-COD-SETTLED-001', 'STATUS_CHANGE'),

    (2, 2, 'PENDING', 'SUCCESS',
     'SEED-ONLINE-SUCCESS-002', 'STATUS_CHANGE'),

    (3, 3, 'PENDING', 'FAILED',
     'SEED-ONLINE-FAILED-003', 'STATUS_CHANGE'),

    (4, 4, 'PENDING', 'SUCCESS',
     'SEED-ONLINE-SUCCESS-004', 'STATUS_CHANGE');

-- 6. Van don cho don COD so 1
INSERT INTO bs4.shipments
    (shipment_id, order_id, partner_id,
     tracking_code, shipping_status,
     handed_over_at, delivered_at)
OVERRIDING SYSTEM VALUE
VALUES
    (1, 1, 1, 'SEED-TRACKING-001',
     'DELIVERED', NOW(), NOW());

-- 7. Doi soat COD
INSERT INTO bs4.cod_settlements
    (settlement_id, shipment_id, payment_id,
     collected_amount, remitted_amount,
     settlement_status, remitted_at,
     carrier_reference)
OVERRIDING SYSTEM VALUE
VALUES
    (1, 1, 1, 225000, 225000,
     'SETTLED', NOW(), 'SEED-REMIT-001');

-- 8. Hoan tien ONLINE
INSERT INTO bs4.refunds
    (refund_id, payment_id, refund_amount,
     refund_status, reason,
     gateway_refund_code, completed_at)
OVERRIDING SYSTEM VALUE
VALUES
    (1, 2, 370000, 'SUCCESS',
     'Hoan tien demo cho khach hang',
     'SEED-REFUND-001', NOW());

-- 9. Dong bo sequence sau khi chen ID thu cong

SELECT setval(
    pg_get_serial_sequence('bs4.customers', 'customer_id'),
    (SELECT MAX(customer_id) FROM bs4.customers)
);

SELECT setval(
    pg_get_serial_sequence('bs4.shipping_partners', 'partner_id'),
    (SELECT MAX(partner_id) FROM bs4.shipping_partners)
);

SELECT setval(
    pg_get_serial_sequence('bs4.orders', 'order_id'),
    (SELECT MAX(order_id) FROM bs4.orders)
);

SELECT setval(
    pg_get_serial_sequence('bs4.payments', 'payment_id'),
    (SELECT MAX(payment_id) FROM bs4.payments)
);

SELECT setval(
    pg_get_serial_sequence(
        'bs4.payment_status_history', 'history_id'
    ),
    (SELECT MAX(history_id)
     FROM bs4.payment_status_history)
);

SELECT setval(
    pg_get_serial_sequence('bs4.shipments', 'shipment_id'),
    (SELECT MAX(shipment_id) FROM bs4.shipments)
);

SELECT setval(
    pg_get_serial_sequence(
        'bs4.cod_settlements', 'settlement_id'
    ),
    (SELECT MAX(settlement_id) FROM bs4.cod_settlements)
);

SELECT setval(
    pg_get_serial_sequence('bs4.refunds', 'refund_id'),
    (SELECT MAX(refund_id) FROM bs4.refunds)
);

COMMIT;
