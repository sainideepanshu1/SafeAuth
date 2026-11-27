import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { checkAllowedOrigin } from './middleware/originMiddleware.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(checkAllowedOrigin);

async function ensureDatabase(_req, _res, next) {
  try {
    await connectDatabase();
    return next();
  } catch (error) {
    return next(error);
  }
}

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
  });
});

app.use('/api/auth', ensureDatabase, authRoutes);
app.use('/api/user', ensureDatabase, userRoutes);
app.use('/api/admin', ensureDatabase, adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
