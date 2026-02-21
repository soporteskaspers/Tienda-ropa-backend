import express from 'express';
import {
  getPaymentConfig,
  updatePaymentConfig,
  uploadQRImage,
  getAllShippingConfigs,
  createShippingConfig,
  updateShippingConfig,
  deleteShippingConfig
} from '../controllers/configController';
import { uploadQRImage as uploadMiddleware } from '../config/multer';
import { authenticateToken } from '../middleware/authMiddleware';

const router = express.Router();

router.get('/payment', getPaymentConfig);
router.put('/payment', authenticateToken, updatePaymentConfig);
router.post('/payment/qr', authenticateToken, uploadMiddleware.single('qr'), uploadQRImage);

router.get('/shipping', getAllShippingConfigs);
router.post('/shipping', authenticateToken, createShippingConfig);
router.put('/shipping/:id', authenticateToken, updateShippingConfig);
router.delete('/shipping/:id', authenticateToken, deleteShippingConfig);

export default router;
