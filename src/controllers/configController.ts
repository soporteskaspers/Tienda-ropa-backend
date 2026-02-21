import { Request, Response } from 'express';
import PaymentConfig from '../models/PaymentConfig';
import ShippingConfig from '../models/ShippingConfig';

// Payment Config
export const getPaymentConfig = async (req: Request, res: Response) => {
  try {
    let config = await PaymentConfig.findOne();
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
  } catch (error) {
    console.error('Error fetching payment config:', error);
    res.status(500).json({ message: 'Error al obtener configuración de pago' });
  }
};

export const updatePaymentConfig = async (req: Request, res: Response) => {
  try {
    const { accountInfo, whatsappNumber, storeAddress, pickupEnabled } = req.body;
    
    let config = await PaymentConfig.findOne();
    
    if (!config) {
      // Si no existe configuración, solo actualizar si hay un QR ya subido
      return res.status(400).json({ message: 'Primero debes subir un código QR' });
    }

    if (accountInfo !== undefined) config.accountInfo = accountInfo;
    if (whatsappNumber !== undefined) config.whatsappNumber = whatsappNumber;
    if (storeAddress !== undefined) config.storeAddress = storeAddress;
    if (pickupEnabled !== undefined) config.pickupEnabled = pickupEnabled;

    await config.save();
    res.json(config);
  } catch (error) {
    console.error('Error updating payment config:', error);
    res.status(500).json({ message: 'Error al actualizar configuración de pago' });
  }
};

export const uploadQRImage = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No se proporcionó imagen QR' });
    }

    let config = await PaymentConfig.findOne();
    
    const qrImageUrl = `http://localhost:4000/uploads/qr/${req.file.filename}`;
    
    if (!config) {
      config = new PaymentConfig({
        qrImageUrl,
        qrImageFilename: req.file.filename,
        whatsappNumber: '975524363',
        storeAddress: '',
        pickupEnabled: true
      });
    } else {
      config.qrImageUrl = qrImageUrl;
      config.qrImageFilename = req.file.filename;
    }

    await config.save();
    res.json(config);
  } catch (error) {
    console.error('Error uploading QR image:', error);
    res.status(500).json({ message: 'Error al subir imagen QR' });
  }
};

// Shipping Config
export const getAllShippingConfigs = async (req: Request, res: Response) => {
  try {
    const configs = await ShippingConfig.find().sort({ district: 1 });
    res.json(configs);
  } catch (error) {
    console.error('Error fetching shipping configs:', error);
    res.status(500).json({ message: 'Error al obtener configuración de envíos' });
  }
};

export const createShippingConfig = async (req: Request, res: Response) => {
  try {
    const { district, cost, enabled } = req.body;

    if (!district || cost === undefined) {
      return res.status(400).json({ message: 'Distrito y costo son requeridos' });
    }

    const config = new ShippingConfig({
      district,
      cost,
      enabled: enabled !== undefined ? enabled : true
    });

    await config.save();
    res.status(201).json(config);
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'El distrito ya existe' });
    }
    console.error('Error creating shipping config:', error);
    res.status(500).json({ message: 'Error al crear configuración de envío' });
  }
};

export const updateShippingConfig = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { district, cost, enabled } = req.body;

    const config = await ShippingConfig.findByIdAndUpdate(
      id,
      { district, cost, enabled, updatedAt: new Date() },
      { new: true }
    );

    if (!config) {
      return res.status(404).json({ message: 'Configuración no encontrada' });
    }

    res.json(config);
  } catch (error) {
    console.error('Error updating shipping config:', error);
    res.status(500).json({ message: 'Error al actualizar configuración de envío' });
  }
};

export const deleteShippingConfig = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const config = await ShippingConfig.findByIdAndDelete(id);
    
    if (!config) {
      return res.status(404).json({ message: 'Configuración no encontrada' });
    }

    res.json({ message: 'Configuración eliminada' });
  } catch (error) {
    console.error('Error deleting shipping config:', error);
    res.status(500).json({ message: 'Error al eliminar configuración de envío' });
  }
};
