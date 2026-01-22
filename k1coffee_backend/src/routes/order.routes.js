const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/order.controller');

router.post('/', ctrl.createOrder);
router.get('/', ctrl.getOrders);
router.get('/:id', ctrl.getOrderById);

router.patch('/:id/status', ctrl.updateOrderStatus);
router.patch('/:id/cancel', ctrl.cancelOrder);
router.patch('/:id/void', ctrl.voidOrder); // ✅ tambahan (refund/void)
router.delete('/:id', ctrl.deleteOrder);
router.patch("/:id/mark-paid", ctrl.markPaidCash);

module.exports = router;
