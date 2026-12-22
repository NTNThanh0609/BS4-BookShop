import { useEffect, useMemo, useRef, useState } from "react";
import AdminMenu from "./AdminMenu.jsx";
// Local demo only: banking and refund results are simulated, not real money.
const API = "http://127.0.0.1:5000/api";
const VND = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const fmtMoney = (value) => VND.format(Number(value) || 0);
const fmtDate = (value) => value ? new Date(value).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }) : "—";

const statusLabel = {
  NEW: "Chờ xử lý", CONFIRMED: "Đã xác nhận", CANCELLED: "Đã hủy",
  PENDING: "Chờ thanh toán", SUCCESS: "Thành công", FAILED: "Thất bại",
  READY: "Sẵn sàng", HANDED_OVER: "Đã bàn giao", DELIVERED: "Đã giao",
  COLLECTED: "Đã thu hộ", SETTLED: "Đã đối soát", IN_TRANSIT: "Đang vận chuyển",
  RETURNED: "Đã trả hàng", SHIPPING: "Đang giao", DISPUTED: "Cần xử lý",
};
const statusClass = (status) => (["SUCCESS", "SETTLED", "DELIVERED", "CONFIRMED"].includes(status) ? "good"
  : ["FAILED", "CANCELLED", "RETURNED"].includes(status) ? "bad"
    : ["NEW", "PENDING", "COLLECTED", "DISPUTED"].includes(status) ? "warn" : "neutral");

const iconShapes = {
  overview: "M3 3h8v8H3z M13 3h8v5h-8z M13 10h8v11h-8z M3 13h8v8H3z",
  orders: "M4 5h16v15H4z M8 3v4 M16 3v4 M4 10h16 M8 14h8 M8 17h5",
  truck: "M3 6h11v11H3z M14 10h4l3 4v3h-7z M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
  history: "M4 7V3 M4 3h4 M4 3a9 9 0 1 1-1 12 M12 7v5l4 2",
  refund: "M5 8a8 8 0 1 1 0 8 M5 8V3 M5 8h5 M11 10h5 M11 14h4",
  report: "M4 20V10 M10 20V4 M16 20v-7 M22 20H2",
  refresh: "M20 6v5h-5 M4 18v-5h5 M5 9a8 8 0 0 1 14-3 M19 15a8 8 0 0 1-14 3",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16 M17 17l5 5",
  arrow: "M4 12h16 M14 6l6 6-6 6",
  check: "M4 12l5 5L20 6",
  download: "M12 3v13 M7 11l5 5 5-5 M4 20h16",
  shield: "M12 2l8 4v6c0 6-4 9-8 10-4-1-8-4-8-10V6z M9 12l2 2 4-4",
};
function Icon({ name, size = 19 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={iconShapes[name] || iconShapes.overview} /></svg>;
}
function Badge({ value }) { return <span className={`status-badge ${statusClass(value)}`}>{statusLabel[value] || value || "—"}</span>; }
function Empty({ title, detail }) { return <div className="empty-state"><div className="empty-dot" /><strong>{title}</strong><p>{detail}</p></div>; }
function SectionHeading({ title, hint, action }) {
  return <div className="section-heading"><div><h2>{title}</h2>{hint && <p>{hint}</p>}</div>{action}</div>;
}

const nav = [
  { id: "overview", label: "Tổng quan", icon: "overview" },
  { id: "orders", label: "Đơn hàng & thanh toán", icon: "orders" },
  { id: "shipping", label: "Giao vận & COD", icon: "truck" },
  { id: "history", label: "Lịch sử giao dịch", icon: "history" },
  { id: "refunds", label: "Hoàn tiền", icon: "refund" },
  { id: "reports", label: "Báo cáo", icon: "report" },
];


async function api(path, method = "GET", body) {
  const token = sessionStorage.getItem("bs4_token");

  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API}${path}`, {
    method,
    cache: "no-store",
    headers,
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
  });

  if (res.status === 401 || res.status === 403) {
    sessionStorage.removeItem("bs4_token");

    window.dispatchEvent(
      new Event("bs4-session-expired")
    );

    throw new Error(
      "Phiên đăng nhập không hợp lệ."
    );
  }

  let data;

  try {
    data = await res.json();
  } catch {
    throw new Error(
      "Máy chủ không trả về dữ liệu JSON hợp lệ."
    );
  }

  if (!res.ok || !data.success) {
    throw new Error(
      data.message ||
      `Không thể xử lý yêu cầu (HTTP ${res.status}).`
    );
  }

  return data;
}


function exportCsv(rows, filename) {
  const safeCell = (value) => {
    let text = String(value ?? "");
    if (/^[\s]*[=+@-]/.test(text)) text = "'" + text; // Avoid spreadsheet formula injection.
    return `"${text.replaceAll('"', '""')}"`;
  };
  const csv = "\uFEFF" + rows.map((row) => row.map(safeCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App({ user, onLogout }) {
  const [tab, setTab] = useState("overview");
  const [orders, setOrders] = useState([]);
  const [space, setSpace] = useState({ payments: [], shipments: [], refunds: [], partners: [], history: [] });
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [method, setMethod] = useState("COD");
  const [onlineResult, setOnlineResult] = useState("SUCCESS");
  const [query, setQuery] = useState("");
  const [orderFilter, setOrderFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [expandedPayment, setExpandedPayment] = useState(null);
  const [newShipmentOrder, setNewShipmentOrder] = useState("");
  const [partnerId, setPartnerId] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [carrierReferences, setCarrierReferences] = useState({});
  const [refundPayment, setRefundPayment] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [demoCustomers, setDemoCustomers] = useState([]);
  const [demoCustomer, setDemoCustomer] = useState("");
  const [demoSubtotal, setDemoSubtotal] = useState("140000");
  const [demoShippingFee, setDemoShippingFee] = useState("15000");
  const [showDemoForm, setShowDemoForm] = useState(false);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("ALL");
  const requestCodes = useRef({});

  async function loadAll() {
    const [orderData, workspaceData, customerData] = await Promise.all([
      api("/orders"), api("/workspace"), api("/demo/customers"),
    ]);
    const items = orderData.orders || [];
    setOrders(items);
    setDemoCustomers(customerData.customers || []);
    setSpace({
      payments: workspaceData.payments || [], shipments: workspaceData.shipments || [],
      refunds: workspaceData.refunds || [], partners: workspaceData.partners || [],
      history: workspaceData.history || [],
    });
    setSelectedId((previous) => items.some((order) => String(order.order_id) === previous)
      ? previous : String((items.find((o) => o.order_status === "NEW") || items[0])?.order_id || ""));
  }
  useEffect(() => {
    loadAll().catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, []);
  async function refresh() {
    setLoading(true); setError("");
    try { await loadAll(); setNotice("Dữ liệu đã được cập nhật."); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  async function runAction(label, action) {
    if (working) return;
    setWorking(label); setError(""); setNotice("");
    try {
      const outcome = await action();
      await loadAll();
      setNotice(outcome?.message || `${label} thành công.`);
    } catch (err) { setError(err.message || "Thao tác chưa thành công."); }
    finally { setWorking(""); }
  }
  function changeTab(next) { setTab(next); setError(""); setNotice(""); setQuery(""); setOrderFilter("ALL"); setPaymentFilter("ALL"); setPaymentStatusFilter("ALL"); window.scrollTo({ top: 0, behavior: "smooth" }); }

  const selectedOrder = orders.find((o) => String(o.order_id) === selectedId);
  const filteredOrders = useMemo(() => orders.filter((o) => {
    const matches = `${o.order_id} ${o.full_name}`.toLowerCase().includes(query.trim().toLowerCase());
    return matches && (orderFilter === "ALL" || o.order_status === orderFilter);
  }), [orders, query, orderFilter]);
  const filteredPayments = useMemo(() => space.payments.filter((p) =>
    (paymentFilter === "ALL" || p.payment_method === paymentFilter)
    && (paymentStatusFilter === "ALL" || p.payment_status === paymentStatusFilter)
    && `${p.payment_id} ${p.order_id} ${p.full_name} ${p.request_code}`.toLowerCase().includes(query.trim().toLowerCase())
  ), [space.payments, paymentFilter, paymentStatusFilter, query]);
  const codReady = orders.filter((o) => o.order_status === "CONFIRMED"
    && space.payments.some((p) => String(p.order_id) === String(o.order_id) && p.payment_method === "COD" && p.payment_status === "PENDING")
    && !space.shipments.some((s) => String(s.order_id) === String(o.order_id)));
  const refundable = space.payments.filter((p) => p.payment_method === "ONLINE" && p.payment_status === "SUCCESS"
    && !space.refunds.some((r) => String(r.payment_id) === String(p.payment_id))
    && !space.shipments.some((s) => String(s.order_id) === String(p.order_id)));
  const activePartners = space.partners.filter((p) => p.is_active);

  const metrics = useMemo(() => {
    const completed = space.payments.filter((p) => p.payment_status === "SUCCESS" || p.payment_status === "SETTLED");
    const collected = space.payments.filter((p) => p.payment_method === "COD" && p.payment_status === "COLLECTED");
    const gross = completed.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const refunded = space.refunds.filter((r) => r.refund_status === "SUCCESS")
      .reduce((sum, r) => sum + Number(r.refund_amount || 0), 0);
    return {
      totalOrders: orders.length,
      newOrders: orders.filter((o) => o.order_status === "NEW").length,
      confirmedValue: gross,
      refundedValue: refunded,
      netValue: gross - refunded,
      collectedValue: collected.reduce((sum, p) => sum + Number(p.amount || 0), 0),
      paidCount: completed.length,
      cod: space.payments.filter((p) => p.payment_method === "COD").length,
      online: space.payments.filter((p) => p.payment_method === "ONLINE").length,
    };
  }, [orders, space.payments, space.refunds]);

  function handlePayment() {
    if (!selectedOrder || selectedOrder.order_status !== "NEW") return;
    const orderId = String(selectedOrder.order_id);
    const requestKey = `${method}:${orderId}`;
    if (!requestCodes.current[requestKey]) requestCodes.current[requestKey] = `${method}-` + crypto.randomUUID().replaceAll("-", "");
    const requestCode = requestCodes.current[requestKey];
    runAction("Thanh toán", async () => {
      if (method === "COD") {
        const result = await api(`/orders/${orderId}/payments`, "POST", { method: "COD", requestCode });
        return { message: `Đã tạo COD #${result.payment.payment_id} ở trạng thái PENDING. Tiền chưa được thu.` };
      }
      const created = await api(`/orders/${orderId}/online-payments`, "POST", { requestCode });
      let payment = created.payment;
      if (payment.payment_status === "PENDING") {
        const completed = await api(`/demo/online-payments/${payment.payment_id}/result`, "POST", { result: onlineResult });
        payment = completed.payment;
      }
      if (payment.payment_status === "FAILED") delete requestCodes.current[requestKey];
      return { message: `ONLINE mô phỏng #${payment.payment_id}: ${statusLabel[payment.payment_status] || payment.payment_status}.` };
    });
  }
  function createDemoOrder() {
    const subtotal = Number(demoSubtotal);
    const shippingFee = Number(demoShippingFee);
    if (!demoCustomer || !Number.isSafeInteger(subtotal) || subtotal <= 0 ||
        !Number.isSafeInteger(shippingFee) || shippingFee < 0) {
      setError("Chọn khách hàng và nhập tiền hàng/phí giao hợp lệ.");
      return;
    }
    if (!window.confirm("Tạo đơn hàng mới trong dữ liệu demo PostgreSQL?")) return;
    runAction("Tạo đơn hàng demo", async () => {
      const result = await api("/demo/orders", "POST", {
        customerId: demoCustomer, subtotal, shippingFee,
      });
      setSelectedId(String(result.order.order_id));
      setQuery(""); setOrderFilter("ALL"); setShowDemoForm(false);
      return { message: `Đã tạo đơn demo #${result.order.order_id} ở trạng thái NEW. Có thể chọn COD hoặc ONLINE.` };
    });
  }
  function cancelOrder(id) {
    if (!window.confirm(`Hủy đơn #${id}? Chỉ đơn NEW chưa có thanh toán/vận đơn mới được hủy.`)) return;
    runAction("Hủy đơn", () => api(`/orders/${id}/cancel`, "PATCH"));
  }
  function createShipment() {
    if (!newShipmentOrder || !partnerId) { setError("Chọn đơn COD đủ điều kiện và đối tác vận chuyển."); return; }
    const code = trackingCode.trim() || `BS4-${Date.now()}`;
    runAction("Tạo vận đơn", async () => {
      const result = await api("/shipments", "POST", { orderId: newShipmentOrder, partnerId, trackingCode: code });
      setTrackingCode(""); setNewShipmentOrder("");
      return { message: `Đã tạo vận đơn ${result.shipment.tracking_code} ở trạng thái READY.` };
    });
  }
  function shippingAction(shipment, action) {
    const config = {
      handover: { label: "Bàn giao vận đơn", path: `/shipments/${shipment.shipment_id}/handover`, method: "PATCH" },
      collect: { label: "Ghi nhận giao hàng & thu COD", path: `/shipments/${shipment.shipment_id}/collect-cod`, method: "POST" },
      settle: { label: "Đối soát COD", path: `/cod-settlements/${shipment.shipment_id}/settle`, method: "POST" },
    }[action];
    if (!config) return;
    let body;
    if (action === "settle") {
      const code = (carrierReferences[shipment.shipment_id] || "").trim();
      if (!/^[A-Za-z0-9_-]{8,100}$/.test(code)) { setError("Mã tham chiếu đối soát phải dài 8–100 ký tự (chữ, số, _ hoặc -)."); return; }
      body = { carrierReference: code };
    }
    if (!window.confirm(`${config.label} #${shipment.shipment_id}? Đây là thao tác ghi thay đổi vào dữ liệu demo.`)) return;
    runAction(config.label, () => api(config.path, config.method, body));
  }
  function createRefund() {
    if (!refundPayment || refundReason.trim().length < 5) { setError("Chọn giao dịch ONLINE đủ điều kiện và nhập lý do từ 5 ký tự."); return; }
    if (!window.confirm(`Tạo yêu cầu hoàn tiền mô phỏng cho giao dịch #${refundPayment}?`)) return;
    runAction("Tạo yêu cầu hoàn tiền", async () => {
      const result = await api(`/payments/${refundPayment}/refunds`, "POST", { reason: refundReason.trim() });
      setRefundPayment(""); setRefundReason(""); return result;
    });
  }
  function resolveRefund(refund, result) {
    if (!window.confirm(`Mô phỏng hoàn tiền #${refund.refund_id}: ${result}? Không chuyển tiền thật.`)) return;
    runAction("Xử lý hoàn tiền", () => api(`/demo/refunds/${refund.refund_id}/result`, "POST", { result }));
  }

  const sectionName = nav.find((n) => n.id === tab)?.label || "Tổng quan";
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><img className="brand-image" src="/bs4-logo.svg" alt="Logo BS4"/><div><strong>BS4 <em>BOOKSHOP</em></strong><small>Payment workspace</small></div></div>
        <div className="side-label">KHÔNG GIAN LÀM VIỆC</div>
        <nav className="nav-list" aria-label="Điều hướng chức năng">
          {nav.map((item) => <button key={item.id} className={`nav-item ${tab === item.id ? "active" : ""}`} onClick={() => changeTab(item.id)} type="button"><Icon name={item.icon} /><span>{item.label}</span></button>)}
        </nav>
        <div className="sidebar-foot"><Icon name="shield" size={17}/><span>BS4 v1.3 · Local demo<br/><small>Không xử lý tiền thật</small></span></div>
      </aside>
      <div className="main-shell">
        
<header className="topbar">
  <div className="breadcrumb">
    BS4 <span>/</span> {sectionName}
  </div>

  <div className="top-actions">
    <span className="environment">
      <span className="online-dot" />
      {" LOCAL DEMO"}
    </span>

    <button
      className="button-quiet"
      type="button"
      onClick={refresh}
      disabled={loading || !!working}
    >
      <Icon name="refresh" size={17} />
      Làm mới
    </button>

    <AdminMenu
      user={user}
      onLogout={onLogout}
    />
  </div>
</header>

        <main className="container">
          <div className="page-heading"><div><span className="eyebrow">MODULE THANH TOÁN · NHÓM 14</span><h1>{sectionName}</h1><p>Quản lý thanh toán, vận chuyển và đối soát trong một không gian đơn giản.</p></div></div>
          {error && <div className="alert error" role="alert">{error}<button type="button" onClick={() => setError("")}>Đóng</button></div>}
          {notice && <div className="alert success" role="status">{notice}<button type="button" onClick={() => setNotice("")}>Đóng</button></div>}
          {loading && <div className="alert muted">Đang đồng bộ dữ liệu từ PostgreSQL...</div>}
          {tab === "overview" && <>
            <section className="hero-card"><div><span className="hero-kicker">TỔNG QUAN HOẠT ĐỘNG</span><h2>Mọi giao dịch, trong một nơi.</h2><p>Theo dõi đơn hàng, tiền đã xác nhận, khoản COD đang thu hộ và trạng thái vận đơn.</p><button className="button-primary hero-button" onClick={() => changeTab("orders")}>Xử lý thanh toán <Icon name="arrow" size={17}/></button></div><div className="hero-aside"><small>ĐÃ XÁC NHẬN THANH TOÁN</small><strong>{fmtMoney(metrics.confirmedValue)}</strong><span>ONLINE SUCCESS + COD SETTLED</span></div></section>
            <div className="financial-strip" aria-label="Tổng hợp giá trị thanh toán mô phỏng">
              <div><span>Giao dịch hoàn tất</span><strong>{fmtMoney(metrics.confirmedValue)}</strong></div>
              <div><span>Hoàn tiền thành công</span><strong>{fmtMoney(metrics.refundedValue)}</strong></div>
              <div><span>Giá trị ròng sau hoàn tiền</span><strong>{fmtMoney(metrics.netValue)}</strong></div>
            </div>
            <div className="metrics-grid">
              <div className="metric"><span>Đơn hàng</span><strong>{metrics.totalOrders}</strong><small>Tổng đơn đã ghi nhận</small></div>
              <div className="metric"><span>Chờ xử lý</span><strong>{metrics.newOrders}</strong><small>Đơn ở trạng thái NEW</small></div>
              <div className="metric"><span>Giao dịch hoàn tất</span><strong>{metrics.paidCount}</strong><small>ONLINE thành công / COD đối soát</small></div>
              <div className="metric"><span>COD chờ đối soát</span><strong>{fmtMoney(metrics.collectedValue)}</strong><small>Đã thu nhưng chưa SETTLED</small></div>
            </div>
            <div className="dashboard-grid">
              <section className="panel"><SectionHeading title="Giao dịch gần đây" hint="Các giao dịch mới nhất trong cơ sở dữ liệu" action={<button type="button" className="text-button" onClick={() => changeTab("history")}>Xem tất cả →</button>}/>
                {space.payments.length === 0 ? <Empty title="Chưa có giao dịch" detail="Chọn đơn NEW để tạo thanh toán COD hoặc ONLINE."/> : <div className="compact-list">{space.payments.slice(0, 5).map((p) => <div className="compact-item" key={p.payment_id}><div className="icon-chip"><Icon name="orders" size={17}/></div><div className="compact-main"><strong>Giao dịch #{p.payment_id} <span>· Đơn #{p.order_id}</span></strong><small>{p.full_name} · {p.payment_method} · {fmtDate(p.created_at)}</small></div><div className="compact-side"><strong>{fmtMoney(p.amount)}</strong><Badge value={p.payment_status}/></div></div>)}</div>}
              </section>
              <section className="panel"><SectionHeading title="Cơ cấu thanh toán" hint="Số lượt giao dịch COD và ONLINE"/>
                {space.payments.length ? <div className="breakdown"><div className="breakdown-line"><span>COD</span><strong>{metrics.cod}</strong></div><div className="progress"><div className="progress-fill" style={{width:`${100 * metrics.cod / (metrics.cod + metrics.online)}%`}}/></div><div className="breakdown-line"><span>ONLINE mô phỏng</span><strong>{metrics.online}</strong></div><div className="progress"><div className="progress-fill secondary" style={{width:`${100 * metrics.online / (metrics.cod + metrics.online)}%`}}/></div></div> : <Empty title="Chưa có thống kê" detail="Dữ liệu xuất hiện khi có giao dịch."/>}
                <div className="subtle-note">Đây là số liệu demo được lấy từ PostgreSQL, không phải doanh thu ngân hàng thật.</div>
              </section>
            </div>
          </>}

          {tab === "orders" && <div className="content-stack">
            <section className="panel">
              <SectionHeading title="Tạo đơn hàng demo mới" hint="Dùng để thử COD/ONLINE khi không còn đơn NEW. Chỉ chạy trên máy localhost."
                action={<button type="button" className="button-outline" onClick={() => setShowDemoForm((v) => !v)}>{showDemoForm ? "Thu gọn" : "+ Tạo đơn mới"}</button>}/>
              {showDemoForm && <>
                <div className="form-row three">
                  <div className="form-group"><label htmlFor="demo-customer">Khách hàng</label>
                    <select id="demo-customer" value={demoCustomer} onChange={(e) => setDemoCustomer(e.target.value)}>
                      <option value="">Chọn khách hàng...</option>
                      {demoCustomers.map((c) => <option key={c.customer_id} value={c.customer_id}>{c.full_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label htmlFor="demo-subtotal">Tiền hàng (VND)</label>
                    <input id="demo-subtotal" inputMode="numeric" type="number" min="1" max="1000000000" step="1" value={demoSubtotal} onChange={(e) => setDemoSubtotal(e.target.value)}/>
                  </div>
                  <div className="form-group"><label htmlFor="demo-shipping">Phí giao hàng (VND)</label>
                    <input id="demo-shipping" inputMode="numeric" type="number" min="0" max="100000000" step="1" value={demoShippingFee} onChange={(e) => setDemoShippingFee(e.target.value)}/>
                  </div>
                </div>
                <button type="button" className="button-primary" disabled={!!working || !demoCustomer} onClick={createDemoOrder}>
                  {working === "Tạo đơn hàng demo" ? "Đang tạo..." : "Xác nhận tạo đơn demo"}
                </button>
                <p className="security-note left">Tổng tiền = tiền hàng + phí giao. Backend tính và lưu tại PostgreSQL; không dùng tiền thật.</p>
              </>}
            </section>
            <div className="three-panel-layout">
            <section className="panel"><SectionHeading title="Danh sách đơn hàng" hint={`${filteredOrders.length}/${orders.length} đơn hàng`}/><div className="field search-field"><Icon name="search" size={17}/><input aria-label="Tìm theo đơn hoặc khách hàng" placeholder="Mã đơn hoặc khách hàng..." value={query} onChange={e=>setQuery(e.target.value)}/></div><select aria-label="Lọc trạng thái đơn" value={orderFilter} onChange={e=>setOrderFilter(e.target.value)}><option value="ALL">Tất cả trạng thái</option><option value="NEW">Chờ xử lý</option><option value="CONFIRMED">Đã xác nhận</option><option value="CANCELLED">Đã hủy</option></select>
              <div className="order-list">{filteredOrders.map(o=><button type="button" className={`order-item ${selectedId === String(o.order_id)?"selected":""}`} key={o.order_id} onClick={()=>setSelectedId(String(o.order_id))}><div className="order-top"><strong>Đơn #{o.order_id}</strong><Badge value={o.order_status}/></div><span>{o.full_name}</span><strong className="order-amount">{fmtMoney(o.total_amount)}</strong></button>)}{filteredOrders.length===0 && <Empty title="Không tìm thấy đơn" detail="Thử từ khóa hoặc trạng thái khác."/>}</div>
            </section>
            <section className="panel"><SectionHeading title="Phương thức thanh toán" hint="Chọn hình thức cho đơn NEW"/><label className={`payment-option ${method==="COD"?"active":""}`}><input type="radio" name="paymentMethod" checked={method==="COD"} onChange={()=>setMethod("COD")}/><span><strong>Thanh toán COD</strong><small>Thanh toán khi nhận sách, thu hộ qua vận chuyển.</small></span></label><label className={`payment-option ${method==="ONLINE"?"active":""}`}><input type="radio" name="paymentMethod" checked={method==="ONLINE"} onChange={()=>setMethod("ONLINE")}/><span><strong>ONLINE mô phỏng</strong><small>Chọn SUCCESS hoặc FAILED; không chuyển tiền thật.</small></span></label>
              {method==="ONLINE" && <div className="form-group"><label htmlFor="online-result">Kết quả mô phỏng</label><select id="online-result" value={onlineResult} onChange={e=>setOnlineResult(e.target.value)}><option value="SUCCESS">SUCCESS – thành công</option><option value="FAILED">FAILED – thất bại</option></select></div>}
              <div className="subtle-note">{method==="COD"?"COD mới chỉ ở trạng thái PENDING khi tạo. Chỉ khi giao hàng mới ghi nhận tiền thu hộ.":"Kết quả ONLINE được xử lý bởi API demo; không liên kết ngân hàng."}</div>
            </section>
            <section className="panel"><SectionHeading title="Tổng kết thanh toán" hint="Số tiền do PostgreSQL tính toán"/>{selectedOrder?<><div className="summary-order"><strong>Đơn #{selectedOrder.order_id}</strong><span>{selectedOrder.full_name}</span><Badge value={selectedOrder.order_status}/></div><div className="price-row"><span>Tiền hàng</span><strong>{fmtMoney(selectedOrder.subtotal)}</strong></div><div className="price-row"><span>Phí giao hàng</span><strong>{fmtMoney(selectedOrder.shipping_fee)}</strong></div><div className="total-row"><span>Tổng cộng</span><strong>{fmtMoney(selectedOrder.total_amount)}</strong></div>
              <button type="button" className="button-primary full-width" disabled={selectedOrder.order_status!=="NEW" || !!working} onClick={handlePayment}>{working==="Thanh toán"?"Đang xử lý...": selectedOrder.order_status!=="NEW"?"Đơn không thể thanh toán":method==="COD"?"Xác nhận COD":"Mô phỏng ONLINE"}</button>
              {selectedOrder.order_status==="NEW" && <button type="button" className="button-danger-light full-width" disabled={!!working} onClick={()=>cancelOrder(selectedOrder.order_id)}>Hủy đơn chưa thanh toán</button>}
              <p className="security-note"><Icon name="shield" size={16}/> Backend tự kiểm tra trạng thái và tổng tiền.</p></>:<Empty title="Chọn một đơn hàng" detail="Bạn có thể xem số tiền và thanh toán ở đây."/>}</section>
            </div>
          </div>}

          {tab === "shipping" && <div className="content-stack">
            <section className="panel"><SectionHeading title="Tạo vận đơn COD" hint="Chỉ hiện những đơn COD đã xác nhận, chưa có vận đơn"/><div className="form-row three"><div className="form-group"><label htmlFor="shipment-order">Đơn hàng</label><select id="shipment-order" value={newShipmentOrder} onChange={e=>setNewShipmentOrder(e.target.value)}><option value="">Chọn đơn COD...</option>{codReady.map(o=><option key={o.order_id} value={o.order_id}>#{o.order_id} · {o.full_name} · {fmtMoney(o.total_amount)}</option>)}</select></div><div className="form-group"><label htmlFor="shipping-partner">Đối tác vận chuyển</label><select id="shipping-partner" value={partnerId} onChange={e=>setPartnerId(e.target.value)}><option value="">Chọn đối tác...</option>{activePartners.map(p=><option key={p.partner_id} value={p.partner_id}>{p.partner_name}</option>)}</select></div><div className="form-group"><label htmlFor="tracking-code">Mã vận đơn (không bắt buộc)</label><input id="tracking-code" value={trackingCode} onChange={e=>setTrackingCode(e.target.value)} placeholder="Để trống để tự tạo"/></div></div><button className="button-primary" disabled={!newShipmentOrder || !partnerId || !!working} onClick={createShipment}>Tạo vận đơn <Icon name="arrow" size={17}/></button></section>
            <section className="panel"><SectionHeading title="Danh sách vận đơn & đối soát" hint="READY → HANDED_OVER → DELIVERED → SETTLED"/>
              {space.shipments.length === 0 ? <Empty title="Chưa có vận đơn" detail="Tạo vận đơn cho một đơn hàng COD đủ điều kiện."/>:<div className="ship-grid">{space.shipments.map(s=><article className="shipment-card" key={s.shipment_id}><div className="card-top"><div><strong>Vận đơn #{s.shipment_id}</strong><small>{s.tracking_code} · Đơn #{s.order_id}</small></div><Badge value={s.shipping_status}/></div><div className="detail-pair"><span>Khách hàng</span><strong>{s.full_name}</strong></div><div className="detail-pair"><span>Đơn vị giao hàng</span><strong>{s.partner_name}</strong></div><div className="detail-pair"><span>COD đã thu</span><strong>{fmtMoney(s.collected_amount)}</strong></div><div className="detail-pair"><span>Đã đối soát</span><strong>{fmtMoney(s.remitted_amount)}</strong></div><div className="shipment-actions">{s.shipping_status==="READY" && <button className="button-outline" disabled={!!working} onClick={()=>shippingAction(s,"handover")}>Bàn giao vận đơn</button>}{s.shipping_status==="HANDED_OVER" && <button className="button-primary" disabled={!!working} onClick={()=>shippingAction(s,"collect")}>Xác nhận giao & thu COD</button>}{s.shipping_status==="DELIVERED" && s.settlement_status==="COLLECTED" && <><input aria-label={`Mã tham chiếu đối soát vận đơn ${s.shipment_id}`} value={carrierReferences[s.shipment_id]||""} onChange={e=>setCarrierReferences(p=>({...p,[s.shipment_id]:e.target.value}))} placeholder="Mã tham chiếu (tối thiểu 8 ký tự)"/><button className="button-primary" disabled={!!working} onClick={()=>shippingAction(s,"settle")}>Đối soát COD</button></>}{s.settlement_status==="SETTLED" && <div className="complete-note"><Icon name="check" size={16}/> Đã đối soát đủ tiền</div>}</div></article>)}</div>}
            </section>
          </div>}

          {tab === "history" && <section className="panel"><SectionHeading title="Lịch sử thanh toán" hint="Lọc và xem các lần thay đổi trạng thái của từng giao dịch" action={<button className="button-outline" onClick={()=>exportCsv([["Mã GD","Mã đơn","Khách hàng","Phương thức","Trạng thái","Số tiền","Thời gian"],...filteredPayments.map(p=>[p.payment_id,p.order_id,p.full_name,p.payment_method,p.payment_status,p.amount,fmtDate(p.created_at)])],"bs4-lich-su-thanh-toan.csv")}> <Icon name="download" size={16}/> Xuất CSV</button>}/><div className="filter-row three"><div className="field search-field"><Icon name="search" size={17}/><input aria-label="Tìm giao dịch" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Mã giao dịch, đơn, khách..."/></div><select aria-label="Lọc phương thức" value={paymentFilter} onChange={e=>setPaymentFilter(e.target.value)}><option value="ALL">Tất cả phương thức</option><option value="COD">COD</option><option value="ONLINE">ONLINE</option></select><select aria-label="Lọc trạng thái giao dịch" value={paymentStatusFilter} onChange={e=>setPaymentStatusFilter(e.target.value)}><option value="ALL">Tất cả kết quả</option><option value="PENDING">Chờ xử lý</option><option value="SUCCESS">Thành công</option><option value="FAILED">Thất bại</option><option value="COLLECTED">Đã thu hộ</option><option value="SETTLED">Đã đối soát</option></select></div>
            {filteredPayments.length===0?<Empty title="Không có giao dịch phù hợp" detail="Hãy kiểm tra bộ lọc hoặc tạo thanh toán mới."/>:<div className="table-wrap"><table className="data-table"><thead><tr><th>Giao dịch</th><th>Khách hàng</th><th>Phương thức</th><th>Số tiền</th><th>Trạng thái</th><th>Thời điểm</th><th></th></tr></thead><tbody>{filteredPayments.map(p=><tr key={p.payment_id}><td><strong>#{p.payment_id}</strong><small>Đơn #{p.order_id}</small></td><td>{p.full_name}</td><td>{p.payment_method}</td><td className="numeric">{fmtMoney(p.amount)}</td><td><Badge value={p.payment_status}/></td><td>{fmtDate(p.created_at)}</td><td><button className="text-button" onClick={()=>setExpandedPayment(expandedPayment===p.payment_id?null:p.payment_id)}>{expandedPayment===p.payment_id?"Thu gọn":"Chi tiết"}</button></td></tr>)}</tbody></table></div>}
            {expandedPayment!==null && <div className="history-panel"><h3>Dòng thời gian giao dịch #{expandedPayment}</h3><p><strong>Mã yêu cầu:</strong> {space.payments.find(p=>String(p.payment_id)===String(expandedPayment))?.request_code || "—"}</p>{space.history.filter(h=>String(h.payment_id)===String(expandedPayment)).length===0?<p>Chưa có lịch sử trạng thái.</p>:<ol className="timeline">{space.history.filter(h=>String(h.payment_id)===String(expandedPayment)).slice().reverse().map(h=><li key={h.history_id}><strong>{statusLabel[h.new_status]||h.new_status}</strong><span>{h.old_status?`${h.old_status} → `:"Tạo mới → "}{h.new_status}</span><small>{fmtDate(h.created_at)}</small></li>)}</ol>}</div>}
          </section>}

          {tab === "refunds" && <div className="content-stack"><section className="panel"><SectionHeading title="Tạo yêu cầu hoàn tiền" hint="Chỉ áp dụng ONLINE SUCCESS chưa có vận đơn và chưa có refund"/><div className="form-row two"><div className="form-group"><label htmlFor="refund-payment">Giao dịch đủ điều kiện</label><select id="refund-payment" value={refundPayment} onChange={e=>setRefundPayment(e.target.value)}><option value="">Chọn giao dịch...</option>{refundable.map(p=><option key={p.payment_id} value={p.payment_id}>#{p.payment_id} · Đơn #{p.order_id} · {fmtMoney(p.amount)}</option>)}</select></div><div className="form-group"><label htmlFor="refund-reason">Lý do hoàn tiền</label><input id="refund-reason" maxLength={500} value={refundReason} onChange={e=>setRefundReason(e.target.value)} placeholder="VD: Khách yêu cầu hủy trước khi giao"/></div></div><button className="button-primary" disabled={!refundPayment || refundReason.trim().length<5 || !!working} onClick={createRefund}>Gửi yêu cầu hoàn tiền</button><p className="security-note left">Các thao tác hoàn tiền chỉ mô phỏng, không chuyển tiền thật.</p></section>
            <section className="panel"><SectionHeading title="Theo dõi hoàn tiền" hint="PENDING → SUCCESS hoặc FAILED (mô phỏng)"/>{space.refunds.length===0?<Empty title="Chưa có yêu cầu hoàn tiền" detail="Chỉ giao dịch ONLINE thành công mới có thể hoàn tiền theo điều kiện nghiệp vụ."/>:<div className="table-wrap"><table className="data-table"><thead><tr><th>Yêu cầu</th><th>Đơn hàng</th><th>Số tiền</th><th>Lý do</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{space.refunds.map(r=><tr key={r.refund_id}><td><strong>#{r.refund_id}</strong><small>Payment #{r.payment_id}</small></td><td>#{r.order_id} · {r.full_name}</td><td className="numeric">{fmtMoney(r.refund_amount)}</td><td>{r.reason}</td><td><Badge value={r.refund_status}/></td><td>{r.refund_status==="PENDING"?<div className="cell-actions"><button className="text-button" disabled={!!working} onClick={()=>resolveRefund(r,"SUCCESS")}>Thành công</button><button className="text-button danger" disabled={!!working} onClick={()=>resolveRefund(r,"FAILED")}>Thất bại</button></div>:"Đã xử lý"}</td></tr>)}</tbody></table></div>}</section>
          </div>}

          {tab === "reports" && <div className="content-stack"><div className="metrics-grid"><div className="metric"><span>Đơn hàng</span><strong>{orders.length}</strong><small>Đơn demo</small></div><div className="metric"><span>Giao dịch COD</span><strong>{metrics.cod}</strong><small>Lượt thanh toán</small></div><div className="metric"><span>Giao dịch ONLINE</span><strong>{metrics.online}</strong><small>Lượt mô phỏng</small></div><div className="metric"><span>Hoàn tiền</span><strong>{space.refunds.length}</strong><small>Số yêu cầu</small></div></div>
              <div className="financial-strip" aria-label="Tổng hợp tài chính demo">
                <div><span>Thanh toán hoàn tất</span><strong>{fmtMoney(metrics.confirmedValue)}</strong></div>
                <div><span>Đã hoàn tiền</span><strong>{fmtMoney(metrics.refundedValue)}</strong></div>
                <div><span>Giá trị ròng</span><strong>{fmtMoney(metrics.netValue)}</strong></div>
              </div>
              <section className="panel"><SectionHeading title="Xuất báo cáo dữ liệu" hint="Dữ liệu CSV giúp minh chứng kết quả thực nghiệm ở môn Công nghệ phần mềm"/><div className="export-grid"><button className="export-card" onClick={()=>exportCsv([["Mã đơn","Khách hàng","Tiền hàng","Phí giao","Tổng tiền","Trạng thái"],...orders.map(o=>[o.order_id,o.full_name,o.subtotal,o.shipping_fee,o.total_amount,o.order_status])],"bs4-don-hang.csv")}><Icon name="download"/><strong>Xuất đơn hàng</strong><span>{orders.length} bản ghi</span></button><button className="export-card" onClick={()=>exportCsv([["Mã GD","Mã đơn","Loại","Trạng thái","Số tiền","RequestCode"],...space.payments.map(p=>[p.payment_id,p.order_id,p.payment_method,p.payment_status,p.amount,p.request_code])],"bs4-giao-dich.csv")}><Icon name="download"/><strong>Xuất giao dịch</strong><span>{space.payments.length} bản ghi</span></button><button className="export-card" onClick={()=>exportCsv([["Vận đơn","Mã đơn","Đơn vị","Trạng thái","Đã thu COD","Đã đối soát"],...space.shipments.map(s=>[s.shipment_id,s.order_id,s.partner_name,s.shipping_status,s.collected_amount,s.remitted_amount])],"bs4-giao-van-cod.csv")}><Icon name="download"/><strong>Xuất vận đơn & COD</strong><span>{space.shipments.length} bản ghi</span></button></div><p className="subtle-note">Thống kê dựa trên dữ liệu demo trong PostgreSQL. Kết quả ONLINE và hoàn tiền không chứng minh giao dịch tiền thật.</p></section></div>}
          <footer className="page-footer"><span>BS4 Book Shop · Group 14 · Software Engineering</span><span>Local demo · Không dùng cho thanh toán thật</span></footer>
        </main>
      </div>
    </div>
  );
}
