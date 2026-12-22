# RELEASE NOTES
## BS4 – BOOK SHOP PAYMENT MODULE

**GroupID:** 14  
**Project Code:** BS4  
**Product Name:** Module Thanh toán
**Phiên bản:** 1.2.0 – Local Demo
**Ngày phát hành tài liệu:** 21/12/2026
**Trạng thái:** Bản trình diễn phục vụ đồ án Công nghệ phần mềm

---

## 1. Tổng quan phiên bản

Phiên bản 1.2.0 của BS4 Book Shop tập trung xây dựng mô-đun quản lý thanh toán đơn hàng cho hệ thống bán sách.

Mô-đun hỗ trợ hai luồng nghiệp vụ trọng tâm: khách hàng thanh toán COD hoặc ONLINE và phối hợp với đơn vị vận chuyển để bàn giao, thu hộ và đối soát COD.

Sản phẩm bao gồm Backend Node.js/Express, Frontend React/Vite, cơ sở dữ liệu PostgreSQL và bộ kiểm thử tự động.

## 2. Chức năng đã triển khai

| Mã | Chức năng | Tình trạng |
|---|---|---|
| F01 | Tạo thanh toán COD | Đã kiểm thử |
| F02 | Thanh toán ONLINE mô phỏng | Đã kiểm thử |
| F03 | Ghi nhận trạng thái, lịch sử thanh toán | Đã triển khai |
| F04 | Kiểm tra và hạn chế giao dịch trùng | Đã kiểm thử |
| F05 | Tạo và bàn giao vận đơn | Đã kiểm thử |
| F06 | Giao hàng và thu hộ COD | Đã kiểm thử |
| F07 | Đối soát COD với bên vận chuyển | Đã kiểm thử |
| F08 | Hoàn tiền ONLINE mô phỏng | Đã kiểm thử |
| F09 | Hủy đơn chưa phát sinh thanh toán | Đã kiểm thử |
| F10 | Từ chối thanh toán đơn đã hủy | Đã kiểm thử |
| F11 | Dashboard tổng quan và thống kê tài chính demo | Đã triển khai; cần chạy lại kiểm thử v1.2 |
| F12 | Giao diện tạo đơn demo `NEW` | Đã demo thủ công với đơn #9; thêm 5 Unit Test |
| F13 | Giao diện giao vận/thu COD/đối soát | Đã demo thủ công với vận đơn #3 |
| F14 | Lịch sử giao dịch, lọc và xuất CSV | Đã triển khai giao diện; cần đối chiếu CSV |
| F15 | Hoàn tiền và báo cáo trên giao diện | Đã triển khai; cần kiểm thử tích hợp bổ sung |
| F16 | Logo BS4 và favicon | Đã kiểm tra hiển thị trên trình duyệt |

## 3. Công nghệ sử dụng

- Frontend: React và Vite.
- Backend: Node.js và Express.
- Cơ sở dữ liệu: PostgreSQL.
- Kiểm thử: Node.js Test Runner (`node:test`).
- Quản lý mã nguồn: Git và GitHub.

## 4. Hướng dẫn cài đặt

### 4.1. Chuẩn bị môi trường

Máy tính cần cài Node.js, npm, PostgreSQL và Git.

### 4.2. Cài đặt cơ sở dữ liệu

Tạo database có tên `bs4_bookshop`.

Thực thi hai file theo thứ tự:

1. `database/schema.sql` – Khởi tạo schema và các bảng.
2. `database/seed.sql` – Tạo dữ liệu mẫu giả lập.

Chỉ chạy `seed.sql` trên database vừa tạo hoặc database thử nghiệm trống.

### 4.3. Cấu hình Backend

Trong thư mục `backend`, tạo file `.env` chứa thông số kết nối PostgreSQL của máy đang sử dụng.

Các biến cấu hình cần thiết:

- `PGHOST`
- `PGPORT`
- `PGUSER`
- `PGPASSWORD`
- `PGDATABASE`
- `PORT` (không bắt buộc, mặc định 5000)

Không đưa file `.env` chứa mật khẩu lên GitHub.

### 4.4. Khởi động Backend

Mở terminal trong thư mục `backend`, chạy:

`npm ci`

`npm start`

Địa chỉ Backend mặc định: `http://localhost:5000`.

Kiểm tra tại: `http://localhost:5000/api/health`.

### 4.5. Khởi động Frontend

Mở terminal thứ hai trong thư mục `frontend`, chạy:

`npm ci`

`npm run dev`

Truy cập địa chỉ do Vite hiển thị, thông thường là `http://localhost:5173`.

### 4.6. Chạy kiểm thử

Giữ Backend và PostgreSQL đang hoạt động.

Trong thư mục `backend`, chạy:

`npm test`

Các bài Integration Test hiện sử dụng dữ liệu mẫu có mã đơn xác định. Cần khôi phục dữ liệu mẫu phù hợp trước khi chạy trên máy khác.

## 5. Kết quả kiểm thử

Kết quả kiểm thử **đã ghi nhận ngày 18/12/2026 cho phiên bản trước**:

| Loại kiểm thử | Tổng số | PASS | FAIL |
|---|---:|---:|---:|
| Unit Test | 10 | 10 | 0 |
| Integration Test | 14 | 14 | 0 |
| **Tổng cộng** | **24** | **24** | **0** |

Bằng chứng kiểm thử được lưu trong `documents/test-results/unit-integration-test.txt`.

Kết quả này phản ánh các trường hợp đã thực hiện, không đồng nghĩa hệ thống đã được kiểm chứng đầy đủ về tải, bảo mật hoặc mọi tình huống xử lý đồng thời.

## 6. Giới hạn phiên bản

- Thanh toán ONLINE chỉ mô phỏng kết quả.
- Hoàn tiền chỉ mô phỏng và không chuyển tiền thật.
- Chưa tích hợp ngân hàng hoặc cổng thanh toán bên ngoài.
- Chưa có cơ chế đăng nhập và phân quyền đầy đủ theo vai trò.
- Chưa xử lý toàn diện tất cả tình huống giao hàng thất bại hoặc hoàn trả hàng.
- Bộ Integration Test phụ thuộc vào Backend đang hoạt động và dữ liệu mẫu PostgreSQL.
- Chưa thực hiện kiểm thử tải và đánh giá an toàn bảo mật toàn diện.


## 7. Phân công và đóng góp thành viên

| STT | Họ và tên | Công việc thực hiện | Tỷ lệ đóng góp |
|---|---|---|---|
| 1 | Nguyễn Tuấn Nhật Thanh | [Unit Test & Integration Test, Source Code, Requirement & Design] | 60% |
| 2 | Nguyễn Thị Mỹ Lan | [Requirement & Design, Release Notes] | 40% |
| | **Tổng cộng** | | **100%** |




## 8. Tài liệu bàn giao

- `README.md` – Giới thiệu và hướng dẫn dự án.
- `documents/design/Requirement_Design.md` – Phân tích yêu cầu và thiết kế.
- `documents/design/ERD.md` – Sơ đồ cơ sở dữ liệu.
- `documents/design/Activity_Diagrams.md` – Sơ đồ hoạt động.
- `database/schema.sql` – Cấu trúc PostgreSQL.
- `database/seed.sql` – Dữ liệu mẫu.
- `backend/tests/` – Unit Test và Integration Test.
- `documents/test-results/` – Minh chứng kiểm thử.

## 9. Repository

https://github.com/NTNThanh0609/BS4-BookShop

## 10. Kết luận phiên bản

Phiên bản 1.2.0 tiếp tục triển khai các chức năng nghiệp vụ cơ bản của mô-đun Thanh toán Book Shop, bao gồm COD, ONLINE mô phỏng, giao hàng, đối soát, hoàn tiền và hủy đơn.

Bộ mã nguồn, dữ liệu mẫu và tài liệu được chuẩn bị nhằm phục vụ kiểm thử, trình diễn và đánh giá đồ án cuối kỳ. Việc triển khai thành hệ thống thanh toán thực tế đòi hỏi bổ sung những thành phần bảo mật và kết nối dịch vụ bên ngoài.
## 11. Ghi chú phiên bản v1.2

**Giao diện:** Sáu module Tổng quan, Đơn hàng & thanh toán, Giao vận & COD, Lịch sử giao dịch, Hoàn tiền, Báo cáo. Logo `frontend/public/bs4-logo.svg` và favicon `frontend/public/favicon.svg`; tiêu đề tab trình duyệt được đổi thành BS4 BookShop.

**Endpoint mới:** `GET /api/workspace` trả về các giao dịch, vận đơn, hoàn tiền, đối tác và lịch sử để phục vụ Dashboard/báo cáo; `GET /api/demo/customers` và `POST /api/demo/orders` hỗ trợ tạo đơn `NEW` trên localhost. Các API demo chỉ cho phép localhost và không hoạt động khi `NODE_ENV=production`; đây không phải cơ chế xác thực/phân quyền cho triển khai thật.

**Kịch bản COD đã quan sát trên giao diện:** Tạo đơn #9 (150.000 VND tiền hàng + 20.000 VND phí giao = 170.000 VND), xác nhận COD `PENDING`, tạo vận đơn #3 mã `BS4-ORDER9-001`, bàn giao, giao/thu COD 170.000 VND và đối soát đủ 170.000 VND. Đây là giao dịch mô phỏng, không phát sinh chuyển tiền thật. ONLINE và hoàn tiền tiếp tục được mô phỏng.

**Kiểm thử:** Kết quả 24/24 PASS (10 Unit + 14 Integration) là mốc đã ghi nhận trước v1.2. Phiên bản mới bổ sung 5 Unit Test `DEMO01`–`DEMO05` tại `backend/tests/unit/demoOrderRules.test.js`. Cần chạy lại `npm.cmd test` và `npm.cmd run build`, lưu đầu ra thực tế vào `documents/test-results/` trước khi công bố số liệu kiểm thử mới. Integration Test cần Backend, PostgreSQL và dữ liệu mẫu phù hợp.

**Lệnh nhanh trên Windows PowerShell** (thư mục gốc dự án trên máy nhóm: `D:\CNPM\BS4-BookShop`):

```powershell
# Terminal 1 - Backend (chi khoi dong neu chua co server chay o cong 5000)
cd 'D:\CNPM\BS4-BookShop\backend'
npm.cmd ci
npm.cmd start

# Terminal 2 - Frontend
cd 'D:\CNPM\BS4-BookShop\frontend'
npm.cmd ci
npm.cmd run dev

# Terminal 3 - Kiem tra API
Invoke-RestMethod http://127.0.0.1:5000/api/health
Invoke-RestMethod http://127.0.0.1:5000/api/db-check
Invoke-RestMethod http://127.0.0.1:5000/api/orders
Invoke-RestMethod http://127.0.0.1:5000/api/workspace

# Chay test (Backend & PostgreSQL phai dang hoat dong)
cd 'D:\CNPM\BS4-BookShop\backend'
npm.cmd test

# Build Frontend
cd 'D:\CNPM\BS4-BookShop\frontend'
npm.cmd run build
```

Nếu chuyển sang máy mới, đọc mục 4 và `README.md`, tạo database mới rồi chạy `database/schema.sql`, `database/seed.sql` và cấu hình `backend/.env`. **Không chạy lại hai file SQL trên database demo đã có dữ liệu; không commit `.env`.**

**Tài liệu bàn giao:** Báo cáo Word `documents/report/Bao_cao_BS4_BookShop_HoanChinh_2026.docx` và bốn nhóm sản phẩm: Requirement & Design, Source Code, Unit/Integration Test, Release Notes. Phân công và tỷ lệ đóng góp 60%/40% giữ nguyên tại mục 7.
## 11. Kết quả kiểm thử xác nhận phiên bản 1.2.0

Ngày kiểm thử: 21/12/2026.

| Loại kiểm thử | Tổng số | PASS | FAIL |
|---|---:|---:|---:|
| Unit Test nghiệp vụ | 10 | 10 | 0 |
| Unit Test tạo đơn demo | 5 | 5 | 0 |
| Integration Test | 14 | 14 | 0 |
| **Tổng cộng** | **29** | **29** | **0** |

Thời gian thực thi: 406.6985 ms.

Môi trường kiểm thử: Backend Node.js/Express, PostgreSQL và Node.js Test Runner.

Minh chứng: documents/test-results/unit-integration-test.txt.

Kết quả 29/29 PASS xác nhận toàn bộ các trường hợp hiện có đạt kỳ vọng. Điều này không đồng nghĩa độ bao phủ mã nguồn đạt 100%.
