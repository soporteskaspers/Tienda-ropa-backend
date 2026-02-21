import { Request, Response } from 'express';
import Order from '../models/Order';
import ShippingConfig from '../models/ShippingConfig';
import { v4 as uuidv4 } from 'uuid';

export const createOrder = async (req: Request, res: Response) => {
  try {
    const {
      items,
      customerName,
      customerPhone,
      customerEmail,
      shippingType,
      district,
      address
    } = req.body;

    // Validar campos requeridos
    if (!items || !customerName || !customerPhone || !customerEmail || !shippingType) {
      return res.status(400).json({ message: 'Faltan campos requeridos' });
    }

    // Calcular subtotal
    const subtotal = items.reduce((sum: number, item: any) => 
      sum + (item.price * item.quantity), 0
    );

    // Calcular costo de envío
    let shippingCost = 0;
    if (shippingType === 'delivery') {
      if (!district || !address) {
        return res.status(400).json({ message: 'Distrito y dirección son requeridos para delivery' });
      }
      
      const shippingConfig = await ShippingConfig.findOne({ district, enabled: true });
      if (!shippingConfig) {
        return res.status(400).json({ message: 'Distrito no disponible para envío' });
      }
      shippingCost = shippingConfig.cost;
    }

    const total = subtotal + shippingCost;

    // Generar número de orden único
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    const order = new Order({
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
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ message: 'Error al crear la orden' });
  }
};

export const uploadPaymentProof = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    
    if (!req.file) {
      return res.status(400).json({ message: 'No se proporcionó comprobante de pago' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Orden no encontrada' });
    }

    order.paymentProof = `http://localhost:4000/uploads/payments/${req.file.filename}`;
    await order.save();

    res.json(order);
  } catch (error) {
    console.error('Error uploading payment proof:', error);
    res.status(500).json({ message: 'Error al subir comprobante' });
  }
};

export const getAllOrders = async (req: Request, res: Response) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    
    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ message: 'Error al obtener órdenes' });
  }
};

export const getOrderById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);
    
    if (!order) {
      return res.status(404).json({ message: 'Orden no encontrada' });
    }
    
    res.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ message: 'Error al obtener orden' });
  }
};

export const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'payment_confirmed', 'shipped', 'completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Estado inválido' });
    }

    const order = await Order.findByIdAndUpdate(
      id,
      { status, updatedAt: new Date() },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ message: 'Orden no encontrada' });
    }

    res.json(order);
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ message: 'Error al actualizar estado de orden' });
  }
};
