const router = require('express').Router();
const c = require('../controllers/payment.controller');

router.post('/midtrans/snap', c.createSnapTransaction);

// webhook dari Midtrans (set paidAt otomatis)
router.post('/midtrans/webhook', c.midtransWebhook);

module.exports = router;
