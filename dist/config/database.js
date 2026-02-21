"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.disconnectDatabase = exports.connectDatabase = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
/**
 * Configura y establece la conexión a MongoDB
 * Requisito 13.1: El Sistema DEBERÁ almacenar todos los datos de productos en una base de datos
 */
const connectDatabase = async () => {
    try {
        const mongoUri = process.env.MONGODB_URI;
        if (!mongoUri) {
            throw new Error('MONGODB_URI is not defined in environment variables');
        }
        await mongoose_1.default.connect(mongoUri);
        console.log('✓ MongoDB connected successfully');
        // Manejar eventos de conexión
        mongoose_1.default.connection.on('error', (error) => {
            console.error('✗ MongoDB connection error:', error);
        });
        mongoose_1.default.connection.on('disconnected', () => {
            console.warn('⚠ MongoDB disconnected');
        });
        // Manejar cierre graceful
        process.on('SIGINT', async () => {
            await mongoose_1.default.connection.close();
            console.log('✓ MongoDB connection closed through app termination');
            process.exit(0);
        });
    }
    catch (error) {
        console.error('✗ Failed to connect to MongoDB:', error);
        throw error;
    }
};
exports.connectDatabase = connectDatabase;
/**
 * Cierra la conexión a MongoDB
 */
const disconnectDatabase = async () => {
    try {
        await mongoose_1.default.connection.close();
        console.log('✓ MongoDB connection closed');
    }
    catch (error) {
        console.error('✗ Error closing MongoDB connection:', error);
        throw error;
    }
};
exports.disconnectDatabase = disconnectDatabase;
