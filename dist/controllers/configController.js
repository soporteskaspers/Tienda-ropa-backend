"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteShippingConfig = exports.updateShippingConfig = exports.createShippingConfig = exports.getAllShippingConfigs = exports.uploadQRImage = exports.updatePaymentConfig = exports.getPaymentConfig = void 0;
const PaymentConfig_1 = __importDefault(require("../models/PaymentConfig"));
const ShippingConfig_1 = __importDefault(require("../models/ShippingConfig"));
// Payment Config
const getPaymentConfig = async (req, res) => {
    try {
        let config = await PaymentConfig_1.default.findOne();
        if (!config) {
            // Retornar configuración por defecto sin guardar en BD
            return res.json({
                qrImageUrl: '',
                qrImageFilename: '',
                accountInfo: '',
                whatsappNumber: '975524363',
                storeAddress: '',
                pickupEnabled: true
            });
        }
        res.json(config);
    }
    catch (error) {
        console.error('Error fetching payment config:', error);
        res.status(500).json({ message: 'Error al obtener configuración de pago' });
    }
};
exports.getPaymentConfig = getPaymentConfig;
const updatePaymentConfig = async (req, res) => {
    try {
        const { accountInfo, whatsappNumber, storeAddress, pickupEnabled } = req.body;
        let config = await PaymentConfig_1.default.findOne();
        if (!config) {
            // Si no existe configuración, solo actualizar si hay un QR ya subido
            return res.status(400).json({ message: 'Primero debes subir un código QR' });
        }
        if (accountInfo !== undefined)
            config.accountInfo = accountInfo;
        if (whatsappNumber !== undefined)
            config.whatsappNumber = whatsappNumber;
        if (storeAddress !== undefined)
            config.storeAddress = storeAddress;
        if (pickupEnabled !== undefined)
            config.pickupEnabled = pickupEnabled;
        await config.save();
        res.json(config);
    }
    catch (error) {
        console.error('Error updating payment config:', error);
        res.status(500).json({ message: 'Error al actualizar configuración de pago' });
    }
};
exports.updatePaymentConfig = updatePaymentConfig;
const uploadQRImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No se proporcionó imagen QR' });
        }
        let config = await PaymentConfig_1.default.findOne();
        const qrImageUrl = `http://localhost:4000/uploads/qr/${req.file.filename}`;
        if (!config) {
            config = new PaymentConfig_1.default({
                qrImageUrl,
                qrImageFilename: req.file.filename,
                whatsappNumber: '975524363',
                storeAddress: '',
                pickupEnabled: true
            });
        }
        else {
            config.qrImageUrl = qrImageUrl;
            config.qrImageFilename = req.file.filename;
        }
        await config.save();
        res.json(config);
    }
    catch (error) {
        console.error('Error uploading QR image:', error);
        res.status(500).json({ message: 'Error al subir imagen QR' });
    }
};
exports.uploadQRImage = uploadQRImage;
// Shipping Config
const getAllShippingConfigs = async (req, res) => {
    try {
        const configs = await ShippingConfig_1.default.find().sort({ district: 1 });
        res.json(configs);
    }
    catch (error) {
        console.error('Error fetching shipping configs:', error);
        res.status(500).json({ message: 'Error al obtener configuración de envíos' });
    }
};
exports.getAllShippingConfigs = getAllShippingConfigs;
const createShippingConfig = async (req, res) => {
    try {
        const { district, cost, enabled } = req.body;
        if (!district || cost === undefined) {
            return res.status(400).json({ message: 'Distrito y costo son requeridos' });
        }
        const config = new ShippingConfig_1.default({
            district,
            cost,
            enabled: enabled !== undefined ? enabled : true
        });
        await config.save();
        res.status(201).json(config);
    }
    catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: 'El distrito ya existe' });
        }
        console.error('Error creating shipping config:', error);
        res.status(500).json({ message: 'Error al crear configuración de envío' });
    }
};
exports.createShippingConfig = createShippingConfig;
const updateShippingConfig = async (req, res) => {
    try {
        const { id } = req.params;
        const { district, cost, enabled } = req.body;
        const config = await ShippingConfig_1.default.findByIdAndUpdate(id, { district, cost, enabled, updatedAt: new Date() }, { new: true });
        if (!config) {
            return res.status(404).json({ message: 'Configuración no encontrada' });
        }
        res.json(config);
    }
    catch (error) {
        console.error('Error updating shipping config:', error);
        res.status(500).json({ message: 'Error al actualizar configuración de envío' });
    }
};
exports.updateShippingConfig = updateShippingConfig;
const deleteShippingConfig = async (req, res) => {
    try {
        const { id } = req.params;
        const config = await ShippingConfig_1.default.findByIdAndDelete(id);
        if (!config) {
            return res.status(404).json({ message: 'Configuración no encontrada' });
        }
        res.json({ message: 'Configuración eliminada' });
    }
    catch (error) {
        console.error('Error deleting shipping config:', error);
        res.status(500).json({ message: 'Error al eliminar configuración de envío' });
    }
};
exports.deleteShippingConfig = deleteShippingConfig;
