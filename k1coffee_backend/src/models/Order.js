const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    menuId: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    qty: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, default: '' },
    options: { type: Object, default: {} }, // size/isHot/ice/extraShot/lessSugar dll
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    customerName: { type: String, default: 'Guest', trim: true },
    customerPhone: { type: String, default: '', trim: true },

    items: { type: [orderItemSchema], required: true },

    subtotal: { type: Number, required: true, min: 0 },
    tax: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },

    paymentMethod: { type: String, default: 'cash' }, // cash/qris/bank_transfer

    status: {
      type: String,
      enum: ['pending', 'paid', 'processing', 'ready', 'done', 'cancelled'],
      default: 'pending',
      index: true,
    },

    // ✅ Midtrans tracking
    midtransOrderId: { type: String, default: '' },
    snapToken: { type: String, default: '' },
    snapRedirectUrl: { type: String, default: '' },
    paymentType: { type: String, default: '' }, // qris/bank_transfer/gopay/etc
    paidAt: { type: Date, default: null },   // kalau belum ada


    // ✅ timestamps per status (tidak di-reset biar histori aman)
    paidAt: { type: Date, default: null, index: true },
    processingAt: { type: Date, default: null },
    readyAt: { type: Date, default: null },
    doneAt: { type: Date, default: null, index: true },
    cancelledAt: { type: Date, default: null },

    // ✅ antrian harian
    queueNumber: { type: Number, default: 0 },
    queueKey: { type: String, default: '', index: true }, // YYYY-MM-DD
  },
  { timestamps: true }
);

// ✅ auto set timestamp saat status berubah (tanpa “menghapus” timestamp lama)
orderSchema.pre('save', function (next) {
  if (!this.isModified('status')) return next();

  const now = new Date();
  const s = this.status;

  if (s === 'paid' && !this.paidAt) this.paidAt = now;
  if (s === 'processing' && !this.processingAt) this.processingAt = now;
  if (s === 'ready' && !this.readyAt) this.readyAt = now;

  if (s === 'done' && !this.doneAt) this.doneAt = now;
  if (s === 'cancelled' && !this.cancelledAt) this.cancelledAt = now;

  next();
});

orderSchema.index({ status: 1, createdAt: 1 });
orderSchema.index({ status: 1, doneAt: 1 });
orderSchema.index({ queueKey: 1, queueNumber: 1 });

module.exports = mongoose.model('Order', orderSchema);
