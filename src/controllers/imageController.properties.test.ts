import request from 'supertest';
import express, { Application } from 'express';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import fc from 'fast-check';
import fs from 'fs';
import path from 'path';
import Product from '../models/Product';
import User from '../models/User';
import productRoutes from '../routes/productRoutes';

const app: Application = express();
app.use(express.json());
app.use('/api/products', productRoutes);

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Helper para crear un buffer de imagen de prueba
const createTestImageBuffer = (format: 'jpg' | 'png' | 'webp'): Buffer => {
  // Crear un buffer simple que simula una imagen
  const header = format === 'jpg' ? Buffer.from([0xFF, 0xD8, 0xFF]) :
                 format === 'png' ? Buffer.from([0x89, 0x50, 0x4E, 0x47]) :
                 Buffer.from([0x52, 0x49, 0x46, 0x46]); // webp
  return Buffer.concat([header, Buffer.alloc(100)]);
};

describe('Image Management Property-Based Tests', () => {
  let mongoServer: MongoMemoryServer;
  let authToken: string;
  let testUserId: string;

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
    
    testUserId = testUser._id.toString();
    
    authToken = jwt.sign(
      { userId: testUser._id, username: testUser.username, role: testUser.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Asegurar que existe el directorio uploads
    const uploadsDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Product.deleteMany({});
    
    // Limpiar archivos de prueba
    const uploadsDir = path.join(__dirname, '../../uploads');
    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir);
      files.forEach(file => {
        if (file !== '.gitkeep') {
          const filePath = path.join(uploadsDir, file);
          const stat = fs.statSync(filePath);
          if (stat.isDirectory()) {
            // Eliminar directorio recursivamente
            fs.rmSync(filePath, { recursive: true, force: true });
          } else {
            // Eliminar archivo
            fs.unlinkSync(filePath);
          }
        }
      });
    }
    
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await Product.deleteMany({});
    
    // Limpiar archivos de prueba antes de cada test
    const uploadsDir = path.join(__dirname, '../../uploads');
    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir);
      files.forEach(file => {
        if (file !== '.gitkeep') {
          const filePath = path.join(uploadsDir, file);
          try {
            const stat = fs.statSync(filePath);
            if (stat.isDirectory()) {
              // Eliminar directorio recursivamente
              fs.rmSync(filePath, { recursive: true, force: true });
            } else {
              // Eliminar archivo
              fs.unlinkSync(filePath);
            }
          } catch (err) {
            // Ignorar errores de permisos en Windows
            console.warn(`Warning: Could not delete ${filePath}:`, err);
          }
        }
      });
    }
  });

  // Feature: tienda-ropa-ecommerce, Property 30: Validación de formatos de imagen
  // **Valida: Requisitos 6.2, 6.3**
  describe('Property 30: Validación de formatos de imagen', () => {
    it('should accept valid image formats (JPG, PNG, WebP)', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          fc.constantFrom('jpg', 'png', 'webp'),
          async (productData, format) => {
            // Crear producto
            const product = await Product.create(productData);

            // Crear archivo de imagen de prueba
            const imageBuffer = createTestImageBuffer(format as 'jpg' | 'png' | 'webp');
            
            // Subir imagen
            const response = await request(app)
              .post(`/api/products/${product._id}/images`)
              .set('Authorization', `Bearer ${authToken}`)
              .attach('images', imageBuffer, `test.${format}`);

            // Verificar que la imagen fue aceptada
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data.imageUrls).toBeDefined();
            expect(response.body.data.imageUrls.length).toBe(1);

            // Verificar que el producto tiene la imagen
            const updatedProduct = await Product.findById(product._id);
            expect(updatedProduct?.images.length).toBe(1);
          }
        ),
        { numRuns: 30 }
      );
    }, 30000);

    it('should reject invalid image formats', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          fc.constantFrom('gif', 'bmp', 'svg', 'pdf', 'txt'),
          async (productData, invalidFormat) => {
            // Crear producto
            const product = await Product.create(productData);

            // Crear archivo con formato inválido
            const fileBuffer = Buffer.from('invalid file content');
            
            // Intentar subir archivo con formato inválido
            const response = await request(app)
              .post(`/api/products/${product._id}/images`)
              .set('Authorization', `Bearer ${authToken}`)
              .attach('images', fileBuffer, `test.${invalidFormat}`);

            // Verificar que el archivo fue rechazado
            expect(response.status).toBe(500); // Multer rechaza con error
            
            // Verificar que el producto no tiene imágenes
            const updatedProduct = await Product.findById(product._id);
            expect(updatedProduct?.images.length).toBe(0);
          }
        ),
        { numRuns: 20 }
      );
    }, 20000);
  });

  // Feature: tienda-ropa-ecommerce, Property 31: Límite de imágenes por producto
  // **Valida: Requisitos 6.4**
  describe('Property 31: Límite de imágenes por producto', () => {
    it('should allow products to have between 1 and 10 images', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          fc.integer({ min: 1, max: 10 }),
          async (productData, numImages) => {
            // Crear producto
            const product = await Product.create(productData);

            // Subir imágenes una por una
            for (let i = 0; i < numImages; i++) {
              const imageBuffer = createTestImageBuffer('jpg');
              
              const response = await request(app)
                .post(`/api/products/${product._id}/images`)
                .set('Authorization', `Bearer ${authToken}`)
                .attach('images', imageBuffer, `test${i}.jpg`);

              expect(response.status).toBe(200);
            }

            // Verificar que el producto tiene el número correcto de imágenes
            const updatedProduct = await Product.findById(product._id);
            expect(updatedProduct?.images.length).toBe(numImages);
          }
        ),
        { numRuns: 20 }
      );
    }, 40000);

    it('should reject attempts to exceed 10 images per product', async () => {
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

            // Subir 10 imágenes
            for (let i = 0; i < 10; i++) {
              const imageBuffer = createTestImageBuffer('jpg');
              await request(app)
                .post(`/api/products/${product._id}/images`)
                .set('Authorization', `Bearer ${authToken}`)
                .attach('images', imageBuffer, `test${i}.jpg`);
            }

            // Intentar subir una imagen adicional (la 11va)
            const imageBuffer = createTestImageBuffer('jpg');
            const response = await request(app)
              .post(`/api/products/${product._id}/images`)
              .set('Authorization', `Bearer ${authToken}`)
              .attach('images', imageBuffer, 'test11.jpg');

            // Verificar que fue rechazada
            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
            expect(response.body.error.code).toBe('IMAGE_LIMIT_EXCEEDED');

            // Verificar que el producto sigue teniendo solo 10 imágenes
            const updatedProduct = await Product.findById(product._id);
            expect(updatedProduct?.images.length).toBe(10);
          }
        ),
        { numRuns: 10 }
      );
    }, 40000);
  });

  // Feature: tienda-ropa-ecommerce, Property 32: Designación de imagen principal
  // **Valida: Requisitos 6.5**
  describe('Property 32: Designación de imagen principal', () => {
    it('should allow designating any image as main image', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          fc.integer({ min: 2, max: 5 }),
          async (productData, numImages) => {
            // Crear producto
            const product = await Product.create(productData);

            // Subir múltiples imágenes
            const imageIds: string[] = [];
            for (let i = 0; i < numImages; i++) {
              const imageBuffer = createTestImageBuffer('jpg');
              const response = await request(app)
                .post(`/api/products/${product._id}/images`)
                .set('Authorization', `Bearer ${authToken}`)
                .attach('images', imageBuffer, `test${i}.jpg`);
              
              const uploadedProduct = await Product.findById(product._id);
              imageIds.push(uploadedProduct!.images[i].id);
            }

            // Seleccionar una imagen aleatoria para ser la principal
            const randomIndex = Math.floor(Math.random() * numImages);
            const selectedImageId = imageIds[randomIndex];

            // Establecer como imagen principal
            const response = await request(app)
              .put(`/api/products/${product._id}/main-image`)
              .set('Authorization', `Bearer ${authToken}`)
              .send({ imageId: selectedImageId });

            // Verificar que fue exitoso
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data.mainImageId).toBe(selectedImageId);

            // Verificar en la base de datos
            const updatedProduct = await Product.findById(product._id);
            expect(updatedProduct?.mainImageId).toBe(selectedImageId);
          }
        ),
        { numRuns: 20 }
      );
    }, 40000);

    it('should automatically set first image as main when uploading to empty product', async () => {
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
            // Crear producto sin imágenes
            const product = await Product.create(productData);
            expect(product.mainImageId).toBeUndefined();

            // Subir primera imagen
            const imageBuffer = createTestImageBuffer('jpg');
            await request(app)
              .post(`/api/products/${product._id}/images`)
              .set('Authorization', `Bearer ${authToken}`)
              .attach('images', imageBuffer, 'test.jpg');

            // Verificar que se estableció automáticamente como principal
            const updatedProduct = await Product.findById(product._id);
            expect(updatedProduct?.mainImageId).toBeDefined();
            expect(updatedProduct?.mainImageId).toBe(updatedProduct?.images[0].id);
          }
        ),
        { numRuns: 20 }
      );
    }, 30000);
  });

  // Feature: tienda-ropa-ecommerce, Property 47: Limpieza de archivos al eliminar productos
  // **Valida: Requisitos 13.5**
  describe('Property 47: Limpieza de archivos al eliminar productos', () => {
    it('should delete all associated image files when deleting a product', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: 0, max: 10000, noNaN: true }),
            category: fc.constantFrom('polos', 'accesorios'),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          fc.integer({ min: 1, max: 5 }),
          async (productData, numImages) => {
            // Crear producto
            const product = await Product.create(productData);

            // Subir imágenes y guardar los filenames
            const filenames: string[] = [];
            for (let i = 0; i < numImages; i++) {
              const imageBuffer = createTestImageBuffer('jpg');
              await request(app)
                .post(`/api/products/${product._id}/images`)
                .set('Authorization', `Bearer ${authToken}`)
                .attach('images', imageBuffer, `test${i}.jpg`);
            }

            // Obtener los filenames de las imágenes
            const productWithImages = await Product.findById(product._id);
            productWithImages?.images.forEach(img => {
              filenames.push(img.filename);
            });

            // Verificar que los archivos existen
            const uploadsDir = path.join(__dirname, '../../uploads');
            filenames.forEach(filename => {
              const filePath = path.join(uploadsDir, filename);
              expect(fs.existsSync(filePath)).toBe(true);
            });

            // Eliminar producto
            const response = await request(app)
              .delete(`/api/products/${product._id}`)
              .set('Authorization', `Bearer ${authToken}`);

            expect(response.status).toBe(200);

            // Verificar que los archivos fueron eliminados
            filenames.forEach(filename => {
              const filePath = path.join(uploadsDir, filename);
              expect(fs.existsSync(filePath)).toBe(false);
            });
          }
        ),
        { numRuns: 15 }
      );
    }, 40000);

    it('should delete individual image file when removing image from product', async () => {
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

            // Subir 2 imágenes
            for (let i = 0; i < 2; i++) {
              const imageBuffer = createTestImageBuffer('jpg');
              await request(app)
                .post(`/api/products/${product._id}/images`)
                .set('Authorization', `Bearer ${authToken}`)
                .attach('images', imageBuffer, `test${i}.jpg`);
            }

            // Obtener información de la primera imagen
            const productWithImages = await Product.findById(product._id);
            const firstImage = productWithImages!.images[0];
            const firstImageFilename = firstImage.filename;
            const firstImageId = firstImage.id;

            // Verificar que el archivo existe
            const uploadsDir = path.join(__dirname, '../../uploads');
            const filePath = path.join(uploadsDir, firstImageFilename);
            expect(fs.existsSync(filePath)).toBe(true);

            // Eliminar la primera imagen
            const response = await request(app)
              .delete(`/api/products/${product._id}/images/${firstImageId}`)
              .set('Authorization', `Bearer ${authToken}`);

            expect(response.status).toBe(200);

            // Verificar que el archivo fue eliminado
            expect(fs.existsSync(filePath)).toBe(false);

            // Verificar que el producto ahora tiene solo 1 imagen
            const updatedProduct = await Product.findById(product._id);
            expect(updatedProduct?.images.length).toBe(1);
          }
        ),
        { numRuns: 15 }
      );
    }, 40000);
  });
});
