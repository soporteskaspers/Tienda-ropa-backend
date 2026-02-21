"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadQRImage = exports.uploadPaymentProof = exports.uploadProductImages = void 0;
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
// Configurar almacenamiento para productos
const productStorage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/products/');
    },
    filename: (req, file, cb) => {
        const uniqueName = `${crypto_1.default.randomUUID()}${path_1.default.extname(file.originalname)}`;
        cb(null, uniqueName);
    }
});
// Configurar almacenamiento para comprobantes de pago
const paymentStorage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/payments/');
    },
    filename: (req, file, cb) => {
        const uniqueName = `${crypto_1.default.randomUUID()}${path_1.default.extname(file.originalname)}`;
        cb(null, uniqueName);
    }
});
// Configurar almacenamiento para QR de pago
const qrStorage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/qr/');
    },
    filename: (req, file, cb) => {
        const uniqueName = `${crypto_1.default.randomUUID()}${path_1.default.extname(file.originalname)}`;
        cb(null, uniqueName);
    }
});
// Validación de formatos de imagen (JPG, PNG, WebP)
const imageFileFilter = (req, file, cb) => {
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new Error('Invalid file format. Only JPG, PNG, and WebP are allowed.'));
    }
};
// Configurar Multer con límite de tamaño (5MB por archivo)
exports.uploadProductImages = (0, multer_1.default)({
    storage: productStorage,
    fileFilter: imageFileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    }
});
exports.uploadPaymentProof = (0, multer_1.default)({
    storage: paymentStorage,
    fileFilter: imageFileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    }
});
exports.uploadQRImage = (0, multer_1.default)({
    storage: qrStorage,
    fileFilter: imageFileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    }
});
