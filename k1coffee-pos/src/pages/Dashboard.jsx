import { useEffect, useMemo, useState } from "react";
import { ordersApi, menuApi } from "../services/api";

function rupiah(n) {
  const x = Number(n || 0);
  return x.toLocaleString("id-ID");
}

function fmtTime(iso) {
  if (!iso) return "-";
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "-";
  }
}

function dayKey() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy}`;
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [orders, setOrders] = useState([]);
  const [menus, setMenus] = useState([]);

  async function load({ silent = false } = {}) {
    if (!silent) {
      setErr("");
      setLoading(true);
    }
    try {
      const [o, m] = await Promise.all([
        ordersApi.list("?today=true"),
        menuApi.list(),
      ]);

      const oList = Array.isArray(o) ? o : (o?.data || o?.items || []);
      const mList = Array.isArray(m) ? m : (m?.data || m?.items || []);

      setOrders(oList);
      setMenus(mList);
      setErr("");
    } catch (e) {
      setErr(e?.message || "Gagal memuat dashboard");
      if (!silent) {
        setOrders([]);
        setMenus([]);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }

  // ✅ load awal + auto refresh tiap 5 detik (silent biar tidak flicker)
  useEffect(() => {
    let alive = true;

    (async () => {
      if (!alive) return;
      await load({ silent: false });
    })();

    const t = setInterval(() => {
      if (!alive) return;
      load({ silent: true });
    }, 5000);

    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  // ====== Summary Orders ======
  const summary = useMemo(() => {
    const totalOrders = orders.length;

    const totalRevenue = orders.reduce((sum, o) => {
      const isVoided = o?.isVoided === true;
      const st = String(o?.status || "").toLowerCase();
      const counted = ["paid", "processing", "ready", "done"].includes(st) && !isVoided;
      return sum + (counted ? Number(o?.total || 0) : 0);
    }, 0);

    const avg = totalOrders ? Math.round(totalRevenue / totalOrders) : 0;

    const byStatus = orders.reduce(
      (acc, o) => {
        const st = String(o?.status || "pending").toLowerCase();
        acc[st] = (acc[st] || 0) + 1;
        return acc;
      },
      { pending: 0, paid: 0, processing: 0, ready: 0, done: 0, cancelled: 0 }
    );

    const map = new Map();
    for (const o of orders) {
      const st = String(o?.status || "").toLowerCase();
      const isVoided = o?.isVoided === true;
      const ok = ["paid", "processing", "ready", "done"].includes(st) && !isVoided;
      if (!ok) continue;

      const items = Array.isArray(o?.items) ? o.items : [];
      for (const it of items) {
        const name = String(it?.name || "").trim();
        const qty = Number(it?.qty || 0);
        if (!name || qty <= 0) continue;
        map.set(name, (map.get(name) || 0) + qty);
      }
    }
    const topItems = [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, qty]) => ({ name, qty }));

    const recent = [...orders]
      .sort((a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0))
      .slice(0, 6);

    return { totalOrders, totalRevenue, avg, byStatus, topItems, recent };
  }, [orders]);

  // ====== Menu availability ======
  const menuSummary = useMemo(() => {
    const total = menus.length;
    const ready = menus.filter((m) => (m?.isAvailable ?? true) === true).length;
    const sold = total - ready;

    const catMap = new Map();
    for (const m of menus) {
      const c = String(m?.category || "other").toLowerCase();
      catMap.set(c, (catMap.get(c) || 0) + 1);
    }
    const topCat = [...catMap.entries()].sort((a, b) => b[1] - a[1])[0];

    return { total, ready, sold, topCat: topCat ? `${topCat[0]} (${topCat[1]})` : "-" };
  }, [menus]);

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 18 }}>Dashboard</div>
            <div style={{ color: "rgba(232,232,234,.65)", fontSize: 12 }}>
              Auto refresh tiap 5 detik • {dayKey()}
            </div>
          </div>

          <button onClick={() => load({ silent: false })} style={btnGhost} disabled={loading}>
            {loading ? "Memuat..." : "Refresh"}
          </button>
        </div>

        {err ? (
          <div style={{ marginTop: 12, background: "#fee2e2", color: "#991b1b", padding: 10, borderRadius: 12 }}>
            {err}
          </div>
        ) : null}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 12 }}>
        <Kpi title="Total Penjualan" value={`Rp ${rupiah(summary.totalRevenue)}`} sub="(Paid/Processing/Ready/Done)" />
        <Kpi title="Total Orders" value={summary.totalOrders} sub="Hari ini" />
        <Kpi title="Rata-rata Order" value={`Rp ${rupiah(summary.avg)}`} sub="Per order (estimasi)" />
        <Kpi title="Menu Ready" value={`${menuSummary.ready}/${menuSummary.total}`} sub={`Sold: ${menuSummary.sold}`} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.1fr .9fr", gap: 12 }}>
        <div style={card}>
          <div>
            <div style={h3}>Status Orders (Hari ini)</div>
            <div style={hint}>Pantau antrean operasional</div>
          </div>

          <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
            <Mini title="Pending" value={summary.byStatus.pending || 0} />
            <Mini title="Paid" value={summary.byStatus.paid || 0} />
            <Mini title="Processing" value={summary.byStatus.processing || 0} />
            <Mini title="Ready" value={summary.byStatus.ready || 0} />
            <Mini title="Done" value={summary.byStatus.done || 0} />
            <Mini title="Cancelled" value={summary.byStatus.cancelled || 0} />
          </div>

          <div style={{ marginTop: 14, color: "rgba(232,232,234,.65)", fontSize: 12 }}>
            Tip: fokuskan tab <b>Pending → Paid → Processing → Ready → Done</b> agar antrean stabil.
          </div>
        </div>

        <div style={card}>
          <div>
            <div style={h3}>Top Menu (Hari ini)</div>
            <div style={hint}>Diambil dari item yang paling sering dipesan</div>
          </div>

          <div style={{ height: 10 }} />

          {summary.topItems.length === 0 ? (
            <div style={{ color: "rgba(232,232,234,.65)" }}>Belum ada data top menu hari ini.</div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {summary.topItems.map((x, i) => (
                <div key={x.name} style={row}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <div style={rank}>{i + 1}</div>
                    <div style={{ fontWeight: 700 }}>{x.name}</div>
                  </div>
                  <div style={{ color: "rgba(232,232,234,.75)", fontWeight: 700 }}>{x.qty}x</div>
                </div>
              ))}
            </div>
          )}

          <div style={{ height: 12 }} />
          <div style={{ color: "rgba(232,232,234,.65)", fontSize: 12 }}>
            Kategori terbanyak: <b>{menuSummary.topCat}</b>
          </div>
        </div>
      </div>

      <div style={card}>
        <div>
          <div style={h3}>Recent Orders</div>
          <div style={hint}>Order terbaru (hari ini)</div>
        </div>

        <div style={{ height: 10 }} />

        {summary.recent.length === 0 ? (
          <div style={{ color: "rgba(232,232,234,.65)" }}>Belum ada order hari ini.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ textAlign: "left", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
                  <th style={th}>Waktu</th>
                  <th style={th}>Customer</th>
                  <th style={th}>Payment</th>
                  <th style={th}>Total</th>
                  <th style={th}>Status</th>
                  <th style={th}>Antrian</th>
                </tr>
              </thead>
              <tbody>
                {summary.recent.map((o) => (
                  <tr key={o._id || o.id} style={{ borderBottom: "1px solid rgba(255,255,255,.06)" }}>
                    <td style={td}>{fmtTime(o.createdAt)}</td>
                    <td style={td}>{o.customerName || "Guest"}</td>
                    <td style={td}>{String(o.paymentMethod || "cash")}</td>
                    <td style={td}>Rp {rupiah(o.total)}</td>
                    <td style={td}>
                      <span style={pill(String(o.status || "pending"))}>{String(o.status || "pending")}</span>
                      {o.isVoided ? <span style={{ marginLeft: 8, ...pill("cancelled") }}>void</span> : null}
                    </td>
                    <td style={td}>
                      {o.queueKey ? `${o.queueKey} #${o.queueNumber || "-"}` : (o.queueNumber || "-")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ color: "rgba(232,232,234,.6)", fontSize: 12 }}>
        Auto refresh: setiap 5 detik dashboard mengambil data terbaru dari <b>/orders?today=true</b> dan <b>/menu</b>.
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

function Mini({ title, value }) {
  return (
    <div style={miniCard}>
      <div style={{ color: "rgba(232,232,234,.65)", fontSize: 12, fontWeight: 700 }}>{title}</div>
      <div style={{ fontSize: 18, fontWeight: 900, marginTop: 6 }}>{value}</div>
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

const miniCard = {
  border: "1px solid rgba(255,255,255,.08)",
  background: "rgba(255,255,255,.02)",
  borderRadius: 16,
  padding: 12,
};

const h3 = { fontWeight: 800, fontSize: 15 };
const hint = { color: "rgba(232,232,234,.65)", fontSize: 12 };

const btnGhost = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,.10)",
  background: "rgba(255,255,255,.03)",
  color: "#e8e8ea",
  cursor: "pointer",
};

const th = { padding: "10px 8px", color: "rgba(232,232,234,.65)", fontWeight: 700, fontSize: 12 };
const td = { padding: "12px 8px", verticalAlign: "top", color: "rgba(232,232,234,.85)" };

const row = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  border: "1px solid rgba(255,255,255,.08)",
  background: "rgba(255,255,255,.02)",
  padding: "10px 12px",
  borderRadius: 14,
};

const rank = {
  width: 26,
  height: 26,
  borderRadius: 10,
  display: "grid",
  placeItems: "center",
  border: "1px solid rgba(255,255,255,.10)",
  background: "rgba(255,255,255,.03)",
  fontWeight: 900,
  color: "rgba(232,232,234,.85)",
};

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
