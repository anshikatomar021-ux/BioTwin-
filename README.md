# BioTwin AI — Personal Digital Twin & Deterministic Health Intelligence

BioTwin AI is a full-stack educational personal wellness prototype combining an editorial React + Three.js 3D frontend, a deterministic non-clinical health intelligence engine, and a Node.js + Express backend integrated with the **free official USDA FoodData Central API**.

> **Strict Free-Only & Non-Clinical Notice:** BioTwin AI uses **only free tools and the free USDA FoodData Central API** (no paid OpenAI/LLM APIs, no paid hosting, no paid databases). All profile evaluations and recommendations are **educational and illustrative only**—they never diagnose conditions, prescribe treatments, or replace professional medical advice.

---

## Implemented Features (Verified)

### 1. Frontend & 3D Digital Twin (React 19 + Vite + Tailwind CSS v4)
- **Editorial Botanical-Biotech UI**: Landing page with interactive Three.js 3D anatomical twin (`BioTwin3DScene`), scroll-linked Biology / Mathematics / Computer Science storytelling, 5-step Onboarding Wizard, and Command Center Dashboard.
- **Preserved Phase 1 Baseline Metrics** (`src/utils/calculations.js`): BMI, sleep score, hydration heuristic, activity index, stress resilience, 6-axis `Chart.js` radar chart, composite wellness index, and illustrative wellness-adjusted age.
- **LocalStorage Persistence & Non-Destructive Migration** (`src/utils/profileSchema.js`, `src/context/BioTwinContext.jsx`): Automatically migrates stored Phase 1 or partial profiles (`biotwin_state`) to Schema v2 without erasing user data or timeline history, and safely recovers from corrupt JSON.
- **Persisted Living Timeline** (`src/components/TimelineView.jsx`): Renders real timestamped LocalStorage events (no fabricated historical trends).

### 2. Deterministic Health Intelligence Engine (`src/engine/`)
Pure, React-independent JavaScript modules evaluated in real time from the user's normalized profile:
- **Profile Completeness**: Tracks entered vs. missing core fields (`13` fields) and structural measurement gaps without inventing hidden defaults.
- **BMI (`evaluateBMI`)**: Applies WHO adult categories strictly for ages `20+`; withholds adult cutoffs under age `20` and notes WHO 2007 BMI-for-age growth chart requirements.
- **BMR (`evaluateBMR`)**: Uses Mifflin-St Jeor (`1990`) strictly for ages `19+` with explicit `male` (`+5`) or `female` (`-161`) selection; withholds below age `19`, flags extrapolation above age `78`, and never infers binary sex when `gender` is `"other"` or missing.
- **Sleep (`evaluateSleep`)**: Compares nightly hours against age-stratified AASM/NSF ranges without arbitrary scores.
- **Drinking Water (`evaluateHydration`)**: Treats input strictly as plain drinking water (`L/day`), explains scope incompatibility with total-water Adequate Intakes (IOM/EFSA), and suppresses generic fluid-increase guidance when `Heart Disease` is self-reported.
- **Physical Activity (`evaluateActivity`)**: Separates daily steps / exercise days from WHO 2020 guideline compliance (which requires session minutes and intensity) while providing Paluch et al. (`2022`) observational adult step context.
- **Stress (`evaluateStress`) & Nutrition (`evaluateNutrition`)**: Presents subjective `1–10` stress bands and qualitative diet/sugar inputs transparently without inventing clinical scores or inferring nutrient deficiencies.
- **Medical Conditions (`evaluateMedicalConditions`)**: Treats self-reported condition checkboxes strictly as conservative caution markers with zero diagnosis, severity grading, or medication advice.
- **Explainable Recommendations (`recommendationEngine.js`)**: Produces profile-specific educational actions grounded in evaluation evidence, complete with limitations and documented references.

### 3. Node.js + Express Backend & USDA FoodData Central Integration (`server/`)
- **`GET /api/health`**: Reports backend health, integration readiness (`usdaFoodDataCentral.configured`), and extensible placeholders without exposing secrets.
- **`GET /api/nutrition/search?query=paneer`**: Validates search queries, calls `https://api.nal.usda.gov/fdc/v1/foods/search` using a server-only `X-Api-Key` header, normalizes macros/micros (`calories`, `protein`, `carbs`, `fat`, `fiber`, `sugars`, `sodium`, `calcium`, `iron`), leaves unreported nutrients as `null` (never fabricated), and handles missing keys (`503`), rate limits (`429`), invalid queries (`400`), empty results (`200`), and upstream/network failures (`502`/`504`).
- **Interactive Nutrition Lookup UI** (`src/components/NutritionSearchView.jsx`): Connected React → Express → USDA with loading, result, empty, configuration-needed, and error states, plus honest disclaimers on Indian food coverage and 100 g reference bases.

---

## Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | React 19, Vite 6, Tailwind CSS v4 | UI, state management, dev proxy |
| Visualization | Three.js, Chart.js, GSAP | 3D biological specimen, 6-axis radar, scroll animations |
| Intelligence Engine | Pure ES Modules (`src/engine/`) | Deterministic clinical-reference evaluations & recommendations |
| Backend | Node.js, Express 4, CORS, dotenv | REST API, query validation, secret isolation, USDA proxy |
| External API | USDA FoodData Central (`fdc/v1`) | Free public food composition lookup (1,000 req/hr free tier) |
| Testing | Vitest (frontend/engine), `node --test` (backend) | Unit & mocked HTTP integration tests |

---

## Architecture Overview

```text
┌─────────────────────────────────────┐
│ React Frontend (Vite :5173)         │
│  ├─ BioTwinContext                  │
│  │   ├─ profileSchema (v2 migrate)  │
│  │   ├─ calculations.js (Phase 1)   │
│  │   └─ src/engine/ (Intelligence)  │
│  └─ NutritionSearchView             │
│      └─ fetch('/api/...')           │
└──────────────────┬──────────────────┘
                   │ Vite /api proxy (dev) or CORS
                   ▼
┌─────────────────────────────────────┐
│ Node.js + Express Server (:5000)    │
│  ├─ GET /api/health                 │
│  ├─ GET /api/nutrition/search       │
│  └─ server/.env (USDA_API_KEY)      │
└──────────────────┬──────────────────┘
                   │ HTTPS + X-Api-Key (server-only)
                   ▼
┌─────────────────────────────────────┐
│ USDA FoodData Central API (Free)    │
│  └─ /fdc/v1/foods/search            │
└─────────────────────────────────────┘
```

### How React Communicates with Express
1. In `NutritionSearchView.jsx`, `fetchBackendHealth()` and `searchUsdaFoods()` in `src/utils/apiClient.js` use `fetch()` with `async/await` to call `/api/health` and `/api/nutrition/search?query=...`.
2. During local development (`npm run dev`), `vite.config.js` proxies `/api/*` requests to `http://localhost:5000`. Express also enables CORS (`CORS_ORIGIN=http://localhost:5173`) for direct cross-origin requests if `VITE_API_BASE_URL` is configured.

### How Express Communicates with USDA FoodData Central
1. `nutritionController.js` validates `req.query.query` (2–100 allowed characters) and returns HTTP `400` on invalid input.
2. `usdaService.js` checks `USDA_API_KEY` from `server/.env`. If missing, it returns HTTP `503` (`USDA_API_KEY_MISSING`) so the frontend displays setup instructions.
3. For valid requests, Express calls `https://api.nal.usda.gov/fdc/v1/foods/search` with header `X-Api-Key: <USDA_API_KEY>` and a 10-second `AbortController` timeout.
4. Raw USDA `foodNutrients` entries are normalized into a minimal JSON response—keeping the API key completely invisible to the browser.

---

## Setup & Run Instructions

### Prerequisites
- **Node.js 18+** (tested on Node v25.6.1) and **npm**

### 1. Install Dependencies
```bash
# Install frontend & engine dependencies (root)
npm install

# Install backend dependencies (server/)
npm --prefix server install
```

### 2. Get a FREE USDA FoodData Central API Key
1. Visit the official signup page: **https://fdc.nal.usda.gov/api-key-signup/**
2. Complete the free Data.gov API key form (no billing or credit card required).
3. Your key arrives immediately via email (free tier rate limit: **1,000 requests/hour** per key/IP).

### 3. Configure Server Environment Variables
1. Copy `server/.env.example` to `server/.env`:
   ```bash
   # PowerShell (Windows)
   Copy-Item server/.env.example server/.env

   # macOS / Linux
   cp server/.env.example server/.env
   ```
2. Open `server/.env` and set your real free key:
   ```env
   PORT=5000
   CORS_ORIGIN=http://localhost:5173
   USDA_API_KEY=your_actual_free_usda_key_here
   ```
3. **Security rule:** Never place `USDA_API_KEY` in any `VITE_*` variable, React file, or LocalStorage, and never commit `server/.env` (`.gitignore` excludes `.env` and `server/.env`).

### 4. Run Frontend & Backend Together
Open two terminals in the project root:

**Terminal 1 — Start Express Backend (`http://localhost:5000`):**
```bash
npm run server
```
*(Or `npm run server:dev` for auto-reload on file edits.)*

**Terminal 2 — Start React + Vite Frontend (`http://localhost:5173`):**
```bash
npm run dev
```

---

## API Endpoint Examples

### `GET /api/health`
```bash
curl http://localhost:5000/api/health
```
Example response:
```json
{
  "ok": true,
  "service": "biotwin-backend",
  "status": "healthy",
  "timestamp": "2026-12-12T20:45:00.000Z",
  "integrations": {
    "usdaFoodDataCentral": {
      "configured": true,
      "tier": "free",
      "rateLimit": "1,000 requests/hour per Data.gov key"
    },
    "aiCoach": {
      "configured": false,
      "mode": "extensible_placeholder",
      "note": "Intentionally omitted under strict free-only policy; architecture ready for future backend integration."
    },
    "medlinePlusConnect": {
      "configured": false,
      "mode": "documented_future_enhancement"
    }
  }
}
```

### `GET /api/nutrition/search?query=paneer`
```bash
curl "http://localhost:5000/api/nutrition/search?query=paneer"
```
Example normalized response (when `USDA_API_KEY` is configured):
```json
{
  "ok": true,
  "query": "paneer",
  "totalHits": 1,
  "results": [
    {
      "fdcId": 2341122,
      "description": "Paneer cheese",
      "dataType": "Survey (FNDDS)",
      "brandOwner": null,
      "brandName": null,
      "serving": {
        "size": 100,
        "unit": "g",
        "householdText": null,
        "basisNote": "Standardized per 100 g reference basis (USDA FoodData Central)."
      },
      "nutrients": {
        "calories": { "value": 265, "unit": "kcal" },
        "protein": { "value": 18.3, "unit": "g" },
        "fat": { "value": 20.8, "unit": "g" },
        "carbs": { "value": 1.2, "unit": "g" },
        "fiber": null,
        "sugars": null,
        "sodium": null,
        "calcium": { "value": 208, "unit": "mg" },
        "iron": null
      }
    }
  ],
  "source": "USDA FoodData Central (fdc/v1/foods/search)",
  "limitations": [
    "USDA FoodData Central primarily catalogs US commercial and laboratory reference foods; homemade Indian recipes (e.g., dal tadka, sabzi, regional dishes) may have limited matches or vary by oil, ghee, spices, and portion size.",
    "Reported values in search results are typically standardized per 100 g/mL (or brand label serving when provided) and are not personalized calorie targets.",
    "Nutrients absent from a specific USDA entry are returned as unavailable (null) and never fabricated."
  ]
}
```

---

## Testing & Build Commands

```bash
# Run frontend, schema, engine, and apiClient tests (Vitest)
npm test

# Run Express backend route & USDA mock integration tests (node --test)
npm run server:test

# Run both test suites sequentially
npm run test:all

# Build production frontend bundle into dist/
npm run build
```

All automated tests run completely offline using mocked responses—no real USDA API key or live network call is required to pass tests.

---

## Deliberate Architectural Decisions & Future Plans

- **Why LocalStorage instead of MongoDB?** For a single-user local demo, Browser `localStorage` + `migrateProfile()` avoids unnecessary database setup and keeps personal health inputs strictly on the user's device. **When MongoDB (or PostgreSQL) would be justified:** multi-device synchronization, user authentication/accounts, longitudinal lab PDF storage, or clinician sharing.
- **Why No OpenAI / Paid LLM Integration?** Intentionally excluded under the strict free-only policy and because sending personal health markers to third-party LLM APIs requires separate user consent and privacy controls. The Express router (`server/src/app.js`) is structured cleanly so an open/self-hosted or user-approved `/api/coach` route can be added later.
- **Why MedlinePlus Connect Is Future Scope:** MedlinePlus Connect expects standardized clinical terminology codes (ICD-10, SNOMED CT, LOINC, RxNorm) rather than broad self-reported checkboxes (`"Diabetes"`, `"Asthma"`). It is documented as a future enhancement once structured lab/report coding exists.
- **Privacy & Nutrition Limitations:**
  - Health data remains local in `localStorage` (`biotwin_state`); only food search keywords (e.g., `"paneer"`) are sent to the backend for USDA lookup.
  - USDA FoodData Central has stronger coverage for US products and single ingredients than homemade regional Indian dishes, recipes, or exact home portion sizes.
  - Nutrition search is a **food composition lookup**, not a full daily food diary or medical nutrition prescription.

For a beginner-friendly Hinglish explanation, interview Q&A, and a 60–90 second demo script, see [docs/PROJECT_WALKTHROUGH.md](docs/PROJECT_WALKTHROUGH.md).
