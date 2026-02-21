import fc from 'fast-check';
import request from 'supertest';
import express, { Application } from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import CarouselItem from '../models/CarouselItem';
import carouselRoutes from '../routes/carouselRoutes';
import authRoutes from '../routes/authRoutes';
import User from '../models/User';
import path from 'path';
import fs from 'fs/promises';

let mongoServer: MongoMemoryServer;
let app: Application;
let authToken: string;

beforeAll(async () => {
  // Configurar servidor MongoDB en memoria
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  // Configurar aplicación Express
  app = express();
  app.use(express.json());
  app.use('/api/carousel', carouselRoutes);
  app.use('/api/auth', authRoutes);

  // Crear usuario administrador para autenticación
  await User.create({
    username: 'admin',
    password: 'admin123', // El modelo se encargará de hashear la contraseña
    role: 'admin'
  });

  // Obtener token de autenticación
  const loginResponse = await request(app)
    .post('/api/auth/login')
    .send({ username: 'admin', password: 'admin123' });
  
  authToken = loginResponse.body.data.token;

  // Asegurar que existe el directorio de uploads
  await fs.mkdir('uploads/carousel', { recursive: true });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
  
  // Limpiar archivos de prueba
  try {
    const files = await fs.readdir('uploads/carousel');
    for (const file of files) {
      await fs.unlink(path.join('uploads/carousel', file));
    }
  } catch (error) {
    // Ignorar errores de limpieza
  }
});

afterEach(async () => {
  // Limpiar la base de datos
  await CarouselItem.deleteMany({});
  
  // Limpiar archivos subidos durante las pruebas
  try {
    const files = await fs.readdir('uploads/carousel');
    for (const file of files) {
      if (file !== '.gitkeep') {
        await fs.unlink(path.join('uploads/carousel', file));
      }
    }
  } catch (error) {
    // Ignorar errores de limpieza
  }
});

describe('Carousel Controller - Property-Based Tests', () => {
  // Feature: tienda-ropa-ecommerce, Property 1: Validación de formatos multimedia
  // **Validates: Requirements 1.3, 1.4, 8.2**
  describe('Property 1: Validación de formatos multimedia', () => {
    it('should accept valid image and video formats', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom(
            { mimetype: 'image/jpeg', extension: '.jpg', type: 'image' },
            { mimetype: 'image/png', extension: '.png', type: 'image' },
            { mimetype: 'image/webp', extension: '.webp', type: 'image' },
            { mimetype: 'video/mp4', extension: '.mp4', type: 'video' },
            { mimetype: 'video/webm', extension: '.webm', type: 'video' }
          ),
          async (fileType) => {
            // Crear un archivo temporal de prueba
            const testFileName = `test-${Date.now()}${fileType.extension}`;
            const testFilePath = path.join('uploads/carousel', testFileName);
            await fs.writeFile(testFilePath, 'test content');

            try {
              const response = await request(app)
                .post('/api/carousel')
                .set('Authorization', `Bearer ${authToken}`)
                .attach('file', testFilePath)
                .field('alt', 'Test media');

              // Formatos válidos deben ser aceptados (201)
              expect(response.status).toBe(201);
              expect(response.body.success).toBe(true);
              expect(response.body.data).toHaveProperty('type');
              expect(response.body.data.type).toBe(fileType.type);
            } finally {
              // Limpiar archivo de prueba
              try {
                await fs.unlink(testFilePath);
              } catch (error) {
                // Ignorar errores de limpieza
              }
            }
          }
        ),
        { numRuns: 5 } // Ejecutar una vez por cada tipo de archivo válido
      );
    });
  });

  // Feature: tienda-ropa-ecommerce, Property 5: Persistencia de cambios en carrusel
  // **Validates: Requirements 8.5**
  describe('Property 5: Persistencia de cambios en carrusel', () => {
    it('should persist added carousel items immediately', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 1, max: 3 }),
          async (numItems) => {
            // Limpiar antes de cada iteración
            await CarouselItem.deleteMany({});
            
            // Agregar elementos al carrusel
            const addedItems = [];
            for (let i = 0; i < numItems; i++) {
              const extension = i % 2 === 0 ? '.jpg' : '.mp4';
              const testFileName = `test-${Date.now()}-${i}${extension}`;
              const testFilePath = path.join('uploads/carousel', testFileName);
              await fs.writeFile(testFilePath, 'test content');

              try {
                const response = await request(app)
                  .post('/api/carousel')
                  .set('Authorization', `Bearer ${authToken}`)
                  .attach('file', testFilePath)
                  .field('alt', `Item ${i}`);

                expect(response.status).toBe(201);
                addedItems.push(response.body.data);
              } finally {
                try {
                  await fs.unlink(testFilePath);
                } catch (error) {
                  // Ignorar errores
                }
              }
            }

            // Verificar que los cambios se reflejan inmediatamente al obtener los elementos
            const getResponse = await request(app)
              .get('/api/carousel');

            expect(getResponse.status).toBe(200);
            expect(getResponse.body.success).toBe(true);
            expect(getResponse.body.data).toHaveLength(numItems);

            // Verificar que todos los elementos agregados están presentes
            for (const addedItem of addedItems) {
              const found = getResponse.body.data.find(
                (item: any) => item._id === addedItem._id
              );
              expect(found).toBeDefined();
              expect(found.type).toBe(addedItem.type);
              expect(found.alt).toBe(addedItem.alt);
            }
            
            // Limpiar después de cada iteración
            await CarouselItem.deleteMany({});
          }
        ),
        { numRuns: 5 }
      );
    });

    it('should persist reordering changes immediately', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 2, max: 4 }),
          async (numItems) => {
            // Limpiar antes de cada iteración
            await CarouselItem.deleteMany({});
            
            // Crear elementos iniciales
            const createdItems = [];
            for (let i = 0; i < numItems; i++) {
              const testFileName = `test-${Date.now()}-${i}.jpg`;
              const testFilePath = path.join('uploads/carousel', testFileName);
              await fs.writeFile(testFilePath, 'test content');

              try {
                const response = await request(app)
                  .post('/api/carousel')
                  .set('Authorization', `Bearer ${authToken}`)
                  .attach('file', testFilePath)
                  .field('alt', `Item ${i}`);

                createdItems.push(response.body.data);
              } finally {
                try {
                  await fs.unlink(testFilePath);
                } catch (error) {
                  // Ignorar errores
                }
              }
            }

            // Reordenar elementos (invertir el orden)
            const reorderedItems = createdItems.map((item, index) => ({
              id: item._id,
              order: numItems - 1 - index
            }));

            const reorderResponse = await request(app)
              .put('/api/carousel/reorder')
              .set('Authorization', `Bearer ${authToken}`)
              .send({ items: reorderedItems });

            expect(reorderResponse.status).toBe(200);

            // Verificar que los cambios se reflejan inmediatamente
            const getResponse = await request(app)
              .get('/api/carousel');

            expect(getResponse.status).toBe(200);
            const items = getResponse.body.data;

            // Verificar que el orden se ha actualizado correctamente
            // Los items se devuelven ordenados por el campo 'order' (ascendente)
            // Después de reordenar, el primer item creado debe tener order = numItems-1
            // y el último item creado debe tener order = 0
            for (let i = 0; i < items.length; i++) {
              // El item en la posición i debe tener order = i
              expect(items[i].order).toBe(i);
              // Y debe corresponder al item original en posición (numItems - 1 - i)
              const originalIndex = numItems - 1 - i;
              expect(items[i]._id).toBe(createdItems[originalIndex]._id);
            }
            
            // Limpiar después de cada iteración
            await CarouselItem.deleteMany({});
          }
        ),
        { numRuns: 5 }
      );
    });

    it('should persist deletion changes immediately', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 2, max: 4 }),
          async (numItems) => {
            // Limpiar antes de cada iteración
            await CarouselItem.deleteMany({});
            
            // Crear elementos iniciales
            const createdItems = [];
            for (let i = 0; i < numItems; i++) {
              const testFileName = `test-${Date.now()}-${i}.jpg`;
              const testFilePath = path.join('uploads/carousel', testFileName);
              await fs.writeFile(testFilePath, 'test content');

              try {
                const response = await request(app)
                  .post('/api/carousel')
                  .set('Authorization', `Bearer ${authToken}`)
                  .attach('file', testFilePath)
                  .field('alt', `Item ${i}`);

                createdItems.push(response.body.data);
              } finally {
                try {
                  await fs.unlink(testFilePath);
                } catch (error) {
                  // Ignorar errores
                }
              }
            }

            // Eliminar el primer elemento
            const itemToDelete = createdItems[0];
            const deleteResponse = await request(app)
              .delete(`/api/carousel/${itemToDelete._id}`)
              .set('Authorization', `Bearer ${authToken}`);

            expect(deleteResponse.status).toBe(200);

            // Verificar que los cambios se reflejan inmediatamente
            const getResponse = await request(app)
              .get('/api/carousel');

            expect(getResponse.status).toBe(200);
            expect(getResponse.body.data).toHaveLength(numItems - 1);

            // Verificar que el elemento eliminado no está presente
            const found = getResponse.body.data.find(
              (item: any) => item._id === itemToDelete._id
            );
            expect(found).toBeUndefined();
            
            // Limpiar después de cada iteración
            await CarouselItem.deleteMany({});
          }
        ),
        { numRuns: 5 }
      );
    });
  });
});
