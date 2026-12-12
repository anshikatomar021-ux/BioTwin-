import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { createUsdaService, normalizeUsdaFoodItem } from '../src/services/usdaService.js';

let activeServer = null;

async function startTestServer({ apiKey = 'test-usda-key', fetchImpl } = {}) {
  const usdaService = createUsdaService({
    getApiKey: () => apiKey,
    fetchImpl,
  });
  const app = createApp({
    config: {
      port: 0,
      corsOrigin: 'http://localhost:5173',
      usdaApiKey: apiKey,
      usdaBaseUrl: 'https://api.nal.usda.gov/fdc/v1',
    },
    usdaService,
  });

  activeServer = http.createServer(app);
  await new Promise((resolve) => activeServer.listen(0, '127.0.0.1', resolve));
  const address = activeServer.address();
  return `http://127.0.0.1:${address.port}`;
}

afterEach(async () => {
  if (activeServer) {
    await new Promise((resolve) => activeServer.close(resolve));
    activeServer = null;
  }
});

describe('GET /api/health', () => {
  it('returns healthy status and integration readiness without exposing secrets', async () => {
    const baseUrl = await startTestServer({ apiKey: 'secret-key-should-never-appear' });
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.service, 'biotwin-backend');
    assert.equal(body.status, 'healthy');
    assert.equal(body.integrations.usdaFoodDataCentral.configured, true);
    assert.equal(body.integrations.aiCoach.configured, false);
    assert.equal(JSON.stringify(body).includes('secret-key-should-never-appear'), false);
  });

  it('reports usdaFoodDataCentral.configured = false when API key is missing', async () => {
    const baseUrl = await startTestServer({ apiKey: '' });
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.integrations.usdaFoodDataCentral.configured, false);
  });
});

describe('GET /api/nutrition/search', () => {
  it('validates missing, too-short, and invalid queries with 400', async () => {
    const baseUrl = await startTestServer({
      fetchImpl: async () => {
        throw new Error('fetch should not be called for invalid queries');
      },
    });

    for (const url of [
      `${baseUrl}/api/nutrition/search`,
      `${baseUrl}/api/nutrition/search?query=`,
      `${baseUrl}/api/nutrition/search?query=a`,
      `${baseUrl}/api/nutrition/search?query=%3Cscript%3E`,
    ]) {
      const res = await fetch(url);
      const body = await res.json();
      assert.equal(res.status, 400);
      assert.equal(body.ok, false);
      assert.equal(body.code, 'INVALID_QUERY');
    }
  });

  it('returns 503 USDA_API_KEY_MISSING when USDA_API_KEY is absent', async () => {
    const baseUrl = await startTestServer({ apiKey: '' });
    const res = await fetch(`${baseUrl}/api/nutrition/search?query=paneer`);
    const body = await res.json();

    assert.equal(res.status, 503);
    assert.equal(body.ok, false);
    assert.equal(body.code, 'USDA_API_KEY_MISSING');
  });

  it('returns normalized USDA results using mocked USDA response without leaking missing nutrients', async () => {
    let capturedUrl = '';
    let capturedHeaders = null;

    const mockFetch = async (url, options) => {
      capturedUrl = url;
      capturedHeaders = options.headers;
      return new Response(
        JSON.stringify({
          totalHits: 1,
          foods: [
            {
              fdcId: 2341122,
              description: 'Paneer cheese',
              dataType: 'Survey (FNDDS)',
              foodNutrients: [
                { nutrientId: 1008, nutrientName: 'Energy', nutrientNumber: '208', unitName: 'KCAL', value: 265 },
                { nutrientId: 1062, nutrientName: 'Energy', nutrientNumber: '268', unitName: 'kJ', value: 1109 },
                { nutrientId: 1003, nutrientName: 'Protein', nutrientNumber: '203', unitName: 'G', value: 18.3 },
                { nutrientId: 1004, nutrientName: 'Total lipid (fat)', nutrientNumber: '204', unitName: 'G', value: 20.8 },
                { nutrientId: 1005, nutrientName: 'Carbohydrate, by difference', nutrientNumber: '205', unitName: 'G', value: 1.2 },
                { nutrientId: 1087, nutrientName: 'Calcium, Ca', nutrientNumber: '301', unitName: 'MG', value: 208 },
                // Fiber and sugars intentionally omitted to verify null (never fabricated 0)
              ],
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const baseUrl = await startTestServer({ apiKey: 'demo-test-key', fetchImpl: mockFetch });
    const res = await fetch(`${baseUrl}/api/nutrition/search?query=paneer`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.query, 'paneer');
    assert.equal(body.totalHits, 1);
    assert.match(capturedUrl, /foods\/search\?query=paneer/);
    assert.equal(capturedHeaders['X-Api-Key'], 'demo-test-key');

    assert.equal(body.results.length, 1);
    const item = body.results[0];
    assert.equal(item.fdcId, 2341122);
    assert.equal(item.description, 'Paneer cheese');
    assert.deepEqual(item.nutrients.calories, { value: 265, unit: 'kcal' });
    assert.deepEqual(item.nutrients.protein, { value: 18.3, unit: 'g' });
    assert.deepEqual(item.nutrients.fat, { value: 20.8, unit: 'g' });
    assert.deepEqual(item.nutrients.carbs, { value: 1.2, unit: 'g' });
    assert.deepEqual(item.nutrients.calcium, { value: 208, unit: 'mg' });
    assert.equal(item.nutrients.fiber, null);
    assert.equal(item.nutrients.sugars, null);
    assert.ok(Array.isArray(body.limitations) && body.limitations.length > 0);
  });

  it('handles empty USDA search results cleanly', async () => {
    const mockFetch = async () =>
      new Response(JSON.stringify({ totalHits: 0, foods: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });

    const baseUrl = await startTestServer({ fetchImpl: mockFetch });
    const res = await fetch(`${baseUrl}/api/nutrition/search?query=xyznonexistentfood`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.totalHits, 0);
    assert.deepEqual(body.results, []);
  });

  it('maps USDA 429 rate limit, 403 auth failure, 500 upstream error, and network failures', async () => {
    // 429 rate limit
    let baseUrl = await startTestServer({
      fetchImpl: async () => new Response('Rate limit exceeded', { status: 429 }),
    });
    let res = await fetch(`${baseUrl}/api/nutrition/search?query=apple`);
    let body = await res.json();
    assert.equal(res.status, 429);
    assert.equal(body.code, 'USDA_RATE_LIMIT');
    await new Promise((r) => activeServer.close(r));
    activeServer = null;

    // 403 auth failure
    baseUrl = await startTestServer({
      fetchImpl: async () => new Response('Forbidden', { status: 403 }),
    });
    res = await fetch(`${baseUrl}/api/nutrition/search?query=apple`);
    body = await res.json();
    assert.equal(res.status, 502);
    assert.equal(body.code, 'USDA_AUTH_FAILED');
    await new Promise((r) => activeServer.close(r));
    activeServer = null;

    // 500 upstream error
    baseUrl = await startTestServer({
      fetchImpl: async () => new Response('Server error', { status: 500 }),
    });
    res = await fetch(`${baseUrl}/api/nutrition/search?query=apple`);
    body = await res.json();
    assert.equal(res.status, 502);
    assert.equal(body.code, 'USDA_UPSTREAM_ERROR');
    await new Promise((r) => activeServer.close(r));
    activeServer = null;

    // Unexpected shape
    baseUrl = await startTestServer({
      fetchImpl: async () =>
        new Response(JSON.stringify({ unexpected: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    });
    res = await fetch(`${baseUrl}/api/nutrition/search?query=apple`);
    body = await res.json();
    assert.equal(res.status, 502);
    assert.equal(body.code, 'USDA_UNEXPECTED_SHAPE');
    await new Promise((r) => activeServer.close(r));
    activeServer = null;

    // Network failure
    baseUrl = await startTestServer({
      fetchImpl: async () => {
        throw new Error('ECONNREFUSED');
      },
    });
    res = await fetch(`${baseUrl}/api/nutrition/search?query=apple`);
    body = await res.json();
    assert.equal(res.status, 502);
    assert.equal(body.code, 'USDA_NETWORK_ERROR');
  });

  it('normalizes legacy nutrientNumber entries and branded serving metadata', () => {
    const normalized = normalizeUsdaFoodItem({
      fdcId: 999,
      description: 'Rolled Oats',
      dataType: 'Branded',
      brandOwner: 'Quaker',
      servingSize: 40,
      servingSizeUnit: 'g',
      householdServingFullText: '1/2 cup',
      foodNutrients: [
        { nutrientNumber: '208', unitName: 'kcal', value: 375 },
        { nutrientNumber: '203', unitName: 'G', value: 12.5 },
      ],
    });

    assert.equal(normalized.brandOwner, 'Quaker');
    assert.equal(normalized.serving.size, 40);
    assert.equal(normalized.serving.householdText, '1/2 cup');
    assert.deepEqual(normalized.nutrients.calories, { value: 375, unit: 'kcal' });
    assert.deepEqual(normalized.nutrients.protein, { value: 12.5, unit: 'g' });
    assert.equal(normalized.nutrients.sodium, null);
  });
});
