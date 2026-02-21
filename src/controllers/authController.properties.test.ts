import request from 'supertest';
import express, { Application } from 'express';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import fc from 'fast-check';
import User from '../models/User';
import authRoutes from '../routes/authRoutes';

const app: Application = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

describe('Authentication Property-Based Tests', () => {
  let mongoServer: MongoMemoryServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  // Feature: tienda-ropa-ecommerce, Property 20: Acceso con credenciales válidas
  // **Valida: Requisitos 4.2**
  describe('Property 20: Acceso con credenciales válidas', () => {
    it('should grant access and generate valid token for any valid credentials', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            username: fc.string({ minLength: 3, maxLength: 20 }).filter(s => s.trim().length > 0),
            password: fc.string({ minLength: 6, maxLength: 50 }).filter(s => s.trim().length > 0)
          }),
          async (credentials) => {
            // Limpiar usuarios antes de cada iteración
            await User.deleteMany({});

            // Crear usuario con las credenciales generadas
            const testUser = new User({
              username: credentials.username,
              password: credentials.password
            });
            await testUser.save();

            // Intentar login con las mismas credenciales
            const response = await request(app)
              .post('/api/auth/login')
              .send({
                username: credentials.username,
                password: credentials.password
              });

            // Verificar que el login fue exitoso
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toHaveProperty('token');
            expect(response.body.data).toHaveProperty('user');
            expect(response.body.data.user.username).toBe(credentials.username);
            expect(response.body.data.user.role).toBe('admin');

            // Verificar que el token es válido y contiene la información correcta
            const decoded = jwt.verify(response.body.data.token, JWT_SECRET) as any;
            expect(decoded.username).toBe(credentials.username);
            expect(decoded.role).toBe('admin');
            expect(decoded).toHaveProperty('userId');
            expect(decoded).toHaveProperty('exp'); // Token debe tener expiración
          }
        ),
        { numRuns: 50 } // Reducido para evitar timeouts con MongoDB
      );
    }, 30000); // 30 second timeout for property-based test
  });

  // Feature: tienda-ropa-ecommerce, Property 21: Rechazo de credenciales inválidas
  // **Valida: Requisitos 4.3**
  describe('Property 21: Rechazo de credenciales inválidas', () => {
    it('should deny access for any invalid username', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            validUsername: fc.string({ minLength: 3, maxLength: 20 }).filter(s => s.trim().length > 0),
            validPassword: fc.string({ minLength: 6, maxLength: 50 }).filter(s => s.trim().length > 0),
            invalidUsername: fc.string({ minLength: 3, maxLength: 20 }).filter(s => s.trim().length > 0)
          }).filter(creds => creds.validUsername !== creds.invalidUsername),
          async (credentials) => {
            await User.deleteMany({});

            // Crear usuario con credenciales válidas
            const testUser = new User({
              username: credentials.validUsername,
              password: credentials.validPassword
            });
            await testUser.save();

            // Intentar login con username inválido
            const response = await request(app)
              .post('/api/auth/login')
              .send({
                username: credentials.invalidUsername,
                password: credentials.validPassword
              });

            // Verificar que el acceso fue denegado
            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
          }
        ),
        { numRuns: 30 }
      );
    }, 20000);

    it('should deny access for any invalid password', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            username: fc.string({ minLength: 3, maxLength: 20 }).filter(s => s.trim().length > 0),
            validPassword: fc.string({ minLength: 6, maxLength: 50 }).filter(s => s.trim().length > 0),
            invalidPassword: fc.string({ minLength: 6, maxLength: 50 }).filter(s => s.trim().length > 0)
          }).filter(creds => creds.validPassword !== creds.invalidPassword),
          async (credentials) => {
            await User.deleteMany({});

            // Crear usuario con contraseña válida
            const testUser = new User({
              username: credentials.username,
              password: credentials.validPassword
            });
            await testUser.save();

            // Intentar login con contraseña inválida
            const response = await request(app)
              .post('/api/auth/login')
              .send({
                username: credentials.username,
                password: credentials.invalidPassword
              });

            // Verificar que el acceso fue denegado
            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
          }
        ),
        { numRuns: 30 }
      );
    }, 30000);
  });

  // Feature: tienda-ropa-ecommerce, Property 22: Revocación de acceso al cerrar sesión
  // **Valida: Requisitos 4.4**
  describe('Property 22: Revocación de acceso al cerrar sesión', () => {
    it('should successfully logout for any authenticated session', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            username: fc.string({ minLength: 3, maxLength: 20 }).filter(s => s.trim().length > 0),
            password: fc.string({ minLength: 6, maxLength: 50 }).filter(s => s.trim().length > 0)
          }),
          async (credentials) => {
            await User.deleteMany({});

            // Crear usuario y hacer login
            const testUser = new User({
              username: credentials.username,
              password: credentials.password
            });
            await testUser.save();

            const loginResponse = await request(app)
              .post('/api/auth/login')
              .send(credentials);

            expect(loginResponse.status).toBe(200);
            const token = loginResponse.body.data.token;

            // Realizar logout
            const logoutResponse = await request(app)
              .post('/api/auth/logout');

            // Verificar que el logout fue exitoso
            expect(logoutResponse.status).toBe(200);
            expect(logoutResponse.body.success).toBe(true);
            expect(logoutResponse.body.message).toBe('Logged out successfully');

            // Nota: En una implementación JWT stateless, el cliente debe eliminar el token
            // El servidor no mantiene una lista de tokens revocados
            // Esta propiedad verifica que el endpoint de logout responde correctamente
          }
        ),
        { numRuns: 30 }
      );
    }, 30000);
  });

  // Feature: tienda-ropa-ecommerce, Property 23: Protección de rutas administrativas
  // **Valida: Requisitos 4.5**
  describe('Property 23: Protección de rutas administrativas', () => {
    it('should deny access to protected routes without valid token', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.oneof(
            fc.constant(undefined), // Sin header
            fc.constant(''), // Header vacío
            fc.string({ minLength: 1, maxLength: 50 }), // Token inválido
            fc.string({ minLength: 1, maxLength: 50 }).map(s => `Bearer ${s}`) // Bearer con token inválido
          ),
          async (authHeader) => {
            const requestBuilder = request(app).get('/api/auth/verify');
            
            if (authHeader !== undefined) {
              requestBuilder.set('Authorization', authHeader);
            }

            const response = await requestBuilder;

            // Verificar que el acceso fue denegado
            expect(response.status).toBeGreaterThanOrEqual(401);
            expect(response.status).toBeLessThanOrEqual(403);
            expect(response.body.success).toBe(false);
            expect(response.body.error).toBeDefined();
            expect(['NO_TOKEN', 'INVALID_TOKEN', 'TOKEN_EXPIRED']).toContain(response.body.error.code);
          }
        ),
        { numRuns: 50 }
      );
    }, 15000);

    it('should grant access to protected routes with valid token', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            username: fc.string({ minLength: 3, maxLength: 20 }).filter(s => s.trim().length > 0),
            password: fc.string({ minLength: 6, maxLength: 50 }).filter(s => s.trim().length > 0)
          }),
          async (credentials) => {
            await User.deleteMany({});

            // Crear usuario
            const testUser = new User({
              username: credentials.username,
              password: credentials.password
            });
            await testUser.save();

            // Generar token válido
            const token = jwt.sign(
              {
                userId: testUser._id.toString(),
                username: testUser.username,
                role: testUser.role
              },
              JWT_SECRET,
              { expiresIn: '24h' }
            );

            // Intentar acceder a ruta protegida con token válido
            const response = await request(app)
              .get('/api/auth/verify')
              .set('Authorization', `Bearer ${token}`);

            // Verificar que el acceso fue concedido
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data.user).toBeDefined();
            expect(response.body.data.user.username).toBe(credentials.username);
            expect(response.body.data.user.role).toBe('admin');
          }
        ),
        { numRuns: 30 }
      );
    }, 20000);
  });
});
