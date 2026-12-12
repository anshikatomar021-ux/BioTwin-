import { Router } from 'express';
import { createNutritionController } from '../controllers/nutritionController.js';

export function createNutritionRouter(usdaService) {
  const router = Router();
  const controller = createNutritionController(usdaService);

  router.get('/search', controller.searchFoods);

  return router;
}
