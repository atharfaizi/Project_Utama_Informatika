import { useEffect, useMemo, useState } from "react";
import { ordersApi } from "../services/api";

function rupiah(n) {
  return Number(n || 0).toLocaleString("id-ID");
}

function fmtDateTime(v) {
  if (!v) return "-";
  const d = new Date(v);
  if (isNaN(d.getTime())) return String(v);
  return d.toLocaleString("id-ID");
}

const TAB = {
  masuk: ["pending", "paid", "processing", "ready"],
  selesai: ["done"],
  cancel: ["cancelled"],
};

// ====== DETAIL HELPERS ======
function pickItems(o) {
  return o?.items || o?.cartItems || o?.orderItems || [];
}

function pickPaidAt(o) {
  return o?.paidAt || o?.payment?.paidAt || o?.paymentPaidAt || o?.paid_at || null;
}

function isPaidOrder(o) {
  const st = String(o?.status || "").toLowerCase();
  const payStatus = String(o?.paymentStatus || o?.payment?.status || "").toLowerCase();
  const paidAt = pickPaidAt(o);

  if (paidAt) return true;
  if (st === "paid") return true;
  if (payStatus === "paid" || payStatus === "settlement" || payStatus === "capture") return true;

  return false;
}

function optText(options) {
  if (!options || typeof options !== "object") return "";
  const on = [];
  if (options.hot === true) on.push("Hot");
  if (options.lessSugar === true) on.push("Less Sugar");
  if (options.lessIce === true) on.push("Less Ice");
  if (options.extraShot === true) on.push("Extra Shot");
  return on.join(" • ");
}

export default function OrdersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState("masuk");
  const [q, setQ] = useState("");

  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [poll, setPoll] = useState(true);

  // ✅ DETAIL MODAL STATE
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailOrder, setDetailOrder] = useState(null);

  async function load() {
    setErr("");
    try {
      const data = await ordersApi.list("");
      const list = Array.isArray(data) ? data : (data.data || data.items || []);
      setItems(list);
    } catch (e) {
      setErr(e.message || "Gagal memuat orders");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!poll) return;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [poll]);

  const filtered = useMemo(() => {
    const key = q.trim().toLowerCase();

    return items.filter((o) => {
      const id = o._id || o.id;
      const code = String(
        o.orderCode || o.code || (id ? String(id).slice(-6).toUpperCase() : "")
      ).toLowerCase();
      const cust = String(o.customerName || "").toLowerCase();

      const st = String(o.status || "").toLowerCase();
      const isVoided = !!o.isVoided;

      const inTab =
        tab === "masuk"
          ? TAB.masuk.includes(st)
          : tab === "selesai"
          ? st === "done" && !isVoided
          : st === "cancelled" || isVoided;

      const qOk = !key || code.includes(key) || cust.includes(key);
      return inTab && qOk;
    });
  }, [items, tab, q]);

  async function changeStatus(order, next) {
    setErr("");
    setMsg("");
    const id = order._id || order.id;
    const st = String(order.status || "").toLowerCase();

    if (next === "cancelled") {
      if (st !== "pending") {
        setErr("Cancel hanya bisa untuk order status pending (sesuai backend).");
        return;
      }
      const ok = confirm("Batalkan order ini?");
      if (!ok) return;
      try {
        await ordersApi.cancel(id);
        setMsg("✅ Order dibatalkan");
        await load();
      } catch (e) {
        setErr(e.message || "Gagal cancel order");
      }
      return;
    }

    if (st === "done" && next !== "done") {
      setErr("Order done tidak bisa diubah status. Gunakan VOID/REFUND.");
      return;
    }

    try {
      await ordersApi.updateStatus(id, next);
      setMsg(`✅ Status diubah: ${next}`);
      await load();
    } catch (e) {
      setErr(e.message || "Gagal update status");
    }
  }

  async function voidRefund(order) {
    const id = order._id || order.id;
    const st = String(order.status || "").toLowerCase();

    if (st !== "done") {
      setErr("VOID hanya untuk order status done.");
      return;
    }

    const reason = prompt("Alasan VOID/REFUND?");
    if (!reason) return;

    setErr("");
    setMsg("");
    try {
      await ordersApi.voidOrder(id, reason);
      setMsg("✅ Order berhasil VOID/REFUND (masuk ke Cancel)");
      await load();
      setTab("cancel");
    } catch (e) {
      setErr(e.message || "Gagal VOID/REFUND");
    }
  }

  // ✅ OPEN DETAIL: fetch order by id (kalau ada endpoint)
  async function openDetail(o) {
    const id = o._id || o.id;
    setErr("");
    setDetailLoading(true);
    setDetailOpen(true);
    try {
      // kalau kamu punya endpoint getById:
      // const full = await ordersApi.getById(id);
      // const ord = full?.data || full;
      // setDetailOrder(ord);

      // fallback: pakai data yang sudah ada di list (kalau list sudah include items)
      setDetailOrder(o);
    } catch (e) {
      setErr(e.message || "Gagal ambil detail order");
      setDetailOrder(o);
    } finally {
      setDetailLoading(false);
    }
  }

  function closeDetail() {
    setDetailOpen(false);
    setDetailOrder(null);
  }

  // ✅ PRINT STRUK
  function printReceipt(order) {
    const id = order?._id || order?.id;
    const code =
      order?.orderCode || order?.code || (id ? String(id).slice(-6).toUpperCase() : "-");
    const cust = order?.customerName || "-";
    const method = String(order?.paymentMethod || "-").toUpperCase();
    const paidAt = fmtDateTime(pickPaidAt(order));
    const total = order?.total ?? 0;

    const rows = pickItems(order)
      .map((it) => {
        const name = it.name || it.title || "-";
        const qty = Number(it.qty || it.quantity || 0);
        const unit = Number(it.unitPrice || it.price || 0);
        const sub = qty * unit;
        const opt = optText(it.options);
        return `
          <div class="row">
            <div class="left">
              <div class="name">${name}</div>
              ${opt ? `<div class="opt">${opt}</div>` : ``}
              <div class="muted">${qty} x Rp ${rupiah(unit)}</div>
            </div>
            <div class="right">Rp ${rupiah(sub)}</div>
          </div>
        `;
      })
      .join("");

    const html = `
<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>Struk ${code}</title>
<style>
  body{font-family:Arial, sans-serif; padding:14px; width:320px}
  .center{text-align:center}
  .muted{color:#666;font-size:12px}
  .hr{border-top:1px dashed #999; margin:10px 0}
  .row{display:flex; justify-content:space-between; gap:10px; margin:8px 0}
  .left{flex:1}
  .name{font-weight:700}
  .opt{font-size:12px; margin-top:2px}
  .right{white-space:nowrap; font-weight:700}
  .tot{font-weight:800; font-size:14px}
</style>
</head>
<body>
  <div class="center">
    <div style="font-weight:900">K1 Coffee</div>
    <div class="muted">Struk Pembelian</div>
  </div>
  <div class="hr"></div>
  <div class="muted">Order: <b>${code}</b></div>
  <div class="muted">Customer: <b>${cust}</b></div>
  <div class="muted">Payment: <b>${method}</b></div>
  <div class="muted">Paid at: <b>${paidAt}</b></div>
  <div class="hr"></div>

  ${rows || `<div class="muted">Item belum tersedia di data order.</div>`}

  <div class="hr"></div>
  <div class="row tot">
    <div>Total</div>
    <div>Rp ${rupiah(total)}</div>
  </div>
  <div class="hr"></div>
  <div class="center muted">Terima kasih 🙏</div>

<script>
  window.onload = () => { window.print(); setTimeout(()=>window.close(), 300); }
</script>
</body>
</html>
    `;

    const w = window.open("", "_blank", "width=400,height=700");
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={panel}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>Orders</div>
            <div style={{ color: "rgba(232,232,234,.65)", fontSize: 12 }}>
              Tab: <b>{tab}</b> • Realtime: {poll ? "ON (5s)" : "OFF"} • Ditampilkan: {filtered.length}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari order/customer..." style={input} />
            <button onClick={() => setPoll((p) => !p)} style={btn}>
              {poll ? "Stop Realtime" : "Start Realtime"}
            </button>
            <button onClick={load} style={btn}>
              <i className="fa-solid fa-rotate" /> Refresh
            </button>
          </div>
        </div>

        <div style={{ height: 10 }} />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button onClick={() => setTab("masuk")} style={tabBtn(tab === "masuk")}>Order Masuk</button>
          <button onClick={() => setTab("selesai")} style={tabBtn(tab === "selesai")}>Order Selesai</button>
          <button onClick={() => setTab("cancel")} style={tabBtn(tab === "cancel")}>Order Cancel</button>
        </div>

        <div style={{ height: 10 }} />
        {err && <div style={errBox}>{err}</div>}
        {msg && <div style={okBox}>{msg}</div>}
      </div>

      <div style={{ ...panel, overflowX: "auto" }}>
        {loading ? (
          <div style={{ color: "rgba(232,232,234,.65)" }}>Memuat...</div>
        ) : filtered.length === 0 ? (
          <div style={{ color: "rgba(232,232,234,.65)" }}>Tidak ada data di tab ini.</div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
                <th style={th}>Order</th>
                <th style={th}>Customer</th>
                <th style={th}>Payment</th>
                <th style={th}>Paid At</th>
                <th style={th}>Total</th>
                <th style={th}>Status</th>
                <th style={th}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const id = o._id || o.id;
                const code = o.orderCode || o.code || (id ? String(id).slice(-6).toUpperCase() : "-");
                const st = String(o.status || "").toLowerCase();
                const isVoided = !!o.isVoided;
                const total = o.total ?? 0;

                const paymentMethod = String(o.paymentMethod || "-").toUpperCase();
                const paidAt = pickPaidAt(o);
                const paid = isPaidOrder(o);
                const paidLabel = paid ? "PAID" : "UNPAID";

                const locked = st === "cancelled" || isVoided;

                return (
                  <tr key={id} style={{ borderBottom: "1px solid rgba(255,255,255,.06)" }}>
                    <td style={td}>
                      <div style={{ fontWeight: 800 }}>{code}</div>
                      <div style={{ color: "rgba(232,232,234,.6)", fontSize: 12 }}>
                        {o.createdAt ? new Date(o.createdAt).toLocaleString("id-ID") : ""}
                      </div>
                    </td>

                    <td style={td}>{o.customerName || "-"}</td>

                    <td style={td}>
                      <div style={{ display: "grid", gap: 6 }}>
                        <span style={miniChip}>{paymentMethod}</span>
                        <span style={paid ? chipPaid : chipUnpaid}>{paidLabel}</span>
                      </div>
                    </td>

                    <td style={td}>
                      <div style={{ fontSize: 12, color: "rgba(232,232,234,.8)" }}>
                        {fmtDateTime(paidAt)}
                      </div>
                    </td>

                    <td style={td}>Rp {rupiah(total)}</td>

                    <td style={td}>
                      <span style={badge(st, isVoided)}>{isVoided ? "voided" : st}</span>
                    </td>

                    <td style={td}>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button onClick={() => openDetail(o)} style={btn}>
                          Detail
                        </button>

                        <select
                          value={st}
                          disabled={locked}
                          onChange={(e) => changeStatus(o, e.target.value)}
                          style={{ ...input, padding: "8px 10px", fontSize: 12, maxWidth: 170 }}
                        >
                          <option value="pending">pending</option>
                          <option value="paid">paid</option>
                          <option value="processing">processing</option>
                          <option value="ready">ready</option>
                          <option value="done">done</option>
                          <option value="cancelled">cancelled</option>
                        </select>

                        {st === "pending" && !locked && (
                          <button onClick={() => changeStatus(o, "cancelled")} style={btnDanger}>
                            Cancel
                          </button>
                        )}

                        {st === "done" && !isVoided && (
                          <button onClick={() => voidRefund(o)} style={btnWarn}>
                            Void/Refund
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* ===== DETAIL MODAL ===== */}
      {detailOpen && (
        <div style={overlay} onClick={closeDetail}>
          <div style={modal} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <div style={{ fontWeight: 900, fontSize: 16 }}>Detail Order</div>
              <button style={btn} onClick={closeDetail}>Tutup</button>
            </div>

            <div style={{ height: 10 }} />

            {detailLoading || !detailOrder ? (
              <div style={{ color: "rgba(232,232,234,.65)" }}>Memuat detail...</div>
            ) : (
              <>
                <div style={{ display: "grid", gap: 6 }}>
                  <div style={{ color: "rgba(232,232,234,.75)", fontSize: 12 }}>
                    Customer: <b>{detailOrder.customerName || "-"}</b>
                  </div>
                  <div style={{ color: "rgba(232,232,234,.75)", fontSize: 12 }}>
                    Payment: <b>{String(detailOrder.paymentMethod || "-").toUpperCase()}</b> • Paid at:{" "}
                    <b>{fmtDateTime(pickPaidAt(detailOrder))}</b>
                  </div>
                  <div style={{ color: "rgba(232,232,234,.75)", fontSize: 12 }}>
                    Status: <b>{String(detailOrder.status || "-").toLowerCase()}</b>
                  </div>
                </div>

                <div style={{ height: 12 }} />
                <div style={{ borderTop: "1px solid rgba(255,255,255,.08)" }} />

                <div style={{ height: 12 }} />
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Item Pesanan</div>

                <div style={{ display: "grid", gap: 10 }}>
                  {pickItems(detailOrder).length === 0 ? (
                    <div style={{ color: "rgba(232,232,234,.65)" }}>
                      Item belum ada di data order. (Backend harus mengirim items/cartItems)
                    </div>
                  ) : (
                    pickItems(detailOrder).map((it, idx) => {
                      const name = it.name || it.title || "-";
                      const qty = Number(it.qty || it.quantity || 0);
                      const unit = Number(it.unitPrice || it.price || 0);
                      const sub = qty * unit;
                      const opt = optText(it.options);
                      return (
                        <div key={idx} style={itemCard}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                            <div>
                              <div style={{ fontWeight: 800 }}>{name}</div>
                              {opt && (
                                <div style={{ fontSize: 12, color: "rgba(232,232,234,.70)" }}>{opt}</div>
                              )}
                              <div style={{ fontSize: 12, color: "rgba(232,232,234,.65)" }}>
                                {qty} x Rp {rupiah(unit)}
                              </div>
                            </div>
                            <div style={{ fontWeight: 900, whiteSpace: "nowrap" }}>
                              Rp {rupiah(sub)}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div style={{ height: 12 }} />
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 900 }}>
                  <div>Total</div>
                  <div>Rp {rupiah(detailOrder.total ?? 0)}</div>
                </div>

                <div style={{ height: 12 }} />
                <button style={btn} onClick={() => printReceipt(detailOrder)}>
                  Cetak Struk
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* styles */
const panel = {
  border: "1px solid rgba(255,255,255,.08)",
  background: "rgba(255,255,255,.03)",
  borderRadius: 18,
  padding: 14,
};

const input = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,.10)",
  background: "rgba(255,255,255,.03)",
  color: "#e8e8ea",
  outline: "none",
};

const btn = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,.10)",
  background: "rgba(255,255,255,.03)",
  color: "#e8e8ea",
  cursor: "pointer",
};

const btnDanger = { ...btn, border: "1px solid rgba(239,68,68,.25)", background: "rgba(239,68,68,.12)" };
const btnWarn = { ...btn, border: "1px solid rgba(202,165,122,.25)", background: "rgba(202,165,122,.12)" };

const tabBtn = (active) => ({
  padding: "10px 12px",
  borderRadius: 999,
  border: active ? "1px solid rgba(202,165,122,.30)" : "1px solid rgba(255,255,255,.10)",
  background: active ? "rgba(202,165,122,.14)" : "rgba(255,255,255,.03)",
  color: "#e8e8ea",
  cursor: "pointer",
});

const th = { padding: "10px 8px", color: "rgba(232,232,234,.65)", fontWeight: 600, fontSize: 12 };
const td = { padding: "12px 8px", verticalAlign: "top" };

const errBox = { background: "#fee2e2", color: "#991b1b", padding: 10, borderRadius: 12 };
const okBox = { background: "rgba(34,197,94,.16)", color: "rgba(187,247,208,1)", padding: 10, borderRadius: 12, border: "1px solid rgba(34,197,94,.25)" };

const miniChip = {
  display: "inline-block",
  padding: "6px 10px",
  borderRadius: 999,
  fontSize: 12,
  border: "1px solid rgba(255,255,255,.10)",
  background: "rgba(255,255,255,.03)",
  color: "rgba(232,232,234,.85)",
  fontWeight: 700,
  textTransform: "uppercase",
  width: "fit-content",
};

const chipPaid = {
  ...miniChip,
  border: "1px solid rgba(34,197,94,.25)",
  background: "rgba(34,197,94,.12)",
};

const chipUnpaid = {
  ...miniChip,
  border: "1px solid rgba(245,158,11,.25)",
  background: "rgba(245,158,11,.12)",
};

function badge(st, voided) {
  const base = {
    display: "inline-block",
    padding: "6px 10px",
    borderRadius: 999,
    fontSize: 12,
    border: "1px solid rgba(255,255,255,.10)",
    background: "rgba(255,255,255,.03)",
    color: "rgba(232,232,234,.85)",
    textTransform: "lowercase",
  };
  if (voided) return { ...base, border: "1px solid rgba(239,68,68,.25)", background: "rgba(239,68,68,.12)" };
  if (st === "pending") return { ...base, border: "1px solid rgba(202,165,122,.25)", background: "rgba(202,165,122,.12)" };
  if (st === "paid") return { ...base, border: "1px solid rgba(59,130,246,.25)", background: "rgba(59,130,246,.12)" };
  if (st === "processing") return { ...base, border: "1px solid rgba(99,102,241,.25)", background: "rgba(99,102,241,.12)" };
  if (st === "ready") return { ...base, border: "1px solid rgba(245,158,11,.25)", background: "rgba(245,158,11,.12)" };
  if (st === "done") return { ...base, border: "1px solid rgba(34,197,94,.25)", background: "rgba(34,197,94,.12)" };
  if (st === "cancelled") return { ...base, border: "1px solid rgba(239,68,68,.25)", background: "rgba(239,68,68,.12)" };
  return base;
}

const overlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,.55)",
  display: "grid",
  placeItems: "center",
  padding: 14,
  zIndex: 9999,
};

const modal = {
  width: "min(720px, 96vw)",
  borderRadius: 18,
  border: "1px solid rgba(255,255,255,.10)",
  background: "rgba(20,20,22,.98)",
  padding: 14,
};

const itemCard = {
  border: "1px solid rgba(255,255,255,.08)",
  background: "rgba(255,255,255,.03)",
  borderRadius: 14,
  padding: 12,
};
