// controllers/payment.controller.js
const crypto = require("crypto");
const Order = require("../models/Order");
const { snap } = require("../config/midtrans");

function sha512(input) {
  return crypto.createHash("sha512").update(input).digest("hex");
}

function emitOrderUpdated(req, order) {
  const io = req.app.get("io");
  if (!io) return;
  io.emit("order:updated", order); // update POS/list
  io.to(`order:${order._id}`).emit("order:updated", order); // update customer track
}

// POST /api/payments/midtrans/snap
exports.createSnapTransaction = async (req, res) => {
  try {
    const { orderId } = req.body || {};
    if (!orderId) return res.status(400).json({ message: "orderId wajib" });

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order tidak ditemukan" });

    // kalau sudah cancelled/done, jangan bikin snap lagi
    if (order.status === "done" || order.status === "cancelled") {
      return res.status(400).json({ message: `Order sudah ${order.status}` });
    }

    // Midtrans butuh order_id unik
    if (!order.midtransOrderId || !String(order.midtransOrderId).trim()) {
      const short = order._id.toString().slice(-6);
      const q = order.queueNumber || 0;
      order.midtransOrderId = `K1-${q}-${short}`;
    }

    const item_details = (order.items || []).map((it, idx) => ({
      id:
        it.menuId && String(it.menuId).trim()
          ? String(it.menuId)
          : `item-${idx + 1}`,
      price: Number(it.unitPrice) || 0,
      quantity: Number(it.qty) || 1,
      name: String(it.name || "Item").slice(0, 50),
    }));

    const gross = Number(order.total) || 0;
    if (gross <= 0) return res.status(400).json({ message: "Total tidak valid" });

    const params = {
      transaction_details: {
        order_id: order.midtransOrderId,
        gross_amount: gross,
      },
      item_details,
      customer_details: {
        first_name: String(order.customerName || "Customer").slice(0, 50),
        phone: String(order.customerPhone || ""),
      },
    };

    const trx = await snap.createTransaction(params);

    order.snapToken = trx.token || "";
    order.snapRedirectUrl = trx.redirect_url || "";
    await order.save();

    emitOrderUpdated(req, order);

    return res.json({
      orderId: order._id,
      midtransOrderId: order.midtransOrderId,
      token: order.snapToken,
      redirectUrl: order.snapRedirectUrl,
    });
  } catch (err) {
    return res.status(500).json({ message: "Gagal create Snap", error: err.message });
  }
};

// POST /api/payments/midtrans/webhook
exports.midtransWebhook = async (req, res) => {
  try {
    const notif = req.body || {};

    const order_id = String(notif.order_id || "");
    const status_code = String(notif.status_code || "");
    const gross_amount = String(notif.gross_amount || "");
    const signature_key = String(notif.signature_key || "");

    if (!order_id || !status_code || !gross_amount || !signature_key) {
      return res.status(400).json({ message: "Payload webhook tidak lengkap" });
    }

    // Verifikasi signature Midtrans
    const expected = sha512(
      order_id + status_code + gross_amount + process.env.MIDTRANS_SERVER_KEY
    );
    if (expected !== signature_key) {
      return res.status(401).json({ message: "Invalid signature" });
    }

    const transaction_status = String(notif.transaction_status || "");
    const payment_type = String(notif.payment_type || "");
    const settlement_time = notif.settlement_time
      ? new Date(notif.settlement_time)
      : null;

    const order = await Order.findOne({ midtransOrderId: order_id });
    if (!order) {
      return res
        .status(404)
        .json({ message: "Order tidak ditemukan (midtransOrderId)" });
    }

    order.paymentType = payment_type;

    // mapping status Midtrans -> status app
    if (transaction_status === "settlement" || transaction_status === "capture") {
      order.status = "paid";
      if (!order.paidAt) order.paidAt = settlement_time || new Date();
    } else if (transaction_status === "pending") {
      order.status = "pending";
    } else if (["expire", "cancel", "deny"].includes(transaction_status)) {
      order.status = "cancelled";
      if (!order.cancelledAt) order.cancelledAt = new Date();
    }

    await order.save();

    // ✅ realtime update ke POS + customer
    emitOrderUpdated(req, order);

    return res.json({ message: "OK" });
  } catch (err) {
    return res.status(500).json({ message: "Webhook error", error: err.message });
  }
};
