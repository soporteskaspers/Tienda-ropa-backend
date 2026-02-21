import { Router } from 'express';
import {
  getPlaylist,
  addVideoToPlaylist,
  reorderPlaylist,
  deleteVideoFromPlaylist
} from '../controllers/playlistController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.get('/', getPlaylist);
router.post('/', authenticateToken, addVideoToPlaylist);
router.put('/reorder', authenticateToken, reorderPlaylist);
router.delete('/:id', authenticateToken, deleteVideoFromPlaylist);

export default router;
