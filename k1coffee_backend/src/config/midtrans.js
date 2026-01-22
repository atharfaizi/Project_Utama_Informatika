const midtransClient = require('midtrans-client');

const isProd = String(process.env.MIDTRANS_IS_PRODUCTION).toLowerCase() === 'true';

const snap = new midtransClient.Snap({
  isProduction: isProd, // false = sandbox
  serverKey: process.env.MIDTRANS_SERVER_KEY,
  clientKey: process.env.MIDTRANS_CLIENT_KEY,
});

module.exports = { snap };
