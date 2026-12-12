import { describe, it, expect, afterEach, vi } from 'vitest';
import { fetchBackendHealth, searchUsdaFoods } from '../apiClient';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe('apiClient', () => {
  it('fetches backend health payload successfully', async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          ok: true,
          status: 'healthy',
          integrations: { usdaFoodDataCentral: { configured: false } },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const health = await fetchBackendHealth();
    expect(health.ok).toBe(true);
    expect(health.integrations.usdaFoodDataCentral.configured).toBe(false);
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/health', expect.any(Object));
  });

  it('calls /api/nutrition/search and returns parsed USDA results', async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          ok: true,
          query: 'paneer',
          totalHits: 1,
          results: [{ fdcId: 123, description: 'Paneer' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const res = await searchUsdaFoods('paneer', { pageSize: 5 });
    expect(res.ok).toBe(true);
    expect(res.results[0].description).toBe('Paneer');
    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/nutrition/search?query=paneer&pageSize=5',
      expect.any(Object)
    );
  });

  it('throws structured error with status and code on 503 USDA_API_KEY_MISSING', async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          ok: false,
          code: 'USDA_API_KEY_MISSING',
          error: 'USDA API key is not configured.',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await expect(searchUsdaFoods('paneer')).rejects.toMatchObject({
      message: 'USDA API key is not configured.',
      status: 503,
      code: 'USDA_API_KEY_MISSING',
    });
  });
});
