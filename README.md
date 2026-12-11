# BS4 – BOOK SHOP PAYMENT MODULE

**Đồ án Công nghệ phần mềm – GroupID 14 – Project BS4**

## 1. Giới thiệu

Dự án xây dựng mô-đun thanh toán cho hệ thống bán sách Book Shop, tập trung vào hai luồng nghiệp vụ chính: khách hàng thanh toán đơn hàng và phối hợp giao hàng, thu hộ với đơn vị vận chuyển.

Đây là mô-đun chức năng phục vụ học tập và trình diễn, không phải hệ thống thương mại điện tử hoàn chỉnh.

## 2. Chức năng đã xây dựng

- Thanh toán khi nhận hàng (COD).
- Tạo và xử lý thanh toán ONLINE mô phỏng.
- Quản lý vận đơn và bàn giao cho đối tác vận chuyển.
- Ghi nhận thu hộ COD và đối soát tiền.
- Tạo và xử lý yêu cầu hoàn tiền ONLINE mô phỏng.
- Hủy đơn hàng chưa phát sinh thanh toán.
- Kiểm tra trạng thái giao dịch, chống xử lý trùng.
- Kiểm thử tự động các quy tắc nghiệp vụ và API.

## 3. Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Frontend demo | React, Vite |
| Backend | Node.js, Express |
| Cơ sở dữ liệu | PostgreSQL |
| Kiểm thử | Node.js Test Runner (`node:test`) |
| Quản lý mã nguồn | Git, GitHub |

## 4. Cấu trúc dự án

- `backend/src/routes/`: Các API nghiệp vụ.
- `backend/src/services/`: Quy tắc nghiệp vụ.
- `backend/tests/`: Unit Test và Integration Test.
- `frontend/`: Giao diện trình diễn.
- `documents/test-results/`: Minh chứng kiểm thử.
- `README.md`: Hướng dẫn dự án.

## 5. Hướng dẫn chạy

Yêu cầu có Node.js, npm và PostgreSQL.

**Cơ sở dữ liệu:** Tạo database `bs4_bookshop` và schema `bs4` trong PostgreSQL. Cần khởi tạo đầy đủ các bảng và dữ liệu mẫu trước khi chạy kiểm thử tích hợp. Bộ SQL scripts cài đặt sẽ được bổ sung vào hồ sơ thiết kế.

**Backend:** Cài dependencies bằng `npm ci` trong thư mục `backend`, cấu hình file `.env` riêng trên máy, sau đó chạy `npm start`. Backend mặc định sử dụng `http://localhost:5000`.

**Frontend:** Chạy `npm ci` và `npm run dev` trong thư mục `frontend`. Frontend mặc định truy cập qua `http://localhost:5173` khi cổng này khả dụng.

**Kiểm thử:** Khi Backend và PostgreSQL đang hoạt động cùng dữ liệu mẫu phù hợp, chạy `npm test` trong thư mục `backend`.

## 6. Kết quả kiểm thử

Kết quả ghi nhận ngày 11/12/2026:

| Loại kiểm thử | Đạt | Thất bại |
|---|---:|---:|
| Unit Test | 10 | 0 |
| Integration Test | 14 | 0 |
| **Tổng** | **24** | **0** |

Kết quả chi tiết được lưu tại `documents/test-results/unit-integration-test.txt`.

Các Integration Test hiện phụ thuộc vào dữ liệu mẫu trong PostgreSQL và Backend đang chạy, chưa phải bộ kiểm thử độc lập hoàn toàn trên cơ sở dữ liệu mới.

## 7. Phạm vi và giới hạn

ONLINE và hoàn tiền là chức năng mô phỏng, không kết nối cổng thanh toán thực tế và không thực hiện chuyển tiền thật.

API demo chưa được thiết kế để triển khai công khai trong môi trường production. Cần bổ sung xác thực, phân quyền, bảo mật và kiểm thử tải trước khi sử dụng thực tế.

## 8. Repository

https://github.com/NTNThanh0609/BS4-BookShop