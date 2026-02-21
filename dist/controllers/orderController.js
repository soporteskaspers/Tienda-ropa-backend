"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateOrderStatus = exports.getOrderById = exports.getAllOrders = exports.uploadPaymentProof = exports.createOrder = void 0;
const Order_1 = __importDefault(require("../models/Order"));
const ShippingConfig_1 = __importDefault(require("../models/ShippingConfig"));
const createOrder = async (req, res) => {
    try {
        const { items, customerName, customerPhone, customerEmail, shippingType, district, address } = req.body;
        // Validar campos requeridos
        if (!items || !customerName || !customerPhone || !customerEmail || !shippingType) {
            return res.status(400).json({ message: 'Faltan campos requeridos' });
        }
        // Calcular subtotal
        const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        // Calcular costo de envío
        let shippingCost = 0;
        if (shippingType === 'delivery') {
            if (!district || !address) {
                return res.status(400).json({ message: 'Distrito y dirección son requeridos para delivery' });
            }
            const shippingConfig = await ShippingConfig_1.default.findOne({ district, enabled: true });
            if (!shippingConfig) {
                return res.status(400).json({ message: 'Distrito no disponible para envío' });
            }
            shippingCost = shippingConfig.cost;
        }
        const total = subtotal + shippingCost;
        // Generar número de orden único
        const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
        const order = new Order_1.default({
            orderNumber,
            items,
            customerName,
            customerPhone,
            customerEmail,
            shippingType,
            district: shippingType === 'delivery' ? district : undefined,
            address: shippingType === 'delivery' ? address : undefined,
            subtotal,
            shippingCost,
            total,
            status: 'pending'
        });
        await order.save();
        res.status(201).json(order);
    }
    catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ message: 'Error al crear la orden' });
    }
};
exports.createOrder = createOrder;
const uploadPaymentProof = async (req, res) => {
    try {
        const { orderId } = req.params;
        if (!req.file) {
            return res.status(400).json({ message: 'No se proporcionó comprobante de pago' });
        }
        const order = await Order_1.default.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: 'Orden no encontrada' });
        }
        order.paymentProof = `http://localhost:4000/uploads/payments/${req.file.filename}`;
        await order.save();
        res.json(order);
    }
    catch (error) {
        console.error('Error uploading payment proof:', error);
        res.status(500).json({ message: 'Error al subir comprobante' });
    }
};
exports.uploadPaymentProof = uploadPaymentProof;
const getAllOrders = async (req, res) => {
    try {
        const { status } = req.query;
        const filter = status ? { status } : {};
        const orders = await Order_1.default.find(filter).sort({ createdAt: -1 });
        res.json(orders);
    }
    catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ message: 'Error al obtener órdenes' });
    }
};
exports.getAllOrders = getAllOrders;
const getOrderById = async (req, res) => {
    try {
        const { id } = req.params;
        const order = await Order_1.default.findById(id);
        if (!order) {
            return res.status(404).json({ message: 'Orden no encontrada' });
        }
        res.json(order);
    }
    catch (error) {
        console.error('Error fetching order:', error);
        res.status(500).json({ message: 'Error al obtener orden' });
    }
};
exports.getOrderById = getOrderById;
const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const validStatuses = ['pending', 'payment_confirmed', 'shipped', 'completed'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Estado inválido' });
        }
        const order = await Order_1.default.findByIdAndUpdate(id, { status, updatedAt: new Date() }, { new: true });
        if (!order) {
            return res.status(404).json({ message: 'Orden no encontrada' });
        }
        res.json(order);
    }
    catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({ message: 'Error al actualizar estado de orden' });
    }
};
exports.updateOrderStatus = updateOrderStatus;
