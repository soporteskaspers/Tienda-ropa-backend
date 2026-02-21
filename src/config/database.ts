import mongoose from 'mongoose';

/**
 * Configura y establece la conexión a MongoDB
 * Requisito 13.1: El Sistema DEBERÁ almacenar todos los datos de productos en una base de datos
 */
export const connectDatabase = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
      throw new Error('MONGODB_URI is not defined in environment variables');
    }

    await mongoose.connect(mongoUri);

    console.log('✓ MongoDB connected successfully');

    // Manejar eventos de conexión
    mongoose.connection.on('error', (error) => {
      console.error('✗ MongoDB connection error:', error);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('⚠ MongoDB disconnected');
    });

    // Manejar cierre graceful
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('✓ MongoDB connection closed through app termination');
      process.exit(0);
    });

  } catch (error) {
    console.error('✗ Failed to connect to MongoDB:', error);
    throw error;
  }
};

/**
 * Cierra la conexión a MongoDB
 */
export const disconnectDatabase = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    console.log('✓ MongoDB connection closed');
  } catch (error) {
    console.error('✗ Error closing MongoDB connection:', error);
    throw error;
  }
};
