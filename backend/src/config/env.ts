import dotenv from 'dotenv';

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5080),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'foodcheck-dev-secret-change-for-production-2026',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  neshanApiKey: process.env.NESHAN_API_KEY || '',
};
