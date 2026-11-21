import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().startsWith('mysql://'),
  CORS_ORIGINS: z.string().min(1).default('http://localhost:3000'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  SESSION_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  WEB_CONCURRENCY: z.coerce.number().int().min(1).max(32).default(1),
  DB_POOL_SIZE: z.coerce.number().int().min(1).max(100).default(10),
  DB_SSL: z.enum(['true', 'false']).default('false').transform(v => v === 'true'),
  DB_SSL_CA: z.string().optional(),
  CATALOG_ASSET_BASE_URL: z.url().default('http://localhost/abimed.com/'),
  CATALOG_CURRENCY: z.enum(['USD', 'INR', 'EUR', 'GBP']).default('USD'),
  CATALOG_SOURCE: z.enum(['legacy', 'modern']).default('modern'),
  LEGACY_SITE_SALT: z.string().optional(),
});

export function parseEnv(input: Record<string, unknown>) {
  const value = schema.parse(input);
  const database = new URL(value.DATABASE_URL);
  if (!database.hostname || database.pathname.length < 2) throw new Error('DATABASE_URL must include a host and database name');
  const origins = value.CORS_ORIGINS.split(',').map(origin => origin.trim());
  for (const origin of origins) {
    const url = new URL(origin);
    if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origin) throw new Error('CORS_ORIGINS must contain exact HTTP origins');
    if (value.NODE_ENV === 'production' && url.protocol !== 'https:') throw new Error('Production CORS origins require HTTPS');
  }
  if (value.NODE_ENV === 'production' && /DB_USER|DB_PASSWORD|DB_HOST/.test(value.DATABASE_URL)) throw new Error('Configure production database credentials');
  return { ...value, origins };
}

export const env = parseEnv(process.env);
