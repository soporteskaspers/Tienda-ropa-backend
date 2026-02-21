"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteVideoFromPlaylist = exports.reorderPlaylist = exports.addVideoToPlaylist = exports.getPlaylist = void 0;
const YouTubeVideo_1 = __importDefault(require("../models/YouTubeVideo"));
const youtubeUtils_1 = require("../utils/youtubeUtils");
/**
 * GET /api/playlist
 * Obtener lista de reproducción predeterminada
 */
const getPlaylist = async (req, res) => {
    try {
        const videos = await YouTubeVideo_1.default.find().sort({ order: 1 });
        res.json({
            success: true,
            data: videos
        });
    }
    catch (error) {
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
exports.getPlaylist = getPlaylist;
/**
 * POST /api/playlist
 * Agregar video a la lista predeterminada (requiere autenticación)
 */
const addVideoToPlaylist = async (req, res) => {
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
        if (!(0, youtubeUtils_1.validateYouTubeUrl)(videoUrl)) {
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
        const videoId = (0, youtubeUtils_1.extractVideoId)(videoUrl);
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
        const existingVideo = await YouTubeVideo_1.default.findOne({ videoId });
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
        const videoInfo = await (0, youtubeUtils_1.fetchVideoInfo)(videoId);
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
        const lastVideo = await YouTubeVideo_1.default.findOne().sort({ order: -1 });
        const newOrder = lastVideo ? lastVideo.order + 1 : 0;
        // Crear nuevo video
        const newVideo = new YouTubeVideo_1.default({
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
    }
    catch (error) {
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
exports.addVideoToPlaylist = addVideoToPlaylist;
/**
 * PUT /api/playlist/reorder
 * Reordenar videos en la lista (requiere autenticación)
 */
const reorderPlaylist = async (req, res) => {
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
        const updatePromises = videos.map(video => YouTubeVideo_1.default.findByIdAndUpdate(video.id, { order: video.order }, { new: true }));
        await Promise.all(updatePromises);
        // Obtener la lista actualizada
        const updatedVideos = await YouTubeVideo_1.default.find().sort({ order: 1 });
        res.json({
            success: true,
            data: updatedVideos
        });
    }
    catch (error) {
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
exports.reorderPlaylist = reorderPlaylist;
/**
 * DELETE /api/playlist/:id
 * Eliminar video de la lista (requiere autenticación)
 */
const deleteVideoFromPlaylist = async (req, res) => {
    try {
        const { id } = req.params;
        const video = await YouTubeVideo_1.default.findById(id);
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
        await YouTubeVideo_1.default.findByIdAndDelete(id);
        res.json({
            success: true,
            message: 'Video eliminado de la lista de reproducción'
        });
    }
    catch (error) {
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
exports.deleteVideoFromPlaylist = deleteVideoFromPlaylist;
