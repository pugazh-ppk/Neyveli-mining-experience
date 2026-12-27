import 'dotenv/config';

const list = value => (value || '').split(',').map(s => s.trim()).filter(Boolean);

export const config = {
  port: Number(process.env.PORT) || 4000,
  env: process.env.NODE_ENV || 'development',
  corsOrigins: list(process.env.CORS_ORIGINS || 'http://localhost:5173'),
  // Optional: serve the built client from this server (single-host deployment).
  clientDist: process.env.CLIENT_DIST || ''
};
