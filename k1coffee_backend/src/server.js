// src/server.js
require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");

const app = require("./app");
const connectDB = require("./config/db");

connectDB();

const PORT = process.env.PORT || 4000;

// HTTP server (required for Socket.IO)
const server = http.createServer(app);

// Socket.IO
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
  },
});

// biar controller bisa akses: req.app.get("io")
app.set("io", io);

io.on("connection", (socket) => {
  // Customer join room untuk track order realtime
  socket.on("join:order", (orderId) => {
    if (orderId) socket.join(`order:${orderId}`);
  });

  socket.on("leave:order", (orderId) => {
    if (orderId) socket.leave(`order:${orderId}`);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on:`);
  console.log(`- Local:   http://localhost:${PORT}`);
  console.log(`- Network: http://${getLocalIP()}:${PORT}`);
});

// helper: tampilkan IP LAN (opsional, aman)
function getLocalIP() {
  try {
    const os = require("os");
    const nets = os.networkInterfaces();
    for (const name of Object.keys(nets)) {
      for (const net of nets[name]) {
        if (net.family === "IPv4" && !net.internal) return net.address;
      }
    }
  } catch (_) {}
  return "YOUR_LAN_IP";
}
