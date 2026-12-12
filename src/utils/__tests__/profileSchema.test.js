import { describe, it, expect } from 'vitest';
import {
  SCHEMA_VERSION,
  PHASE1_DEFAULT_PROFILE,
  migrateProfile,
  normalizeProfile,
  assessDataCompleteness,
} from '../profileSchema';

describe('migrateProfile', () => {
  it('handles null and undefined inputs cleanly without recoveryReason', () => {
    const now = '2026-12-10T18:00:00.000Z';
    for (const emptyInput of [null, undefined]) {
      const migrated = migrateProfile(emptyInput, { now });
      expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
      expect(migrated.onboardingComplete).toBe(false);
      expect(migrated.basic.name).toBe(PHASE1_DEFAULT_PROFILE.basic.name);
      expect(migrated.timeline).toEqual([]);
      expect(migrated.meta.migratedFromVersion).toBeNull();
      expect(migrated.meta.recoveryReason).toBeUndefined();
      expect(migrated.provenance.basic).toBe('default_baseline');
    }
  });

  it('migrates a Phase 1 profile non-destructively while preserving timeline and legacy keys', () => {
    const phase1Stored = {
      onboardingComplete: true,
      basic: {
        name: 'Asha Patel',
        age: 34,
        gender: 'female',
        height: 162,
        weight: 60,
        bloodGroup: 'B+',
        legacyBasicNote: 'keep-me',
      },
      lifestyle: {
        exercise: 4,
        steps: 8500,
        water: 2.1,
        sleep: 7.5,
        stress: 4,
        legacyLifestyleKey: 'keep-lifestyle',
      },
      medical: {
        conditions: ['Asthma'],
        legacyMedicalKey: 'keep-medical',
      },
      nutrition: {
        diet: 'vegetarian',
        sugar: 'low',
        legacyNutritionKey: 'keep-nutrition',
      },
      timeline: [
        {
          id: 1700000000000,
          date: 'Jan 10, 2026',
          title: 'BioTwin Initialized',
          description: 'Initial biometric baseline captured.',
          isHealthy: true,
        },
      ],
      customLegacyFlag: 'preserve-top-level',
    };

    const migrated = migrateProfile(phase1Stored, { now: '2026-12-10T18:00:00.000Z' });

    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.onboardingComplete).toBe(true);
    expect(migrated.basic.name).toBe('Asha Patel');
    expect(migrated.basic.legacyBasicNote).toBe('keep-me');
    expect(migrated.lifestyle.legacyLifestyleKey).toBe('keep-lifestyle');
    expect(migrated.medical.legacyMedicalKey).toBe('keep-medical');
    expect(migrated.nutrition.legacyNutritionKey).toBe('keep-nutrition');
    expect(migrated.customLegacyFlag).toBe('preserve-top-level');
    expect(migrated.timeline).toHaveLength(1);
    expect(migrated.timeline[0].title).toBe('BioTwin Initialized');

    // Does not mutate input object or nested timeline entries
    expect(phase1Stored.schemaVersion).toBeUndefined();
    migrated.timeline[0].title = 'Mutated Copy';
    expect(phase1Stored.timeline[0].title).toBe('BioTwin Initialized');

    // Adds metadata and provenance
    expect(migrated.meta.migratedFromVersion).toBe(1);
    expect(migrated.meta.createdAt).toBe('2026-12-10T18:00:00.000Z');
    expect(migrated.provenance.basic).toBe('user_reported');
    expect(migrated.provenance.waterInputScope).toBe('self_reported_drinking_water_only');
  });

  it('preserves existing v2 metadata without overwriting timestamps unnecessarily', () => {
    const alreadyV2 = {
      schemaVersion: 2,
      onboardingComplete: true,
      basic: { ...PHASE1_DEFAULT_PROFILE.basic, name: 'Ravi' },
      lifestyle: { ...PHASE1_DEFAULT_PROFILE.lifestyle },
      medical: { conditions: [] },
      nutrition: { ...PHASE1_DEFAULT_PROFILE.nutrition },
      timeline: [],
      meta: {
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-02-01T00:00:00.000Z',
        migratedAt: '2026-01-01T00:00:00.000Z',
        migratedFromVersion: 1,
      },
      provenance: {
        basic: 'user_reported',
        lifestyle: 'user_reported',
        medical: 'user_reported',
        nutrition: 'user_reported',
      },
    };

    const migrated = migrateProfile(alreadyV2, { now: '2026-12-10T18:00:00.000Z' });

    expect(migrated.meta.createdAt).toBe('2026-01-01T00:00:00.000Z');
    expect(migrated.meta.updatedAt).toBe('2026-02-01T00:00:00.000Z');
    expect(migrated.meta.migratedAt).toBe('2026-01-01T00:00:00.000Z');
    expect(migrated.meta.migratedFromVersion).toBe(1);
  });

  it('handles onboardingComplete string "false" explicitly as false', () => {
    const migrated = migrateProfile({ onboardingComplete: 'false', basic: { name: 'Test' } });
    expect(migrated.onboardingComplete).toBe(false);
    expect(migrated.provenance.basic).toBe('default_baseline');
  });

  it('recovers safely and consistently from corrupt JSON, "null" JSON string, primitives, and arrays', () => {
    const now = '2026-12-10T18:00:00.000Z';

    const fromCorruptJson = migrateProfile('{invalid-json', { now });
    expect(fromCorruptJson.schemaVersion).toBe(SCHEMA_VERSION);
    expect(fromCorruptJson.meta.recoveryReason).toBe('corrupt_or_unparseable_json');
    expect(fromCorruptJson.basic.name).toBe(PHASE1_DEFAULT_PROFILE.basic.name);

    for (const invalidStructure of ['null', '123', '"hello"', '[1, 2]', ['not', 'object'], 42, true]) {
      const recovered = migrateProfile(invalidStructure, { now });
      expect(recovered.schemaVersion).toBe(SCHEMA_VERSION);
      expect(recovered.meta.recoveryReason).toBe('invalid_profile_structure');
      expect(recovered.basic.name).toBe(PHASE1_DEFAULT_PROFILE.basic.name);
      expect(recovered.timeline).toEqual([]);
    }
  });

  it('recovers safely when nested sections or timeline are malformed', () => {
    const malformedSections = {
      onboardingComplete: true,
      basic: null,
      lifestyle: 'not-an-object',
      medical: { conditions: 'Diabetes' },
      nutrition: ['mixed'],
      meta: 'bad-meta',
      provenance: 123,
      timeline: 'corrupted-timeline',
    };

    const migrated = migrateProfile(malformedSections, { now: '2026-12-10T18:00:00.000Z' });
    expect(migrated.basic).toEqual(PHASE1_DEFAULT_PROFILE.basic);
    expect(migrated.lifestyle).toEqual(PHASE1_DEFAULT_PROFILE.lifestyle);
    expect(migrated.medical.conditions).toEqual([]);
    expect(migrated.nutrition).toEqual(PHASE1_DEFAULT_PROFILE.nutrition);
    expect(migrated.timeline).toEqual([]);
    expect(migrated.meta.createdAt).toBe('2026-12-10T18:00:00.000Z');
    expect(migrated.provenance.basic).toBe('user_reported');
  });
});

describe('normalizeProfile', () => {
  it('handles null, undefined, and malformed inputs without throwing or mutating input', () => {
    expect(normalizeProfile(null).basic.age).toBeNull();
    expect(normalizeProfile(undefined).basic.weight).toBeNull();
    expect(normalizeProfile(['bad']).medical.conditions).toEqual([]);

    const original = {
      onboardingComplete: 'false',
      basic: { name: '  Ava  ', age: '29', gender: 'female', height: '165', weight: '58', bloodGroup: 'o+' },
      lifestyle: { exercise: 3, steps: 7000, water: 2, sleep: 8, stress: 3 },
      medical: { conditions: ['diabetes', 'Diabetes'] },
      nutrition: { diet: 'mixed', sugar: 'low' },
      timeline: [{ id: 1, title: 'Init' }],
    };
    const snapshot = JSON.stringify(original);

    const normalized = normalizeProfile(original);

    expect(normalized.onboardingComplete).toBe(false);
    expect(normalized).not.toBe(original);
    expect(normalized.basic).not.toBe(original.basic);
    expect(normalized.medical.conditions).toEqual(['Diabetes']);
    expect(JSON.stringify(original)).toBe(snapshot);

    // Mutating normalized output does not mutate original
    normalized.timeline[0].title = 'Changed';
    normalized.medical.conditions.push('Asthma');
    expect(original.timeline[0].title).toBe('Init');
    expect(original.medical.conditions).toEqual(['diabetes', 'Diabetes']);
  });

  it('coerces onboarding string numbers, preserves valid zero values, and converts invalid/empty values to null', () => {
    const raw = {
      onboardingComplete: true,
      basic: {
        name: '  Sam  ',
        age: '',
        gender: 'MALE',
        height: 0,
        weight: Number.NaN,
        bloodGroup: 'ab+',
      },
      lifestyle: {
        exercise: 0,
        steps: '0',
        water: 0,
        sleep: '0',
        stress: '7',
      },
      medical: {
        conditions: ['diabetes', ' Diabetes ', 'Asthma', '', null, 'ASTHMA', 'Custom Note'],
      },
      nutrition: {
        diet: 'VEGAN',
        sugar: 'invalid-level',
      },
    };

    const normalized = normalizeProfile(raw);

    expect(normalized.basic.name).toBe('Sam');
    expect(normalized.basic.age).toBeNull();
    expect(normalized.basic.gender).toBe('male');
    expect(normalized.basic.binaryBiologicalSex).toBe('male');
    expect(normalized.basic.height).toBeNull(); // 0 height is physically invalid -> null
    expect(normalized.basic.weight).toBeNull();
    expect(normalized.basic.bloodGroup).toBe('AB+');

    // Valid zeros preserved
    expect(normalized.lifestyle.exercise).toBe(0);
    expect(normalized.lifestyle.steps).toBe(0);
    expect(normalized.lifestyle.water).toBe(0);
    expect(normalized.lifestyle.sleep).toBe(0);
    expect(normalized.lifestyle.stress).toBe(7);

    // Conditions trimmed and deduplicated case-insensitively with canonical casing
    expect(normalized.medical.conditions).toEqual(['Diabetes', 'Asthma', 'Custom Note']);
    expect(normalized.medical.hasSelfReportedConditions).toBe(true);

    // Enum validation
    expect(normalized.nutrition.diet).toBe('vegan');
    expect(normalized.nutrition.sugar).toBeNull();
  });

  it('handles female biological sex explicitly and never infers sex from "other" or missing', () => {
    const femaleProfile = normalizeProfile({
      basic: { age: 26, gender: 'FEMALE', height: 165, weight: 58 },
    });
    expect(femaleProfile.basic.gender).toBe('female');
    expect(femaleProfile.basic.binaryBiologicalSex).toBe('female');
    expect(femaleProfile.provenance.genderInterpretation).toBe('explicit_male_or_female_selection');

    const otherProfile = normalizeProfile({
      basic: { age: 30, gender: 'other', height: 170, weight: 70 },
    });
    expect(otherProfile.basic.gender).toBe('other');
    expect(otherProfile.basic.binaryBiologicalSex).toBeNull();
    expect(otherProfile.provenance.genderInterpretation).toBe('gender_other_no_binary_sex_inference');

    const missingGenderProfile = normalizeProfile({
      basic: { age: 30, gender: 'nonbinary-unrecognized', height: 170, weight: 70 },
    });
    expect(missingGenderProfile.basic.gender).toBeNull();
    expect(missingGenderProfile.basic.binaryBiologicalSex).toBeNull();
    expect(missingGenderProfile.provenance.genderInterpretation).toBe('gender_missing_or_invalid');
  });

  it('validates inclusive numeric boundaries, rejects Infinity/booleans/objects, and validates remaining enums', () => {
    const minBoundary = normalizeProfile({
      basic: { age: 1, height: 50, weight: 15, bloodGroup: 'X+' },
      lifestyle: { exercise: 0, steps: 0, water: 0, sleep: 0, stress: 1 },
      nutrition: { diet: 'keto', sugar: 'low' },
    });
    expect(minBoundary.basic.age).toBe(1);
    expect(minBoundary.basic.height).toBe(50);
    expect(minBoundary.basic.weight).toBe(15);
    expect(minBoundary.basic.bloodGroup).toBeNull();
    expect(minBoundary.lifestyle.stress).toBe(1);
    expect(minBoundary.nutrition.diet).toBeNull();

    const maxBoundary = normalizeProfile({
      basic: { age: 120, height: 260, weight: 350 },
      lifestyle: { exercise: 7, steps: 100000, water: 15, sleep: 24, stress: 10 },
    });
    expect(maxBoundary.basic.age).toBe(120);
    expect(maxBoundary.basic.height).toBe(260);
    expect(maxBoundary.basic.weight).toBe(350);
    expect(maxBoundary.lifestyle.exercise).toBe(7);
    expect(maxBoundary.lifestyle.steps).toBe(100000);
    expect(maxBoundary.lifestyle.water).toBe(15);
    expect(maxBoundary.lifestyle.sleep).toBe(24);
    expect(maxBoundary.lifestyle.stress).toBe(10);

    const outOfBounds = normalizeProfile({
      basic: { age: 121, height: 49.9, weight: 350.1 },
      lifestyle: { exercise: true, steps: [5000], water: Number.POSITIVE_INFINITY, sleep: -0.5, stress: 11 },
    });
    expect(outOfBounds.basic.age).toBeNull();
    expect(outOfBounds.basic.height).toBeNull();
    expect(outOfBounds.basic.weight).toBeNull();
    expect(outOfBounds.lifestyle.exercise).toBeNull();
    expect(outOfBounds.lifestyle.steps).toBeNull();
    expect(outOfBounds.lifestyle.water).toBeNull();
    expect(outOfBounds.lifestyle.sleep).toBeNull();
    expect(outOfBounds.lifestyle.stress).toBeNull();
  });
});

describe('assessDataCompleteness', () => {
  it('defensively normalizes raw unnormalized inputs so empty or invalid values are not counted as entered', () => {
    const rawUnnormalized = {
      onboardingComplete: true,
      basic: {
        name: '   ',
        age: '',
        gender: 'invalid',
        height: 0,
        weight: Number.NaN,
        bloodGroup: 'invalid',
      },
      lifestyle: {
        exercise: 0,
        steps: '0',
        water: '',
        sleep: undefined,
        stress: 0,
      },
      nutrition: {
        diet: 'paleo',
        sugar: '',
      },
    };

    const report = assessDataCompleteness(rawUnnormalized);

    expect(report.enteredFields).toEqual(['lifestyle.steps', 'lifestyle.exercise']);
    expect(report.enteredCount).toBe(2);
    expect(report.isMinimallyCompleteForBaseline).toBe(false);
    expect(report.missingFields.map((f) => f.path)).toContain('basic.name');
    expect(report.missingFields.map((f) => f.path)).toContain('basic.age');
    expect(report.missingFields.map((f) => f.path)).toContain('basic.height');
    expect(report.missingFields.map((f) => f.path)).toContain('basic.weight');
    expect(report.missingFields.map((f) => f.path)).toContain('lifestyle.stress');
  });

  it('reports completenessRatio = 1 and omits conditional gaps for a fully populated adult profile', () => {
    const fullAdult = {
      onboardingComplete: true,
      basic: {
        name: 'Elena Vance',
        age: 26,
        gender: 'female',
        height: 165,
        weight: 58,
        bloodGroup: 'A+',
      },
      lifestyle: {
        exercise: 4,
        steps: 9200,
        water: 2.3,
        sleep: 7.5,
        stress: 3,
      },
      medical: {
        conditions: [],
      },
      nutrition: {
        diet: 'mixed',
        sugar: 'low',
      },
    };

    const report = assessDataCompleteness(fullAdult);

    expect(report.enteredCount).toBe(report.totalCoreFields);
    expect(report.completenessRatio).toBe(1);
    expect(report.missingFields).toEqual([]);
    expect(report.isMinimallyCompleteForBaseline).toBe(true);

    const gapCodes = report.structuralGaps.map((g) => g.code);
    expect(gapCodes).not.toContain('binary_biological_sex_unavailable');
    expect(gapCodes).not.toContain('pediatric_growth_chart_inputs_missing');
    expect(gapCodes).not.toContain('condition_clinical_detail_missing');
  });

  it('reports missing inputs and conditional structural gaps for adolescent / other / condition profiles', () => {
    const normalized = normalizeProfile({
      onboardingComplete: true,
      basic: {
        name: 'Jordan',
        age: 16,
        gender: 'other',
        height: 168,
        weight: null,
        bloodGroup: 'O+',
      },
      lifestyle: {
        exercise: 0,
        steps: 0,
        water: '',
        sleep: 7,
        stress: 5,
      },
      medical: {
        conditions: ['Diabetes'],
      },
      nutrition: {
        diet: 'mixed',
        sugar: 'medium',
      },
    });

    const report = assessDataCompleteness(normalized);

    expect(report.isMinimallyCompleteForBaseline).toBe(false);
    expect(report.missingFields.map((f) => f.path)).toEqual([
      'basic.weight',
      'lifestyle.water',
    ]);
    expect(report.enteredFields).toContain('lifestyle.exercise');
    expect(report.enteredFields).toContain('lifestyle.steps');

    const gapCodes = report.structuralGaps.map((g) => g.code);
    expect(gapCodes).toContain('exercise_duration_and_intensity_missing');
    expect(gapCodes).toContain('total_water_scope_incomplete');
    expect(gapCodes).toContain('binary_biological_sex_unavailable');
    expect(gapCodes).toContain('pediatric_growth_chart_inputs_missing');
    expect(gapCodes).toContain('condition_clinical_detail_missing');
  });
});
