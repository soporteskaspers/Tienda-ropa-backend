import request from 'supertest';
import express, { Application, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { authenticateToken } from './authMiddleware';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

describe('Authentication Middleware Integration Tests', () => {
  let app: Application;

  beforeEach(() => {
    // Create a test Express app
    app = express();
    app.use(express.json());

    // Public route
    app.get('/api/public', (req: Request, res: Response) => {
      res.json({ success: true, message: 'Public route' });
    });

    // Protected route
    app.get('/api/protected', authenticateToken, (req: Request, res: Response) => {
      const user = (req as any).user;
      res.json({ 
        success: true, 
        message: 'Protected route',
        user: {
          userId: user.userId,
          username: user.username,
          role: user.role
        }
      });
    });

    // Protected admin-only route
    app.post('/api/admin/products', authenticateToken, (req: Request, res: Response) => {
      const user = (req as any).user;
      if (user.role !== 'admin') {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Admin access required'
          }
        });
        return;
      }
      res.json({ 
        success: true, 
        message: 'Product created',
        data: req.body
      });
    });
  });

  describe('Public Routes', () => {
    it('should allow access to public routes without authentication', async () => {
      const response = await request(app)
        .get('/api/public')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Public route');
    });
  });

  describe('Protected Routes', () => {
    it('should deny access to protected routes without token', async () => {
      const response = await request(app)
        .get('/api/protected')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NO_TOKEN');
    });

    it('should deny access with invalid token', async () => {
      const response = await request(app)
        .get('/api/protected')
        .set('Authorization', 'Bearer invalid-token')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_TOKEN');
    });

    it('should allow access with valid token', async () => {
      const token = jwt.sign(
        {
          userId: 'user-123',
          username: 'testuser',
          role: 'admin'
        },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      const response = await request(app)
        .get('/api/protected')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Protected route');
      expect(response.body.user).toBeDefined();
      expect(response.body.user.username).toBe('testuser');
      expect(response.body.user.role).toBe('admin');
    });

    it('should deny access with expired token', async () => {
      const expiredToken = jwt.sign(
        {
          userId: 'user-123',
          username: 'testuser',
          role: 'admin'
        },
        JWT_SECRET,
        { expiresIn: '0s' }
      );

      // Wait a moment to ensure token is expired
      await new Promise(resolve => setTimeout(resolve, 100));

      const response = await request(app)
        .get('/api/protected')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('TOKEN_EXPIRED');
    });
  });

  describe('Admin Routes', () => {
    it('should allow admin to access admin routes', async () => {
      const token = jwt.sign(
        {
          userId: 'admin-123',
          username: 'adminuser',
          role: 'admin'
        },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      const response = await request(app)
        .post('/api/admin/products')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Test Product', price: 100 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Product created');
    });

    it('should deny access to admin routes without token', async () => {
      const response = await request(app)
        .post('/api/admin/products')
        .send({ name: 'Test Product', price: 100 })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NO_TOKEN');
    });
  });

  describe('Token Format Validation', () => {
    it('should reject token without Bearer prefix', async () => {
      const token = jwt.sign(
        { userId: 'user-123', username: 'testuser', role: 'admin' },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      const response = await request(app)
        .get('/api/protected')
        .set('Authorization', token) // Missing "Bearer " prefix
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NO_TOKEN');
    });

    it('should accept token with proper Bearer format', async () => {
      const token = jwt.sign(
        { userId: 'user-123', username: 'testuser', role: 'admin' },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      const response = await request(app)
        .get('/api/protected')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('User Information Extraction', () => {
    it('should extract and provide all user information from token', async () => {
      const userData = {
        userId: 'user-456',
        username: 'johndoe',
        role: 'admin'
      };

      const token = jwt.sign(userData, JWT_SECRET, { expiresIn: '24h' });

      const response = await request(app)
        .get('/api/protected')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.user.userId).toBe(userData.userId);
      expect(response.body.user.username).toBe(userData.username);
      expect(response.body.user.role).toBe(userData.role);
    });
  });
});
