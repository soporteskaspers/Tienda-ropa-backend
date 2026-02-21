import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authenticateToken } from './authMiddleware';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

describe('Authentication Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: NextFunction;

  beforeEach(() => {
    mockRequest = {
      headers: {}
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    nextFunction = jest.fn();
  });

  describe('authenticateToken', () => {
    it('should call next() with valid token', (done) => {
      // Crear token válido
      const token = jwt.sign(
        {
          userId: 'test-user-id',
          username: 'testuser',
          role: 'admin'
        },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      mockRequest.headers = {
        authorization: `Bearer ${token}`
      };

      authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      // Esperar a que el callback de jwt.verify se ejecute
      setTimeout(() => {
        expect(nextFunction).toHaveBeenCalled();
        expect((mockRequest as any).user).toBeDefined();
        expect((mockRequest as any).user.username).toBe('testuser');
        expect((mockRequest as any).user.role).toBe('admin');
        done();
      }, 100);
    });

    it('should return 401 when no token is provided', () => {
      mockRequest.headers = {};

      authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'NO_TOKEN',
          message: 'Access token is required'
        }
      });
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should return 401 when authorization header is missing Bearer prefix', () => {
      mockRequest.headers = {
        authorization: 'invalid-format-token'
      };

      authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'NO_TOKEN',
          message: 'Access token is required'
        }
      });
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should return 403 when token is invalid', (done) => {
      mockRequest.headers = {
        authorization: 'Bearer invalid-token-string'
      };

      authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      // Esperar a que el callback de jwt.verify se ejecute
      setTimeout(() => {
        expect(mockResponse.status).toHaveBeenCalledWith(403);
        expect(mockResponse.json).toHaveBeenCalledWith({
          success: false,
          error: {
            code: 'INVALID_TOKEN',
            message: 'Invalid access token'
          }
        });
        expect(nextFunction).not.toHaveBeenCalled();
        done();
      }, 100);
    });

    it('should return 401 when token is expired', (done) => {
      // Crear token expirado
      const expiredToken = jwt.sign(
        {
          userId: 'test-user-id',
          username: 'testuser',
          role: 'admin'
        },
        JWT_SECRET,
        { expiresIn: '0s' }
      );

      mockRequest.headers = {
        authorization: `Bearer ${expiredToken}`
      };

      // Esperar un momento para asegurar que el token expire
      setTimeout(() => {
        authenticateToken(
          mockRequest as Request,
          mockResponse as Response,
          nextFunction
        );

        // Esperar a que el callback de jwt.verify se ejecute
        setTimeout(() => {
          expect(mockResponse.status).toHaveBeenCalledWith(401);
          expect(mockResponse.json).toHaveBeenCalledWith({
            success: false,
            error: {
              code: 'TOKEN_EXPIRED',
              message: 'Access token has expired'
            }
          });
          expect(nextFunction).not.toHaveBeenCalled();
          done();
        }, 100);
      }, 100);
    });

    it('should extract user information from token and attach to request', (done) => {
      const userData = {
        userId: 'user-123',
        username: 'adminuser',
        role: 'admin'
      };

      const token = jwt.sign(userData, JWT_SECRET, { expiresIn: '24h' });

      mockRequest.headers = {
        authorization: `Bearer ${token}`
      };

      authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      setTimeout(() => {
        expect(nextFunction).toHaveBeenCalled();
        expect((mockRequest as any).user).toBeDefined();
        expect((mockRequest as any).user.userId).toBe(userData.userId);
        expect((mockRequest as any).user.username).toBe(userData.username);
        expect((mockRequest as any).user.role).toBe(userData.role);
        done();
      }, 100);
    });
  });
});
