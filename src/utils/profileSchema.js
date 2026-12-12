/**
 * Phase 2A Profile Schema, Non-Destructive Migration, Normalization, and Completeness Assessment.
 *
 * Preserves full compatibility with Phase 1 state in BioTwinContext.jsx and OnboardingWizard.jsx
 * without modifying Phase 1 calculation outputs or UI components.
 */

export const SCHEMA_VERSION = 2;

export const VALID_GENDERS = Object.freeze(['male', 'female', 'other']);
export const VALID_BLOOD_GROUPS = Object.freeze([
  'O+',
  'O-',
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
]);
export const VALID_DIETS = Object.freeze(['mixed', 'vegetarian', 'vegan']);
export const VALID_SUGAR_LEVELS = Object.freeze(['low', 'medium', 'high']);
export const KNOWN_MEDICAL_CONDITIONS = Object.freeze([
  'Diabetes',
  'Hypertension',
  'Asthma',
  'Heart Disease',
]);

// Phase 1 baseline defaults matching BioTwinContext.jsx
export const PHASE1_DEFAULT_PROFILE = Object.freeze({
  onboardingComplete: false,
  basic: Object.freeze({
    name: 'John Doe',
    age: 28,
    gender: 'male',
    height: 175,
    weight: 82,
    bloodGroup: 'O+',
  }),
  lifestyle: Object.freeze({
    exercise: 2,
    steps: 3200,
    water: 1.5,
    sleep: 5.5,
    stress: 7,
  }),
  medical: Object.freeze({
    conditions: Object.freeze([]),
  }),
  nutrition: Object.freeze({
    diet: 'mixed',
    sugar: 'high',
  }),
  timeline: Object.freeze([]),
});

const FIELD_BOUNDS = {
  age: { min: 1, max: 120, allowZero: false, integer: false },
  height: { min: 50, max: 260, allowZero: false, integer: false },
  weight: { min: 15, max: 350, allowZero: false, integer: false },
  sleep: { min: 0, max: 24, allowZero: true, integer: false },
  steps: { min: 0, max: 100000, allowZero: true, integer: true },
  water: { min: 0, max: 15, allowZero: true, integer: false },
  exercise: { min: 0, max: 7, allowZero: true, integer: true },
  stress: { min: 1, max: 10, allowZero: false, integer: true },
};

const CORE_FIELD_LABELS = [
  ['basic', 'name', 'Full Name'],
  ['basic', 'age', 'Age (Years)'],
  ['basic', 'gender', 'Gender / Biological Sex Selection'],
  ['basic', 'height', 'Height (cm)'],
  ['basic', 'weight', 'Weight (kg)'],
  ['basic', 'bloodGroup', 'Blood Group'],
  ['lifestyle', 'sleep', 'Sleep (Hours / Night)'],
  ['lifestyle', 'steps', 'Daily Steps'],
  ['lifestyle', 'water', 'Drinking Water Intake (Liters / Day)'],
  ['lifestyle', 'exercise', 'Exercise (Days / Week)'],
  ['lifestyle', 'stress', 'Perceived Stress Level (1-10)'],
  ['nutrition', 'diet', 'Dietary Pattern'],
  ['nutrition', 'sugar', 'Refined Sugar Intake'],
];

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function cloneDefaultBase() {
  return {
    onboardingComplete: PHASE1_DEFAULT_PROFILE.onboardingComplete,
    basic: { ...PHASE1_DEFAULT_PROFILE.basic },
    lifestyle: { ...PHASE1_DEFAULT_PROFILE.lifestyle },
    medical: { conditions: [] },
    nutrition: { ...PHASE1_DEFAULT_PROFILE.nutrition },
    timeline: [],
  };
}

export const PROVENANCE_CATEGORIES = Object.freeze({
  DEFAULT: 'default_baseline',
  USER: 'user_reported',
  MIXED: 'mixed',
});

export const SECTION_FIELD_PATHS = Object.freeze({
  basic: Object.freeze([
    'basic.name',
    'basic.age',
    'basic.gender',
    'basic.height',
    'basic.weight',
    'basic.bloodGroup',
  ]),
  lifestyle: Object.freeze([
    'lifestyle.exercise',
    'lifestyle.steps',
    'lifestyle.water',
    'lifestyle.sleep',
    'lifestyle.stress',
  ]),
  medical: Object.freeze(['medical.conditions']),
  nutrition: Object.freeze(['nutrition.diet', 'nutrition.sugar']),
});

export const ALL_TRACKED_FIELD_PATHS = Object.freeze([
  ...SECTION_FIELD_PATHS.basic,
  ...SECTION_FIELD_PATHS.lifestyle,
  ...SECTION_FIELD_PATHS.medical,
  ...SECTION_FIELD_PATHS.nutrition,
]);

function normalizeProvenanceStatus(value) {
  if (value === PROVENANCE_CATEGORIES.USER || value === PROVENANCE_CATEGORIES.DEFAULT) {
    return value;
  }
  return null;
}

export function buildFieldProvenanceMap(existingProvenance = {}, fallbackOrigin = PROVENANCE_CATEGORIES.DEFAULT) {
  const safeProvenance = isPlainObject(existingProvenance) ? existingProvenance : {};
  const rawFields = isPlainObject(safeProvenance.fields) ? safeProvenance.fields : {};
  const safeFallback = normalizeProvenanceStatus(fallbackOrigin) || PROVENANCE_CATEGORIES.DEFAULT;
  const fields = {};

  for (const [section, paths] of Object.entries(SECTION_FIELD_PATHS)) {
    const sectionOrigin = normalizeProvenanceStatus(safeProvenance[section]) || safeFallback;
    for (const fieldPath of paths) {
      fields[fieldPath] = normalizeProvenanceStatus(rawFields[fieldPath]) || sectionOrigin;
    }
  }

  return fields;
}

export function deriveSectionProvenance(fieldProvenanceMap, section) {
  const paths = SECTION_FIELD_PATHS[section] || [];
  if (paths.length === 0) return PROVENANCE_CATEGORIES.DEFAULT;

  let hasUser = false;
  let hasDefault = false;

  for (const fieldPath of paths) {
    const status = normalizeProvenanceStatus(fieldProvenanceMap?.[fieldPath]) || PROVENANCE_CATEGORIES.DEFAULT;
    if (status === PROVENANCE_CATEGORIES.USER) hasUser = true;
    else hasDefault = true;
  }

  if (hasUser && hasDefault) return PROVENANCE_CATEGORIES.MIXED;
  if (hasUser) return PROVENANCE_CATEGORIES.USER;
  return PROVENANCE_CATEGORIES.DEFAULT;
}

export function summarizeProfileProvenance(provenance = {}) {
  const fields = buildFieldProvenanceMap(
    provenance,
    normalizeProvenanceStatus(provenance?.basic) || PROVENANCE_CATEGORIES.DEFAULT
  );
  let userReportedCount = 0;
  let defaultBaselineCount = 0;

  for (const path of ALL_TRACKED_FIELD_PATHS) {
    if (fields[path] === PROVENANCE_CATEGORIES.USER) {
      userReportedCount += 1;
    } else {
      defaultBaselineCount += 1;
    }
  }

  const overallStatus =
    userReportedCount > 0 && defaultBaselineCount > 0
      ? PROVENANCE_CATEGORIES.MIXED
      : userReportedCount > 0
        ? PROVENANCE_CATEGORIES.USER
        : PROVENANCE_CATEGORIES.DEFAULT;

  return {
    overallStatus,
    userReportedCount,
    defaultBaselineCount,
    totalTrackedFields: ALL_TRACKED_FIELD_PATHS.length,
    fields,
  };
}

function buildRecoveredDefaultProfile(nowIso, recoveryReason = null) {
  const fields = buildFieldProvenanceMap({}, PROVENANCE_CATEGORIES.DEFAULT);
  return {
    ...cloneDefaultBase(),
    schemaVersion: SCHEMA_VERSION,
    meta: {
      createdAt: nowIso,
      updatedAt: nowIso,
      migratedAt: nowIso,
      migratedFromVersion: null,
      ...(recoveryReason ? { recoveryReason } : {}),
    },
    provenance: {
      basic: PROVENANCE_CATEGORIES.DEFAULT,
      lifestyle: PROVENANCE_CATEGORIES.DEFAULT,
      medical: PROVENANCE_CATEGORIES.DEFAULT,
      nutrition: PROVENANCE_CATEGORIES.DEFAULT,
      fields,
      waterInputScope: 'self_reported_drinking_water_only',
      genderFieldNote:
        'Stored under basic.gender (UI label: Biological Sex); "other" is never inferred as male or female.',
    },
  };
}

function normalizeBoolean(value, defaultValue = false) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase();
    if (trimmed === 'true') return true;
    if (trimmed === 'false') return false;
  }
  return defaultValue;
}

function normalizeNumber(value, { min, max, allowZero = false, integer = false }) {
  if (value === null || value === undefined || typeof value === 'boolean') {
    return null;
  }
  if (typeof value === 'object') {
    return null;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  if (!allowZero && parsed === 0) {
    return null;
  }
  if (parsed < min || parsed > max) {
    return null;
  }

  return integer ? Math.round(parsed) : parsed;
}

function normalizeEnum(value, allowedValues, { caseMode = 'lower' } = {}) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const formatted = caseMode === 'upper' ? trimmed.toUpperCase() : trimmed.toLowerCase();
  return allowedValues.includes(formatted) ? formatted : null;
}

function normalizeString(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeConditions(rawConditions) {
  if (!Array.isArray(rawConditions)) return [];

  const canonicalLookup = new Map(
    KNOWN_MEDICAL_CONDITIONS.map((item) => [item.toLowerCase(), item])
  );
  const seen = new Set();
  const result = [];

  for (const entry of rawConditions) {
    if (typeof entry !== 'string') continue;
    const trimmed = entry.trim();
    if (!trimmed) continue;

    const lowerKey = trimmed.toLowerCase();
    if (seen.has(lowerKey)) continue;

    seen.add(lowerKey);
    result.push(canonicalLookup.get(lowerKey) || trimmed);
  }

  return result;
}

/**
 * Non-destructively migrates stored Phase 1 or partial profile payloads to Schema v2.
 *
 * - Accepts an object, a raw JSON string, or null/undefined.
 * - Preserves all user-entered Phase 1 fields, timeline entries, and unrecognized legacy keys.
 * - Adds schemaVersion, meta, and provenance without overwriting existing valid metadata.
 * - Safely recovers to defaults if stored data is corrupt or unparseable.
 */
export function migrateProfile(raw, options = {}) {
  const nowIso = options.now || new Date().toISOString();
  const defaults = cloneDefaultBase();

  if (raw === null || raw === undefined) {
    return buildRecoveredDefaultProfile(nowIso, null);
  }

  let parsed = raw;

  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return buildRecoveredDefaultProfile(nowIso, 'corrupt_or_unparseable_json');
    }
  }

  if (!isPlainObject(parsed)) {
    return buildRecoveredDefaultProfile(nowIso, 'invalid_profile_structure');
  }

  const detectedVersion =
    typeof parsed.schemaVersion === 'number' && Number.isFinite(parsed.schemaVersion)
      ? parsed.schemaVersion
      : 1;

  const existingBasic = isPlainObject(parsed.basic) ? parsed.basic : {};
  const existingLifestyle = isPlainObject(parsed.lifestyle) ? parsed.lifestyle : {};
  const existingMedical = isPlainObject(parsed.medical) ? parsed.medical : {};
  const existingNutrition = isPlainObject(parsed.nutrition) ? parsed.nutrition : {};
  const existingMeta = isPlainObject(parsed.meta) ? parsed.meta : {};
  const existingProvenance = isPlainObject(parsed.provenance) ? parsed.provenance : {};

  const onboardingComplete = normalizeBoolean(parsed.onboardingComplete, false);
  const inferredSectionOrigin = onboardingComplete
    ? PROVENANCE_CATEGORIES.USER
    : PROVENANCE_CATEGORIES.DEFAULT;
  const provenanceFields = buildFieldProvenanceMap(existingProvenance, inferredSectionOrigin);

  const preservedTimeline = Array.isArray(parsed.timeline)
    ? parsed.timeline.map((item) => (isPlainObject(item) ? { ...item } : item))
    : [];

  return {
    // Preserve unrecognized top-level legacy keys
    ...parsed,
    schemaVersion: SCHEMA_VERSION,
    onboardingComplete,
    basic: {
      ...defaults.basic,
      ...existingBasic,
    },
    lifestyle: {
      ...defaults.lifestyle,
      ...existingLifestyle,
    },
    medical: {
      ...defaults.medical,
      ...existingMedical,
      conditions: Array.isArray(existingMedical.conditions)
        ? [...existingMedical.conditions]
        : [],
    },
    nutrition: {
      ...defaults.nutrition,
      ...existingNutrition,
    },
    timeline: preservedTimeline,
    meta: {
      ...existingMeta,
      createdAt: existingMeta.createdAt || nowIso,
      updatedAt: existingMeta.updatedAt || nowIso,
      migratedAt:
        detectedVersion === SCHEMA_VERSION && existingMeta.migratedAt
          ? existingMeta.migratedAt
          : nowIso,
      migratedFromVersion:
        existingMeta.migratedFromVersion !== undefined
          ? existingMeta.migratedFromVersion
          : detectedVersion,
    },
    provenance: {
      ...existingProvenance,
      basic: deriveSectionProvenance(provenanceFields, 'basic'),
      lifestyle: deriveSectionProvenance(provenanceFields, 'lifestyle'),
      medical: deriveSectionProvenance(provenanceFields, 'medical'),
      nutrition: deriveSectionProvenance(provenanceFields, 'nutrition'),
      fields: provenanceFields,
      waterInputScope:
        existingProvenance.waterInputScope || 'self_reported_drinking_water_only',
      genderFieldNote:
        existingProvenance.genderFieldNote ||
        'Stored under basic.gender (UI label: Biological Sex); "other" is never inferred as male or female.',
    },
  };
}

/**
 * Normalizes a profile into typed, bounds-checked values with explicit provenance.
 * Never mutates the input object and never infers biological sex from gender: 'other'.
 */
export function normalizeProfile(profile) {
  const safeInput = isPlainObject(profile) ? profile : {};
  const rawBasic = isPlainObject(safeInput.basic) ? safeInput.basic : {};
  const rawLifestyle = isPlainObject(safeInput.lifestyle) ? safeInput.lifestyle : {};
  const rawMedical = isPlainObject(safeInput.medical) ? safeInput.medical : {};
  const rawNutrition = isPlainObject(safeInput.nutrition) ? safeInput.nutrition : {};
  const rawProvenance = isPlainObject(safeInput.provenance) ? safeInput.provenance : {};

  const gender = normalizeEnum(rawBasic.gender, VALID_GENDERS, { caseMode: 'lower' });

  // Biological sex for sex-specific clinical equations is ONLY set when explicitly male/female.
  // 'other' or missing never maps to male or female.
  const binaryBiologicalSex = gender === 'male' || gender === 'female' ? gender : null;

  const conditions = normalizeConditions(rawMedical.conditions);
  const onboardingComplete = normalizeBoolean(safeInput.onboardingComplete, false);
  const defaultOrigin = onboardingComplete
    ? PROVENANCE_CATEGORIES.USER
    : PROVENANCE_CATEGORIES.DEFAULT;
  const normalizedProvenanceFields = buildFieldProvenanceMap(rawProvenance, defaultOrigin);
  const provenanceSummary = summarizeProfileProvenance({
    ...rawProvenance,
    fields: normalizedProvenanceFields,
  });

  const normalized = {
    schemaVersion:
      typeof safeInput.schemaVersion === 'number' ? safeInput.schemaVersion : SCHEMA_VERSION,
    onboardingComplete,
    basic: {
      name: normalizeString(rawBasic.name),
      age: normalizeNumber(rawBasic.age, FIELD_BOUNDS.age),
      gender,
      binaryBiologicalSex,
      height: normalizeNumber(rawBasic.height, FIELD_BOUNDS.height),
      weight: normalizeNumber(rawBasic.weight, FIELD_BOUNDS.weight),
      bloodGroup: normalizeEnum(rawBasic.bloodGroup, VALID_BLOOD_GROUPS, { caseMode: 'upper' }),
    },
    lifestyle: {
      exercise: normalizeNumber(rawLifestyle.exercise, FIELD_BOUNDS.exercise),
      steps: normalizeNumber(rawLifestyle.steps, FIELD_BOUNDS.steps),
      water: normalizeNumber(rawLifestyle.water, FIELD_BOUNDS.water),
      sleep: normalizeNumber(rawLifestyle.sleep, FIELD_BOUNDS.sleep),
      stress: normalizeNumber(rawLifestyle.stress, FIELD_BOUNDS.stress),
    },
    medical: {
      conditions,
      hasSelfReportedConditions: conditions.length > 0,
    },
    nutrition: {
      diet: normalizeEnum(rawNutrition.diet, VALID_DIETS, { caseMode: 'lower' }),
      sugar: normalizeEnum(rawNutrition.sugar, VALID_SUGAR_LEVELS, { caseMode: 'lower' }),
    },
    timeline: Array.isArray(safeInput.timeline)
      ? safeInput.timeline.map((item) => (isPlainObject(item) ? { ...item } : item))
      : [],
    provenance: {
      basic: deriveSectionProvenance(normalizedProvenanceFields, 'basic'),
      lifestyle: deriveSectionProvenance(normalizedProvenanceFields, 'lifestyle'),
      medical: deriveSectionProvenance(normalizedProvenanceFields, 'medical'),
      nutrition: deriveSectionProvenance(normalizedProvenanceFields, 'nutrition'),
      overall: provenanceSummary.overallStatus,
      fields: normalizedProvenanceFields,
      waterInputScope: 'self_reported_drinking_water_only',
      genderInterpretation:
        gender === 'other'
          ? 'gender_other_no_binary_sex_inference'
          : gender === null
            ? 'gender_missing_or_invalid'
            : 'explicit_male_or_female_selection',
    },
  };

  return normalized;
}

/**
 * Assesses entered vs. missing fields and structural measurement limitations.
 *
 * Input contract: accepts either an already-normalized profile (from normalizeProfile)
 * or a raw/migrated profile object; always normalizes defensively via normalizeProfile()
 * so raw empty strings, NaN, or out-of-bounds values cannot be falsely counted as entered.
 */
export function assessDataCompleteness(profile) {
  const safe = normalizeProfile(profile);

  const enteredFields = [];
  const missingFields = [];

  for (const [section, key, label] of CORE_FIELD_LABELS) {
    const value = safe[section]?.[key];
    const path = `${section}.${key}`;
    if (value === null || value === undefined) {
      missingFields.push({
        path,
        label,
        reason: 'Missing, empty, or outside valid physiological/form bounds.',
      });
    } else {
      enteredFields.push(path);
    }
  }

  const structuralGaps = [
    {
      code: 'exercise_duration_and_intensity_missing',
      severity: 'high',
      detail:
        'Profile records exercise days/week and daily steps only; session minutes, intensity (moderate vs. vigorous), and strengthening vs. balance breakdown are not captured.',
    },
    {
      code: 'total_water_scope_incomplete',
      severity: 'medium',
      detail:
        'Recorded water intake reflects self-reported drinking water (L/day) only; other beverages, moisture from food, climate, and sweat losses are not recorded.',
    },
    {
      code: 'body_composition_unmeasured',
      severity: 'medium',
      detail:
        'Height and weight alone do not distinguish lean mass from adipose tissue or measure waist circumference / visceral adiposity.',
    },
    {
      code: 'stress_non_clinical_scale',
      severity: 'low',
      detail:
        'Perceived stress (1-10) is a single-item subjective self-rating rather than a validated psychological instrument (e.g., PSS-10).',
    },
    {
      code: 'nutrition_quantitative_intake_missing',
      severity: 'medium',
      detail:
        'Dietary pattern and sugar intake are qualitative selections; total energy (kcal), macronutrients, and grams of free sugars are not captured.',
    },
    {
      code: 'laboratory_biomarkers_missing',
      severity: 'medium',
      detail:
        'No laboratory reports or clinical vitals (e.g., blood pressure, HbA1c, lipid panel) are stored in the Phase 2A baseline.',
    },
  ];

  if (safe.basic?.gender === 'other' || safe.basic?.gender === null) {
    structuralGaps.push({
      code: 'binary_biological_sex_unavailable',
      severity: 'high',
      detail:
        'Sex-specific clinical equations (such as Mifflin-St Jeor BMR) and sex-stratified population hydration tables cannot be applied when gender is "other" or missing.',
    });
  }

  if (safe.basic?.age !== null && safe.basic?.age < 20) {
    structuralGaps.push({
      code: 'pediatric_growth_chart_inputs_missing',
      severity: 'high',
      detail:
        'Ages under 20 require exact age in months and WHO 2007 BMI-for-age Z-score reference tables rather than adult BMI cutoffs.',
    });
  }

  if ((safe.medical?.conditions?.length || 0) > 0) {
    structuralGaps.push({
      code: 'condition_clinical_detail_missing',
      severity: 'high',
      detail:
        'Self-reported condition checkboxes lack clinical subtype, severity, medication history, and current treatment plans.',
    });
  }

  const totalCoreFields = CORE_FIELD_LABELS.length;
  const completenessRatio = Number((enteredFields.length / totalCoreFields).toFixed(2));

  const isMinimallyCompleteForBaseline =
    safe.basic?.age !== null && safe.basic?.height !== null && safe.basic?.weight !== null;

  return {
    enteredFields,
    missingFields,
    enteredCount: enteredFields.length,
    totalCoreFields,
    completenessRatio,
    isMinimallyCompleteForBaseline,
    structuralGaps,
  };
}
