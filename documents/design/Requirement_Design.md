# REQUIREMENT & DESIGN
## MÔ-ĐUN THANH TOÁN BOOK SHOP (BS4)

**GroupID:** 14  
**Project Code:** BS4  
**Tên sản phẩm:** Module Thanh toán  
**Loại sản phẩm:** Mô-đun phần mềm thương mại điện tử

---

## 1. Giới thiệu đề tài

Mô-đun Thanh toán Book Shop được xây dựng nhằm hỗ trợ quản lý quá trình thanh toán đơn hàng trong hệ thống bán sách, từ khi khách hàng lựa chọn phương thức thanh toán đến khi giao dịch được xác nhận, giao hàng, thu hộ và đối soát.

Hệ thống tập trung giải quyết hai luồng nghiệp vụ chính: **khách hàng thực hiện thanh toán** và **phối hợp với đơn vị vận chuyển để giao hàng, thu hộ COD**.

Sản phẩm được triển khai dưới dạng mô-đun độc lập có Backend, Frontend trình diễn và cơ sở dữ liệu PostgreSQL. Phần thanh toán ONLINE và hoàn tiền sử dụng cơ chế mô phỏng để phục vụ kiểm thử.

## 2. Mục tiêu và phạm vi

Mục tiêu là xây dựng mô-đun hỗ trợ thanh toán COD và ONLINE, kiểm soát trạng thái giao dịch, ngăn xử lý trùng, lưu lịch sử thanh toán, quản lý giao hàng và đối soát COD, xử lý hoàn tiền mô phỏng, đồng thời cho phép hủy đơn chưa phát sinh thanh toán.

Phạm vi không bao gồm quản lý kho sách, giỏ hàng hoàn chỉnh, khuyến mãi, voucher hoặc tích điểm. Hệ thống cũng chưa tích hợp trực tiếp với ngân hàng, cổng thanh toán thực tế hay dịch vụ vận chuyển bên ngoài.

## 3. Đối tượng sử dụng và User Story

| Mã | Đối tượng | User Story | Tiêu chí chấp nhận |
|---|---|---|---|
| US01 | Khách hàng | Tôi muốn thanh toán COD để trả tiền khi nhận sách. | Tạo giao dịch COD hợp lệ và ghi nhận trạng thái `PENDING`. |
| US02 | Khách hàng | Tôi muốn chọn thanh toán ONLINE để thanh toán trước khi nhận hàng. | Tạo giao dịch ONLINE và ghi nhận kết quả mô phỏng. |
| US03 | Nhân viên xử lý đơn | Tôi muốn kiểm tra tình trạng thanh toán để tránh xử lý sai đơn hàng. | Không tạo đồng thời hai giao dịch đang hiệu lực cho một đơn. |
| US04 | Nhân viên giao hàng | Tôi muốn nhận vận đơn và cập nhật bàn giao đơn hàng. | Vận đơn chuyển từ `READY` sang `HANDED_OVER` khi đủ điều kiện. |
| US05 | Bộ phận đối soát | Tôi muốn ghi nhận số tiền COD đã thu và tiền được chuyển lại. | Số tiền đối soát phải khớp với giao dịch COD. |
| US06 | Khách hàng | Tôi muốn được xử lý yêu cầu hoàn tiền khi giao dịch ONLINE đủ điều kiện. | Tạo yêu cầu hoàn tiền và ghi nhận trạng thái mô phỏng. |
| US07 | Khách hàng | Tôi muốn hủy đơn trước khi thanh toán. | Chỉ hủy đơn `NEW`, chưa có thanh toán hoặc vận đơn. |
| US08 | Người dùng demo | Tôi muốn tạo đơn mới mà không chạy lại dữ liệu mẫu. | Chọn khách đã có, nhập giá hàng/phí vận chuyển hợp lệ, tạo được đơn `NEW` trong PostgreSQL. |
| US09 | Người vận hành demo | Tôi muốn xử lý giao vận và đối soát trực tiếp trong trình duyệt. | Thao tác lần lượt qua `READY`, `HANDED_OVER`, `DELIVERED` và đối soát `SETTLED`. |
| US10 | Người kiểm thử/báo cáo | Tôi muốn xem lịch sử và báo cáo ở một nơi. | Xem danh sách, lọc, timeline trạng thái, tổng tiền thanh toán/hoàn tiền và xuất CSV. |

Các đối tượng trên mô tả vai trò nghiệp vụ. Phiên bản demo hiện chưa có hệ thống xác thực và phân quyền đầy đủ cho từng vai trò.

## 4. Yêu cầu chức năng

| Mã | Chức năng | Mô tả |
|---|---|---|
| FR01 | Thanh toán COD | Tạo giao dịch COD từ đơn hàng hợp lệ. |
| FR02 | Thanh toán ONLINE | Tạo và mô phỏng kết quả thanh toán ONLINE. |
| FR03 | Chống giao dịch trùng | Kiểm tra `requestCode`, trạng thái và ràng buộc CSDL. |
| FR04 | Lịch sử thanh toán | Lưu sự kiện tạo giao dịch và thay đổi trạng thái. |
| FR05 | Quản lý vận đơn | Tạo và bàn giao vận đơn cho đối tác. |
| FR06 | Thu hộ COD | Ghi nhận giao hàng thành công và tiền COD được thu. |
| FR07 | Đối soát COD | Xác nhận tiền thu hộ đã được đối soát đầy đủ. |
| FR08 | Hoàn tiền | Quản lý yêu cầu hoàn tiền ONLINE mô phỏng. |
| FR09 | Hủy đơn | Chuyển đơn đủ điều kiện từ `NEW` sang `CANCELLED`. |
| FR10 | Tạo đơn demo | Tạo đơn `NEW` với khách hàng hiện có, số tiền hàng và phí vận chuyển hợp lệ; chỉ cho phép trên localhost, không dùng production. |
| FR11 | Tổng quan điều hành | Hiển thị các chỉ số đơn hàng, thanh toán hoàn tất, thu hộ COD chưa đối soát và hoàn tiền từ dữ liệu demo. |
| FR12 | Giao diện giao vận và đối soát | Cho phép tạo vận đơn, bàn giao, giao hàng/thu COD, đối soát trên trang web bằng các API nghiệp vụ đã có. |
| FR13 | Lịch sử giao dịch và báo cáo | Tìm kiếm, lọc giao dịch, xem timeline và xuất CSV từ dữ liệu đang hiển thị. |
| FR14 | Quản lý hoàn tiền qua giao diện | Tạo/giải quyết yêu cầu hoàn tiền ONLINE mô phỏng; xác nhận trước khi gửi yêu cầu. |
| FR15 | Bộ nhận diện giao diện | Sử dụng logo BS4 và favicon đồng bộ trong giao diện quản lý. |

## 5. Thiết kế luồng nghiệp vụ

### 5.1. Luồng khách hàng thanh toán

Khách hàng lựa chọn một đơn hàng và phương thức thanh toán.

**Đối với COD:** Backend kiểm tra mã đơn, trạng thái đơn, mã yêu cầu và những giao dịch đang có hiệu lực. Khi hợp lệ, hệ thống tạo giao dịch `PENDING`, lưu lịch sử và xác nhận đơn hàng thành `CONFIRMED`. Tiền chỉ được ghi nhận là đã thu khi quá trình giao hàng COD hoàn tất.

**Đối với ONLINE:** Backend tạo giao dịch `PENDING`. API mô phỏng kết quả có thể chuyển thanh toán thành `SUCCESS` hoặc `FAILED`. Khi thành công, đơn hàng chuyển thành `CONFIRMED`. Khi thất bại, đơn hàng vẫn có thể tiếp nhận yêu cầu thanh toán mới nếu thỏa mãn các điều kiện nghiệp vụ.

### 5.2. Luồng giao hàng cho đơn vị vận chuyển

Sau khi đơn COD được xác nhận, hệ thống tạo vận đơn liên kết với đối tác vận chuyển đang hoạt động.

Vận đơn ban đầu có trạng thái `READY`. Khi bàn giao hợp lệ, trạng thái chuyển sang `HANDED_OVER`.

Khi giao hàng thành công và thu tiền COD, hệ thống ghi nhận vận đơn `DELIVERED`, giao dịch COD `COLLECTED` và tạo bản ghi thu hộ.

Sau khi đối soát đầy đủ, hệ thống chuyển giao dịch COD và bản ghi đối soát sang `SETTLED`.

### 5.3. Luồng hoàn tiền

Hệ thống chỉ cho phép tạo yêu cầu hoàn tiền cho giao dịch `ONLINE` có trạng thái `SUCCESS` và đáp ứng điều kiện chưa phát sinh vận đơn.

Yêu cầu hoàn tiền được tạo ở trạng thái `PENDING`, sau đó nhận kết quả mô phỏng `SUCCESS` hoặc `FAILED`.

Trạng thái thanh toán gốc và trạng thái hoàn tiền được lưu trong hai bảng riêng biệt để bảo toàn lịch sử giao dịch.

### 5.4. Luồng hủy đơn

Hệ thống tiếp nhận yêu cầu hủy, khóa đơn hàng trong transaction, kiểm tra trạng thái và sự tồn tại của thanh toán hoặc vận đơn.

Chỉ đơn `NEW`, chưa có thanh toán và chưa có vận đơn mới được chuyển sang `CANCELLED`.

Nếu đơn đã hủy, API trả về thông tin đã xử lý trước đó. Các đơn đã xác nhận hoặc đang có giao dịch liên quan không được hủy trực tiếp bằng API này.

## 6. Thiết kế API

| Phương thức | Endpoint | Chức năng |
|---|---|---|
| POST | `/api/orders/:orderId/payments` | Tạo thanh toán COD |
| POST | `/api/orders/:orderId/online-payments` | Tạo thanh toán ONLINE |
| POST | `/api/demo/online-payments/:paymentId/result` | Mô phỏng kết quả ONLINE |
| POST | `/api/shipments` | Tạo vận đơn |
| PATCH | `/api/shipments/:shipmentId/handover` | Bàn giao vận đơn |
| POST | `/api/shipments/:shipmentId/collect-cod` | Ghi nhận thu hộ COD |
| POST | `/api/cod-settlements/:shipmentId/settle` | Đối soát COD |
| POST | `/api/payments/:paymentId/refunds` | Tạo yêu cầu hoàn tiền |
| POST | `/api/demo/refunds/:refundId/result` | Mô phỏng kết quả hoàn tiền |
| PATCH | `/api/orders/:orderId/cancel` | Hủy đơn hàng |
| GET | `/api/workspace` | Tải dữ liệu dashboard, giao dịch, vận đơn, đối soát, hoàn tiền, lịch sử và đối tác; giới hạn localhost/demo; tối đa 500 bản ghi mỗi nhóm dữ liệu. |
| GET | `/api/demo/customers` | Liệt kê khách hàng để chọn khi tạo đơn demo (localhost). |
| POST | `/api/demo/orders` | Tạo đơn `NEW` với `customerId`, `subtotal`, `shippingFee` (localhost). |

Backend còn cung cấp API kiểm tra trạng thái hoạt động, kết nối PostgreSQL và danh sách đơn hàng phục vụ trình diễn.

## 7. Thiết kế cơ sở dữ liệu

Hệ thống sử dụng PostgreSQL, schema `bs4`, gồm tám bảng:

| Bảng | Vai trò |
|---|---|
| `customers` | Lưu khách hàng |
| `orders` | Lưu đơn hàng và trạng thái |
| `payments` | Lưu các giao dịch COD/ONLINE |
| `payment_status_history` | Theo dõi lịch sử trạng thái |
| `shipping_partners` | Lưu đối tác vận chuyển |
| `shipments` | Lưu vận đơn |
| `cod_settlements` | Lưu thu hộ và đối soát COD |
| `refunds` | Lưu yêu cầu và kết quả hoàn tiền |

**Sơ đồ quan hệ:** Xem `documents/design/ERD.md`.

**Cấu trúc và ràng buộc CSDL:** Xem `database/schema.sql`.

**Dữ liệu mẫu:** Xem `database/seed.sql`.

Các ràng buộc khóa ngoại, khóa duy nhất và kiểm tra trạng thái giúp hạn chế dữ liệu không hợp lệ và các giao dịch trùng lặp.

## 8. Yêu cầu phi chức năng

Hệ thống sử dụng transaction PostgreSQL để hỗ trợ tính nhất quán khi cập nhật nhiều bảng trong cùng một nghiệp vụ.

Những thao tác quan trọng sử dụng khóa bản ghi, kiểm tra dữ liệu đầu vào và mã yêu cầu riêng để hạn chế xung đột hoặc xử lý lặp.

Các thông tin kết nối CSDL được lưu trong biến môi trường và không đưa file `.env` lên GitHub.

Phiên bản hiện tại phù hợp với môi trường học tập và trình diễn nội bộ. Việc triển khai thực tế yêu cầu bổ sung xác thực, phân quyền, ghi nhật ký bảo mật và các kiểm thử chuyên sâu.

## 9. Thiết kế kiểm thử

Bộ kiểm thử sử dụng Node.js Test Runner (`node:test`).

Kết quả đã ghi nhận ngày 18/12/2026 (trước khi bổ sung 5 Unit Test tạo đơn demo):

| Nhóm kiểm thử | Số lượng | Kết quả |
|---|---:|---|
| Unit Test | 10 | PASS |
| Integration Test | 14 | PASS |
| **Tổng cộng** | **24** | **PASS** |

Các bài kiểm thử bao gồm quy tắc nghiệp vụ, xác thực đầu vào API, hủy đơn và từ chối thanh toán đối với đơn đã hủy.

Minh chứng được lưu tại `documents/test-results/unit-integration-test.txt`.

Bộ Integration Test hiện phụ thuộc vào Backend đang chạy và dữ liệu mẫu phù hợp. Chưa có bằng chứng kiểm thử đầy đủ về tải lớn, sự cố hệ thống hoặc mọi tình huống đồng thời.

## 10. Kết luận thiết kế

Mô-đun Thanh toán Book Shop đã hình thành được cấu trúc chức năng và cơ sở dữ liệu để hỗ trợ thanh toán COD, ONLINE mô phỏng, vận chuyển, thu hộ, đối soát, hoàn tiền và hủy đơn.

Thiết kế tách riêng đơn hàng, giao dịch thanh toán, lịch sử trạng thái và nghiệp vụ vận chuyển nhằm tăng khả năng theo dõi và mở rộng trong tương lai.

Đây là nền tảng phục vụ báo cáo và trình diễn đồ án Công nghệ phần mềm BS4, chưa phải hệ thống thanh toán thương mại điện tử triển khai thực tế.
## 11. Giao diện và các module hiện hành (v1.2)

Frontend React/Vite có sáu khu vực: **Tổng quan**, **Đơn hàng & thanh toán**, **Giao vận & COD**, **Lịch sử giao dịch**, **Hoàn tiền** và **Báo cáo**. Giao diện dùng logo BS4 và favicon đồng bộ. Người dùng có thể tìm/lọc đơn, xem dữ liệu chi tiết, tạo đơn demo `NEW`, thanh toán COD/ONLINE mô phỏng, quản lý vận đơn/đối soát, xử lý hoàn tiền và xuất CSV. Các thao tác giao vận được gửi đến Backend, không tự ý cập nhật trạng thái tại Frontend.

**Kiểm chứng thủ công đã quan sát:** đơn hàng #9 của Trần Thị Bình có tiền hàng 150.000 VND, phí giao 20.000 VND, tổng 170.000 VND; được tạo ở trạng thái `NEW`, xác nhận COD `PENDING`/đơn `CONFIRMED`, tạo vận đơn `BS4-ORDER9-001` ở trạng thái `READY`, bàn giao, giao và thu hộ 170.000 VND, sau đó đối soát đủ 170.000 VND. Đây là dữ liệu demo, không phải chuyển tiền ngân hàng thật. Ảnh minh chứng nằm trong báo cáo Word ở `documents/report/`.

**API và giới hạn:** `GET /api/workspace`, `GET /api/demo/customers`, `POST /api/demo/orders` chỉ phục vụ demo localhost và bị chặn khi `NODE_ENV=production`; chưa có xác thực/phân quyền. Dữ liệu workspace giới hạn tối đa 500 bản ghi mỗi nhóm. Không được công khai môi trường demo như một hệ thống thanh toán thật.

**Tính toán thống kê:** tổng thanh toán hoàn tất = tổng `ONLINE/SUCCESS` + `COD/SETTLED`; tiền hoàn = tổng `refund/SUCCESS`; giá trị ròng sau hoàn = tổng thanh toán hoàn tất trừ tiền hoàn thành công. Số liệu là dữ liệu demo, không đại diện cho kế toán hoặc đối soát ngân hàng thật.

## 12. Kế hoạch và minh chứng kiểm thử v1.2

Kết quả **24 PASS/0 FAIL** trong mục 9 được ghi nhận ngày **18/12/2026** với bộ kiểm thử cũ (10 Unit Test + 14 Integration Test), chưa phải bằng chứng kiểm thử tự động cho toàn bộ v1.2. Mã nguồn mới bổ sung **5 Unit Test** trong `backend/tests/unit/demoOrderRules.test.js` (DEMO01–DEMO05), kiểm tra dữ liệu tạo đơn demo. Cần chạy lại `npm.cmd test` với Backend và PostgreSQL phù hợp, lưu kết quả thực tế tại `documents/test-results/` và chỉ công bố số PASS mới khi đã có đầu ra kiểm thử. Đồng thời cần kiểm thử thủ công API tạo đơn, workspace, chức năng xuất CSV và hai luồng COD/ONLINE.