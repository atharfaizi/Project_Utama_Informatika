// src/controllers/report.controller.js
const Order = require("../models/Order");

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function endOfDay(d) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function parseDate(s, fallback) {
  if (!s) return fallback;
  const d = new Date(s);
  return isNaN(d.getTime()) ? fallback : d;
}

function safeNumber(n) {
  const v = Number(n);
  return Number.isFinite(v) ? v : 0;
}

/**
 * GET /api/reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Default: hari ini
 *
 * Revenue dihitung dari order yang:
 * - paidAt != null
 * - status != cancelled
 * - isVoided != true
 */
exports.summary = async (req, res) => {
  try {
    const now = new Date();
    const fromRaw = parseDate(req.query.from, now);
    const toRaw = parseDate(req.query.to, now);

    const from = startOfDay(fromRaw);
    const to = endOfDay(toRaw);

    const baseFilter = {
      createdAt: { $gte: from, $lte: to },
    };

    // paid orders (untuk revenue)
    const paidFilter = {
      ...baseFilter,
      paidAt: { $ne: null },
      status: { $ne: "cancelled" },
      isVoided: { $ne: true },
    };

    const paidOrders = await Order.find(paidFilter).lean();

    const revenue = paidOrders.reduce((sum, o) => sum + safeNumber(o.total), 0);
    const tax = paidOrders.reduce((sum, o) => sum + safeNumber(o.tax), 0);
    const subtotal = paidOrders.reduce((sum, o) => sum + safeNumber(o.subtotal), 0);

    const countPaid = paidOrders.length;

    const cashPaid = paidOrders.filter((o) => String(o.paymentMethod || "").toLowerCase() === "cash");
    const transferPaid = paidOrders.filter((o) => String(o.paymentMethod || "").toLowerCase() !== "cash");

    const totalCashPaid = cashPaid.reduce((sum, o) => sum + safeNumber(o.total), 0);
    const totalTransferPaid = transferPaid.reduce((sum, o) => sum + safeNumber(o.total), 0);

    // cancel / void untuk report cancel
    const cancelFilter = {
      ...baseFilter,
      $or: [{ status: "cancelled" }, { isVoided: true }],
    };
    const cancelOrders = await Order.find(cancelFilter).lean();
    const countCancel = cancelOrders.length;

    return res.json({
      range: { from, to },
      paid: {
        count: countPaid,
        subtotal,
        tax,
        revenue,
        byMethod: {
          cash: { count: cashPaid.length, total: totalCashPaid },
          transfer: { count: transferPaid.length, total: totalTransferPaid },
        },
      },
      cancel: {
        count: countCancel,
      },
    });
  } catch (e) {
    return res.status(500).json({ message: "Report summary error", error: e.message });
  }
};

/**
 * GET /api/reports/cancel?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Menampilkan order cancelled + voided (alasan void)
 */
exports.cancelList = async (req, res) => {
  try {
    const now = new Date();
    const fromRaw = parseDate(req.query.from, now);
    const toRaw = parseDate(req.query.to, now);

    const from = startOfDay(fromRaw);
    const to = endOfDay(toRaw);

    const filter = {
      createdAt: { $gte: from, $lte: to },
      $or: [{ status: "cancelled" }, { isVoided: true }],
    };

    const rows = await Order.find(filter)
      .sort({ cancelledAt: -1, voidedAt: -1, createdAt: -1 })
      .lean();

    const mapped = rows.map((o) => ({
      _id: o._id,
      orderCode: o.orderCode || (o._id ? String(o._id).slice(-6).toUpperCase() : "-"),
      customerName: o.customerName || "-",
      paymentMethod: o.paymentMethod || "-",
      total: safeNumber(o.total),
      status: o.isVoided ? "voided" : (o.status || ""),
      reason: o.isVoided ? (o.voidReason || "-") : (o.cancelReason || "-"),
      createdAt: o.createdAt,
      cancelledAt: o.cancelledAt || null,
      voidedAt: o.voidedAt || null,
    }));

    return res.json({ range: { from, to }, items: mapped });
  } catch (e) {
    return res.status(500).json({ message: "Report cancel error", error: e.message });
  }
};
