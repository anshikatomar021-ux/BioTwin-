import { UsdaServiceError, validateFoodQuery } from '../services/usdaService.js';

export function createNutritionController(usdaService) {
  return {
    async searchFoods(req, res) {
      const rawQuery = req.query.query;
      const validation = validateFoodQuery(rawQuery);

      if (!validation.valid) {
        return res.status(400).json({
          ok: false,
          code: 'INVALID_QUERY',
          error: validation.message,
        });
      }

      try {
        const data = await usdaService.searchFoods(validation.query, {
          pageSize: req.query.pageSize,
        });

        return res.status(200).json({
          ok: true,
          ...data,
        });
      } catch (err) {
        if (err instanceof UsdaServiceError) {
          return res.status(err.statusCode).json({
            ok: false,
            code: err.code,
            error: err.message,
          });
        }

        return res.status(500).json({
          ok: false,
          code: 'INTERNAL_SERVER_ERROR',
          error: 'Unexpected server error while searching USDA nutrition data.',
        });
      }
    },
  };
}
