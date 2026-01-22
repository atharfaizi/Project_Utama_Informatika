// src/app.js
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();

// middleware harus di atas routes
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// static uploads
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

// routes
app.use("/api/menu", require("./routes/menu.routes"));
app.use("/api/orders", require("./routes/order.routes"));
app.use("/api/payments", require("./routes/payment.routes"));
app.use("/api/reports", require("./routes/report.routes"));
app.use("/api/admin", require("./routes/admin.routes"));

app.get("/", (req, res) => {
  res.json({ ok: true, message: "K1 Coffee API running" });
});

module.exports = app;
