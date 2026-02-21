"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setMainImage = exports.deleteProductImage = exports.uploadProductImage = exports.deleteProduct = exports.updateProduct = exports.createProduct = exports.getProductById = exports.getAllProducts = void 0;
const Product_1 = __importDefault(require("../models/Product"));
const fileUtils_1 = require("../utils/fileUtils");
const getAllProducts = async (req, res) => {
    try {
        const products = await Product_1.default.find();
        res.status(200).json({
            success: true,
            data: products
        });
    }
    catch (error) {
        console.error('Get all products error:', error);
        res.status(500).json({
            success: false,
            error: {
                code: 'SERVER_ERROR',
                message: 'An error occurred while fetching products'
            }
        });
    }
};
exports.getAllProducts = getAllProducts;
const getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        const product = await Product_1.default.findById(id);
        if (!product) {
            res.status(404).json({
                success: false,
                error: {
                    code: 'PRODUCT_NOT_FOUND',
                    message: 'Product not found'
                }
            });
            return;
        }
        res.status(200).json({
            success: true,
            data: product
        });
    }
    catch (error) {
        console.error('Get product by id error:', error);
        res.status(500).json({
            success: false,
            error: {
                code: 'SERVER_ERROR',
                message: 'An error occurred while fetching the product'
            }
        });
    }
};
exports.getProductById = getProductById;
/**
 * POST /api/products
 * Crear un nuevo producto (requiere autenticación)
 * Requisitos: 5.2, 5.3
 */
const createProduct = async (req, res) => {
    try {
        const { name, description, price, category, stock } = req.body;
        // Validar campos obligatorios
        if (!name || !description || price === undefined || !category) {
            res.status(400).json({
                success: false,
                error: {
                    code: 'MISSING_FIELDS',
                    message: 'Name, description, price, and category are required'
                }
            });
            return;
        }
        // Validar categoría
        if (category !== 'polos' && category !== 'accesorios') {
            res.status(400).json({
                success: false,
                error: {
                    code: 'INVALID_CATEGORY',
                    message: 'Category must be either "polos" or "accesorios"'
                }
            });
            return;
        }
        // Validar precio
        if (typeof price !== 'number' || price < 0) {
            res.status(400).json({
                success: false,
                error: {
                    code: 'INVALID_PRICE',
                    message: 'Price must be a non-negative number'
                }
            });
            return;
        }
        // Validar stock si se proporciona
        if (stock !== undefined && (typeof stock !== 'number' || stock < 0 || !Number.isInteger(stock))) {
            res.status(400).json({
                success: false,
                error: {
                    code: 'INVALID_STOCK',
                    message: 'Stock must be a non-negative integer'
                }
            });
            return;
        }
        // Crear producto
        const product = new Product_1.default({
            name,
            description,
            price,
            category,
            stock: stock !== undefined ? stock : 0,
            images: []
        });
        await product.save();
        res.status(201).json({
            success: true,
            data: product
        });
    }
    catch (error) {
        console.error('Create product error:', error);
        res.status(500).json({
            success: false,
            error: {
                code: 'SERVER_ERROR',
                message: 'An error occurred while creating the product'
            }
        });
    }
};
exports.createProduct = createProduct;
/**
 * PUT /api/products/:id
 * Actualizar un producto (requiere autenticación)
 * Requisitos: 5.4, 5.5
 */
const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, price, category, stock } = req.body;
        // Buscar producto
        const product = await Product_1.default.findById(id);
        if (!product) {
            res.status(404).json({
                success: false,
                error: {
                    code: 'PRODUCT_NOT_FOUND',
                    message: 'Product not found'
                }
            });
            return;
        }
        // Validar categoría si se proporciona
        if (category && category !== 'polos' && category !== 'accesorios') {
            res.status(400).json({
                success: false,
                error: {
                    code: 'INVALID_CATEGORY',
                    message: 'Category must be either "polos" or "accesorios"'
                }
            });
            return;
        }
        // Validar precio si se proporciona
        if (price !== undefined && (typeof price !== 'number' || price < 0)) {
            res.status(400).json({
                success: false,
                error: {
                    code: 'INVALID_PRICE',
                    message: 'Price must be a non-negative number'
                }
            });
            return;
        }
        // Validar stock si se proporciona
        if (stock !== undefined && (typeof stock !== 'number' || stock < 0 || !Number.isInteger(stock))) {
            res.status(400).json({
                success: false,
                error: {
                    code: 'INVALID_STOCK',
                    message: 'Stock must be a non-negative integer'
                }
            });
            return;
        }
        // Actualizar campos
        if (name !== undefined)
            product.name = name;
        if (description !== undefined)
            product.description = description;
        if (price !== undefined)
            product.price = price;
        if (category !== undefined)
            product.category = category;
        if (stock !== undefined)
            product.stock = stock;
        await product.save();
        res.status(200).json({
            success: true,
            data: product
        });
    }
    catch (error) {
        console.error('Update product error:', error);
        res.status(500).json({
            success: false,
            error: {
                code: 'SERVER_ERROR',
                message: 'An error occurred while updating the product'
            }
        });
    }
};
exports.updateProduct = updateProduct;
/**
 * DELETE /api/products/:id
 * Eliminar un producto (requiere autenticación)
 * Requisitos: 5.6, 5.7, 13.5
 */
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const product = await Product_1.default.findByIdAndDelete(id);
        if (!product) {
            res.status(404).json({
                success: false,
                error: {
                    code: 'PRODUCT_NOT_FOUND',
                    message: 'Product not found'
                }
            });
            return;
        }
        // Eliminar imágenes asociadas del sistema de archivos
        if (product.images && product.images.length > 0) {
            const filenames = product.images.map(img => img.filename);
            (0, fileUtils_1.deleteFiles)(filenames);
        }
        res.status(200).json({
            success: true,
            message: 'Product deleted successfully'
        });
    }
    catch (error) {
        console.error('Delete product error:', error);
        res.status(500).json({
            success: false,
            error: {
                code: 'SERVER_ERROR',
                message: 'An error occurred while deleting the product'
            }
        });
    }
};
exports.deleteProduct = deleteProduct;
/**
 * POST /api/products/:id/images
 * Subir imágenes para un producto (requiere autenticación)
 * Requisitos: 6.1, 6.2
 */
const uploadProductImage = async (req, res) => {
    try {
        const { id } = req.params;
        const files = req.files;
        if (!files || files.length === 0) {
            res.status(400).json({
                success: false,
                error: {
                    code: 'NO_FILES',
                    message: 'No files were uploaded'
                }
            });
            return;
        }
        // Buscar producto
        const product = await Product_1.default.findById(id);
        if (!product) {
            res.status(404).json({
                success: false,
                error: {
                    code: 'PRODUCT_NOT_FOUND',
                    message: 'Product not found'
                }
            });
            return;
        }
        // Validar límite de imágenes (máximo 10)
        if (product.images.length + files.length > 10) {
            res.status(400).json({
                success: false,
                error: {
                    code: 'IMAGE_LIMIT_EXCEEDED',
                    message: 'Maximum 10 images per product allowed'
                }
            });
            return;
        }
        // Agregar imágenes al producto
        const newImages = files.map((file, index) => ({
            id: file.filename.split('.')[0], // UUID sin extensión
            url: `http://localhost:4000/uploads/products/${file.filename}`,
            filename: file.filename,
            order: product.images.length + index
        }));
        product.images.push(...newImages);
        // Si es la primera imagen, establecerla como principal
        if (!product.mainImageId && newImages.length > 0) {
            product.mainImageId = newImages[0].id;
        }
        await product.save();
        res.status(200).json({
            success: true,
            data: {
                imageUrls: newImages.map(img => img.url)
            }
        });
    }
    catch (error) {
        console.error('Upload product image error:', error);
        res.status(500).json({
            success: false,
            error: {
                code: 'SERVER_ERROR',
                message: 'An error occurred while uploading images'
            }
        });
    }
};
exports.uploadProductImage = uploadProductImage;
/**
 * DELETE /api/products/:id/images/:imageId
 * Eliminar una imagen de un producto (requiere autenticación)
 * Requisitos: 6.6
 */
const deleteProductImage = async (req, res) => {
    try {
        const { id, imageId } = req.params;
        // Buscar producto
        const product = await Product_1.default.findById(id);
        if (!product) {
            res.status(404).json({
                success: false,
                error: {
                    code: 'PRODUCT_NOT_FOUND',
                    message: 'Product not found'
                }
            });
            return;
        }
        // Verificar que la imagen existe
        const imageIndex = product.images.findIndex(img => img.id === imageId);
        if (imageIndex === -1) {
            res.status(404).json({
                success: false,
                error: {
                    code: 'IMAGE_NOT_FOUND',
                    message: 'Image not found'
                }
            });
            return;
        }
        // Verificar que no sea la única imagen
        if (product.images.length === 1) {
            res.status(400).json({
                success: false,
                error: {
                    code: 'LAST_IMAGE',
                    message: 'Cannot delete the last image of a product'
                }
            });
            return;
        }
        // Obtener el filename para eliminar el archivo físico
        const imageToDelete = product.images[imageIndex];
        // Eliminar imagen del array
        product.images.splice(imageIndex, 1);
        // Si era la imagen principal, establecer la primera como principal
        if (product.mainImageId === imageId && product.images.length > 0) {
            product.mainImageId = product.images[0].id;
        }
        await product.save();
        // Eliminar archivo físico del sistema de archivos
        (0, fileUtils_1.deleteFile)(imageToDelete.filename);
        res.status(200).json({
            success: true,
            message: 'Image deleted successfully'
        });
    }
    catch (error) {
        console.error('Delete product image error:', error);
        res.status(500).json({
            success: false,
            error: {
                code: 'SERVER_ERROR',
                message: 'An error occurred while deleting the image'
            }
        });
    }
};
exports.deleteProductImage = deleteProductImage;
/**
 * PUT /api/products/:id/main-image
 * Establecer imagen principal de un producto (requiere autenticación)
 * Requisitos: 6.5
 */
const setMainImage = async (req, res) => {
    try {
        const { id } = req.params;
        const { imageId } = req.body;
        if (!imageId) {
            res.status(400).json({
                success: false,
                error: {
                    code: 'MISSING_IMAGE_ID',
                    message: 'Image ID is required'
                }
            });
            return;
        }
        // Buscar producto
        const product = await Product_1.default.findById(id);
        if (!product) {
            res.status(404).json({
                success: false,
                error: {
                    code: 'PRODUCT_NOT_FOUND',
                    message: 'Product not found'
                }
            });
            return;
        }
        // Verificar que la imagen existe
        const imageExists = product.images.some(img => img.id === imageId);
        if (!imageExists) {
            res.status(404).json({
                success: false,
                error: {
                    code: 'IMAGE_NOT_FOUND',
                    message: 'Image not found in product'
                }
            });
            return;
        }
        // Establecer como imagen principal
        product.mainImageId = imageId;
        await product.save();
        res.status(200).json({
            success: true,
            data: product
        });
    }
    catch (error) {
        console.error('Set main image error:', error);
        res.status(500).json({
            success: false,
            error: {
                code: 'SERVER_ERROR',
                message: 'An error occurred while setting the main image'
            }
        });
    }
};
exports.setMainImage = setMainImage;
