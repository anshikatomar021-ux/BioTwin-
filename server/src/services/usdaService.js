export const USDA_SEARCH_URL = 'https://api.nal.usda.gov/fdc/v1/foods/search';

export const NUTRITION_LOOKUP_LIMITATIONS = Object.freeze([
  'USDA FoodData Central primarily catalogs US commercial and laboratory reference foods; homemade Indian recipes (e.g., dal tadka, sabzi, regional dishes) may have limited matches or vary by oil, ghee, spices, and portion size.',
  'Reported values in search results are typically standardized per 100 g/mL (or brand label serving when provided) and are not personalized calorie targets.',
  'Nutrients absent from a specific USDA entry are returned as unavailable (null) and never fabricated.',
]);

const NUTRIENT_SPECS = [
  {
    key: 'calories',
    label: 'Calories',
    unit: 'kcal',
    match: (n) =>
      n.nutrientId === 1008 ||
      (String(n.nutrientNumber) === '208' && String(n.unitName || '').toUpperCase() === 'KCAL'),
  },
  {
    key: 'protein',
    label: 'Protein',
    unit: 'g',
    match: (n) => n.nutrientId === 1003 || String(n.nutrientNumber) === '203',
  },
  {
    key: 'fat',
    label: 'Total Fat',
    unit: 'g',
    match: (n) => n.nutrientId === 1004 || String(n.nutrientNumber) === '204',
  },
  {
    key: 'carbs',
    label: 'Carbohydrates',
    unit: 'g',
    match: (n) => n.nutrientId === 1005 || String(n.nutrientNumber) === '205',
  },
  {
    key: 'fiber',
    label: 'Dietary Fiber',
    unit: 'g',
    match: (n) => n.nutrientId === 1079 || String(n.nutrientNumber) === '291',
  },
  {
    key: 'sugars',
    label: 'Total Sugars',
    unit: 'g',
    match: (n) => n.nutrientId === 2000 || String(n.nutrientNumber) === '269',
  },
  {
    key: 'sodium',
    label: 'Sodium',
    unit: 'mg',
    match: (n) => n.nutrientId === 1093 || String(n.nutrientNumber) === '307',
  },
  {
    key: 'calcium',
    label: 'Calcium',
    unit: 'mg',
    match: (n) => n.nutrientId === 1087 || String(n.nutrientNumber) === '301',
  },
  {
    key: 'iron',
    label: 'Iron',
    unit: 'mg',
    match: (n) => n.nutrientId === 1089 || String(n.nutrientNumber) === '303',
  },
];

export class UsdaServiceError extends Error {
  constructor(message, { statusCode = 502, code = 'USDA_UPSTREAM_ERROR', details = null } = {}) {
    super(message);
    this.name = 'UsdaServiceError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/**
 * Validates and sanitizes the user's food search query.
 */
export function validateFoodQuery(rawQuery) {
  if (typeof rawQuery !== 'string') {
    return { valid: false, message: 'Query parameter "query" is required.' };
  }

  const trimmed = rawQuery.trim().replace(/\s+/g, ' ');
  if (!trimmed) {
    return { valid: false, message: 'Please enter a food name to search.' };
  }
  if (trimmed.length < 2) {
    return { valid: false, message: 'Search query must be at least 2 characters long.' };
  }
  if (trimmed.length > 100) {
    return { valid: false, message: 'Search query must be 100 characters or fewer.' };
  }
  if (/[^\p{L}\p{N}\s.,'’&/()-]/u.test(trimmed)) {
    return {
      valid: false,
      message: 'Search query contains unsupported special characters.',
    };
  }

  return { valid: true, query: trimmed };
}

function extractNutrient(foodNutrients, spec) {
  if (!Array.isArray(foodNutrients)) return null;
  const found = foodNutrients.find((entry) => entry && spec.match(entry));
  if (!found || typeof found.value !== 'number' || !Number.isFinite(found.value)) {
    return null;
  }
  return {
    value: Number(found.value.toFixed(2)),
    unit: found.unitName ? String(found.unitName).toLowerCase() : spec.unit,
  };
}

/**
 * Normalizes a raw USDA FoodData Central food item into a safe, minimal client payload.
 */
export function normalizeUsdaFoodItem(rawFood) {
  const foodNutrients = Array.isArray(rawFood?.foodNutrients) ? rawFood.foodNutrients : [];
  const nutrients = {};

  for (const spec of NUTRIENT_SPECS) {
    nutrients[spec.key] = extractNutrient(foodNutrients, spec);
  }

  const hasServingSize =
    typeof rawFood?.servingSize === 'number' &&
    Number.isFinite(rawFood.servingSize) &&
    rawFood.servingSize > 0;

  return {
    fdcId: rawFood?.fdcId ?? null,
    description: typeof rawFood?.description === 'string' ? rawFood.description.trim() : 'Unnamed food entry',
    dataType: typeof rawFood?.dataType === 'string' ? rawFood.dataType : 'Unknown',
    brandOwner:
      typeof rawFood?.brandOwner === 'string' && rawFood.brandOwner.trim()
        ? rawFood.brandOwner.trim()
        : null,
    brandName:
      typeof rawFood?.brandName === 'string' && rawFood.brandName.trim()
        ? rawFood.brandName.trim()
        : null,
    serving: {
      size: hasServingSize ? Number(rawFood.servingSize.toFixed(1)) : 100,
      unit:
        hasServingSize && typeof rawFood?.servingSizeUnit === 'string' && rawFood.servingSizeUnit.trim()
          ? rawFood.servingSizeUnit.trim()
          : 'g',
      householdText:
        typeof rawFood?.householdServingFullText === 'string' && rawFood.householdServingFullText.trim()
          ? rawFood.householdServingFullText.trim()
          : null,
      basisNote: hasServingSize
        ? 'USDA FoodData Central search nutrients are typically standardized per 100 g/mL; manufacturer serving size is shown for label reference.'
        : 'Standardized per 100 g reference basis (USDA FoodData Central).',
    },
    nutrients,
  };
}

/**
 * Creates a USDA FoodData Central lookup service with injectable fetch & config for clean unit tests.
 */
export function createUsdaService({
  getApiKey,
  fetchImpl = globalThis.fetch,
  baseUrl = 'https://api.nal.usda.gov/fdc/v1',
  timeoutMs = 10000,
} = {}) {
  return {
    isConfigured() {
      return Boolean(getApiKey?.());
    },

    async searchFoods(rawQuery, { pageSize = 8 } = {}) {
      const apiKey = getApiKey?.();
      if (!apiKey) {
        throw new UsdaServiceError(
          'USDA FoodData Central API key is not configured on the server. Add USDA_API_KEY in server/.env to enable live food search.',
          { statusCode: 503, code: 'USDA_API_KEY_MISSING' }
        );
      }

      const validation = validateFoodQuery(rawQuery);
      if (!validation.valid) {
        throw new UsdaServiceError(validation.message, {
          statusCode: 400,
          code: 'INVALID_QUERY',
        });
      }

      const safePageSize = Math.min(20, Math.max(1, Number.parseInt(pageSize, 10) || 8));
      const url = new URL(`${baseUrl}/foods/search`);
      url.searchParams.set('query', validation.query);
      url.searchParams.set('pageSize', String(safePageSize));

      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

      let response;
      try {
        response = await fetchImpl(url.toString(), {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'X-Api-Key': apiKey,
          },
          signal: controller.signal,
        });
      } catch (err) {
        if (err?.name === 'AbortError') {
          throw new UsdaServiceError(
            'USDA FoodData Central request timed out. Please try again in a moment.',
            { statusCode: 504, code: 'USDA_TIMEOUT' }
          );
        }
        throw new UsdaServiceError(
          'Unable to reach USDA FoodData Central right now. Check server network connectivity.',
          { statusCode: 502, code: 'USDA_NETWORK_ERROR' }
        );
      } finally {
        clearTimeout(timeoutHandle);
      }

      if (response.status === 429) {
        throw new UsdaServiceError(
          'USDA FoodData Central rate limit reached (free tier allows up to 1,000 requests/hour). Please wait before searching again.',
          { statusCode: 429, code: 'USDA_RATE_LIMIT' }
        );
      }

      if (response.status === 401 || response.status === 403) {
        throw new UsdaServiceError(
          'USDA FoodData Central rejected the configured server API key. Verify USDA_API_KEY in server/.env.',
          { statusCode: 502, code: 'USDA_AUTH_FAILED' }
        );
      }

      if (!response.ok) {
        throw new UsdaServiceError(
          `USDA FoodData Central returned an upstream error (HTTP ${response.status}).`,
          { statusCode: 502, code: 'USDA_UPSTREAM_ERROR' }
        );
      }

      let payload;
      try {
        payload = await response.json();
      } catch {
        throw new UsdaServiceError(
          'USDA FoodData Central returned a malformed non-JSON response.',
          { statusCode: 502, code: 'USDA_INVALID_RESPONSE' }
        );
      }

      if (!payload || typeof payload !== 'object' || !Array.isArray(payload.foods)) {
        throw new UsdaServiceError(
          'USDA FoodData Central response was missing the expected foods list.',
          { statusCode: 502, code: 'USDA_UNEXPECTED_SHAPE' }
        );
      }

      return {
        query: validation.query,
        totalHits: typeof payload.totalHits === 'number' ? payload.totalHits : payload.foods.length,
        results: payload.foods.map(normalizeUsdaFoodItem),
        source: 'USDA FoodData Central (fdc/v1/foods/search)',
        limitations: [...NUTRIENT_LIMITATIONS_SAFE_COPY()],
      };
    },
  };
}

function NUTRIENT_LIMITATIONS_SAFE_COPY() {
  return NUTRITION_LOOKUP_LIMITATIONS;
}
