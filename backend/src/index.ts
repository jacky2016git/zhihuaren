import express, { Express, Request, Response, NextFunction } from 'express';
import * as dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Pool } from 'pg';

import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import plantRoutes from './routes/plant.routes';
import sensorRoutes from './routes/sensor.routes';
import deviceRoutes from './routes/device.routes';
import sensorDataRoutes from './routes/sensorData.routes';
import irrigationRoutes from './routes/irrigation.routes';
import fertilizationRoutes from './routes/fertilization.routes';
import alertRoutes from './routes/alert.routes';

import { errorHandler } from './middleware/errorHandler';
import { mqttService } from './config/mqtt';
import { pool } from './config/database';
import { logger } from './utils/logger';

dotenv.config();

const app: Express = express();
const PORT = parseInt(process.env.PORT || '3000');

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { code: 429, message: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/v1/auth', authRoutes);
app.use('/v1/users', userRoutes);
app.use('/v1/plants', plantRoutes);
app.use('/v1/sensors', sensorRoutes);
app.use('/v1/devices', deviceRoutes);
app.use('/v1/sensor-data', sensorDataRoutes);
app.use('/v1/irrigation', irrigationRoutes);
app.use('/v1/fertilization', fertilizationRoutes);
app.use('/v1/alerts', alertRoutes);

app.use(errorHandler);

app.use((req: Request, res: Response) => {
  res.status(404).json({ code: 404, message: 'Endpoint not found' });
});

async function startServer() {
  try {
    const client = await pool.connect();
    await client.query('SELECT NOW()');
    client.release();
    console.log('Database connected successfully');

    await mqttService.connect();
    console.log('MQTT service started');

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  mqttService.disconnect();
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  mqttService.disconnect();
  await pool.end();
  process.exit(0);
});

startServer();

export { app, pool };
