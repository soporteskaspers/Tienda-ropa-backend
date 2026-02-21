import request from 'supertest';
import express, { Application } from 'express';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import fc from 'fast-check';
import Product from '../models/Product';
import User from '../models/User';
import productRoutes from '../routes/productRoutes';

const app: Application = express();
app.use(express.json());
app.use('/api/products', productRoutes);

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

describe('Inventory Property-Based Tests', () => {
  let mongoServer: MongoMemoryServer;
  let authToken: string;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
    
    // Crear usuario de prueba y obtener token
    const testUser = await User.create({
      username: 'testadmin',
      password: 'testpassword123',
      role: 'admin'
    });
    
    authToken = jwt.sign(
      { userId: testUser._id, username: testUser.username, role: testUser.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Product.deleteMany({});
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await Product.deleteMany({});
  });

  // Feature: tienda-ropa-ecommerce, Property 7: Estado de disponibilidad basado en stock
  // **Valida: Requisitos 2.2, 2.3, 7.5, 7.6**
  describe('Property 7: Estado de disponibilidad basado en stock', () => {
    it('should mark product as available when stock > 0', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 1, max: 1000 }) // stock > 0
          }),
          async (productData) => {
            // Crear producto con stock > 0
            const product = await Product.create(productData);

            // Verificar que isAvailable es true
            expect(product.isAvailable).toBe(true);

            // Verificar a través de la API
            const response = await request(app)
              .get(`/api/products/${product._id}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data.stock).toBeGreaterThan(0);
            expect(response.body.data.isAvailable).toBe(true);
          }
        ),
        { numRuns: 50 }
      );
    }, 30000);

    it('should mark product as unavailable when stock = 0', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.constant(0) // stock = 0
          }),
          async (productData) => {
            // Crear producto con stock = 0
            const product = await Product.create(productData);

            // Verificar que isAvailable es false
            expect(product.isAvailable).toBe(false);

            // Verificar a través de la API
            const response = await request(app)
              .get(`/api/products/${product._id}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data.stock).toBe(0);
            expect(response.body.data.isAvailable).toBe(false);
          }
        ),
        { numRuns: 30 }
      );
    }, 20000);

    it('should update availability when stock changes from 0 to > 0', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            newStock: fc.integer({ min: 1, max: 1000 })
          }),
          async (data) => {
            // Crear producto con stock = 0
            const product = await Product.create({
              name: data.name,
              description: data.description,
              price: data.price,
              category: data.category,
              stock: 0
            });

            // Verificar que inicialmente no está disponible
            expect(product.isAvailable).toBe(false);

            // Actualizar stock a valor > 0
            const response = await request(app)
              .put(`/api/products/${product._id}`)
              .set('Authorization', `Bearer ${authToken}`)
              .send({ stock: data.newStock });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data.stock).toBe(data.newStock);
            expect(response.body.data.isAvailable).toBe(true);
          }
        ),
        { numRuns: 40 }
      );
    }, 30000);

    it('should update availability when stock changes from > 0 to 0', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            initialStock: fc.integer({ min: 1, max: 1000 })
          }),
          async (data) => {
            // Crear producto con stock > 0
            const product = await Product.create({
              name: data.name,
              description: data.description,
              price: data.price,
              category: data.category,
              stock: data.initialStock
            });

            // Verificar que inicialmente está disponible
            expect(product.isAvailable).toBe(true);

            // Actualizar stock a 0
            const response = await request(app)
              .put(`/api/products/${product._id}`)
              .set('Authorization', `Bearer ${authToken}`)
              .send({ stock: 0 });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data.stock).toBe(0);
            expect(response.body.data.isAvailable).toBe(false);
          }
        ),
        { numRuns: 40 }
      );
    }, 30000);
  });

  // Feature: tienda-ropa-ecommerce, Property 35: Actualización de stock
  // **Valida: Requisitos 7.2**
  describe('Property 35: Actualización de stock', () => {
    it('should successfully update stock to any non-negative integer', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            initial: fc.record({
              name: fc.string({ minLength: 1, maxLength: 100 }),
              description: fc.string({ minLength: 1, maxLength: 500 }),
              price: fc.float({ min: 0, max: 10000, noNaN: true }),
              category: fc.constantFrom('polos', 'accesorios'),
              stock: fc.integer({ min: 0, max: 1000 })
            }),
            newStock: fc.integer({ min: 0, max: 1000 })
          }),
          async ({ initial, newStock }) => {
            // Crear producto con stock inicial
            const product = await Product.create(initial);

            // Actualizar stock
            const response = await request(app)
              .put(`/api/products/${product._id}`)
              .set('Authorization', `Bearer ${authToken}`)
              .send({ stock: newStock });

            // Verificar que la actualización fue exitosa
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data.stock).toBe(newStock);

            // Verificar en la base de datos
            const updatedProduct = await Product.findById(product._id);
            expect(updatedProduct).not.toBeNull();
            expect(updatedProduct?.stock).toBe(newStock);
          }
        ),
        { numRuns: 50 }
      );
    }, 30000);
  });

  // Feature: tienda-ropa-ecommerce, Property 36: Validación de valores de stock
  // **Valida: Requisitos 7.3, 7.4**
  describe('Property 36: Validación de valores de stock', () => {
    it('should reject negative stock values', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 0, max: 100 }),
            invalidStock: fc.integer({ min: -1000, max: -1 })
          }),
          async (data) => {
            // Crear producto
            const product = await Product.create({
              name: data.name,
              description: data.description,
              price: data.price,
              category: data.category,
              stock: data.stock
            });

            // Intentar actualizar con stock negativo
            const response = await request(app)
              .put(`/api/products/${product._id}`)
              .set('Authorization', `Bearer ${authToken}`)
              .send({ stock: data.invalidStock });

            // Verificar que fue rechazado
            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('INVALID_STOCK');

            // Verificar que el stock no cambió
            const unchangedProduct = await Product.findById(product._id);
            expect(unchangedProduct?.stock).toBe(data.stock);
          }
        ),
        { numRuns: 40 }
      );
    }, 30000);

    it('should reject non-integer stock values', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 0, max: 100 }),
            invalidStock: fc.double({ min: 0.1, max: 100.9, noInteger: true })
          }),
          async (data) => {
            // Crear producto
            const product = await Product.create({
              name: data.name,
              description: data.description,
              price: data.price,
              category: data.category,
              stock: data.stock
            });

            // Intentar actualizar con stock decimal
            const response = await request(app)
              .put(`/api/products/${product._id}`)
              .set('Authorization', `Bearer ${authToken}`)
              .send({ stock: data.invalidStock });

            // Verificar que fue rechazado
            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('INVALID_STOCK');

            // Verificar que el stock no cambió
            const unchangedProduct = await Product.findById(product._id);
            expect(unchangedProduct?.stock).toBe(data.stock);
          }
        ),
        { numRuns: 40 }
      );
    }, 30000);

    it('should reject non-numeric stock values', async () => {
      const product = await Product.create({
        name: 'Test Product',
        description: 'Test Description',
        price: 100,
        category: 'polos',
        stock: 10
      });

      // Intentar actualizar con valores no numéricos (strings, booleans, objects, arrays)
      const invalidValues = ['abc', 'ten', true, false, {}, []];

      for (const invalidValue of invalidValues) {
        const response = await request(app)
          .put(`/api/products/${product._id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .send({ stock: invalidValue });

        // Verificar que fue rechazado
        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.error.code).toBe('INVALID_STOCK');
      }

      // Verificar que el stock no cambió
      const unchangedProduct = await Product.findById(product._id);
      expect(unchangedProduct?.stock).toBe(10);
    });
  });
});
