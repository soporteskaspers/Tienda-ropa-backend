import express from 'express';
import { 
  createOrder, 
  uploadPaymentProof, 
  getAllOrders, 
  getOrderById, 
  updateOrderStatus 
} from '../controllers/orderController';
import { uploadPaymentProof as uploadMiddleware } from '../config/multer';
import { authenticateToken } from '../middleware/authMiddleware';

const router = express.Router();

router.post('/', createOrder);
router.post('/:orderId/payment-proof', uploadMiddleware.single('proof'), uploadPaymentProof);
router.get('/:id', getOrderById);
router.get('/', authenticateToken, getAllOrders);
router.patch('/:id/status', authenticateToken, updateOrderStatus);

export default router;
