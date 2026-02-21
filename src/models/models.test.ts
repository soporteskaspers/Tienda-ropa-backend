import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import fc from 'fast-check';
import Product from './Product';
import CarouselItem from './CarouselItem';
import YouTubeVideo from './YouTubeVideo';
import User from './User';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

describe('Product Model', () => {
  it('should create a product with valid data', async () => {
    const productData = {
      name: 'Polo Básico',
      description: 'Polo de algodón 100%',
      price: 29.99,
      category: 'polos' as const,
      stock: 10,
      images: [
        {
          id: 'img1',
          url: '/uploads/polo1.jpg',
          filename: 'polo1.jpg',
          order: 0
        }
      ],
      mainImageId: 'img1'
    };

    const product = new Product(productData);
    const savedProduct = await product.save();

    expect(savedProduct._id).toBeDefined();
    expect(savedProduct.name).toBe(productData.name);
    expect(savedProduct.price).toBe(productData.price);
    expect(savedProduct.category).toBe(productData.category);
    expect(savedProduct.stock).toBe(productData.stock);
    expect(savedProduct.images).toHaveLength(1);
    expect(savedProduct.createdAt).toBeDefined();
    expect(savedProduct.updatedAt).toBeDefined();
  });

  it('should reject product with negative price', async () => {
    const productData = {
      name: 'Polo Inválido',
      description: 'Test',
      price: -10,
      category: 'polos' as const,
      stock: 5
    };

    const product = new Product(productData);
    await expect(product.save()).rejects.toThrow();
  });

  it('should reject product with invalid category', async () => {
    const productData = {
      name: 'Producto Inválido',
      description: 'Test',
      price: 10,
      category: 'invalid' as any,
      stock: 5
    };

    const product = new Product(productData);
    await expect(product.save()).rejects.toThrow();
  });

  it('should set default stock to 0', async () => {
    const productData = {
      name: 'Polo Sin Stock',
      description: 'Test',
      price: 20,
      category: 'polos' as const
    };

    const product = new Product(productData);
    const savedProduct = await product.save();

    expect(savedProduct.stock).toBe(0);
  });
});

describe('CarouselItem Model', () => {
  it('should create a carousel item with valid data', async () => {
    const carouselData = {
      type: 'image' as const,
      url: '/uploads/carousel1.jpg',
      filename: 'carousel1.jpg',
      alt: 'Promoción de verano',
      order: 0
    };

    const carouselItem = new CarouselItem(carouselData);
    const savedItem = await carouselItem.save();

    expect(savedItem._id).toBeDefined();
    expect(savedItem.type).toBe(carouselData.type);
    expect(savedItem.url).toBe(carouselData.url);
    expect(savedItem.alt).toBe(carouselData.alt);
    expect(savedItem.order).toBe(carouselData.order);
    expect(savedItem.createdAt).toBeDefined();
  });

  it('should reject carousel item with invalid type', async () => {
    const carouselData = {
      type: 'invalid' as any,
      url: '/uploads/test.jpg',
      filename: 'test.jpg',
      order: 0
    };

    const carouselItem = new CarouselItem(carouselData);
    await expect(carouselItem.save()).rejects.toThrow();
  });
});

describe('YouTubeVideo Model', () => {
  it('should create a YouTube video with valid data', async () => {
    const videoData = {
      videoId: 'dQw4w9WgXcQ',
      title: 'Test Video',
      duration: 212,
      thumbnailUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/default.jpg',
      order: 0
    };

    const video = new YouTubeVideo(videoData);
    const savedVideo = await video.save();

    expect(savedVideo._id).toBeDefined();
    expect(savedVideo.videoId).toBe(videoData.videoId);
    expect(savedVideo.title).toBe(videoData.title);
    expect(savedVideo.duration).toBe(videoData.duration);
    expect(savedVideo.order).toBe(videoData.order);
    expect(savedVideo.createdAt).toBeDefined();
  });

  it('should reject duplicate videoId', async () => {
    const videoData = {
      videoId: 'uniqueId123',
      title: 'Test Video',
      duration: 180,
      thumbnailUrl: 'https://example.com/thumb.jpg',
      order: 0
    };

    const video1 = new YouTubeVideo(videoData);
    await video1.save();

    const video2 = new YouTubeVideo(videoData);
    await expect(video2.save()).rejects.toThrow();
  });
});

describe('User Model', () => {
  it('should create a user with hashed password', async () => {
    const userData = {
      username: 'admin',
      password: 'password123'
    };

    const user = new User(userData);
    const savedUser = await user.save();

    expect(savedUser._id).toBeDefined();
    expect(savedUser.username).toBe(userData.username);
    expect(savedUser.password).not.toBe(userData.password); // Password should be hashed
    expect(savedUser.password).toMatch(/^\$2[aby]\$/); // bcrypt hash format
    expect(savedUser.role).toBe('admin');
    expect(savedUser.createdAt).toBeDefined();
  });

  it('should compare password correctly', async () => {
    const userData = {
      username: 'testuser',
      password: 'mySecretPassword'
    };

    const user = new User(userData);
    const savedUser = await user.save();

    const isMatch = await savedUser.comparePassword('mySecretPassword');
    expect(isMatch).toBe(true);

    const isNotMatch = await savedUser.comparePassword('wrongPassword');
    expect(isNotMatch).toBe(false);
  });

  it('should not rehash password if not modified', async () => {
    const userData = {
      username: 'testuser2',
      password: 'password123'
    };

    const user = new User(userData);
    const savedUser = await user.save();
    const originalHash = savedUser.password;

    // Update username without changing password
    savedUser.username = 'updateduser';
    await savedUser.save();

    expect(savedUser.password).toBe(originalHash);
  });

  it('should reject duplicate username', async () => {
    const userData = {
      username: 'duplicateUser',
      password: 'password123'
    };

    const user1 = new User(userData);
    await user1.save();

    const user2 = new User(userData);
    await expect(user2.save()).rejects.toThrow();
  });
});

// Property-Based Tests for Persistence
describe('Persistence Properties', () => {
  // Feature: tienda-ropa-ecommerce, Property 45: Recuperación de datos tras reinicio
  // **Validates: Requirements 13.2**
  describe('Property 45: Data recovery after restart', () => {
    it('should recover all products after simulated restart', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 100 }),
              description: fc.string({ minLength: 1, maxLength: 500 }),
              price: fc.float({ min: Math.fround(0.01), max: Math.fround(10000), noNaN: true }),
              category: fc.constantFrom('polos' as const, 'accesorios' as const),
              stock: fc.integer({ min: 0, max: 1000 })
            }),
            { minLength: 1, maxLength: 5 }
          ),
          async (productsData) => {
            // Clear database before test
            await Product.deleteMany({});
            
            // Create and save products
            const savedProducts = await Promise.all(
              productsData.map(data => new Product(data).save())
            );

            // Simulate restart by disconnecting and reconnecting
            await mongoose.disconnect();
            const mongoUri = mongoServer.getUri();
            await mongoose.connect(mongoUri);

            // Retrieve all products after "restart"
            const retrievedProducts = await Product.find({});

            // Verify all products were recovered
            expect(retrievedProducts).toHaveLength(savedProducts.length);
            
            // Verify each product's data is intact
            savedProducts.forEach(saved => {
              const retrieved = retrievedProducts.find(
                p => p._id.toString() === saved._id.toString()
              );
              expect(retrieved).toBeDefined();
              expect(retrieved?.name).toBe(saved.name);
              expect(retrieved?.description).toBe(saved.description);
              expect(retrieved?.price).toBeCloseTo(saved.price, 2);
              expect(retrieved?.category).toBe(saved.category);
              expect(retrieved?.stock).toBe(saved.stock);
            });
          }
        ),
        { numRuns: 10 } // Reduced runs due to disconnect/reconnect overhead
      );
    });

    it('should recover all carousel items after simulated restart', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              type: fc.constantFrom('image' as const, 'video' as const),
              url: fc.webUrl(),
              filename: fc.string({ minLength: 5, maxLength: 50 }),
              alt: fc.option(fc.string({ maxLength: 100 })),
              order: fc.integer({ min: 0, max: 100 })
            }),
            { minLength: 1, maxLength: 5 }
          ),
          async (itemsData) => {
            // Clear database before test
            await CarouselItem.deleteMany({});
            
            // Create and save carousel items
            const savedItems = await Promise.all(
              itemsData.map(data => new CarouselItem(data).save())
            );

            // Simulate restart
            await mongoose.disconnect();
            const mongoUri = mongoServer.getUri();
            await mongoose.connect(mongoUri);

            // Retrieve all items after "restart"
            const retrievedItems = await CarouselItem.find({});

            // Verify all items were recovered
            expect(retrievedItems).toHaveLength(savedItems.length);
            
            savedItems.forEach(saved => {
              const retrieved = retrievedItems.find(
                i => i._id.toString() === saved._id.toString()
              );
              expect(retrieved).toBeDefined();
              expect(retrieved?.type).toBe(saved.type);
              expect(retrieved?.url).toBe(saved.url);
              expect(retrieved?.filename).toBe(saved.filename);
              expect(retrieved?.order).toBe(saved.order);
            });
          }
        ),
        { numRuns: 10 }
      );
    });

    it('should recover all YouTube videos after simulated restart', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              videoId: fc.uuid(),
              title: fc.string({ minLength: 1, maxLength: 100 }),
              duration: fc.integer({ min: 1, max: 7200 }),
              thumbnailUrl: fc.webUrl(),
              order: fc.integer({ min: 0, max: 100 })
            }),
            { minLength: 1, maxLength: 5 }
          ),
          async (videosData) => {
            // Clear database before test
            await YouTubeVideo.deleteMany({});
            
            // Create and save videos
            const savedVideos = await Promise.all(
              videosData.map(data => new YouTubeVideo(data).save())
            );

            // Simulate restart
            await mongoose.disconnect();
            const mongoUri = mongoServer.getUri();
            await mongoose.connect(mongoUri);

            // Retrieve all videos after "restart"
            const retrievedVideos = await YouTubeVideo.find({});

            // Verify all videos were recovered
            expect(retrievedVideos).toHaveLength(savedVideos.length);
            
            savedVideos.forEach(saved => {
              const retrieved = retrievedVideos.find(
                v => v._id.toString() === saved._id.toString()
              );
              expect(retrieved).toBeDefined();
              expect(retrieved?.videoId).toBe(saved.videoId);
              expect(retrieved?.title).toBe(saved.title);
              expect(retrieved?.duration).toBe(saved.duration);
              expect(retrieved?.order).toBe(saved.order);
            });
          }
        ),
        { numRuns: 10 }
      );
    });
  });

  // Feature: tienda-ropa-ecommerce, Property 46: Persistencia inmediata de cambios
  // **Validates: Requirements 13.3**
  describe('Property 46: Immediate persistence of changes', () => {
    it('should immediately persist product changes to database', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: Math.fround(0.01), max: Math.fround(10000), noNaN: true }),
            category: fc.constantFrom('polos' as const, 'accesorios' as const),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            price: fc.float({ min: Math.fround(0.01), max: Math.fround(10000), noNaN: true }),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          async (initialData, updateData) => {
            // Create initial product
            const product = await new Product(initialData).save();
            const productId = product._id;

            // Update product
            product.name = updateData.name;
            product.price = updateData.price;
            product.stock = updateData.stock;
            await product.save();

            // Immediately query database to verify persistence
            const retrievedProduct = await Product.findById(productId);

            // Verify changes were persisted immediately
            expect(retrievedProduct).toBeDefined();
            expect(retrievedProduct?.name).toBe(updateData.name);
            expect(retrievedProduct?.price).toBeCloseTo(updateData.price, 2);
            expect(retrievedProduct?.stock).toBe(updateData.stock);
            expect(retrievedProduct?.updatedAt.getTime()).toBeGreaterThanOrEqual(
              product.createdAt.getTime()
            );
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should immediately persist carousel item changes to database', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            type: fc.constantFrom('image' as const, 'video' as const),
            url: fc.webUrl(),
            filename: fc.string({ minLength: 5, maxLength: 50 }),
            order: fc.integer({ min: 0, max: 100 })
          }),
          fc.record({
            order: fc.integer({ min: 0, max: 100 }),
            alt: fc.string({ maxLength: 100 })
          }),
          async (initialData, updateData) => {
            // Create initial carousel item
            const item = await new CarouselItem(initialData).save();
            const itemId = item._id;

            // Update item
            item.order = updateData.order;
            item.alt = updateData.alt;
            await item.save();

            // Immediately query database to verify persistence
            const retrievedItem = await CarouselItem.findById(itemId);

            // Verify changes were persisted immediately
            expect(retrievedItem).toBeDefined();
            expect(retrievedItem?.order).toBe(updateData.order);
            expect(retrievedItem?.alt).toBe(updateData.alt);
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should immediately persist YouTube video changes to database', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            videoId: fc.hexaString({ minLength: 11, maxLength: 11 }),
            title: fc.string({ minLength: 1, maxLength: 100 }),
            duration: fc.integer({ min: 1, max: 7200 }),
            thumbnailUrl: fc.webUrl(),
            order: fc.integer({ min: 0, max: 100 })
          }),
          fc.record({
            title: fc.string({ minLength: 1, maxLength: 100 }),
            order: fc.integer({ min: 0, max: 100 })
          }),
          async (initialData, updateData) => {
            // Create initial video
            const video = await new YouTubeVideo(initialData).save();
            const videoId = video._id;

            // Update video
            video.title = updateData.title;
            video.order = updateData.order;
            await video.save();

            // Immediately query database to verify persistence
            const retrievedVideo = await YouTubeVideo.findById(videoId);

            // Verify changes were persisted immediately
            expect(retrievedVideo).toBeDefined();
            expect(retrievedVideo?.title).toBe(updateData.title);
            expect(retrievedVideo?.order).toBe(updateData.order);
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should immediately persist inventory stock changes', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            description: fc.string({ minLength: 1, maxLength: 500 }),
            price: fc.float({ min: Math.fround(0.01), max: Math.fround(10000), noNaN: true }),
            category: fc.constantFrom('polos' as const, 'accesorios' as const),
            stock: fc.integer({ min: 0, max: 1000 })
          }),
          fc.integer({ min: 0, max: 1000 }),
          async (productData, newStock) => {
            // Create product
            const product = await new Product(productData).save();
            const productId = product._id;

            // Update stock (simulating admin inventory update)
            product.stock = newStock;
            await product.save();

            // Immediately query database to verify persistence
            const retrievedProduct = await Product.findById(productId);

            // Verify stock change was persisted immediately
            expect(retrievedProduct).toBeDefined();
            expect(retrievedProduct?.stock).toBe(newStock);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
