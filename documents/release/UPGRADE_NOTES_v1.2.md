# BS4 v1.2 – Giao diện, thương hiệu và dữ liệu thử nghiệm

## Thay đổi
- Logo sidebar BS4 dưới dạng `frontend/public/bs4-logo.svg`, favicon đồng bộ `frontend/public/favicon.svg`.
- Đổi tiêu đề tab trình duyệt thành “BS4 BookShop | Quản lý thanh toán”.
- Thêm biểu mẫu tạo đơn hàng demo trên trang Đơn hàng & thanh toán.
- Thêm API localhost `GET /api/demo/customers` và `POST /api/demo/orders`; không hoạt động trong môi trường production.
- Thêm tài chính mô phỏng: tổng thanh toán hoàn tất, hoàn tiền SUCCESS, giá trị ròng.
- Lọc lịch sử theo trạng thái và hiển thị mã requestCode trong chi tiết.
- Thêm hộp xác nhận trước khi tạo yêu cầu hoàn tiền.
- Bổ sung 5 unit test mới cho điều kiện tạo đơn demo.

## Lưu ý
- Bản cũ ghi 24/24 bài kiểm thử. Sau khi bổ sung 5 bài test mới, số lượng dự kiến tối thiểu là 29 bài; kết quả thực tế phải được đo lại bằng `npm.cmd test`.
- Định nghĩa giá trị ròng ở bản demo: tổng payment ONLINE/SUCCESS + COD/SETTLED − tổng refund/SUCCESS.
- Không có chuyển tiền thật, không có cổng ngân hàng.
- Không chạy lại schema.sql hoặc seed.sql lên database đang sử dụng.
- Chỉ thao tác dữ liệu demo. Trước khi thử POST, nên sao lưu database.
- Bảo lưu branch gốc; không tự push GitHub.
