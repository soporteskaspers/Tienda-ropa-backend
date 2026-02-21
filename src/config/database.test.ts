import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from './database';

// Mock mongoose
jest.mock('mongoose', () => ({
  connect: jest.fn(),
  connection: {
    on: jest.fn(),
    close: jest.fn(),
  },
}));

describe('Database Connection', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('connectDatabase', () => {
    it('should connect successfully with valid MONGODB_URI', async () => {
      process.env.MONGODB_URI = 'mongodb://localhost:27017/test';
      (mongoose.connect as jest.Mock).mockResolvedValue(undefined);

      await connectDatabase();

      expect(mongoose.connect).toHaveBeenCalledWith('mongodb://localhost:27017/test');
    });

    it('should throw error when MONGODB_URI is not defined', async () => {
      delete process.env.MONGODB_URI;

      await expect(connectDatabase()).rejects.toThrow(
        'MONGODB_URI is not defined in environment variables'
      );
    });

    it('should throw error when connection fails', async () => {
      process.env.MONGODB_URI = 'mongodb://localhost:27017/test';
      const connectionError = new Error('Connection failed');
      (mongoose.connect as jest.Mock).mockRejectedValue(connectionError);

      await expect(connectDatabase()).rejects.toThrow('Connection failed');
    });

    it('should register error event handler', async () => {
      process.env.MONGODB_URI = 'mongodb://localhost:27017/test';
      (mongoose.connect as jest.Mock).mockResolvedValue(undefined);

      await connectDatabase();

      expect(mongoose.connection.on).toHaveBeenCalledWith('error', expect.any(Function));
    });

    it('should register disconnected event handler', async () => {
      process.env.MONGODB_URI = 'mongodb://localhost:27017/test';
      (mongoose.connect as jest.Mock).mockResolvedValue(undefined);

      await connectDatabase();

      expect(mongoose.connection.on).toHaveBeenCalledWith('disconnected', expect.any(Function));
    });
  });

  describe('disconnectDatabase', () => {
    it('should close connection successfully', async () => {
      (mongoose.connection.close as jest.Mock).mockResolvedValue(undefined);

      await disconnectDatabase();

      expect(mongoose.connection.close).toHaveBeenCalled();
    });

    it('should throw error when disconnection fails', async () => {
      const disconnectError = new Error('Disconnection failed');
      (mongoose.connection.close as jest.Mock).mockRejectedValue(disconnectError);

      await expect(disconnectDatabase()).rejects.toThrow('Disconnection failed');
    });
  });
});
