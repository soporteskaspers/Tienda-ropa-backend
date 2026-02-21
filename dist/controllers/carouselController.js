"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCarouselItem = exports.reorderCarouselItems = exports.addCarouselItem = exports.getCarouselItems = exports.uploadCarouselMedia = void 0;
const CarouselItem_1 = __importDefault(require("../models/CarouselItem"));
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
const promises_1 = __importDefault(require("fs/promises"));
const storage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/carousel/');
    },
    filename: (req, file, cb) => {
        const uniqueName = `${crypto_1.default.randomUUID()}${path_1.default.extname(file.originalname)}`;
        cb(null, uniqueName);
    }
});
const mediaFileFilter = (req, file, cb) => {
    const allowedMimeTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'video/mp4',
        'video/webm'
    ];
    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new Error('Invalid file format. Only JPG, PNG, WebP, MP4, and WebM are allowed.'));
    }
};
exports.uploadCarouselMedia = (0, multer_1.default)({
    storage: storage,
    fileFilter: mediaFileFilter,
    limits: {
        fileSize: 20 * 1024 * 1024
    }
});
const getCarouselItems = async (req, res) => {
    try {
        const items = await CarouselItem_1.default.find().sort({ order: 1 });
        res.json({
            success: true,
            data: items
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: {
                code: 'SERVER_ERROR',
                message: 'Error fetching carousel items',
                details: error
            }
        });
    }
};
exports.getCarouselItems = getCarouselItems;
// POST /api/carousel - Agregar elemento al carrusel (requiere autenticación)
const addCarouselItem = async (req, res) => {
    try {
        if (!req.file) {
            res.status(400).json({
                success: false,
                error: {
                    code: 'MISSING_FILE',
                    message: 'No file uploaded'
                }
            });
            return;
        }
        // Determinar el tipo basado en el mimetype
        const type = req.file.mimetype.startsWith('image/') ? 'image' : 'video';
        // Obtener el orden más alto actual y agregar 1
        const maxOrderItem = await CarouselItem_1.default.findOne().sort({ order: -1 });
        const order = maxOrderItem ? maxOrderItem.order + 1 : 0;
        // Crear nuevo elemento del carrusel
        const carouselItem = new CarouselItem_1.default({
            type,
            url: `http://localhost:4000/uploads/carousel/${req.file.filename}`,
            filename: req.file.filename,
            alt: req.body.alt || '',
            order
        });
        await carouselItem.save();
        res.status(201).json({
            success: true,
            data: carouselItem
        });
    }
    catch (error) {
        // Si hay error, eliminar el archivo subido
        if (req.file) {
            try {
                await promises_1.default.unlink(path_1.default.join('uploads/carousel', req.file.filename));
            }
            catch (unlinkError) {
                console.error('Error deleting file:', unlinkError);
            }
        }
        res.status(500).json({
            success: false,
            error: {
                code: 'SERVER_ERROR',
                message: 'Error adding carousel item',
                details: error
            }
        });
    }
};
exports.addCarouselItem = addCarouselItem;
// PUT /api/carousel/reorder - Reordenar elementos del carrusel (requiere autenticación)
const reorderCarouselItems = async (req, res) => {
    try {
        const { items } = req.body;
        if (!items || !Array.isArray(items)) {
            res.status(400).json({
                success: false,
                error: {
                    code: 'INVALID_INPUT',
                    message: 'Items array is required'
                }
            });
            return;
        }
        // Validar que todos los items tengan id y order
        for (const item of items) {
            if (!item.id || typeof item.order !== 'number') {
                res.status(400).json({
                    success: false,
                    error: {
                        code: 'INVALID_INPUT',
                        message: 'Each item must have id and order'
                    }
                });
                return;
            }
        }
        // Actualizar el orden de cada elemento
        const updatePromises = items.map(item => CarouselItem_1.default.findByIdAndUpdate(item.id, { order: item.order }, { new: true }));
        await Promise.all(updatePromises);
        // Obtener todos los elementos actualizados
        const updatedItems = await CarouselItem_1.default.find().sort({ order: 1 });
        res.json({
            success: true,
            data: updatedItems
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: {
                code: 'SERVER_ERROR',
                message: 'Error reordering carousel items',
                details: error
            }
        });
    }
};
exports.reorderCarouselItems = reorderCarouselItems;
// DELETE /api/carousel/:id - Eliminar elemento del carrusel (requiere autenticación)
const deleteCarouselItem = async (req, res) => {
    try {
        const { id } = req.params;
        const item = await CarouselItem_1.default.findById(id);
        if (!item) {
            res.status(404).json({
                success: false,
                error: {
                    code: 'NOT_FOUND',
                    message: 'Carousel item not found'
                }
            });
            return;
        }
        // Eliminar el archivo del sistema de archivos
        try {
            await promises_1.default.unlink(path_1.default.join('uploads/carousel', item.filename));
        }
        catch (unlinkError) {
            console.error('Error deleting file:', unlinkError);
            // Continuar con la eliminación del registro aunque falle la eliminación del archivo
        }
        // Eliminar el elemento de la base de datos
        await CarouselItem_1.default.findByIdAndDelete(id);
        res.json({
            success: true,
            message: 'Carousel item deleted successfully'
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: {
                code: 'SERVER_ERROR',
                message: 'Error deleting carousel item',
                details: error
            }
        });
    }
};
exports.deleteCarouselItem = deleteCarouselItem;
