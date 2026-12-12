import { useEffect, useState } from 'react';
import { fetchBackendHealth, searchUsdaFoods } from '../utils/apiClient';
import { IconArrowLeft, IconLeaf, IconSearch } from './Icons';

const SAMPLE_FOODS = ['paneer', 'rolled oats', 'spinach', 'almonds', 'greek yogurt'];

const NUTRIENT_ROWS = [
  { key: 'calories', label: 'Calories' },
  { key: 'protein', label: 'Protein' },
  { key: 'carbs', label: 'Carbs' },
  { key: 'fat', label: 'Total Fat' },
  { key: 'fiber', label: 'Dietary Fiber' },
  { key: 'sugars', label: 'Total Sugars' },
  { key: 'sodium', label: 'Sodium' },
  { key: 'calcium', label: 'Calcium' },
  { key: 'iron', label: 'Iron' },
];

/**
 * Nutrition Intelligence + Real USDA FoodData Central Lookup connected through Express.
 */
export default function NutritionSearchView({ profile, nutritionEval, onReturnDashboard }) {
  const [query, setQuery] = useState('');
  const [backendStatus, setBackendStatus] = useState({
    loading: true,
    reachable: false,
    usdaConfigured: false,
    error: null,
  });

  const [searchState, setSearchState] = useState({
    loading: false,
    hasSearched: false,
    lastQuery: '',
    totalHits: 0,
    results: [],
    limitations: [],
    error: null,
    errorCode: null,
  });

  useEffect(() => {
    let active = true;
    async function checkBackend() {
      try {
        const health = await fetchBackendHealth();
        if (!active) return;
        setBackendStatus({
          loading: false,
          reachable: true,
          usdaConfigured: Boolean(health?.integrations?.usdaFoodDataCentral?.configured),
          error: null,
        });
      } catch (err) {
        if (!active) return;
        setBackendStatus({
          loading: false,
          reachable: false,
          usdaConfigured: false,
          error: err.message || 'Backend server is not reachable.',
        });
      }
    }
    checkBackend();
    return () => {
      active = false;
    };
  }, []);

  const executeSearch = async (rawTerm) => {
    const trimmed = String(rawTerm ?? query).trim();
    if (trimmed.length < 2) {
      setSearchState((prev) => ({
        ...prev,
        error: 'Please enter at least 2 characters to search USDA FoodData Central.',
        errorCode: 'INVALID_QUERY',
      }));
      return;
    }

    setSearchState((prev) => ({
      ...prev,
      loading: true,
      error: null,
      errorCode: null,
    }));

    try {
      const data = await searchUsdaFoods(trimmed, { pageSize: 8 });
      setSearchState({
        loading: false,
        hasSearched: true,
        lastQuery: data.query,
        totalHits: data.totalHits,
        results: data.results || [],
        limitations: data.limitations || [],
        error: null,
        errorCode: null,
      });
    } catch (err) {
      const isNetworkFailure =
        err instanceof TypeError || /failed to fetch|networkerror/i.test(err?.message || '');
      setSearchState((prev) => ({
        ...prev,
        loading: false,
        hasSearched: true,
        lastQuery: trimmed,
        results: [],
        error: isNetworkFailure
          ? 'Could not reach the BioTwin Express server. Start the backend with `npm run server` and try again.'
          : err.message || 'Unable to complete USDA food search.',
        errorCode: isNetworkFailure ? 'BACKEND_UNREACHABLE' : err.code || 'REQUEST_FAILED',
      }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    executeSearch(query);
  };

  const handleChipClick = (term) => {
    setQuery(term);
    executeSearch(term);
  };

  const showConfigNotice =
    (!backendStatus.loading && backendStatus.reachable && !backendStatus.usdaConfigured) ||
    searchState.errorCode === 'USDA_API_KEY_MISSING';

  return (
    <div className="space-y-5">
      {/* Qualitative Profile Nutrition Context */}
      <section className="bio-surface rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-forest/12 pb-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-forest text-lime">
              <IconLeaf className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-moss">
                Nutrition Intelligence · USDA FoodData Central Proxy
              </div>
              <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-obsidian">
                Food &amp; Nutrient{' '}
                <span className="font-serif text-[1.06em] font-normal italic text-forest">
                  Lookup
                </span>
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {backendStatus.loading ? (
              <span className="rounded-full border border-forest/15 bg-sage/50 px-3 py-1 font-mono text-[11px] text-moss">
                CHECKING BACKEND...
              </span>
            ) : !backendStatus.reachable ? (
              <span className="rounded-full border border-amber-earth/35 bg-amber-earth/12 px-3 py-1 font-mono text-[11px] text-amber-earth">
                BACKEND OFFLINE (PORT 5000)
              </span>
            ) : backendStatus.usdaConfigured ? (
              <span className="rounded-full border border-forest/20 bg-lime/55 px-3 py-1 font-mono text-[11px] font-medium text-forest">
                EXPRESS + USDA READY
              </span>
            ) : (
              <span className="rounded-full border border-amber-earth/35 bg-amber-earth/12 px-3 py-1 font-mono text-[11px] text-amber-earth">
                USDA API KEY REQUIRED
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-forest/12 bg-ivory p-4 lg:col-span-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-moss">
              Your Qualitative Baseline
            </div>
            <div className="mt-2 flex items-center gap-4 text-sm">
              <div>
                <span className="font-mono text-[11px] text-moss">Diet: </span>
                <span className="font-semibold capitalize text-obsidian">
                  {profile?.nutrition?.diet || 'Unspecified'}
                </span>
              </div>
              <div>
                <span className="font-mono text-[11px] text-moss">Sugar: </span>
                <span className="font-semibold capitalize text-obsidian">
                  {profile?.nutrition?.sugar || 'Unspecified'}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-forest/12 bg-ivory p-4 lg:col-span-8">
            <div className="font-mono text-[10px] uppercase tracking-wider text-forest">
              Scope &amp; Honest Lookup Boundary
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-moss">
              {nutritionEval?.result?.summary} This module provides verified food-composition lookup
              from USDA FoodData Central—not a daily calorie tracker or deficiency diagnosis.
            </p>
          </div>
        </div>
      </section>

      {/* Configuration-Needed Banner (if USDA_API_KEY is not set in server/.env) */}
      {showConfigNotice && (
        <section className="rounded-3xl border border-amber-earth/35 bg-amber-earth/10 p-6">
          <div className="font-mono text-[11px] font-medium uppercase tracking-wider text-amber-earth">
            USDA API Key Configuration Needed
          </div>
          <h3 className="mt-1 text-lg font-semibold text-obsidian">
            Server-side `USDA_API_KEY` is not set yet
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-obsidian">
            For security, the USDA FoodData Central key stays exclusively on the Node.js + Express
            server (never in React or browser LocalStorage). To enable live search results:
          </p>
          <ol className="mt-3 list-decimal space-y-1 pl-5 font-mono text-[11px] text-obsidian">
            <li>
              Sign up for a free key at{' '}
              <a
                href="https://fdc.nal.usda.gov/api-key-signup/"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                https://fdc.nal.usda.gov/api-key-signup/
              </a>
            </li>
            <li>Copy `server/.env.example` to `server/.env`</li>
            <li>Set `USDA_API_KEY=your_actual_free_key` inside `server/.env`</li>
            <li>Start or restart the backend server (`npm run server`)</li>
          </ol>
        </section>
      )}

      {/* Search Form & Results */}
      <section className="bio-surface rounded-3xl p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search food name in USDA FoodData Central</span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search foods (e.g., paneer, oats, spinach, almonds, banana)..."
              className="bio-input pr-10"
              aria-label="Food name"
            />
          </label>
          <button
            type="submit"
            disabled={searchState.loading}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-forest px-6 py-2.5 text-sm font-medium text-ivory transition hover:bg-obsidian disabled:cursor-not-allowed disabled:opacity-60"
          >
            <IconSearch className="h-4 w-4 text-lime" />
            <span>{searchState.loading ? 'Searching...' : 'Search USDA'}</span>
          </button>
        </form>

        {/* Quick Sample Searches */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-moss">
            Try examples:
          </span>
          {SAMPLE_FOODS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => handleChipClick(term)}
              className="rounded-full border border-forest/15 bg-ivory px-3 py-1 font-mono text-[11px] text-forest transition hover:border-forest hover:bg-sage/45"
            >
              {term}
            </button>
          ))}
        </div>

        {/* Loading State */}
        {searchState.loading && (
          <div className="mt-6 rounded-2xl border border-forest/12 bg-ivory p-6 text-center">
            <div className="font-mono text-xs uppercase tracking-wider text-forest">
              Querying Express → USDA FoodData Central...
            </div>
            <p className="mt-1 text-xs text-moss">
              Fetching food composition records and normalizing available nutrients.
            </p>
          </div>
        )}

        {/* Error State */}
        {!searchState.loading && searchState.error && (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-amber-earth/35 bg-amber-earth/10 p-5"
          >
            <div className="font-mono text-[11px] font-medium uppercase tracking-wider text-amber-earth">
              Search Error ({searchState.errorCode || 'ERROR'})
            </div>
            <p className="mt-1 text-sm text-obsidian">{searchState.error}</p>
          </div>
        )}

        {/* Empty State */}
        {!searchState.loading &&
          !searchState.error &&
          searchState.hasSearched &&
          searchState.results.length === 0 && (
            <div className="mt-6 rounded-2xl border border-forest/12 bg-ivory p-6 text-center">
              <div className="text-base font-semibold text-obsidian">
                No USDA matches found for &ldquo;{searchState.lastQuery}&rdquo;
              </div>
              <p className="mt-1 text-xs text-moss">
                Try a simpler English ingredient name (for example, &ldquo;chickpeas&rdquo; instead
                of &ldquo;chana masala&rdquo;, or &ldquo;flatbread&rdquo;).
              </p>
            </div>
          )}

        {/* Results Grid */}
        {!searchState.loading && !searchState.error && searchState.results.length > 0 && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-forest/10 pb-2.5 font-mono text-xs text-moss">
              <span>
                Showing {searchState.results.length} of {searchState.totalHits.toLocaleString()} USDA
                matches for &ldquo;{searchState.lastQuery}&rdquo;
              </span>
              <span>Missing fields shown as &mdash; (never estimated)</span>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {searchState.results.map((food) => (
                <article
                  key={`${food.fdcId}-${food.description}`}
                  className="flex flex-col justify-between rounded-2xl border border-forest/14 bg-ivory p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="text-base font-semibold text-obsidian">{food.description}</h3>
                      <span className="rounded-full border border-forest/15 bg-sage/55 px-2.5 py-0.5 font-mono text-[10px] text-forest">
                        {food.dataType}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap gap-3 font-mono text-[11px] text-moss">
                      <span>FDC ID: {food.fdcId ?? '—'}</span>
                      {(food.brandName || food.brandOwner) && (
                        <span>Brand: {food.brandName || food.brandOwner}</span>
                      )}
                    </div>

                    <div className="mt-3 rounded-xl border border-forest/10 bg-white px-3 py-2 font-mono text-[11px] text-moss">
                      <span className="text-forest">BASIS: </span>
                      {food.serving?.basisNote}
                      {food.serving?.householdText &&
                        ` (Label serving: ${food.serving.householdText}, ${food.serving.size} ${food.serving.unit})`}
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {NUTRIENT_ROWS.map((row) => {
                        const nutrient = food.nutrients?.[row.key];
                        return (
                          <div
                            key={row.key}
                            className="rounded-xl border border-forest/10 bg-ivory-soft px-2.5 py-2"
                          >
                            <div className="font-mono text-[10px] text-moss">{row.label}</div>
                            <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-obsidian">
                              {nutrient ? `${nutrient.value} ${nutrient.unit}` : '—'}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {searchState.limitations?.length > 0 && (
              <div className="rounded-2xl border border-forest/12 bg-sage/35 p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-forest">
                  USDA Data &amp; Regional Food Coverage Limitations
                </div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-moss">
                  {searchState.limitations.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-forest/12 pt-4">
          <button
            type="button"
            onClick={onReturnDashboard}
            className="inline-flex items-center gap-2 rounded-full border border-forest/25 px-4 py-2 text-xs font-medium text-forest transition hover:bg-sage/40"
          >
            <IconArrowLeft className="h-3.5 w-3.5" />
            Return to Dashboard
          </button>
          <span className="font-mono text-[11px] text-moss">
            Source: Official USDA FoodData Central API (Free Tier)
          </span>
        </div>
      </section>
    </div>
  );
}
