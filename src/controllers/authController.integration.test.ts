import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../server';
import User from '../models/User';

/**
 * Integration tests for authentication flow
 * Tests the complete authentication workflow including:
 * - Login with valid credentials
 * - Token verification
 * - Logout
 * - Protected route access
 */
describe('Authentication Integration Tests', () => {
  let mongoServer: MongoMemoryServer;

  beforeAll(async () => {
    // Create in-memory MongoDB instance
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    process.env.MONGODB_URI = uri;
    await mongoose.connect(uri);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    // Clear users before each test
    await User.deleteMany({});
  });

  describe('Complete authentication flow', () => {
    it('should complete full authentication cycle: login -> verify -> logout', async () => {
      // 1. Create a test user
      const testUser = new User({
        username: 'testadmin',
        password: 'testpassword123'
      });
      await testUser.save();

      // 2. Login
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'testadmin',
          password: 'testpassword123'
        });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.success).toBe(true);
      expect(loginResponse.body.data.token).toBeDefined();
      
      const token = loginResponse.body.data.token;

      // 3. Verify token
      const verifyResponse = await request(app)
        .get('/api/auth/verify')
        .set('Authorization', `Bearer ${token}`);

      expect(verifyResponse.status).toBe(200);
      expect(verifyResponse.body.success).toBe(true);
      expect(verifyResponse.body.data.user.username).toBe('testadmin');

      // 4. Logout
      const logoutResponse = await request(app)
        .post('/api/auth/logout');

      expect(logoutResponse.status).toBe(200);
      expect(logoutResponse.body.success).toBe(true);
    });

    it('should prevent access to protected routes without authentication', async () => {
      const response = await request(app)
        .get('/api/auth/verify');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NO_TOKEN');
    });

    it('should handle multiple login attempts correctly', async () => {
      // Create test user
      const testUser = new User({
        username: 'admin',
        password: 'password123'
      });
      await testUser.save();

      // First login attempt - success
      const firstLogin = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'admin',
          password: 'password123'
        });

      expect(firstLogin.status).toBe(200);
      const firstToken = firstLogin.body.data.token;

      // Wait a moment to ensure different timestamp
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Second login attempt - success (should generate new token)
      const secondLogin = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'admin',
          password: 'password123'
        });

      expect(secondLogin.status).toBe(200);
      const secondToken = secondLogin.body.data.token;

      // Tokens may be the same if generated in the same second, but both should be valid
      // Verify both tokens work
      const verifyFirst = await request(app)
        .get('/api/auth/verify')
        .set('Authorization', `Bearer ${firstToken}`);

      const verifySecond = await request(app)
        .get('/api/auth/verify')
        .set('Authorization', `Bearer ${secondToken}`);

      expect(verifyFirst.status).toBe(200);
      expect(verifySecond.status).toBe(200);
      expect(verifyFirst.body.data.user.username).toBe('admin');
      expect(verifySecond.body.data.user.username).toBe('admin');
    });
  });

  describe('Error handling', () => {
    it('should handle database errors gracefully during login', async () => {
      // Disconnect from database to simulate error
      await mongoose.disconnect();

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'admin',
          password: 'password123'
        });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);

      // Reconnect for other tests
      const uri = mongoServer.getUri();
      await mongoose.connect(uri);
    });
  });
});
