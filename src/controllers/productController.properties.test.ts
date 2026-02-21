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

describe('Product Property-Based Tests', () => {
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

  // Feature: tienda-ropa-ecommerce, Property 6: Visualización completa de productos
  // **Valida: Requisitos 2.1**
  describe('Property 6: Visualización completa de productos', () => {
    it('should return all products from database for any set of products', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 100 }),
              description: fc.string({ minLength: 1, maxLength: 500 }),
              price: fc.float({ min: 0, max: 10000, noNaN: true }),
              category: fc.constantFrom('polos', 'accesorios'),
              stock: fc.integer({ min: 0, max: 1000 })
            }),
            { minLength: 0, maxLength: 10 }
          ),
          async (productsData) => {
            await Product.deleteMany({});

            // Crear productos en la base de datos
            const createdProducts = await Product.insertMany(productsData);

            // Obtener todos los productos
            const response = await request(app)
              .get('/api/products');

            // Verificar que la respuesta es exitosa
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            
            // Verificar que todos los productos están presentes
            expect(response.body.data).toHaveLength(createdProducts.length);
            
            // Verificar que cada producto creado está en la respuesta
            const responseIds = response.body.data.map((p: any) => p._id);
            createdProducts.forEach(product => {
              expect(responseIds).toContain(product._id.toString());
            });
          }
        ),
        { numRuns: 30 }
      );
    }, 30000);
  });

  // Feature: tienda-ropa-ecommerce, Property 25: Creación de productos válidos
  // **Valida: Requisitos 5.2**
  describe('Property 25: Creación de productos válidos', () => {
    it('should successfully create product with all required fields', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          async (productData) => {
            const response = await request(app)
              .post('/api/products')
              .set('Authorization', `Bearer ${authToken}`)
              .send(productData);

            // Verificar que el producto fue creado exitosamente
            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toBeDefined();
            expect(response.body.data.name).toBe(productData.name);
            expect(response.body.data.description).toBe(productData.description);
            expect(response.body.data.price).toBeCloseTo(productData.price, 2);
            expect(response.body.data.category).toBe(productData.category);
            expect(response.body.data.stock).toBe(productData.stock);
            expect(response.body.data._id).toBeDefined();

            // Verificar que el producto existe en la base de datos
            const dbProduct = await Product.findById(response.body.data._id);
            expect(dbProduct).not.toBeNull();
            expect(dbProduct?.name).toBe(productData.name);
          }
        ),
        { numRuns: 50 }
      );
    }, 30000);
  });

  // Feature: tienda-ropa-ecommerce, Property 26: Validación de campos obligatorios
  // **Valida: Requisitos 5.3**
  describe('Property 26: Validación de campos obligatorios', () => {
    it('should reject product creation when name is missing', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          async (productData) => {
            const response = await request(app)
              .post('/api/products')
              .set('Authorization', `Bearer ${authToken}`)
              .send(productData);

            // Verificar que la creación fue rechazada
            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('MISSING_FIELDS');
          }
        ),
        { numRuns: 30 }
      );
    }, 20000);

    it('should reject product creation when description is missing', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          async (productData) => {
            const response = await request(app)
              .post('/api/products')
              .set('Authorization', `Bearer ${authToken}`)
              .send(productData);

            // Verificar que la creación fue rechazada
            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('MISSING_FIELDS');
          }
        ),
        { numRuns: 30 }
      );
    }, 20000);

    it('should reject product creation when price is missing', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          async (productData) => {
            const response = await request(app)
              .post('/api/products')
              .set('Authorization', `Bearer ${authToken}`)
              .send(productData);

            // Verificar que la creación fue rechazada
            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('MISSING_FIELDS');
          }
        ),
        { numRuns: 30 }
      );
    }, 20000);

    it('should reject product creation when category is missing', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          async (productData) => {
            const response = await request(app)
              .post('/api/products')
              .set('Authorization', `Bearer ${authToken}`)
              .send(productData);

            // Verificar que la creación fue rechazada
            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('MISSING_FIELDS');
          }
        ),
        { numRuns: 30 }
      );
    }, 20000);
  });

  // Feature: tienda-ropa-ecommerce, Property 27: Edición de productos
  // **Valida: Requisitos 5.4**
  describe('Property 27: Edición de productos', () => {
    it('should successfully update any field of an existing product', async () => {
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
            updates: fc.record({
              name: fc.option(fc.string({ minLength: 1, maxLength: 100 })),
              description: fc.option(fc.string({ minLength: 1, maxLength: 500 })),
              price: fc.option(fc.float({ min: 0, max: 10000, noNaN: true })),
              category: fc.option(fc.constantFrom('polos', 'accesorios')),
              stock: fc.option(fc.integer({ min: 0, max: 1000 }))
            })
          }),
          async ({ initial, updates }) => {
            // Crear producto inicial
            const product = await Product.create(initial);

            // Preparar datos de actualización (solo campos no nulos)
            const updateData: any = {};
            if (updates.name !== null) updateData.name = updates.name;
            if (updates.description !== null) updateData.description = updates.description;
            if (updates.price !== null) updateData.price = updates.price;
            if (updates.category !== null) updateData.category = updates.category;
            if (updates.stock !== null) updateData.stock = updates.stock;

            // Actualizar producto
            const response = await request(app)
              .put(`/api/products/${product._id}`)
              .set('Authorization', `Bearer ${authToken}`)
              .send(updateData);

            // Verificar que la actualización fue exitosa
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);

            // Verificar que los campos actualizados tienen los nuevos valores
            if (updates.name !== null) {
              expect(response.body.data.name).toBe(updates.name);
            }
            if (updates.description !== null) {
              expect(response.body.data.description).toBe(updates.description);
            }
            if (updates.price !== null) {
              expect(response.body.data.price).toBeCloseTo(updates.price, 2);
            }
            if (updates.category !== null) {
              expect(response.body.data.category).toBe(updates.category);
            }
            if (updates.stock !== null) {
              expect(response.body.data.stock).toBe(updates.stock);
            }

            // Verificar que los campos no actualizados mantienen sus valores originales
            if (updates.name === null) {
              expect(response.body.data.name).toBe(initial.name);
            }
            if (updates.description === null) {
              expect(response.body.data.description).toBe(initial.description);
            }
          }
        ),
        { numRuns: 40 }
      );
    }, 40000);
  });

  // Feature: tienda-ropa-ecommerce, Property 29: Eliminación de productos
  // **Valida: Requisitos 5.6, 5.7**
  describe('Property 29: Eliminación de productos', () => {
    it('should successfully delete any existing product and remove from database', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          async (productData) => {
            // Crear producto
            const product = await Product.create(productData);
            const productId = product._id.toString();

            // Verificar que el producto existe antes de eliminar
            const beforeDelete = await Product.findById(productId);
            expect(beforeDelete).not.toBeNull();

            // Eliminar producto
            const response = await request(app)
              .delete(`/api/products/${productId}`)
              .set('Authorization', `Bearer ${authToken}`);

            // Verificar que la eliminación fue exitosa
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Product deleted successfully');

            // Verificar que el producto ya no existe en la base de datos
            const afterDelete = await Product.findById(productId);
            expect(afterDelete).toBeNull();

            // Verificar que el producto no aparece en la lista de productos
            const listResponse = await request(app).get('/api/products');
            const productIds = listResponse.body.data.map((p: any) => p._id);
            expect(productIds).not.toContain(productId);
          }
        ),
        { numRuns: 40 }
      );
    }, 30000);

    it('should return 404 when attempting to delete non-existent product', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.hexaString({ minLength: 24, maxLength: 24 }),
          async (fakeId) => {
            // Asegurarse de que el ID no existe
            await Product.findByIdAndDelete(fakeId);

            const response = await request(app)
              .delete(`/api/products/${fakeId}`)
              .set('Authorization', `Bearer ${authToken}`);

            // Verificar que retorna 404
            expect(response.status).toBe(404);
            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
          }
        ),
        { numRuns: 20 }
      );
    }, 15000);
  });
});
