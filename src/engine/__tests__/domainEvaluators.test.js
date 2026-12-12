import { describe, it, expect } from 'vitest';
import {
  evaluateBMI,
  evaluateBMR,
  evaluateSleep,
  evaluateHydration,
  evaluateActivity,
  evaluateStress,
  evaluateNutrition,
  evaluateMedicalConditions,
  evaluateAllDomains,
} from '../domainEvaluators';

const PROFILE_1_HEALTHY_ADULT_FEMALE = {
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
  medical: { conditions: [] },
  nutrition: { diet: 'mixed', sugar: 'low' },
};

const PROFILE_2_ADULT_MALE_CONDITIONS = {
  onboardingComplete: true,
  basic: {
    name: 'Marcus Reed',
    age: 52,
    gender: 'male',
    height: 178,
    weight: 94,
    bloodGroup: 'O+',
  },
  lifestyle: {
    exercise: 1,
    steps: 3200,
    water: 1.4,
    sleep: 5.5,
    stress: 8,
  },
  medical: { conditions: ['Diabetes', 'Hypertension'] },
  nutrition: { diet: 'mixed', sugar: 'high' },
};

describe('evaluateBMI', () => {
  it('computes WHO adult BMI category only for ages >= 20 and includes non-diagnostic notes', () => {
    const res1 = evaluateBMI(PROFILE_1_HEALTHY_ADULT_FEMALE);
    expect(res1.status).toBe('evaluated');
    expect(res1.result.value).toBe(21.3);
    expect(res1.result.category).toBe('Normal weight');
    expect(res1.result.classificationApplied).toBe(true);
    expect(res1.safetyNotes.join(' ')).toMatch(/never establishes individual health status/i);

    const res2 = evaluateBMI(PROFILE_2_ADULT_MALE_CONDITIONS);
    expect(res2.status).toBe('evaluated');
    expect(res2.result.value).toBe(29.7);
    expect(res2.result.category).toBe('Overweight');

    // Boundary check at exact age 20
    const age20 = evaluateBMI({
      basic: { age: 20, height: 170, weight: 70 },
    });
    expect(age20.status).toBe('evaluated');
    expect(age20.result.classificationApplied).toBe(true);
  });

  it('never applies adult BMI cutoffs under age 20 (adolescents and transitional 18–19)', () => {
    const teen15 = evaluateBMI({
      basic: { age: 15, height: 170, weight: 60 },
    });
    expect(teen15.status).toBe('age_specific_reference_required');
    expect(teen15.result.value).toBe(20.8);
    expect(teen15.result.category).toBeNull();
    expect(teen15.result.classificationApplied).toBe(false);
    expect(teen15.references.map((r) => r.id)).toEqual(['WHO_GROWTH_REF_5_19']);

    const child3 = evaluateBMI({
      basic: { age: 3, height: 98, weight: 16 },
    });
    expect(child3.status).toBe('age_specific_reference_required');
    expect(child3.result.classificationApplied).toBe(false);
    expect(child3.references).toEqual([]);

    const transitional19 = evaluateBMI({
      basic: { age: 19, height: 170, weight: 80 },
    });
    expect(transitional19.status).toBe('transitional_age_reference');
    expect(transitional19.result.value).toBe(27.7);
    expect(transitional19.result.category).toBeNull();
    expect(transitional19.result.classificationApplied).toBe(false);
  });

  it('returns insufficient_data when height, weight, or age is missing', () => {
    const missingWeight = evaluateBMI({ basic: { age: 30, height: 170, weight: '' } });
    expect(missingWeight.status).toBe('insufficient_data');
    expect(missingWeight.result.value).toBeNull();

    const missingAge = evaluateBMI({ basic: { age: '', height: 170, weight: 70 } });
    expect(missingAge.status).toBe('insufficient_data');
    expect(missingAge.result.value).toBe(24.2);
    expect(missingAge.result.category).toBeNull();
    expect(missingAge.result.classificationApplied).toBe(false);
  });
});

describe('evaluateBMR', () => {
  it('matches Mifflin-St Jeor worked fixtures: 26yo female = 1320.25 and 52yo male = 1797.5', () => {
    const bmr1 = evaluateBMR(PROFILE_1_HEALTHY_ADULT_FEMALE);
    expect(bmr1.status).toBe('evaluated');
    expect(bmr1.result.value).toBe(1320.25);
    expect(bmr1.result.unit).toBe('kcal/day');
    expect(bmr1.result.extrapolatedBeyondValidationAge).toBe(false);

    const bmr2 = evaluateBMR(PROFILE_2_ADULT_MALE_CONDITIONS);
    expect(bmr2.status).toBe('evaluated');
    expect(bmr2.result.value).toBe(1797.5);
    expect(bmr2.result.extrapolatedBeyondValidationAge).toBe(false);
  });

  it('withholds BMR below age 19 and flags extrapolation above age 78 (including 79–84)', () => {
    const age18 = evaluateBMR({
      basic: { age: 18, gender: 'male', height: 175, weight: 68 },
    });
    expect(age18.status).toBe('not_applicable_for_age');
    expect(age18.result.value).toBeNull();

    const age78 = evaluateBMR({
      basic: { age: 78, gender: 'female', height: 160, weight: 60 },
    });
    expect(age78.status).toBe('evaluated');
    expect(age78.result.extrapolatedBeyondValidationAge).toBe(false);

    const age79 = evaluateBMR({
      basic: { age: 79, gender: 'female', height: 160, weight: 60 },
    });
    expect(age79.status).toBe('computed_with_age_extrapolation_caveat');
    expect(age79.result.extrapolatedBeyondValidationAge).toBe(true);
    expect(age79.limitations.join(' ')).toMatch(/19–78/);

    const age82 = evaluateBMR({
      basic: { age: 82, gender: 'male', height: 170, weight: 70 },
    });
    expect(age82.status).toBe('computed_with_age_extrapolation_caveat');
    expect(age82.result.extrapolatedBeyondValidationAge).toBe(true);
  });

  it('never infers biological sex when gender is "other" or missing', () => {
    const otherGender = evaluateBMR({
      basic: { age: 30, gender: 'other', height: 170, weight: 70 },
    });
    expect(otherGender.status).toBe('insufficient_data');
    expect(otherGender.result.value).toBeNull();
    expect(otherGender.missingInformation.join(' ')).toMatch(/other/i);

    const missingGender = evaluateBMR({
      basic: { age: 30, gender: null, height: 170, weight: 70 },
    });
    expect(missingGender.status).toBe('insufficient_data');
    expect(missingGender.result.value).toBeNull();
  });
});

describe('evaluateSleep', () => {
  it('evaluates sleep against age-stratified AASM/NSF ranges without arbitrary scores', () => {
    const teenShort = evaluateSleep({ basic: { age: 15 }, lifestyle: { sleep: 6.5 } });
    expect(teenShort.status).toBe('evaluated');
    expect(teenShort.result.recommendedRangeHours).toEqual({ min: 8, max: 10 });
    expect(teenShort.result.alignment).toBe('below_reference_range');

    const age18Transitional = evaluateSleep({ basic: { age: 18 }, lifestyle: { sleep: 8 } });
    expect(age18Transitional.result.alignment).toBe('transitional_age_range');

    const olderOptimal = evaluateSleep({ basic: { age: 68 }, lifestyle: { sleep: 7.5 } });
    expect(olderOptimal.result.recommendedRangeHours).toEqual({ min: 7, max: 8 });
    expect(olderOptimal.result.alignment).toBe('within_reference_range');

    const missingSleep = evaluateSleep({ basic: { age: 30 }, lifestyle: { sleep: '' } });
    expect(missingSleep.status).toBe('insufficient_data');
  });

  it('applies exact pediatric sleep boundaries for ages 1, 2, 3, 5, 6, 12, 13, 18 and rejects <1 without 6–12 fallback', () => {
    for (const toddlerAge of [1, 2]) {
      const res = evaluateSleep({ basic: { age: toddlerAge }, lifestyle: { sleep: 12 } });
      expect(res.status).toBe('evaluated');
      expect(res.result.recommendedRangeHours).toEqual({ min: 11, max: 14 });
      expect(res.result.alignment).toBe('within_reference_range');
      expect(res.result.category).toMatch(/1–2 years/);
    }
    expect(
      evaluateSleep({ basic: { age: 2 }, lifestyle: { sleep: 10.5 } }).result.alignment
    ).toBe('below_reference_range');

    for (const preschoolAge of [3, 5]) {
      const res = evaluateSleep({ basic: { age: preschoolAge }, lifestyle: { sleep: 11 } });
      expect(res.status).toBe('evaluated');
      expect(res.result.recommendedRangeHours).toEqual({ min: 10, max: 13 });
      expect(res.result.alignment).toBe('within_reference_range');
      expect(res.result.category).toMatch(/3–5 years/);
    }
    expect(
      evaluateSleep({ basic: { age: 3 }, lifestyle: { sleep: 9.5 } }).result.alignment
    ).toBe('below_reference_range');

    for (const schoolAge of [6, 12]) {
      const res = evaluateSleep({ basic: { age: schoolAge }, lifestyle: { sleep: 10 } });
      expect(res.status).toBe('evaluated');
      expect(res.result.recommendedRangeHours).toEqual({ min: 9, max: 12 });
      expect(res.result.alignment).toBe('within_reference_range');
      expect(res.result.category).toMatch(/6–12 years/);
    }

    const teen13 = evaluateSleep({ basic: { age: 13 }, lifestyle: { sleep: 9 } });
    expect(teen13.result.recommendedRangeHours).toEqual({ min: 8, max: 10 });
    expect(teen13.result.alignment).toBe('within_reference_range');
    expect(teen13.references.map((r) => r.id)).toEqual(['AASM_PEDIATRIC_SLEEP_2016']);

    const age18 = evaluateSleep({ basic: { age: 18 }, lifestyle: { sleep: 8.5 } });
    expect(age18.result.recommendedRangeHours).toEqual({ min: 7, max: 10 });
    expect(age18.result.alignment).toBe('transitional_age_range');

    for (const infantAge of [0, 0.5]) {
      const infantRes = evaluateSleep({ basic: { age: infantAge }, lifestyle: { sleep: 14 } });
      expect(infantRes.status).toBe('insufficient_data');
      expect(infantRes.result.recommendedRangeHours).toBeNull();
      expect(infantRes.result.category).toBeNull();
    }
  });

  it('scopes AASM 18–60 adult sleep reference accurately and uses NSF alone for ages 61–64', () => {
    const age61 = evaluateSleep({ basic: { age: 61 }, lifestyle: { sleep: 8 } });
    expect(age61.status).toBe('evaluated');
    expect(age61.result.recommendedRangeHours).toEqual({ min: 7, max: 9 });
    expect(age61.references.map((r) => r.id)).toEqual(['NSF_SLEEP_DURATION_2015']);

    const age64 = evaluateSleep({ basic: { age: 64 }, lifestyle: { sleep: 8 } });
    expect(age64.references.map((r) => r.id)).toEqual(['NSF_SLEEP_DURATION_2015']);
  });
});

describe('evaluateHydration', () => {
  it('treats water strictly as drinking water only, avoids arbitrary scores, and notes Heart Disease caution', () => {
    const hydration = evaluateHydration({
      basic: { age: 68, gender: 'female' },
      lifestyle: { water: 1.8 },
      medical: { conditions: ['Heart Disease'] },
    });

    expect(hydration.status).toBe('descriptive_with_scope_limitation');
    expect(hydration.result.value).toBe(1.8);
    expect(hydration.result.inputScope).toBe('self_reported_drinking_water_only');
    expect(hydration.result.comparisonStatus).toBe('incompatible_intake_scope');
    expect(hydration.result.populationContext.iomTotalWaterLiters).toBe(2.7);
    expect(hydration.result.populationContext.efsaTotalWaterLiters).toBe(2.0);
    expect(hydration.safetyNotes.join(' ')).toMatch(/fluid restrictions/i);

    const otherHydration = evaluateHydration({
      basic: { age: 30, gender: 'other' },
      lifestyle: { water: 2.0 },
    });
    expect(otherHydration.result.comparisonStatus).toBe('insufficient_demographic_reference');
    expect(otherHydration.result.populationContext).toBeNull();
  });
});

describe('evaluateActivity', () => {
  it('preserves valid 0 steps/exercise and never equates steps with WHO compliance', () => {
    const zeroActivity = evaluateActivity({
      basic: { age: 40 },
      lifestyle: { steps: '0', exercise: 0 },
    });
    expect(zeroActivity.status).toBe('partially_evaluable');
    expect(zeroActivity.result.stepsPerDay).toBe(0);
    expect(zeroActivity.result.exerciseDaysPerWeek).toBe(0);
    expect(zeroActivity.result.whoGuidelineComplianceStatus).toBe('insufficient_data');

    const highSteps = evaluateActivity({
      basic: { age: 35 },
      lifestyle: { steps: 12000, exercise: 5 },
    });
    expect(highSteps.result.whoGuidelineComplianceStatus).toBe('insufficient_data');
    expect(highSteps.result.observationalStepContext.cohortPlateauRange).toEqual({
      min: 8000,
      max: 10000,
    });

    const olderSteps = evaluateActivity({
      basic: { age: 68 },
      lifestyle: { steps: 6500, exercise: 2 },
    });
    expect(olderSteps.result.observationalStepContext.cohortPlateauRange).toEqual({
      min: 6000,
      max: 8000,
    });

    const teenSteps = evaluateActivity({
      basic: { age: 15 },
      lifestyle: { steps: 9000, exercise: 3 },
    });
    expect(teenSteps.result.observationalStepContext.applicable).toBe(false);
  });
});

describe('evaluateStress, evaluateNutrition, evaluateMedicalConditions', () => {
  it('reports descriptive stress, qualitative nutrition without deficiency inference, and non-diagnostic conditions', () => {
    const stress = evaluateStress({ lifestyle: { stress: 8 } });
    expect(stress.status).toBe('descriptive_only');
    expect(stress.result.value).toBe(8);
    expect(stress.limitations.join(' ')).toMatch(/not a clinically validated/i);

    const nutrition = evaluateNutrition({ nutrition: { diet: 'vegan', sugar: 'medium' } });
    expect(nutrition.status).toBe('qualitative_only');
    expect(nutrition.result.diet).toBe('vegan');
    expect(nutrition.safetyNotes.join(' ')).toMatch(/Never infers.*deficiencies/i);

    const noneConditions = evaluateMedicalConditions({ medical: { conditions: [] } });
    expect(noneConditions.status).toBe('none_reported');

    const withConditions = evaluateMedicalConditions(PROFILE_2_ADULT_MALE_CONDITIONS);
    expect(withConditions.status).toBe('self_reported_context_only');
    expect(withConditions.result.conditions).toEqual(['Diabetes', 'Hypertension']);
  });
});

describe('evaluateAllDomains immutability', () => {
  it('does not mutate the original profile object', () => {
    const original = structuredClone(PROFILE_2_ADULT_MALE_CONDITIONS);
    const snapshot = JSON.stringify(original);

    const results = evaluateAllDomains(original);
    expect(Object.keys(results)).toEqual([
      'profileCompleteness',
      'bmi',
      'bmr',
      'sleep',
      'hydration',
      'activity',
      'stress',
      'nutrition',
      'medicalConditions',
    ]);
    expect(JSON.stringify(original)).toBe(snapshot);
  });
});
