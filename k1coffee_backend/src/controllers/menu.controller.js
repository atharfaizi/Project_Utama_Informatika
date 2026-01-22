const Menu = require("../models/Menu");

exports.getMenus = async (req, res) => {
  try {
    const menus = await Menu.find().sort({ createdAt: -1 });
    res.json(menus);
  } catch (e) {
    res.status(500).json({ message: "Gagal mengambil menu", error: e.message });
  }
};

exports.createMenu = async (req, res) => {
  try {
    const { name, category, price, description, imageUrl, isAvailable } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ message: "name dan price wajib diisi" });
    }

    const doc = await Menu.create({
      name: String(name).trim(),
      category: category || "coffee",
      price: Number(price),
      description: description || "",
      imageUrl: imageUrl || "",
      isAvailable: isAvailable ?? true,
    });

    res.status(201).json(doc);
  } catch (e) {
    res.status(500).json({ message: "Gagal tambah menu", error: e.message });
  }
};

exports.updateMenu = async (req, res) => {
  try {
    const { id } = req.params;

    const payload = {};
    const fields = ["name", "category", "price", "description", "imageUrl", "isAvailable"];
    for (const f of fields) {
      if (req.body[f] !== undefined) payload[f] = req.body[f];
    }

    if (payload.price !== undefined) payload.price = Number(payload.price);
    if (payload.isAvailable !== undefined) payload.isAvailable = !!payload.isAvailable;

    const updated = await Menu.findByIdAndUpdate(id, payload, { new: true });
    if (!updated) return res.status(404).json({ message: "Menu tidak ditemukan" });

    res.json(updated);
  } catch (e) {
    res.status(500).json({ message: "Gagal update menu", error: e.message });
  }
};

exports.deleteMenu = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Menu.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Menu tidak ditemukan" });

    res.json({ ok: true, message: "Menu dihapus" });
  } catch (e) {
    res.status(500).json({ message: "Gagal hapus menu", error: e.message });
  }
};

// ✅ toggle ready/sold: pakai isAvailable
exports.setAvailability = async (req, res) => {
  try {
    const { id } = req.params;
    const { isAvailable } = req.body;

    const updated = await Menu.findByIdAndUpdate(
      id,
      { isAvailable: !!isAvailable },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: "Menu tidak ditemukan" });
    res.json(updated);
  } catch (e) {
    res.status(500).json({ message: "Gagal ubah availability", error: e.message });
  }
};
