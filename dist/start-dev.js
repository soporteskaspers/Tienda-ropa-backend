"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongodb_memory_server_1 = require("mongodb-memory-server");
const dotenv_1 = __importDefault(require("dotenv"));
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const database_1 = require("./config/database");
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const productRoutes_1 = __importDefault(require("./routes/productRoutes"));
const carouselRoutes_1 = __importDefault(require("./routes/carouselRoutes"));
const playlistRoutes_1 = __importDefault(require("./routes/playlistRoutes"));
const orderRoutes_1 = __importDefault(require("./routes/orderRoutes"));
const configRoutes_1 = __importDefault(require("./routes/configRoutes"));
const User_1 = __importDefault(require("./models/User"));
const Product_1 = __importDefault(require("./models/Product"));
const YouTubeVideo_1 = __importDefault(require("./models/YouTubeVideo"));
const CarouselItem_1 = __importDefault(require("./models/CarouselItem"));
const ShippingConfig_1 = __importDefault(require("./models/ShippingConfig"));
const PaymentConfig_1 = __importDefault(require("./models/PaymentConfig"));
dotenv_1.default.config();
async function seedDatabase() {
    try {
        // Limpiar datos existentes
        await User_1.default.deleteMany({});
        await Product_1.default.deleteMany({});
        await CarouselItem_1.default.deleteMany({});
        await YouTubeVideo_1.default.deleteMany({});
        await ShippingConfig_1.default.deleteMany({});
        await PaymentConfig_1.default.deleteMany({});
        // Crear usuario administrador
        await User_1.default.create({
            username: 'admin',
            password: 'admin123',
            role: 'admin'
        });
        // Crear productos de ejemplo
        const products = await Product_1.default.create([
            {
                name: 'Polo Básico Negro',
                description: 'Polo de algodón 100% en color negro. Perfecto para uso diario.',
                price: 29.90,
                category: 'polos',
                stock: 50,
                images: []
            },
            {
                name: 'Polo Básico Blanco',
                description: 'Polo de algodón 100% en color blanco. Clásico y versátil.',
                price: 29.90,
                category: 'polos',
                stock: 45,
                images: []
            },
            {
                name: 'Polo Rayas Azul',
                description: 'Polo con rayas horizontales en tonos azules. Estilo casual.',
                price: 34.90,
                category: 'polos',
                stock: 30,
                images: []
            },
            {
                name: 'Gorra Deportiva',
                description: 'Gorra ajustable de material transpirable. Ideal para deportes.',
                price: 19.90,
                category: 'accesorios',
                stock: 25,
                images: []
            },
            {
                name: 'Mochila Urbana',
                description: 'Mochila resistente con múltiples compartimentos. Perfecta para el día a día.',
                price: 79.90,
                category: 'accesorios',
                stock: 15,
                images: []
            },
            {
                name: 'Polo Cuello V Gris',
                description: 'Polo con cuello en V, color gris melange. Elegante y cómodo.',
                price: 32.90,
                category: 'polos',
                stock: 0,
                images: []
            }
        ]);
        // Crear videos de YouTube predeterminados
        await YouTubeVideo_1.default.create([
            {
                videoId: 'fc5vy3ewLA8',
                title: 'ESPONTÁNEO OFICIAL - Video Musical',
                duration: 180,
                thumbnailUrl: `https://img.youtube.com/vi/fc5vy3ewLA8/hqdefault.jpg`,
                order: 0
            },
            {
                videoId: '04Bx-lLieiU',
                title: 'ESPONTÁNEO OFICIAL - Video Musical 2',
                duration: 180,
                thumbnailUrl: `https://img.youtube.com/vi/04Bx-lLieiU/maxresdefault.jpg`,
                order: 1
            },
            {
                videoId: 'FUJ75TUWUIA',
                title: 'ESPONTÁNEO OFICIAL - Video Musical 3',
                duration: 180,
                thumbnailUrl: `https://img.youtube.com/vi/FUJ75TUWUIA/maxresdefault.jpg`,
                order: 2
            },
            {
                videoId: 'lBUSSjOx-p8',
                title: 'ESPONTÁNEO OFICIAL - Video Musical 4',
                duration: 180,
                thumbnailUrl: `https://img.youtube.com/vi/lBUSSjOx-p8/maxresdefault.jpg`,
                order: 3
            },
            {
                videoId: 'pFJ9gLCgJas',
                title: 'ESPONTÁNEO OFICIAL - Video Musical 5',
                duration: 180,
                thumbnailUrl: `https://img.youtube.com/vi/pFJ9gLCgJas/maxresdefault.jpg`,
                order: 4
            },
            {
                videoId: 'oCBKJFsUVEc',
                title: 'ESPONTÁNEO OFICIAL - Video Musical 6',
                duration: 180,
                thumbnailUrl: `https://img.youtube.com/vi/oCBKJFsUVEc/maxresdefault.jpg`,
                order: 5
            }
        ]);
        // Crear items de carrusel con videos de YouTube
        await CarouselItem_1.default.create([
            {
                type: 'video',
                url: 'https://www.youtube.com/embed/fc5vy3ewLA8',
                filename: 'fc5vy3ewLA8',
                alt: 'ESPONTÁNEO OFICIAL - Video Musical',
                order: 0
            },
            {
                type: 'video',
                url: 'https://www.youtube.com/embed/04Bx-lLieiU',
                filename: '04Bx-lLieiU',
                alt: 'ESPONTÁNEO OFICIAL - Video Musical 2',
                order: 1
            },
            {
                type: 'video',
                url: 'https://www.youtube.com/embed/FUJ75TUWUIA',
                filename: 'FUJ75TUWUIA',
                alt: 'ESPONTÁNEO OFICIAL - Video Musical 3',
                order: 2
            },
            {
                type: 'video',
                url: 'https://www.youtube.com/embed/lBUSSjOx-p8',
                filename: 'lBUSSjOx-p8',
                alt: 'ESPONTÁNEO OFICIAL - Video Musical 4',
                order: 3
            }
        ]);
        // Crear configuración de envíos (proporcional a distancia desde Lima Cercado)
        await ShippingConfig_1.default.create([
            // Centro (Lima Cercado)
            { district: 'Lima Cercado', cost: 5, enabled: true },
            { district: 'Breña', cost: 5, enabled: true },
            { district: 'Rímac', cost: 5, enabled: true },
            // Cercanos (6-8 km)
            { district: 'Jesús María', cost: 7, enabled: true },
            { district: 'Lince', cost: 7, enabled: true },
            { district: 'Pueblo Libre', cost: 7, enabled: true },
            { district: 'San Miguel', cost: 8, enabled: true },
            { district: 'Magdalena', cost: 8, enabled: true },
            // Zona Centro-Sur (8-12 km)
            { district: 'San Isidro', cost: 9, enabled: true },
            { district: 'Miraflores', cost: 10, enabled: true },
            { district: 'Barranco', cost: 10, enabled: true },
            { district: 'San Borja', cost: 10, enabled: true },
            { district: 'Surquillo', cost: 9, enabled: true },
            // Zona Sur (12-16 km)
            { district: 'Surco', cost: 12, enabled: true },
            { district: 'Chorrillos', cost: 12, enabled: true },
            { district: 'San Juan de Miraflores', cost: 13, enabled: true },
            { district: 'Villa María del Triunfo', cost: 14, enabled: true },
            // Zona Este (12-18 km)
            { district: 'La Molina', cost: 14, enabled: true },
            { district: 'Ate', cost: 13, enabled: true },
            { district: 'Santa Anita', cost: 12, enabled: true },
            { district: 'El Agustino', cost: 11, enabled: true },
            // Zona Norte (10-16 km)
            { district: 'Los Olivos', cost: 13, enabled: true },
            { district: 'Independencia', cost: 12, enabled: true },
            { district: 'San Martín de Porres', cost: 11, enabled: true },
            { district: 'Comas', cost: 14, enabled: true },
            // Zona Callao (8-14 km)
            { district: 'Callao', cost: 10, enabled: true },
            { district: 'Bellavista', cost: 11, enabled: true },
            { district: 'La Perla', cost: 11, enabled: true },
            { district: 'Ventanilla', cost: 16, enabled: true },
            // Zona Lejana (16-20+ km)
            { district: 'Villa El Salvador', cost: 16, enabled: true },
            { district: 'San Juan de Lurigancho', cost: 15, enabled: true },
            { district: 'Carabayllo', cost: 16, enabled: true },
            { district: 'Puente Piedra', cost: 17, enabled: true },
            { district: 'Lurín', cost: 18, enabled: true },
            { district: 'Pachacámac', cost: 18, enabled: true },
            { district: 'Ancón', cost: 18, enabled: true }
        ]);
        // Crear configuración de pago con QR
        await PaymentConfig_1.default.create({
            qrImageUrl: 'http://localhost:4000/uploads/qr/qr-pago.jpg',
            qrImageFilename: 'qr-pago.jpg',
            accountInfo: 'Cuenta BCP: 123-456-789 | Yape: 987654321',
            whatsappNumber: '975524363',
            storeAddress: 'Av. Abancay 123, Lima Cercado, Lima',
            pickupEnabled: true
        });
    }
    catch (error) {
        console.error('Error en seed:', error);
    }
}
async function startDevServer() {
    // Verificar si hay una URI de MongoDB configurada
    if (!process.env.MONGODB_URI || process.env.MONGODB_URI.includes('localhost:27017')) {
        try {
            // Iniciar MongoDB en memoria
            const mongod = await mongodb_memory_server_1.MongoMemoryServer.create({
                instance: {
                    port: 27017,
                    dbName: 'tienda-ropa'
                }
            });
            const uri = mongod.getUri();
            process.env.MONGODB_URI = uri;
        }
        catch (error) {
            console.error('Error al iniciar MongoDB en memoria:', error);
            process.exit(1);
        }
    }
    // Configurar Express
    const app = (0, express_1.default)();
    const PORT = process.env.PORT || 4000;
    // Middleware
    app.use((0, cors_1.default)());
    app.use(express_1.default.json());
    app.use(express_1.default.urlencoded({ extended: true }));
    // Servir archivos estáticos
    app.use('/uploads', express_1.default.static(path_1.default.join(__dirname, '../uploads')));
    // Health check
    app.get('/health', (req, res) => {
        res.json({ status: 'ok', message: 'Server is running' });
    });
    // Debug endpoint para verificar usuarios
    app.get('/api/debug/users', async (req, res) => {
        try {
            const users = await User_1.default.find({}).select('-password');
            res.json({ success: true, count: users.length, users });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    });
    // Debug endpoint para crear usuario admin
    app.post('/api/debug/create-admin', async (req, res) => {
        try {
            await User_1.default.deleteMany({ username: 'admin' });
            const hashedPassword = await bcrypt_1.default.hash('admin123', 10);
            const admin = await User_1.default.create({
                username: 'admin',
                password: hashedPassword,
                role: 'admin'
            });
            res.json({ success: true, message: 'Admin created', id: admin._id });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    });
    // Routes
    app.use('/api/auth', authRoutes_1.default);
    app.use('/api/products', productRoutes_1.default);
    app.use('/api/carousel', carouselRoutes_1.default);
    app.use('/api/playlist', playlistRoutes_1.default);
    app.use('/api/orders', orderRoutes_1.default);
    app.use('/api/config', configRoutes_1.default);
    // Conectar a MongoDB y luego iniciar el servidor
    try {
        await (0, database_1.connectDatabase)();
        await seedDatabase();
        const server = app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
        server.on('error', (error) => {
            if (error.code === 'EADDRINUSE') {
                console.error(`Error: Port ${PORT} is already in use`);
                process.exit(1);
            }
            else {
                console.error('Server error:', error);
                process.exit(1);
            }
        });
    }
    catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}
startDevServer().catch((error) => {
    console.error('Error al iniciar el servidor:', error);
    process.exit(1);
});
