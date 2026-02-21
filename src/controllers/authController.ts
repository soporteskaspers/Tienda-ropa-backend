import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '24h';

/**
 * POST /api/auth/login
 * Iniciar sesión como administrador
 * Requisitos: 4.2, 4.3
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    // Validar campos obligatorios
    if (!username || !password) {
      res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_FIELDS',
          message: 'Username and password are required'
        }
      });
      return;
    }

    // Buscar usuario
    const user = await User.findOne({ username });
    
    if (!user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid username or password'
        }
      });
      return;
    }

    // Verificar contraseña
    const isPasswordValid = await user.comparePassword(password);
    
    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid username or password'
        }
      });
      return;
    }

    // Generar token JWT
    const token = jwt.sign(
      { 
        userId: user._id,
        username: user.username,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    // Respuesta exitosa
    res.status(200).json({
      success: true,
      data: {
        token,
        user: {
          _id: user._id,
          username: user.username,
          role: user.role
        }
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'An error occurred during login'
      }
    });
  }
};

/**
 * POST /api/auth/logout
 * Cerrar sesión
 * Requisito: 4.4
 */
export const logout = async (req: Request, res: Response): Promise<void> => {
  // En una implementación con JWT stateless, el logout se maneja en el cliente
  // eliminando el token. Aquí simplemente confirmamos la operación.
  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
};

/**
 * GET /api/auth/verify
 * Verificar token JWT
 * Requisito: 4.4
 */
export const verify = async (req: Request, res: Response): Promise<void> => {
  try {
    // El middleware de autenticación ya verificó el token y agregó el usuario a req
    const user = (req as any).user;

    if (!user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'User not authenticated'
        }
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          _id: user.userId,
          username: user.username,
          role: user.role
        }
      }
    });
  } catch (error) {
    console.error('Verify error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'An error occurred during verification'
      }
    });
  }
};
