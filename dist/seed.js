"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const dotenv_1 = __importDefault(require("dotenv"));
const database_1 = require("./config/database");
const User_1 = __importDefault(require("./models/User"));
const Product_1 = __importDefault(require("./models/Product"));
const CarouselItem_1 = __importDefault(require("./models/CarouselItem"));
const YouTubeVideo_1 = __importDefault(require("./models/YouTubeVideo"));
dotenv_1.default.config();
async function seed() {
    try {
        console.log('🌱 Iniciando seed de datos...\n');
        await (0, database_1.connectDatabase)();
        // Limpiar datos existentes
        await User_1.default.deleteMany({});
        await Product_1.default.deleteMany({});
        await CarouselItem_1.default.deleteMany({});
        await YouTubeVideo_1.default.deleteMany({});
        console.log('✓ Base de datos limpiada\n');
        // 1. Crear usuario administrador
        const hashedPassword = await bcrypt_1.default.hash('admin123', 10);
        const admin = await User_1.default.create({
            username: 'admin',
            password: hashedPassword,
            role: 'admin'
        });
        console.log('✓ Usuario administrador creado:');
        console.log('  Username: admin');
        console.log('  Password: admin123\n');
        // 2. Crear productos de ejemplo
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
                stock: 0, // Agotado para probar funcionalidad
                images: []
            }
        ]);
        console.log(`✓ ${products.length} productos creados\n`);
        // 3. Crear videos de YouTube predeterminados
        const youtubeVideos = await YouTubeVideo_1.default.create([
            {
                videoId: 'fc5vy3ewLA8',
                title: 'ESPONTÁNEO OFICIAL - Video Musical',
                duration: 180,
                thumbnailUrl: `https://img.youtube.com/vi/fc5vy3ewLA8/maxresdefault.jpg`,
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
        console.log(`✓ ${youtubeVideos.length} videos de YouTube agregados a la lista predeterminada\n`);
        console.log('✅ Seed completado exitosamente!\n');
        console.log('📋 Resumen:');
        console.log(`   - Usuarios: 1 (admin)`);
        console.log(`   - Productos: ${products.length}`);
        console.log(`   - Videos YouTube: ${youtubeVideos.length}`);
        console.log(`   - Carrusel: 0 (agregar desde admin)\n`);
        console.log('🔐 Credenciales de acceso:');
        console.log('   URL: http://localhost:3500/admin/login');
        console.log('   Username: admin');
        console.log('   Password: admin123\n');
        await mongoose_1.default.disconnect();
        process.exit(0);
    }
    catch (error) {
        console.error('✗ Error en seed:', error);
        process.exit(1);
    }
}
seed();
