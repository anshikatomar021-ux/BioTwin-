const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

/**
 * Checks backend health and integration configuration status.
 */
export async function fetchBackendHealth() {
  const response = await fetch(`${API_BASE_URL}/api/health`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) {
    throw new Error(payload?.error || `Backend health check failed (HTTP ${response.status}).`);
  }
  return payload;
}

/**
 * Searches USDA FoodData Central via the Express backend proxy.
 */
export async function searchUsdaFoods(query, { pageSize = 8 } = {}) {
  const params = new URLSearchParams({
    query: String(query || ''),
    pageSize: String(pageSize),
  });

  const response = await fetch(`${API_BASE_URL}/api/nutrition/search?${params.toString()}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const err = new Error(
      payload?.error || `Nutrition search request failed (HTTP ${response.status}).`
    );
    err.status = response.status;
    err.code = payload?.code || 'REQUEST_FAILED';
    throw err;
  }

  if (!payload || !payload.ok) {
    const err = new Error(payload?.error || 'Unexpected response from BioTwin backend.');
    err.status = response.status;
    err.code = payload?.code || 'UNEXPECTED_RESPONSE';
    throw err;
  }

  return payload;
}
