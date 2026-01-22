// models/Menu.js
const mongoose = require('mongoose');

const menuSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true },
    category: {
      type: String,
      enum: ['coffee', 'milkbased', 'mocktail', 'tea', 'snack'],
      required: true
    },
    description: { type: String, default: '' },
    imageUrl: { type: String, default: '' },

    // ✅ soldout/ready
    isAvailable: { type: Boolean, default: true },

    isBestSeller: { type: Boolean, default: false },
    isNewItem: { type: Boolean, default: false },
    isRecommended: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Menu', menuSchema);
