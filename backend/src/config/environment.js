import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(backendRoot, '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

const jwtSecret = process.env.JWT_SECRET || (isProduction ? '' : 'dev_jwt_secret_change_me');

if (!jwtSecret) {
  throw new Error('Missing required environment variable: JWT_SECRET');
}

function resolveFromBackendRoot(p) {
  if (!p) return p;
  return path.isAbsolute(p) ? p : path.join(backendRoot, p);
}

export const config = {
  app: {
    name: process.env.APP_NAME || 'Printing Press Accounting',
    env: nodeEnv,
    port: parseInt(process.env.PORT, 10) || 5000
  },
  database: {
    type: process.env.DB_TYPE || 'sqlite',
    path: resolveFromBackendRoot(process.env.DB_PATH || './data/accounting.db'),
    backupPath: resolveFromBackendRoot(process.env.DB_BACKUP_PATH || './data/backups')
  },
  jwt: {
    secret: jwtSecret,
    expiresIn: process.env.JWT_EXPIRY || '15m',
    refreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRY || '7d'
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    dir: resolveFromBackendRoot(process.env.LOG_DIR || './logs')
  },
  cors: {
    origin: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:3000,http://localhost:5000').split(',')
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000,
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 2000
  },
  email: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASSWORD,
    from: process.env.SMTP_FROM || 'noreply@printingpress.com'
  },
  company: {
    name: process.env.COMPANY_NAME || 'Printing Press Solutions',
    email: process.env.COMPANY_EMAIL,
    phone: process.env.COMPANY_PHONE,
    currencyCode: process.env.CURRENCY_CODE || 'USD',
    timezone: process.env.TIMEZONE || 'UTC'
  }
};

export default config;
