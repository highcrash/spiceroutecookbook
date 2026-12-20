import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..', '..');

const env = process.env;
export const config = {
  port: Number(env.PORT || 8080),
  host: env.HOST || '0.0.0.0',
  // DATABASE_URL set -> real Postgres; unset -> embedded PGlite in data/pglite (dev)
  databaseUrl: env.DATABASE_URL || '',
  pgliteDir: env.PGLITE_DIR || path.join(ROOT, 'data', 'pglite'),
  dataDir: env.DATA_DIR || path.join(ROOT, 'data'),
  uploadDir: env.UPLOAD_DIR || path.join(ROOT, 'data', 'uploads'),
  seedDir: env.SEED_DIR || path.join(ROOT, 'data', 'seed'),
  webDist: env.WEB_DIST || path.join(ROOT, 'web', 'dist'),
  secretsKey: env.SECRETS_KEY || 'dev-only-secrets-key-change-me',
  secureCookies: env.SECURE_COOKIES === '1',
  sessionDays: 30,
  timezone: 'Asia/Dhaka',
  isDev: env.NODE_ENV !== 'production',
};
