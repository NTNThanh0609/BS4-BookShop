# BS4 Book Shop – Giao diện quản lý demo v1.1 (đề xuất)

**Môn:** Công nghệ phần mềm · GroupID 14 · Project Code BS4

## Nội dung nâng cấp

- **Tổng quan:** 4 thẻ KPI, tổng giá trị giao dịch đã được ghi nhận hoàn tất (ONLINE SUCCESS và COD SETTLED), COD đã thu chưa đối soát và danh sách giao dịch gần đây.
- **Đơn hàng & thanh toán:** danh sách tìm kiếm/lọc trạng thái; chọn COD hoặc ONLINE mô phỏng, xem tổng tiền; hủy đơn NEW bằng API sẵn có (xác nhận trước khi hủy).
- **Giao vận & COD:** tạo vận đơn cho đơn COD hợp lệ, bàn giao READY → HANDED_OVER, ghi nhận giao hàng và thu COD, đối soát COLLECTED → SETTLED bằng API Backend cũ.
- **Lịch sử giao dịch:** lọc COD/ONLINE, tra cứu và xem các sự kiện thay đổi trạng thái; xuất CSV.
- **Hoàn tiền:** tạo yêu cầu hoàn tiền ONLINE SUCCESS đủ điều kiện và mô phỏng kết quả SUCCESS/FAILED (chỉ localhost, không chuyển tiền thật).
- **Báo cáo:** thống kê số lượng và xuất CSV đơn hàng, giao dịch và vận đơn/đối soát COD.
- **Giao diện:** bố cục sidebar tối giản, thẻ số liệu, màu xanh rêu/trắng, responsive cho màn hình nhỏ.

## Kỹ thuật

- Thêm `backend/src/routes/workspace.js` cung cấp `GET /api/workspace` chỉ cho môi trường localhost và không phải production. API trả dữ liệu phục vụ dashboard, lịch sử giao dịch, đối soát và hoàn tiền; dùng các bảng hiện có.
- Sửa `backend/src/server.js` để đăng ký router mới bằng hai dòng (import và app.use).
- Thay `frontend/src/App.jsx` và `frontend/src/index.css`; giữ các API COD/ONLINE đã được kiểm thử.
- Không thay đổi các bảng PostgreSQL, không yêu cầu migration và không sử dụng cổng thanh toán thật.

## Giới hạn cần nói rõ khi báo cáo

- Đây là bản nâng cấp **demo đề xuất**, tách riêng khỏi bản v1.0 đã nộp/kiểm thử. Không thể coi giao diện mới là bản đã kiểm chứng cho tới khi chạy lại test và demo các trường hợp trên máy nhóm.
- API quản trị của dự án chưa có đăng nhập và phân quyền đầy đủ: chỉ chạy local; trước khi triển khai công khai cần xây dựng hệ thống xác thực, phân quyền và bảo vệ API.
- Thống kê đọc tối đa 500 bản ghi gần nhất mỗi nhóm; chỉ phù hợp dữ liệu demo. Đây không phải hệ thống báo cáo kế toán hoặc đối soát ngân hàng thật.
- Tất cả thao tác ghi (tạo payment, tạo vận đơn, đối soát, hoàn tiền, hủy đơn) thay đổi cơ sở dữ liệu demo. Nên sử dụng database thử nghiệm và sao lưu trước khi chạy.
- Dữ liệu mới thêm từ API workspace và các màn hình mới chưa nằm trong bộ 24 test gốc; cần kiểm thử thủ công và bổ sung automated tests nếu sử dụng chính thức.

## Khởi động

1. Chạy PostgreSQL và Backend (cổng 5000).
2. Kiểm tra `http://127.0.0.1:5000/api/health`, `/api/db-check` và `/api/workspace`.
3. Chạy Frontend từ `frontend/` bằng `npm.cmd run dev`; truy cập `http://localhost:5173`.
4. Chạy test tại `backend/` bằng `npm.cmd test`, và build tại `frontend/` bằng `npm.cmd run build`.

**Chú ý:** Frontend đang gọi API tại `http://127.0.0.1:5000/api` và Backend CORS mặc định chỉ cho `http://localhost:5173`. Nếu Vite chạy sang cổng khác, giải phóng cổng 5173 hoặc đồng bộ lại cấu hình CORS.
