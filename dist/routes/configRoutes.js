"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const configController_1 = require("../controllers/configController");
const multer_1 = require("../config/multer");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = express_1.default.Router();
router.get('/payment', configController_1.getPaymentConfig);
router.put('/payment', authMiddleware_1.authenticateToken, configController_1.updatePaymentConfig);
router.post('/payment/qr', authMiddleware_1.authenticateToken, multer_1.uploadQRImage.single('qr'), configController_1.uploadQRImage);
router.get('/shipping', configController_1.getAllShippingConfigs);
router.post('/shipping', authMiddleware_1.authenticateToken, configController_1.createShippingConfig);
router.put('/shipping/:id', authMiddleware_1.authenticateToken, configController_1.updateShippingConfig);
router.delete('/shipping/:id', authMiddleware_1.authenticateToken, configController_1.deleteShippingConfig);
exports.default = router;
