import { Router } from 'express';
import {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
  deleteProductImage,
  setMainImage
} from '../controllers/productController';
import { authenticateToken } from '../middleware/authMiddleware';
import { uploadProductImages } from '../config/multer';

const router = Router();

router.get('/', getAllProducts);
router.get('/:id', getProductById);
router.post('/', authenticateToken, createProduct);
router.put('/:id', authenticateToken, updateProduct);
router.delete('/:id', authenticateToken, deleteProduct);
router.post('/:id/images', authenticateToken, uploadProductImages.array('images', 10), uploadProductImage);
router.delete('/:id/images/:imageId', authenticateToken, deleteProductImage);
router.put('/:id/main-image', authenticateToken, setMainImage);

export default router;
