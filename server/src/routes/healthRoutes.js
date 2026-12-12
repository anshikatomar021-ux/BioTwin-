import { Router } from 'express';

export function createHealthRouter(usdaService) {
  const router = Router();

  router.get('/', (_req, res) => {
    res.status(200).json({
      ok: true,
      service: 'biotwin-backend',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      integrations: {
        usdaFoodDataCentral: {
          configured: Boolean(usdaService?.isConfigured?.()),
          tier: 'free',
          rateLimit: '1,000 requests/hour per Data.gov key',
        },
        aiCoach: {
          configured: false,
          mode: 'extensible_placeholder',
          note: 'Intentionally omitted under strict free-only policy; architecture ready for future backend integration.',
        },
        medlinePlusConnect: {
          configured: false,
          mode: 'documented_future_enhancement',
        },
      },
    });
  });

  return router;
}
