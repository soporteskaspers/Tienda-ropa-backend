import { Request, Response } from 'express';
import YouTubeVideo from '../models/YouTubeVideo';
import { validateYouTubeUrl, extractVideoId, fetchVideoInfo } from '../utils/youtubeUtils';

/**
 * GET /api/playlist
 * Obtener lista de reproducción predeterminada
 */
export const getPlaylist = async (req: Request, res: Response): Promise<void> => {
  try {
    const videos = await YouTubeVideo.find().sort({ order: 1 });
    
    res.json({
      success: true,
      data: videos
    });
  } catch (error) {
    console.error('Error fetching playlist:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Error al obtener la lista de reproducción'
      }
    });
  }
};

/**
 * POST /api/playlist
 * Agregar video a la lista predeterminada (requiere autenticación)
 */
export const addVideoToPlaylist = async (req: Request, res: Response): Promise<void> => {
  try {
    const { videoUrl } = req.body;

    // Validar que se proporcionó la URL
    if (!videoUrl) {
      res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_URL',
          message: 'La URL del video es requerida'
        }
      });
      return;
    }

    // Validar formato de URL de YouTube
    if (!validateYouTubeUrl(videoUrl)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_URL',
          message: 'URL de YouTube inválida'
        }
      });
      return;
    }

    // Extraer videoId
    const videoId = extractVideoId(videoUrl);
    if (!videoId) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_VIDEO_ID',
          message: 'No se pudo extraer el ID del video'
        }
      });
      return;
    }

    // Verificar si el video ya existe
    const existingVideo = await YouTubeVideo.findOne({ videoId });
    if (existingVideo) {
      res.status(409).json({
        success: false,
        error: {
          code: 'VIDEO_EXISTS',
          message: 'Este video ya está en la lista de reproducción'
        }
      });
      return;
    }

    // Obtener información del video desde YouTube API
    const videoInfo = await fetchVideoInfo(videoId);
    if (!videoInfo) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VIDEO_NOT_FOUND',
          message: 'No se pudo obtener información del video'
        }
      });
      return;
    }

    // Obtener el orden más alto actual
    const lastVideo = await YouTubeVideo.findOne().sort({ order: -1 });
    const newOrder = lastVideo ? lastVideo.order + 1 : 0;

    // Crear nuevo video
    const newVideo = new YouTubeVideo({
      videoId,
      title: videoInfo.title,
      duration: videoInfo.duration,
      thumbnailUrl: videoInfo.thumbnailUrl,
      order: newOrder
    });

    await newVideo.save();

    res.status(201).json({
      success: true,
      data: newVideo
    });
  } catch (error) {
    console.error('Error adding video to playlist:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Error al agregar el video a la lista'
      }
    });
  }
};

/**
 * PUT /api/playlist/reorder
 * Reordenar videos en la lista (requiere autenticación)
 */
export const reorderPlaylist = async (req: Request, res: Response): Promise<void> => {
  try {
    const { videos } = req.body;

    // Validar que se proporcionó el array de videos
    if (!videos || !Array.isArray(videos)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_INPUT',
          message: 'Se requiere un array de videos con id y order'
        }
      });
      return;
    }

    // Validar estructura de cada video
    for (const video of videos) {
      if (!video.id || typeof video.order !== 'number') {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_VIDEO_DATA',
            message: 'Cada video debe tener id y order'
          }
        });
        return;
      }
    }

    // Actualizar el orden de cada video
    const updatePromises = videos.map(video =>
      YouTubeVideo.findByIdAndUpdate(
        video.id,
        { order: video.order },
        { new: true }
      )
    );

    await Promise.all(updatePromises);

    // Obtener la lista actualizada
    const updatedVideos = await YouTubeVideo.find().sort({ order: 1 });

    res.json({
      success: true,
      data: updatedVideos
    });
  } catch (error) {
    console.error('Error reordering playlist:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Error al reordenar la lista de reproducción'
      }
    });
  }
};

/**
 * DELETE /api/playlist/:id
 * Eliminar video de la lista (requiere autenticación)
 */
export const deleteVideoFromPlaylist = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const video = await YouTubeVideo.findById(id);
    
    if (!video) {
      res.status(404).json({
        success: false,
        error: {
          code: 'VIDEO_NOT_FOUND',
          message: 'Video no encontrado'
        }
      });
      return;
    }

    await YouTubeVideo.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Video eliminado de la lista de reproducción'
    });
  } catch (error) {
    console.error('Error deleting video from playlist:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'Error al eliminar el video'
      }
    });
  }
};
