import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import fileUpload from 'express-fileupload';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { setupSwagger } from './utils/swagger.js';
import authRoutes from './routes/auth.routes.js';
import domainRoutes from './routes/domain.routes.js';
import venueRoutes from './routes/venue.routes.js';
import evaluationRoutes from './routes/evaluation.routes.js';
import commentRoutes from './routes/comment.routes.js';
import adminRoutes from './routes/admin.routes.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(fileUpload());
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.use('/images', express.static(path.resolve(process.cwd(), 'public', 'images')));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'foodcheck-v2', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/domains', domainRoutes);
  app.use('/api/venues', venueRoutes);
  app.use('/api/evaluations', evaluationRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api/admin', adminRoutes);

  setupSwagger(app);
  app.use(errorHandler);

  return app;
}
