import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENV_PATH = path.resolve(__dirname, '../.env');

dotenv.config({ path: ENV_PATH });

const PLACEHOLDER_KEYS = new Set([
  'your_free_usda_fooddata_central_api_key_here',
  'your_usda_api_key_here',
  'replace_me',
]);

export function sanitizeApiKey(rawKey) {
  if (typeof rawKey !== 'string') return '';
  const trimmed = rawKey.trim();
  if (!trimmed || PLACEHOLDER_KEYS.has(trimmed.toLowerCase())) {
    return '';
  }
  return trimmed;
}

export function getServerConfig(env = process.env) {
  const portNum = Number.parseInt(env.PORT || '5000', 10);
  return {
    port: Number.isFinite(portNum) && portNum > 0 ? portNum : 5000,
    corsOrigin: env.CORS_ORIGIN || 'http://localhost:5173',
    usdaApiKey: sanitizeApiKey(env.USDA_API_KEY),
    usdaBaseUrl: 'https://api.nal.usda.gov/fdc/v1',
  };
}
