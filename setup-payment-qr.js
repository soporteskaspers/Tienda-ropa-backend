const mongoose = require('mongoose');

const PaymentConfigSchema = new mongoose.Schema({
  qrImageUrl: String,
  qrImageFilename: String,
  accountInfo: String,
  pickupEnabled: Boolean,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const PaymentConfig = mongoose.model('PaymentConfig', PaymentConfigSchema);

async function setupPaymentQR() {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/tienda-ropa');
    console.log('✓ Conectado a MongoDB');

    // Eliminar configuración existente
    await PaymentConfig.deleteMany({});

    // Crear nueva configuración con QR
    const config = await PaymentConfig.create({
      qrImageUrl: 'http://localhost:4000/uploads/qr/qr-pago.jpg',
      qrImageFilename: 'qr-pago.jpg',
      accountInfo: 'Cuenta BCP: 123-456-789 | Yape: 987654321',
      pickupEnabled: true
    });

    console.log('✓ Configuración de pago creada:', config);
    console.log('\n✅ Setup completado!');
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('✗ Error:', error);
    process.exit(1);
  }
}

setupPaymentQR();
