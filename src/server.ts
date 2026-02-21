import express, { Application } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { connectDatabase } from './config/database';
import authRoutes from './routes/authRoutes';
import productRoutes from './routes/productRoutes';
import carouselRoutes from './routes/carouselRoutes';
import playlistRoutes from './routes/playlistRoutes';
import orderRoutes from './routes/orderRoutes';
import configRoutes from './routes/configRoutes';

dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/carousel', carouselRoutes);
app.use('/api/playlist', playlistRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/config', configRoutes);

if (require.main === module) {
  connectDatabase()
    .then(() => {
      const server = app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
      });

      server.on('error', (error: NodeJS.ErrnoException) => {
        if (error.code === 'EADDRINUSE') {
          console.error(`Error: Port ${PORT} is already in use`);
          process.exit(1);
        } else {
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

export default app;
