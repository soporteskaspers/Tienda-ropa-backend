import { Request, Response } from 'express';
import CarouselItem from '../models/CarouselItem';
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs/promises';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/carousel/');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${crypto.randomUUID()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const mediaFileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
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
  } else {
    cb(new Error('Invalid file format. Only JPG, PNG, WebP, MP4, and WebM are allowed.'));
  }
};

export const uploadCarouselMedia = multer({
  storage: storage,
  fileFilter: mediaFileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024
  }
});

export const getCarouselItems = async (req: Request, res: Response): Promise<void> => {
  try {
    const items = await CarouselItem.find().sort({ order: 1 });
    res.json({
      success: true,
      data: items
    });
  } catch (error) {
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

// POST /api/carousel - Agregar elemento al carrusel (requiere autenticación)
export const addCarouselItem = async (req: Request, res: Response): Promise<void> => {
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
    const maxOrderItem = await CarouselItem.findOne().sort({ order: -1 });
    const order = maxOrderItem ? maxOrderItem.order + 1 : 0;

    // Crear nuevo elemento del carrusel
    const carouselItem = new CarouselItem({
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
  } catch (error) {
    // Si hay error, eliminar el archivo subido
    if (req.file) {
      try {
        await fs.unlink(path.join('uploads/carousel', req.file.filename));
      } catch (unlinkError) {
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

// PUT /api/carousel/reorder - Reordenar elementos del carrusel (requiere autenticación)
export const reorderCarouselItems = async (req: Request, res: Response): Promise<void> => {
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
    const updatePromises = items.map(item =>
      CarouselItem.findByIdAndUpdate(item.id, { order: item.order }, { new: true })
    );

    await Promise.all(updatePromises);

    // Obtener todos los elementos actualizados
    const updatedItems = await CarouselItem.find().sort({ order: 1 });

    res.json({
      success: true,
      data: updatedItems
    });
  } catch (error) {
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

// DELETE /api/carousel/:id - Eliminar elemento del carrusel (requiere autenticación)
export const deleteCarouselItem = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const item = await CarouselItem.findById(id);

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
      await fs.unlink(path.join('uploads/carousel', item.filename));
    } catch (unlinkError) {
      console.error('Error deleting file:', unlinkError);
      // Continuar con la eliminación del registro aunque falle la eliminación del archivo
    }

    // Eliminar el elemento de la base de datos
    await CarouselItem.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Carousel item deleted successfully'
    });
  } catch (error) {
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
