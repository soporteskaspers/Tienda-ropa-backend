"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const database_1 = require("./config/database");
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const productRoutes_1 = __importDefault(require("./routes/productRoutes"));
const carouselRoutes_1 = __importDefault(require("./routes/carouselRoutes"));
const playlistRoutes_1 = __importDefault(require("./routes/playlistRoutes"));
const orderRoutes_1 = __importDefault(require("./routes/orderRoutes"));
const configRoutes_1 = __importDefault(require("./routes/configRoutes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 4000;
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use('/uploads', express_1.default.static(path_1.default.join(__dirname, '../uploads')));
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Server is running' });
});
app.use('/api/auth', authRoutes_1.default);
app.use('/api/products', productRoutes_1.default);
app.use('/api/carousel', carouselRoutes_1.default);
app.use('/api/playlist', playlistRoutes_1.default);
app.use('/api/orders', orderRoutes_1.default);
app.use('/api/config', configRoutes_1.default);
if (require.main === module) {
    (0, database_1.connectDatabase)()
        .then(() => {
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
    })
        .catch((error) => {
        console.error('Failed to start server due to database connection error');
        process.exit(1);
    });
}
exports.default = app;
