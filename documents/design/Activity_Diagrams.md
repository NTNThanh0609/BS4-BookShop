
# SƠ ĐỒ HOẠT ĐỘNG – BS4 BOOK SHOP

## 1. Quy trình thanh toán COD

```mermaid
flowchart TD
    A([Khach hang chon COD])
    B[Gui yeu cau thanh toan]
    C{Don hang va yeu cau hop le?}
    D[Tu choi va tra thong bao loi]
    E{Da co giao dich hieu luc?}
    F[Tao giao dich COD PENDING]
    G[Luu lich su thanh toan]
    H[Cap nhat don CONFIRMED]
    I([Hoan tat tao thanh toan COD])

    A --> B --> C
    C -->|Khong| D
    C -->|Co| E
    E -->|Co| D
    E -->|Khong| F
    F --> G --> H --> I
```

## 2. Quy trình thanh toán ONLINE

```mermaid
flowchart TD
    A([Khach hang chon ONLINE])
    B[Gui yeu cau thanh toan]
    C{Don hang NEW va hop le?}
    D[Tu choi yeu cau]
    E[Tao giao dich ONLINE PENDING]
    F[Mo phong ket qua thanh toan]
    G{Ket qua giao dich?}
    H[Cap nhat payment SUCCESS]
    I[Cap nhat don CONFIRMED]
    J[Cap nhat payment FAILED]
    K[Don van NEW]
    L{Khach muon thu lai?}
    M([Hoan tat])
    N([Dung thanh toan])

    A --> B --> C
    C -->|Khong| D
    C -->|Co| E
    E --> F --> G
    G -->|SUCCESS| H --> I --> M
    G -->|FAILED| J --> K --> L
    L -->|Co| B
    L -->|Khong| N
```

## 3. Quy trình giao hàng và đối soát COD

```mermaid
flowchart TD
    A([Don COD da CONFIRMED])
    B[Chon doi tac van chuyen]
    C{Doi tac va don hop le?}
    D[Tu choi tao van don]
    E[Tao van don READY]
    F[Ban giao van don]
    G[Cap nhat HANDED_OVER]
    H[Giao hang va thu tien COD]
    I{Giao hang va thu tien thanh cong?}
    J[Cap nhat van don DELIVERED]
    K[Cap nhat thanh toan COLLECTED]
    L[Tao ban ghi thu ho COD]
    M[Thuc hien doi soat]
    N{So tien doi soat khop?}
    O[Tu choi doi soat]
    P[Cap nhat thanh toan SETTLED]
    Q[Cap nhat doi soat SETTLED]
    R([Hoan tat])
    S([Can xu ly giao hang theo quy trinh khac])

    A --> B --> C
    C -->|Khong| D
    C -->|Co| E
    E --> F --> G --> H --> I
    I -->|Khong| S
    I -->|Co| J --> K --> L --> M --> N
    N -->|Khong| O
    N -->|Co| P --> Q --> R
```

## Ghi chú

- Sơ đồ mô tả nghiệp vụ của phiên bản demo.
- ONLINE và hoàn tiền không xử lý tiền thật.
- Nhánh giao hàng không thành công được thể hiện ở mức tổng quan; phiên bản demo chưa triển khai đầy đủ mọi quy trình giao hàng thất bại và hoàn trả.
- Các thao tác cập nhật nhiều bảng được xử lý bằng transaction PostgreSQL.
