# BS4 – BOOK SHOP PAYMENT MODULE

**Đồ án Công nghệ phần mềm – GroupID 14 – Project BS4**

**Phiên bản:** 1.2.0 Local Demo

## 1. Giới thiệu

BS4 Book Shop là mô-đun thanh toán cho hệ thống bán sách, phục vụ hai luồng nghiệp vụ chính: khách hàng thanh toán đơn hàng và phối hợp với đơn vị vận chuyển để giao hàng, thu hộ COD và đối soát.

Dự án phục vụ mục đích học tập, kiểm thử và trình diễn. Đây không phải website thương mại điện tử hoàn chỉnh và không thực hiện thanh toán tiền thật.

## 2. Chức năng

- Thanh toán COD.
- Thanh toán ONLINE mô phỏng.
- Kiểm tra trạng thái và chống xử lý giao dịch trùng.
- Ghi nhận lịch sử trạng thái thanh toán.
- Tạo và bàn giao vận đơn.
- Ghi nhận giao hàng và thu hộ COD.
- Đối soát COD với đối tác vận chuyển.
- Hoàn tiền ONLINE mô phỏng.
- Hủy đơn hàng chưa phát sinh thanh toán.
- Kiểm thử tự động quy tắc nghiệp vụ và API.

## 3. Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express |
| Cơ sở dữ liệu | PostgreSQL |
| Kiểm thử | Node.js Test Runner |
| Quản lý mã nguồn | Git, GitHub |

## 4. Cấu trúc dự án

```text
BS4-BookShop/
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── db.js
│   │   └── server.js
│   └── tests/
├── frontend/
├── database/
│   ├── schema.sql
│   └── seed.sql
├── documents/
│   ├── design/
│   │   ├── ERD.md
│   │   ├── Activity_Diagrams.md
│   │   └── Requirement_Design.md
│   ├── release/
│   │   └── RELEASE_NOTES.md
│   └── test-results/
│       └── unit-integration-test.txt
└── README.md
```

## 5. Hướng dẫn cài đặt

### 5.1. Yêu cầu môi trường

Máy tính cần có Node.js, npm, PostgreSQL và Git. Đảm bảo phiên bản Node.js tương thích với Vite của dự án.

### 5.2. Tải dự án

```powershell
git clone https://github.com/NTNThanh0609/BS4-BookShop.git
cd BS4-BookShop
```

### 5.3. Khởi tạo cơ sở dữ liệu

Tạo database mới có tên `bs4_bookshop` trong PostgreSQL bằng pgAdmin hoặc dòng lệnh.

Sau đó thực thi lần lượt:

```powershell
psql -X -v ON_ERROR_STOP=1 -h localhost -p 5432 -U postgres -d bs4_bookshop -f database/schema.sql
```

```powershell
psql -X -v ON_ERROR_STOP=1 -h localhost -p 5432 -U postgres -d bs4_bookshop -f database/seed.sql
```

Hai lệnh trên cần chạy tại thư mục gốc dự án.

**Lưu ý:** Database cần trống trước khi khởi tạo. Không chạy lại `schema.sql` hoặc `seed.sql` trên database đã có dữ liệu. File `schema.sql` được xuất từ PostgreSQL 18, nên khuyến nghị dùng công cụ `psql` tương ứng.

### 5.4. Cấu hình Backend

Tạo file `backend/.env` với nội dung:

```env
PGHOST=127.0.0.1
PGPORT=5432
PGUSER=postgres
PGPASSWORD=MAT_KHAU_POSTGRESQL_CUA_BAN
PGDATABASE=bs4_bookshop
PORT=5000
```

Thay `MAT_KHAU_POSTGRESQL_CUA_BAN` bằng mật khẩu PostgreSQL trên máy.

Không commit file `.env` lên GitHub.

### 5.5. Khởi động Backend

Mở terminal tại thư mục gốc dự án:

```powershell
cd backend
npm ci
npm start
```

Backend mặc định chạy tại:

`http://localhost:5000`

Kiểm tra:

- `http://localhost:5000/api/health`
- `http://localhost:5000/api/db-check`
- `http://localhost:5000/api/orders`

### 5.6. Khởi động Frontend

Mở terminal thứ hai tại thư mục gốc dự án:

```powershell
cd frontend
npm ci
npm run dev
```

Truy cập địa chỉ do Vite hiển thị, thông thường là:

`http://localhost:5173`

Backend hiện cấu hình CORS cho địa chỉ Frontend này.

## 6. Kiểm thử

### 6.1. Điều kiện kiểm thử

Trước khi chạy Integration Test:

- PostgreSQL phải đang hoạt động.
- Backend phải đang chạy ở cổng 5000.
- Database phải có dữ liệu mẫu phù hợp.
- Integration Test hiện kiểm tra tên database `bs4_bookshop` và một số đơn hàng mẫu theo ID cố định.

### 6.2. Lệnh kiểm thử

Trong thư mục `backend`:

```powershell
npm test
```

### 6.3. Kết quả đã ghi nhận

| Nhóm | PASS | FAIL |
|---|---:|---:|
| Unit Test | 10 | 0 |
| Integration Test | 14 | 0 |
| **Tổng** | **24** | **0** |

Minh chứng: `documents/test-results/unit-integration-test.txt`.

Các Integration Test hiện tập trung vào khả năng kết nối API, xác thực dữ liệu đầu vào và xử lý một số tình huống từ chối nghiệp vụ; chưa bao phủ toàn bộ các luồng thành công hoặc kiểm thử tải.

## 7. Tài liệu đồ án

| Sản phẩm | Vị trí |
|---|---|
| Requirement & Design | `documents/design/Requirement_Design.md` |
| Sơ đồ ERD | `documents/design/ERD.md` |
| Sơ đồ hoạt động | `documents/design/Activity_Diagrams.md` |
| Cấu trúc CSDL | `database/schema.sql` |
| Dữ liệu mẫu | `database/seed.sql` |
| Source Code | `backend/`, `frontend/` |
| Unit Test & Integration Test | `backend/tests/` |
| Release Notes | `documents/release/RELEASE_NOTES.md` |

## 8. Thành viên nhóm

| Họ và tên | Tỷ lệ đóng góp |
|---|---:|
| Nguyễn Tuấn Nhật Thanh | 60% |
| Nguyễn Thị Mỹ Lan | 40% |
| **Tổng cộng** | **100%** |

Chi tiết đóng góp được ghi trong Release Notes.

## 9. Giới hạn hệ thống

Thanh toán ONLINE và hoàn tiền được mô phỏng, không kết nối ngân hàng hoặc cổng thanh toán thực tế.

Phiên bản hiện tại chưa có xác thực, phân quyền đầy đủ và chưa được đánh giá bảo mật hoặc hiệu năng để triển khai công khai.

## 10. Repository

https://github.com/NTNThanh0609/BS4-BookShop
## 11. Chức năng hiện tại và tài liệu phiên bản 1.2

Giao diện hiện tại có sáu module: Tổng quan; Đơn hàng & thanh toán; Giao vận & COD; Lịch sử giao dịch; Hoàn tiền; Báo cáo. Logo BS4 và favicon đồng bộ. Chức năng tạo đơn demo `NEW` hỗ trợ thử COD/ONLINE trực tiếp trên localhost; giao vận và đối soát được thao tác qua các API nghiệp vụ cũ. Không dùng voucher/tích điểm và không thực hiện thanh toán tiền thật.

Các API mới chỉ phục vụ localhost/demo: `GET /api/workspace`, `GET /api/demo/customers`, `POST /api/demo/orders`. Mục báo cáo hiển thị tổng giao dịch hoàn tất, khoản hoàn tiền thành công và giá trị ròng từ dữ liệu demo; hỗ trợ xuất CSV.

**Lưu ý:** Bảng kiểm thử 24/24 PASS ở mục 6 là kết quả lịch sử ngày 18/12/2026; v1.2 thêm 5 Unit Test DEMO01–DEMO05. Cần chạy lại bộ test và đối chiếu đầu ra thực tế trước khi công bố tổng PASS mới.

**Báo cáo Word:** `documents/report/Bao_cao_BS4_BookShop_HoanChinh_2026.docx`.

**Release Notes mới nhất:** `documents/release/RELEASE_NOTES.md`.