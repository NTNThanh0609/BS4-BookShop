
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
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Giu nguyen requestCode khi gui lai mot yeu cau
  const requestCodes = useRef({});

  async function loadOrders() {
    const response = await fetch(`${API}/orders`, {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Khong the tai danh sach don hang"
      );
    }

    const items = data.orders || [];
    setOrders(items);

    setSelectedId((current) => {
      if (items.some((item) => String(item.order_id) === current)) {
        return current;
      }

      const firstNew = items.find(
        (item) => item.order_status === "NEW"
      );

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

  const canPay =
    selectedOrder?.order_status === "NEW" &&
    method === "COD" &&
    !submitting;

  async function handlePayment() {
    if (!canPay) return;

    setSubmitting(true);
    setError("");
    setNotice("");

    const orderId = String(selectedOrder.order_id);

    // Tao ma mot lan cho tung don hang trong phien giao dien
    if (!requestCodes.current[orderId]) {
      requestCodes.current[orderId] =
        "COD-" + crypto.randomUUID().replaceAll("-", "");
    }

    try {
      const response = await fetch(
        `${API}/orders/${orderId}/payments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            method: "COD",
            requestCode: requestCodes.current[orderId],
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Khong the tao giao dich COD"
        );
      }

      setNotice(
        `Giao dich #${data.payment.payment_id} da duoc ghi nhan. ` +
        `Trang thai: ${data.payment.payment_status}. ` +
        `So tien: ${formatMoney(data.payment.amount)}.`
      );

      try {
        await loadOrders();
      } catch {
        setError(
          "Da tao giao dich, nhung chua cap nhat duoc danh sach don hang."
        );
      }
    } catch (err) {
      setError(err.message);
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
          <span className="eyebrow">MODULE THANH TOAN</span>
          <h1>Thanh toán đơn hàng</h1>
          <p>
            Lựa chọn đơn hàng, kiểm tra số tiền và xác nhận
            phương thức thanh toán an toàn.
          </p>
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
                      (selectedId === String(order.order_id)
                        ? "selected"
                        : "")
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
                          (order.order_status === "NEW"
                            ? "new"
                            : "confirmed")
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

            <label className="payment-option active">
              <input
                type="radio"
                name="payment-method"
                value="COD"
                checked={method === "COD"}
                onChange={() => setMethod("COD")}
              />
              <div>
                <strong>Thanh toán khi nhận hàng (COD)</strong>
                <p>
                  Đơn vị vận chuyển thu tiền khi giao hàng.
                </p>
              </div>
            </label>

            <label className="payment-option disabled">
              <input
                type="radio"
                name="payment-method"
                value="ONLINE"
                disabled
              />
              <div>
                <strong>Thanh toán trực tuyến</strong>
                <p>Chưa triển khai API thanh toán ONLINE.</p>
              </div>
            </label>

            <div className="hint">
              COD được ghi nhận ở trạng thái PENDING.
              Việc xác nhận đơn hàng không có nghĩa đã thu tiền.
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
                  <strong>
                    {formatMoney(selectedOrder.subtotal)}
                  </strong>
                </div>

                <div className="price-row">
                  <span>Phí vận chuyển</span>
                  <strong>
                    {formatMoney(selectedOrder.shipping_fee)}
                  </strong>
                </div>

                <div className="total-row">
                  <span>Tổng thanh toán</span>
                  <strong>
                    {formatMoney(selectedOrder.total_amount)}
                  </strong>
                </div>

                {selectedOrder.order_status !== "NEW" && (
                  <div className="hint">
                    Đơn hàng không còn ở trạng thái NEW.
                    Không thể tạo thêm thanh toán từ giao diện này.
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
                    : "Xác nhận thanh toán COD"}
                </button>

                <p className="security-note">
                  Số tiền được xác thực ở Backend và lưu
                  trong PostgreSQL.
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
