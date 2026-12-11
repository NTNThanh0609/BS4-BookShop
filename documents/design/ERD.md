
# SƠ ĐỒ CƠ SỞ DỮ LIỆU QUAN HỆ (ERD)
## Mô-đun Thanh toán Book Shop – BS4

Sơ đồ mô tả 8 bảng trong PostgreSQL, các khóa chính (PK), khóa ngoại (FK) và mối quan hệ giữa các bảng.

```mermaid
erDiagram
    CUSTOMERS ||--o{ ORDERS : "dat don"
    ORDERS ||--o{ PAYMENTS : "thanh toan"
    ORDERS ||--o| SHIPMENTS : "tao van don"
    PAYMENTS ||--o{ PAYMENT_STATUS_HISTORY : "lich su"
    PAYMENTS ||--o| REFUNDS : "hoan tien"
    SHIPPING_PARTNERS ||--o{ SHIPMENTS : "van chuyen"
    SHIPMENTS ||--o| COD_SETTLEMENTS : "thu ho COD"
    PAYMENTS ||--o| COD_SETTLEMENTS : "doi soat"

    CUSTOMERS {
        bigint customer_id PK
        varchar full_name
        varchar email UK
        timestamptz created_at
    }

    ORDERS {
        bigint order_id PK
        bigint customer_id FK
        numeric subtotal
        numeric shipping_fee
        numeric total_amount
        varchar order_status
        timestamptz created_at
    }

    PAYMENTS {
        bigint payment_id PK
        bigint order_id FK
        varchar payment_method
        varchar payment_status
        numeric amount
        varchar request_code UK
        varchar gateway_transaction_code
        timestamptz paid_at
        timestamptz created_at
        timestamptz updated_at
    }

    PAYMENT_STATUS_HISTORY {
        bigint history_id PK
        bigint payment_id FK
        varchar old_status
        varchar new_status
        varchar event_key
        varchar event_type
        jsonb event_payload
        timestamptz created_at
    }

    SHIPPING_PARTNERS {
        bigint partner_id PK
        varchar partner_name UK
        varchar contact_phone
        boolean is_active
        timestamptz created_at
    }

    SHIPMENTS {
        bigint shipment_id PK
        bigint order_id FK
        bigint partner_id FK
        varchar tracking_code UK
        varchar shipping_status
        timestamptz handed_over_at
        timestamptz delivered_at
        timestamptz returned_at
    }

    COD_SETTLEMENTS {
        bigint settlement_id PK
        bigint shipment_id FK
        bigint payment_id FK
        numeric collected_amount
        numeric remitted_amount
        varchar settlement_status
        timestamptz collected_at
        timestamptz remitted_at
    }

    REFUNDS {
        bigint refund_id PK
        bigint payment_id FK
        numeric refund_amount
        varchar refund_status
        text reason
        varchar gateway_refund_code
        timestamptz completed_at
    }
```

## Giải thích

- **PK:** Khóa chính, định danh duy nhất mỗi bản ghi.
- **FK:** Khóa ngoại, liên kết giữa các bảng.
- **UK:** Ràng buộc duy nhất.
- **1–N:** Một bản ghi liên kết với nhiều bản ghi.
- **1–0..1:** Một bản ghi có thể không có hoặc có tối đa một bản ghi liên quan.
