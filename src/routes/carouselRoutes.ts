import express from 'express';
import {
  getCarouselItems,
  addCarouselItem,
  reorderCarouselItems,
  deleteCarouselItem,
  uploadCarouselMedia
} from '../controllers/carouselController';
import { authenticateToken } from '../middleware/authMiddleware';
import multer from 'multer';

const router = express.Router();

router.get('/', getCarouselItems);

router.post('/', authenticateToken, (req, res, next) => {
  uploadCarouselMedia.single('file')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'UPLOAD_ERROR',
          message: err.message
        }
      });
    } else if (err) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_FILE',
          message: err.message
        }
      });
    }
    next();
  });
}, addCarouselItem);

router.put('/reorder', authenticateToken, reorderCarouselItems);
router.delete('/:id', authenticateToken, deleteCarouselItem);

export default router;
