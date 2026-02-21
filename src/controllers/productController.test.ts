import request from 'supertest';
import express, { Application } from 'express';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import Product from '../models/Product';
import User from '../models/User';
import productRoutes from '../routes/productRoutes';

const app: Application = express();
app.use(express.json());
app.use('/api/products', productRoutes);

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

describe('Product Controller', () => {
  let mongoServer: MongoMemoryServer;
  let authToken: string;
  let testProductId: string;

  beforeAll(async () => {
    // Create in-memory MongoDB instance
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

  describe('GET /api/products', () => {
    it('should return empty array when no products exist', async () => {
      const response = await request(app)
        .get('/api/products')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual([]);
    });

    it('should return all products', async () => {
      // Crear productos de prueba
      await Product.create([
        {
          name: 'Polo Test 1',
          description: 'Description 1',
          price: 29.99,
          category: 'polos',
          stock: 10
        },
        {
          name: 'Accesorio Test 1',
          description: 'Description 2',
          price: 15.50,
          category: 'accesorios',
          stock: 5
        }
      ]);

      const response = await request(app)
        .get('/api/products')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
      
      // Verificar que ambos productos están presentes (sin importar el orden)
      const productNames = response.body.data.map((p: any) => p.name);
      expect(productNames).toContain('Polo Test 1');
      expect(productNames).toContain('Accesorio Test 1');
    });
  });

  describe('GET /api/products/:id', () => {
    it('should return a specific product', async () => {
      const product = await Product.create({
        name: 'Polo Test',
        description: 'Test Description',
        price: 39.99,
        category: 'polos',
        stock: 15
      });

      const response = await request(app)
        .get(`/api/products/${product._id}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Polo Test');
      expect(response.body.data.price).toBe(39.99);
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      
      const response = await request(app)
        .get(`/api/products/${fakeId}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
    });
  });

  describe('POST /api/products', () => {
    it('should create a new product with valid data', async () => {
      const productData = {
        name: 'New Polo',
        description: 'A great polo shirt',
        price: 49.99,
        category: 'polos',
        stock: 20
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send(productData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('New Polo');
      expect(response.body.data.price).toBe(49.99);
      expect(response.body.data.stock).toBe(20);
      
      testProductId = response.body.data._id;
    });

    it('should create product with default stock of 0 when not provided', async () => {
      const productData = {
        name: 'New Accesorio',
        description: 'A nice accessory',
        price: 19.99,
        category: 'accesorios'
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send(productData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.stock).toBe(0);
    });

    it('should return 401 without authentication', async () => {
      const productData = {
        name: 'New Polo',
        description: 'A great polo shirt',
        price: 49.99,
        category: 'polos'
      };

      const response = await request(app)
        .post('/api/products')
        .send(productData)
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should return 400 when missing required fields', async () => {
      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Incomplete Product' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_FIELDS');
    });

    it('should return 400 for invalid category', async () => {
      const productData = {
        name: 'Test Product',
        description: 'Description',
        price: 29.99,
        category: 'invalid_category'
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send(productData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_CATEGORY');
    });

    it('should return 400 for negative price', async () => {
      const productData = {
        name: 'Test Product',
        description: 'Description',
        price: -10,
        category: 'polos'
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send(productData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_PRICE');
    });

    it('should return 400 for negative stock', async () => {
      const productData = {
        name: 'Test Product',
        description: 'Description',
        price: 29.99,
        category: 'polos',
        stock: -5
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send(productData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_STOCK');
    });

    it('should return 400 for non-integer stock', async () => {
      const productData = {
        name: 'Test Product',
        description: 'Description',
        price: 29.99,
        category: 'polos',
        stock: 5.5
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send(productData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_STOCK');
    });
  });

  describe('PUT /api/products/:id', () => {
    let productId: string;

    beforeEach(async () => {
      const product = await Product.create({
        name: 'Original Product',
        description: 'Original Description',
        price: 29.99,
        category: 'polos',
        stock: 10
      });
      productId = product._id.toString();
    });

    it('should update product with valid data', async () => {
      const updateData = {
        name: 'Updated Product',
        price: 39.99,
        stock: 15
      };

      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Updated Product');
      expect(response.body.data.price).toBe(39.99);
      expect(response.body.data.stock).toBe(15);
      expect(response.body.data.description).toBe('Original Description');
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .send({ name: 'Updated' })
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      
      const response = await request(app)
        .put(`/api/products/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Updated' })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
    });

    it('should return 400 for invalid category', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ category: 'invalid' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_CATEGORY');
    });

    it('should return 400 for negative price', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ price: -10 })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_PRICE');
    });

    it('should return 400 for invalid stock', async () => {
      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ stock: -5 })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_STOCK');
    });
  });

  describe('DELETE /api/products/:id', () => {
    let productId: string;

    beforeEach(async () => {
      const product = await Product.create({
        name: 'Product to Delete',
        description: 'Will be deleted',
        price: 19.99,
        category: 'accesorios',
        stock: 5
      });
      productId = product._id.toString();
    });

    it('should delete an existing product', async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Product deleted successfully');

      // Verificar que el producto fue eliminado
      const deletedProduct = await Product.findById(productId);
      expect(deletedProduct).toBeNull();
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      
      const response = await request(app)
        .delete(`/api/products/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('PRODUCT_NOT_FOUND');
    });
  });
});
