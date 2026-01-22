const router = require("express").Router();
const jwt = require("jsonwebtoken");

router.post("/login", (req, res) => {
  try {
    const { email, password } = req.body || {};
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPass = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      return res.status(400).json({ message: "Email & password wajib diisi" });
    }

    if (email.trim() !== adminEmail || password !== adminPass) {
      return res.status(401).json({ message: "Email atau password salah" });
    }

    const payload = { role: "admin", email: adminEmail };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "7d" });

    return res.status(200).json({
      token,
      user: { role: "admin", email: adminEmail },
    });
  } catch (e) {
    return res.status(500).json({ message: "Login error", error: e.message });
  }
});

module.exports = router;
