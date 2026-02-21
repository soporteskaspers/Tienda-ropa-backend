import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from './database';

/**
 * Integration test for database connection
 * Uses mongodb-memory-server to test real MongoDB connection
 */
describe('Database Connection Integration', () => {
  let mongoServer: MongoMemoryServer;
  const originalEnv = process.env;

  beforeAll(async () => {
    // Create in-memory MongoDB instance
    mongoServer = await MongoMemoryServer.create();
  });

  afterAll(async () => {
    // Ensure mongoose is disconnected before stopping server
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    await mongoServer.stop();
  });

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(async () => {
    // Disconnect after each test
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    process.env = originalEnv;
  });

  it('should successfully connect to MongoDB and disconnect', async () => {
    const uri = mongoServer.getUri();
    process.env.MONGODB_URI = uri;

    // Connect
    await connectDatabase();
    expect(mongoose.connection.readyState).toBe(1); // 1 = connected

    // Disconnect
    await disconnectDatabase();
    expect(mongoose.connection.readyState).toBe(0); // 0 = disconnected
  });

  it('should maintain connection state across operations', async () => {
    const uri = mongoServer.getUri();
    process.env.MONGODB_URI = uri;

    await connectDatabase();
    
    // Verify connection is active
    expect(mongoose.connection.readyState).toBe(1);
    
    // Should be able to perform database operations
    if (mongoose.connection.db) {
      const collections = await mongoose.connection.db.listCollections().toArray();
      expect(Array.isArray(collections)).toBe(true);
    }

    await disconnectDatabase();
  });
});
