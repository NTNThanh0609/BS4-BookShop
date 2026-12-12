import { useEffect, useRef, useState } from "react";

const API = "http://127.0.0.1:5000/api";

const formatMoney = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value));

export default function App() {
  const [orders, setOrders] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [method, setMethod] = useState("COD");
  const [onlineResult, setOnlineResult] = useState("SUCCESS");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Mỗi lần thử có mã riêng. Khi yêu cầu bị gián đoạn, giữ mã để gửi lại an toàn.
  const requestCodes = useRef({});

  async function loadOrders() {
    const response = await fetch(`${API}/orders`, { cache: "no-store" });
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Không thể tải danh sách đơn hàng");
    }

    const items = data.orders || [];
    setOrders(items);
    setSelectedId((current) => {
      if (items.some((item) => String(item.order_id) === current)) return current;
      const firstNew = items.find((item) => item.order_status === "NEW");
      return String((firstNew || items[0])?.order_id || "");
    });
  }

  useEffect(() => {
    loadOrders()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const selectedOrder = orders.find(
    (order) => String(order.order_id) === selectedId
  );
  const canPay = selectedOrder?.order_status === "NEW" && !submitting;

  async function postJson(url, body) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || `Yêu cầu không thành công (HTTP ${response.status})`);
    }
    return data;
  }

  async function handlePayment() {
    if (!canPay || !selectedOrder) return;

    setSubmitting(true);
    setError("");
    setNotice("");

    const orderId = String(selectedOrder.order_id);
    const isOnline = method === "ONLINE";
    const requestKey = `${method}:${orderId}`;

    if (!requestCodes.current[requestKey]) {
      requestCodes.current[requestKey] =
        `${method}-` + crypto.randomUUID().replaceAll("-", "");
    }
    const requestCode = requestCodes.current[requestKey];

    try {
      let payment;
      if (isOnline) {
        const created = await postJson(
          `${API}/orders/${orderId}/online-payments`,
          { requestCode }
        );
        payment = created.payment;

        // Chỉ giả lập kết quả khi giao dịch vẫn đang PENDING.
        if (payment.payment_status === "PENDING") {
          const completed = await postJson(
            `${API}/demo/online-payments/${payment.payment_id}/result`,
            { result: onlineResult }
          );
          payment = completed.payment;
        }

        setNotice(
          `ONLINE mô phỏng: giao dịch #${payment.payment_id}, ` +
          `trạng thái ${payment.payment_status}, ` +
          `số tiền ${formatMoney(payment.amount)}. ` +
          (payment.payment_status === "SUCCESS"
            ? "Đơn hàng đã được xác nhận."
            : "Nếu thất bại, có thể thử lại với yêu cầu mới.")
        );

        // Sau khi FAILED, lần thử sau cần requestCode mới.
        if (payment.payment_status === "FAILED") {
          delete requestCodes.current[requestKey];
        }
      } else {
        const created = await postJson(
          `${API}/orders/${orderId}/payments`,
          { method: "COD", requestCode }
        );
        payment = created.payment;
        setNotice(
          `COD: giao dịch #${payment.payment_id} đã được ghi nhận, ` +
          `trạng thái ${payment.payment_status}, ` +
          `số tiền ${formatMoney(payment.amount)}. ` +
          "Tiền chỉ được thu khi giao hàng."
        );
      }

      try {
        await loadOrders();
      } catch {
        setError("Đã xử lý giao dịch nhưng chưa cập nhật được danh sách đơn hàng.");
      }
    } catch (err) {
      setError(err.message || "Có lỗi khi xử lý thanh toán");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">BS</div>
          <div>
            <strong>BOOK SHOP</strong>
            <small>Payment Management · BS4</small>
          </div>
        </div>
        <span className="environment">LOCAL DEMO</span>
      </header>

      <main className="container">
        <div className="page-heading">
          <span className="eyebrow">MODULE THANH TOÁN</span>
          <h1>Thanh toán đơn hàng</h1>
          <p>Lựa chọn đơn hàng, kiểm tra số tiền và xác nhận phương thức thanh toán an toàn.</p>
        </div>

        {error && <div className="alert error">{error}</div>}
        {notice && <div className="alert success">{notice}</div>}

        <div className="payment-layout">
          <section className="panel">
            <div className="section-heading">
              <h2>01. Danh sách đơn hàng</h2>
              <span>{orders.length} đơn hàng</span>
            </div>
            {loading ? (
              <p>Đang tải dữ liệu đơn hàng...</p>
            ) : orders.length === 0 ? (
              <p>Chưa có đơn hàng nào.</p>
            ) : (
              <div className="order-list">
                {orders.map((order) => (
                  <button
                    type="button"
                    key={order.order_id}
                    className={
                      "order-item " +
                      (selectedId === String(order.order_id) ? "selected" : "")
                    }
                    onClick={() => {
                      setSelectedId(String(order.order_id));
                      setNotice("");
                      setError("");
                    }}
                  >
                    <div className="order-top">
                      <strong>Đơn hàng #{order.order_id}</strong>
                      <span
                        className={
                          "status " +
                          (order.order_status === "NEW" ? "new" : "confirmed")
                        }
                      >
                        {order.order_status}
                      </span>
                    </div>
                    <span>{order.full_name}</span>
                    <strong className="order-amount">
                      {formatMoney(order.total_amount)}
                    </strong>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="panel">
            <div className="section-heading">
              <h2>02. Phương thức thanh toán</h2>
            </div>
            <label className={`payment-option ${method === "COD" ? "active" : ""}`}>
              <input
                type="radio"
                name="payment-method"
                value="COD"
                checked={method === "COD"}
                onChange={() => setMethod("COD")}
              />
              <div>
                <strong>Thanh toán khi nhận hàng (COD)</strong>
                <p>Đơn vị vận chuyển thu tiền khi giao hàng.</p>
              </div>
            </label>

            <label className={`payment-option ${method === "ONLINE" ? "active" : ""}`}>
              <input
                type="radio"
                name="payment-method"
                value="ONLINE"
                checked={method === "ONLINE"}
                onChange={() => setMethod("ONLINE")}
              />
              <div>
                <strong>Thanh toán trực tuyến (ONLINE mô phỏng)</strong>
                <p>Không sử dụng tiền thật và không kết nối cổng thanh toán.</p>
              </div>
            </label>

            {method === "ONLINE" && (
              <div className="hint">
                <label htmlFor="online-result"><strong>Chọn kết quả mô phỏng</strong></label>
                <select
                  id="online-result"
                  value={onlineResult}
                  onChange={(event) => setOnlineResult(event.target.value)}
                  style={{ display: "block", width: "100%", marginTop: 8, padding: 10, borderRadius: 8, border: "1px solid #cbd5e1", background: "white" }}
                >
                  <option value="SUCCESS">SUCCESS – Thanh toán thành công</option>
                  <option value="FAILED">FAILED – Thanh toán thất bại</option>
                </select>
              </div>
            )}

            <div className="hint">
              {method === "COD"
                ? "COD được ghi nhận ở trạng thái PENDING. Việc xác nhận đơn hàng không có nghĩa đã thu tiền."
                : "ONLINE là mô phỏng: API tạo giao dịch PENDING, sau đó ghi nhận SUCCESS hoặc FAILED theo lựa chọn."}
            </div>
          </section>

          <aside className="panel summary">
            <div className="section-heading">
              <h2>03. Tổng kết thanh toán</h2>
            </div>
            {selectedOrder ? (
              <>
                <div className="summary-order">
                  <strong>Đơn hàng #{selectedOrder.order_id}</strong>
                  <span>{selectedOrder.full_name}</span>
                </div>
                <div className="price-row">
                  <span>Tiền hàng</span>
                  <strong>{formatMoney(selectedOrder.subtotal)}</strong>
                </div>
                <div className="price-row">
                  <span>Phí vận chuyển</span>
                  <strong>{formatMoney(selectedOrder.shipping_fee)}</strong>
                </div>
                <div className="total-row">
                  <span>Tổng thanh toán</span>
                  <strong>{formatMoney(selectedOrder.total_amount)}</strong>
                </div>
                {selectedOrder.order_status !== "NEW" && (
                  <div className="hint">
                    Đơn hàng không còn ở trạng thái NEW. Không thể tạo thêm thanh toán từ giao diện này.
                  </div>
                )}
                <button
                  type="button"
                  className="pay-button"
                  disabled={!canPay}
                  onClick={handlePayment}
                >
                  {submitting
                    ? "Đang xử lý..."
                    : selectedOrder.order_status !== "NEW"
                      ? "Đơn hàng đã được xử lý"
                      : method === "COD"
                        ? "Xác nhận thanh toán COD"
                        : "Mô phỏng thanh toán ONLINE"}
                </button>
                <p className="security-note">
                  Số tiền được xác thực ở Backend và lưu trong PostgreSQL.
                </p>
              </>
            ) : (
              <p>Chọn một đơn hàng để xem chi tiết.</p>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
