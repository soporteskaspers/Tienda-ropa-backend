"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const orderController_1 = require("../controllers/orderController");
const multer_1 = require("../config/multer");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = express_1.default.Router();
router.post('/', orderController_1.createOrder);
router.post('/:orderId/payment-proof', multer_1.uploadPaymentProof.single('proof'), orderController_1.uploadPaymentProof);
router.get('/:id', orderController_1.getOrderById);
router.get('/', authMiddleware_1.authenticateToken, orderController_1.getAllOrders);
router.patch('/:id/status', authMiddleware_1.authenticateToken, orderController_1.updateOrderStatus);
exports.default = router;
