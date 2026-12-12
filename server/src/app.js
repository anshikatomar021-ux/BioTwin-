import express from 'express';
import cors from 'cors';
import { getServerConfig } from './config.js';
import { createUsdaService } from './services/usdaService.js';
import { createHealthRouter } from './routes/healthRoutes.js';
import { createNutritionRouter } from './routes/nutritionRoutes.js';

export function createApp({
  config = getServerConfig(),
  usdaService = createUsdaService({
    getApiKey: () => config.usdaApiKey,
    baseUrl: config.usdaBaseUrl,
  }),
} = {}) {
  const app = express();

  app.use(
    cors({
      origin: config.corsOrigin ? config.corsOrigin.split(',').map((o) => o.trim()) : true,
    })
  );
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/health', createHealthRouter(usdaService));
  app.use('/api/nutrition', createNutritionRouter(usdaService));

  app.use((_req, res) => {
    res.status(404).json({
      ok: false,
      code: 'NOT_FOUND',
      error: 'Requested API endpoint does not exist.',
    });
  });

  // Fallback JSON error handler (e.g., malformed JSON request body)
  app.use((err, _req, res, _next) => {
    const status = err?.status || 500;
    res.status(status).json({
      ok: false,
      code: status === 400 ? 'BAD_REQUEST' : 'INTERNAL_SERVER_ERROR',
      error: status === 400 ? 'Invalid request payload.' : 'Unexpected server error.',
    });
  });

  return app;
}
