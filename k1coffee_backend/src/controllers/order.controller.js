// src/controllers/order.controller.js
const Order = require("../models/Order");

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfToday() {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
}

function queueKeyToday() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function emitOrderNew(req, order) {
  const io = req.app.get("io");
  if (!io) return;
  io.emit("order:new", order);
}

function emitOrderUpdated(req, order) {
  const io = req.app.get("io");
  if (!io) return;

  // update ke POS (list)
  io.emit("order:updated", order);

  // update ke customer yg sedang track order ini
  io.to(`order:${order._id}`).emit("order:updated", order);
}

/**
 * POST /api/orders
 * body: { items, total, subtotal, tax, customerName, customerPhone, paymentMethod }
 * paymentMethod: cash | transfer | qris
 * status awal: pending (paidAt null)
 */
exports.createOrder = async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      items,
      subtotal,
      tax,
      total,
      paymentMethod,
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Items tidak boleh kosong" });
    }

    const totalNum = Number(total);
    const subtotalNum = Number(subtotal);
    const taxNum = Number(tax);

    if (!Number.isFinite(totalNum) || totalNum <= 0) {
      return res.status(400).json({ message: "Total tidak valid" });
    }

    const key = queueKeyToday();

    // nomor antrian harian berdasarkan key hari ini
    const countToday = await Order.countDocuments({ queueKey: key });
    const queueNumber = countToday + 1;

    const pm = String(paymentMethod || "cash").toLowerCase();
    const allowedPm = ["cash", "transfer", "qris"];
    const finalPm = allowedPm.includes(pm) ? pm : "cash";

    const order = await Order.create({
      customerName: customerName ?? "Guest",
      customerPhone: customerPhone ?? "",

      items,

      subtotal: Number.isFinite(subtotalNum) ? subtotalNum : totalNum,
      tax: Number.isFinite(taxNum) ? taxNum : 0,
      total: totalNum,

      paymentMethod: finalPm,
      status: "pending",
      paidAt: null,

      queueNumber,
      queueKey: key,
    });

    emitOrderNew(req, order);
    return res.status(201).json(order);
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Gagal membuat order", error: err.message });
  }
};

/**
 * GET /api/orders?status=&today=true
 */
exports.getOrders = async (req, res) => {
  try {
    const { status, today } = req.query;

    const filter = {};
    if (status) filter.status = status;

    if (today === "true") {
      filter.createdAt = { $gte: startOfToday(), $lte: endOfToday() };
    }

    let sort = { createdAt: -1 };
    if (status === "done") sort = { doneAt: -1, createdAt: -1 };
    if (status === "cancelled") sort = { cancelledAt: -1, createdAt: -1 };

    const orders = await Order.find(filter).sort(sort);
    return res.json(orders);
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Gagal mengambil orders", error: err.message });
  }
};

/**
 * GET /api/orders/:id
 */
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order tidak ditemukan" });
    return res.json(order);
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Gagal mengambil order", error: err.message });
  }
};

/**
 * PATCH /api/orders/:id/status
 * body: { status }
 * allowed: pending | paid | processing | ready | done | cancelled
 *
 * NOTE:
 * - paidAt: di-set ketika status -> paid
 * - untuk paymentMethod transfer/qris: paidAt idealnya dari webhook midtrans,
 *   tapi tetap aman kalau admin ingin set manual (optional).
 */
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body || {};
    const allowed = ["pending", "paid", "processing", "ready", "done", "cancelled"];

    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Status tidak valid" });
    }

    const patch = { status };
    const now = new Date();

    if (status === "paid") patch.paidAt = now;
    if (status === "processing") patch.processingAt = now;
    if (status === "ready") patch.readyAt = now;

    if (status === "done") {
      patch.doneAt = now;
      patch.cancelledAt = null;
    }

    if (status === "cancelled") {
      patch.cancelledAt = now;
      patch.doneAt = null;
    }

    const updated = await Order.findByIdAndUpdate(req.params.id, patch, { new: true });
    if (!updated) return res.status(404).json({ message: "Order tidak ditemukan" });

    emitOrderUpdated(req, updated);
    return res.json(updated);
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Gagal update status", error: err.message });
  }
};

/**
 * PATCH /api/orders/:id/cancel
 * hanya pending yang bisa cancel
 */
exports.cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order tidak ditemukan" });

    if (order.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Hanya order pending yang bisa dibatalkan" });
    }

    order.status = "cancelled";
    order.cancelledAt = new Date();
    order.doneAt = null;
    await order.save();

    emitOrderUpdated(req, order);
    return res.json(order);
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Gagal cancel order", error: err.message });
  }
};

/**
 * DELETE /api/orders/:id
 * hanya pending/cancelled yang boleh delete
 */
exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order tidak ditemukan" });

    if (!["pending", "cancelled"].includes(order.status)) {
      return res
        .status(400)
        .json({ message: "Order paid/processing/ready/done tidak boleh dihapus" });
    }

    await Order.deleteOne({ _id: order._id });

    const io = req.app.get("io");
    io?.emit("order:deleted", { _id: order._id });

    return res.json({ message: "Order dihapus" });
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Gagal delete order", error: err.message });
  }
};

/**
 * PATCH /api/orders/:id/void
 * hanya done yang boleh void/refund
 */
exports.voidOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const reason = String(req.body?.reason || "").trim();
    if (!reason) return res.status(400).json({ message: "Alasan void/refund wajib diisi" });

    const order = await Order.findById(id);
    if (!order) return res.status(404).json({ message: "Order tidak ditemukan" });

    const st = String(order.status || "").toLowerCase();
    if (st !== "done") {
      return res
        .status(400)
        .json({ message: "Void/refund hanya boleh untuk order status done" });
    }
    if (order.isVoided) {
      return res
        .status(400)
        .json({ message: "Order ini sudah pernah di-void/refund" });
    }

    order.isVoided = true;
    order.voidReason = reason;
    order.voidedAt = new Date();
    await order.save();

    // realtime (biar web admin langsung pindah tab cancel)
    emitOrderUpdated(req, order);

    return res.json({ ok: true, message: "Order berhasil di-void/refund", order });
  } catch (e) {
    return res.status(500).json({ message: "Void order error", error: e.message });
  }
};

/**
 * PATCH /api/orders/:id/mark-paid
 * khusus CASH: kasir ACC baru set paidAt
 */
exports.markPaidCash = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order tidak ditemukan" });

    if (String(order.paymentMethod || "").toLowerCase() !== "cash") {
      return res.status(400).json({ message: "Hanya untuk order CASH" });
    }

    if (order.paidAt) {
      return res.status(400).json({ message: "Order ini sudah PAID" });
    }

    order.paidAt = new Date();
    order.status = "paid";
    await order.save();

    emitOrderUpdated(req, order);
    return res.json(order);
  } catch (e) {
    return res.status(500).json({ message: "Mark paid error", error: e.message });
  }
};
