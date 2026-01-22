import { useEffect, useMemo, useState } from "react";
import { ordersApi } from "../services/api";

function rupiah(n) {
  const x = Number(n || 0);
  return x.toLocaleString("id-ID");
}

function ymd(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const today = useMemo(() => new Date(), []);
  const [from, setFrom] = useState(ymd(new Date(today.getFullYear(), today.getMonth(), 1))); // awal bulan
  const [to, setTo] = useState(ymd(today)); // hari ini

  const [orders, setOrders] = useState([]);

  async function load() {
    setErr("");
    setLoading(true);
    try {
      // kita ambil semua dulu dari endpoint orders,
      // lalu filter tanggal di frontend (tanpa nambah backend)
      const data = await ordersApi.list("");
      const list = Array.isArray(data) ? data : (data?.data || data?.items || []);
      setOrders(list);
    } catch (e) {
      setErr(e?.message || "Gagal memuat laporan");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const fromD = new Date(`${from}T00:00:00`);
    const toD = new Date(`${to}T23:59:59`);

    return orders.filter((o) => {
      const created = new Date(o?.createdAt || 0);
      return created >= fromD && created <= toD;
    });
  }, [orders, from, to]);

  const summary = useMemo(() => {
    const paidStatuses = new Set(["paid", "processing", "ready", "done"]);
    let revenue = 0;
    let cancelled = 0;
    let totalOrders = filtered.length;

    for (const o of filtered) {
      const st = String(o?.status || "").toLowerCase();
      const isVoided = o?.isVoided === true;
      if (st === "cancelled") cancelled += 1;

      const counted = paidStatuses.has(st) && !isVoided;
      if (counted) revenue += Number(o?.total || 0);
    }

    const avg = totalOrders ? Math.round(revenue / totalOrders) : 0;
    return { totalOrders, revenue, avg, cancelled };
  }, [filtered]);

  function exportCsv() {
    const header = [
      "createdAt",
      "queueKey",
      "queueNumber",
      "customerName",
      "paymentMethod",
      "status",
      "total",
      "isVoided",
    ].join(",");

    const rows = filtered.map((o) => {
      const v = [
        o?.createdAt || "",
        o?.queueKey || "",
        o?.queueNumber ?? "",
        (o?.customerName || "Guest").replaceAll(",", " "),
        o?.paymentMethod || "",
        o?.status || "",
        o?.total ?? 0,
        o?.isVoided ? "true" : "false",
      ];
      return v.join(",");
    });

    downloadText(`k1coffee_reports_${from}_to_${to}.csv`, [header, ...rows].join("\n"));
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 18 }}>Reports</div>
            <div style={{ color: "rgba(232,232,234,.65)", fontSize: 12 }}>
              Rekap penjualan berdasarkan rentang tanggal
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <button onClick={load} style={btnGhost} disabled={loading}>
              {loading ? "Memuat..." : "Refresh"}
            </button>
            <button onClick={exportCsv} style={btnPrimary} disabled={loading || filtered.length === 0}>
              Export CSV
            </button>
          </div>
        </div>

        {err ? (
          <div style={{ marginTop: 12, background: "#fee2e2", color: "#991b1b", padding: 10, borderRadius: 12 }}>
            {err}
          </div>
        ) : null}

        <div style={{ height: 12 }} />

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ display: "grid", gap: 6 }}>
            <label style={label}>Dari</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={inputStyle} />
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            <label style={label}>Sampai</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} style={inputStyle} />
          </div>

          <div style={{ color: "rgba(232,232,234,.65)", fontSize: 12, marginLeft: 6 }}>
            Total data: <b>{filtered.length}</b>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 12 }}>
        <Kpi title="Revenue" value={`Rp ${rupiah(summary.revenue)}`} sub="(Paid/Processing/Ready/Done)" />
        <Kpi title="Total Orders" value={summary.totalOrders} sub="Dalam rentang tanggal" />
        <Kpi title="Rata-rata" value={`Rp ${rupiah(summary.avg)}`} sub="Per order (estimasi)" />
        <Kpi title="Cancelled" value={summary.cancelled} sub="Order dibatalkan" />
      </div>

      <div style={card}>
        <div style={{ fontWeight: 800, fontSize: 15 }}>Daftar Transaksi</div>
        <div style={{ color: "rgba(232,232,234,.65)", fontSize: 12 }}>Data order sesuai filter tanggal</div>

        <div style={{ height: 10 }} />

        {loading ? (
          <div style={{ color: "rgba(232,232,234,.65)" }}>Memuat data...</div>
        ) : filtered.length === 0 ? (
          <div style={{ color: "rgba(232,232,234,.65)" }}>Tidak ada transaksi pada rentang ini.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
                  <th style={th}>Tanggal</th>
                  <th style={th}>Antrian</th>
                  <th style={th}>Customer</th>
                  <th style={th}>Payment</th>
                  <th style={th}>Total</th>
                  <th style={th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered
                  .slice()
                  .sort((a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0))
                  .slice(0, 200)
                  .map((o) => (
                    <tr key={o._id || o.id} style={{ borderBottom: "1px solid rgba(255,255,255,.06)" }}>
                      <td style={td}>
                        {String(o.createdAt || "").replace("T", " ").slice(0, 16)}
                      </td>
                      <td style={td}>{o.queueKey ? `${o.queueKey} #${o.queueNumber || "-"}` : (o.queueNumber || "-")}</td>
                      <td style={td}>{o.customerName || "Guest"}</td>
                      <td style={td}>{String(o.paymentMethod || "cash")}</td>
                      <td style={td}>Rp {rupiah(o.total)}</td>
                      <td style={td}>
                        <span style={pill(String(o.status || "pending"))}>{String(o.status || "pending")}</span>
                        {o.isVoided ? <span style={{ marginLeft: 8, ...pill("cancelled") }}>void</span> : null}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <div style={{ marginTop: 8, fontSize: 12, color: "rgba(232,232,234,.6)" }}>
              Menampilkan max 200 data terbaru (biar ringan).
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Kpi({ title, value, sub }) {
  return (
    <div style={kpiCard}>
      <div style={{ color: "rgba(232,232,234,.65)", fontSize: 12, fontWeight: 600 }}>{title}</div>
      <div style={{ fontSize: 18, fontWeight: 900, marginTop: 6 }}>{value}</div>
      <div style={{ color: "rgba(232,232,234,.55)", fontSize: 12, marginTop: 6 }}>{sub}</div>
    </div>
  );
}

const card = {
  border: "1px solid rgba(255,255,255,.08)",
  background: "rgba(255,255,255,.03)",
  borderRadius: 18,
  padding: 14,
};

const kpiCard = { ...card, padding: 14, minHeight: 92 };

const btnGhost = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,.10)",
  background: "rgba(255,255,255,.03)",
  color: "#e8e8ea",
  cursor: "pointer",
};

const btnPrimary = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid rgba(202,165,122,.25)",
  background: "linear-gradient(135deg, rgba(139,94,60,.45), rgba(202,165,122,.16))",
  color: "#e8e8ea",
  cursor: "pointer",
  fontWeight: 800,
};

const inputStyle = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,.10)",
  background: "rgba(255,255,255,.03)",
  color: "#e8e8ea",
  outline: "none",
};

const label = { fontSize: 12, color: "rgba(232,232,234,.65)", fontWeight: 700 };

const th = { padding: "10px 8px", color: "rgba(232,232,234,.65)", fontWeight: 700, fontSize: 12 };
const td = { padding: "12px 8px", verticalAlign: "top", color: "rgba(232,232,234,.85)" };

function pill(status) {
  const s = String(status || "").toLowerCase();
  let bg = "rgba(255,255,255,.08)";
  let bd = "rgba(255,255,255,.14)";
  if (s === "pending") { bg = "rgba(245,158,11,.18)"; bd = "rgba(245,158,11,.28)"; }
  if (s === "paid") { bg = "rgba(34,197,94,.16)"; bd = "rgba(34,197,94,.26)"; }
  if (s === "processing") { bg = "rgba(59,130,246,.16)"; bd = "rgba(59,130,246,.26)"; }
  if (s === "ready") { bg = "rgba(168,85,247,.16)"; bd = "rgba(168,85,247,.26)"; }
  if (s === "done") { bg = "rgba(148,163,184,.16)"; bd = "rgba(148,163,184,.26)"; }
  if (s === "cancelled") { bg = "rgba(239,68,68,.14)"; bd = "rgba(239,68,68,.24)"; }

  return {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "6px 10px",
    borderRadius: 999,
    border: `1px solid ${bd}`,
    background: bg,
    color: "rgba(232,232,234,.9)",
    fontSize: 12,
    fontWeight: 800,
    textTransform: "capitalize",
  };
}
