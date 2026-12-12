import { describe, it, expect } from 'vitest';
import { evaluateBioTwinIntelligence } from '../index';

const HEALTHY_ADULT_PROFILE = {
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

const METABOLIC_CONDITION_PROFILE = {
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

const OLDER_CARDIAC_PROFILE = {
  onboardingComplete: true,
  basic: {
    name: 'Clara Chen',
    age: 68,
    gender: 'female',
    height: 160,
    weight: 64,
    bloodGroup: 'B+',
  },
  lifestyle: {
    exercise: 2,
    steps: 6500,
    water: 1.8,
    sleep: 7.5,
    stress: 4,
  },
  medical: { conditions: ['Heart Disease'] },
  nutrition: { diet: 'vegetarian', sugar: 'low' },
};

const INCOMPLETE_OTHER_GENDER_PROFILE = {
  onboardingComplete: true,
  basic: {
    name: 'Alex',
    age: 30,
    gender: 'other',
    height: 172,
    weight: '',
    bloodGroup: 'O+',
  },
  lifestyle: {
    exercise: 0,
    steps: 0,
    water: '',
    sleep: '',
    stress: 5,
  },
  medical: { conditions: [] },
  nutrition: { diet: 'vegan', sugar: 'low' },
};

describe('generateRecommendations via evaluateBioTwinIntelligence', () => {
  it('produces distinct, profile-specific recommendations rather than a generic identical list', () => {
    const healthy = evaluateBioTwinIntelligence(HEALTHY_ADULT_PROFILE);
    const metabolic = evaluateBioTwinIntelligence(METABOLIC_CONDITION_PROFILE);
    const olderCardiac = evaluateBioTwinIntelligence(OLDER_CARDIAC_PROFILE);

    const healthyIds = healthy.recommendations.map((r) => r.id);
    const metabolicIds = metabolic.recommendations.map((r) => r.id);
    const cardiacIds = olderCardiac.recommendations.map((r) => r.id);

    expect(healthyIds).not.toEqual(metabolicIds);
    expect(metabolicIds).not.toEqual(cardiacIds);

    // Healthy adult with 7.5h sleep, 9200 steps, low sugar should NOT get short-sleep, low-steps, or high-sugar warnings
    expect(healthyIds).not.toContain('sleep-below-age-range');
    expect(healthyIds).not.toContain('activity-gradual-movement-expansion');
    expect(healthyIds).not.toContain('nutrition-free-sugar-awareness');
    expect(healthyIds).not.toContain('medical-condition-clinician-context');

    // Metabolic profile SHOULD get condition caution, short-sleep, movement, elevated BMI screening, sugar awareness, and stress recovery
    expect(metabolicIds).toContain('medical-condition-clinician-context');
    expect(metabolicIds).toContain('sleep-below-age-range');
    expect(metabolicIds).toContain('activity-gradual-movement-expansion');
    expect(metabolicIds).toContain('nutrition-free-sugar-awareness');
    expect(metabolicIds).toContain('stress-recovery-practices');
    expect(metabolicIds).toContain('bmi-elevated-screening-context');

    // Older cardiac profile (6500 steps >= 6000 plateau, 2d exercise < 3d balance) gets older-adult balance context & suppresses fluid-increase advice
    expect(cardiacIds).toContain('activity-older-adult-balance-context');
    expect(cardiacIds).not.toContain('hydration-clarify-total-fluid-scope');
    expect(olderCardiac.suppressedTopics.map((s) => s.topic)).toContain(
      'generic_fluid_increase_guidance'
    );
  });

  it('produces data-completion guidance when profile fields or binary sex inputs are missing', () => {
    const incomplete = evaluateBioTwinIntelligence(INCOMPLETE_OTHER_GENDER_PROFILE);
    const ids = incomplete.recommendations.map((r) => r.id);

    expect(ids).toContain('profile-complete-missing-fields');
    expect(ids).toContain('bmr-sex-input-limitation');
    expect(ids).toContain('activity-track-duration-and-intensity');

    const missingRec = incomplete.recommendations.find(
      (r) => r.id === 'profile-complete-missing-fields'
    );
    expect(missingRec.supportingEvidence.missingPaths).toEqual([
      'basic.weight',
      'lifestyle.sleep',
      'lifestyle.water',
    ]);
  });

  it('produces unique recommendations backed by domain evaluation evidence', () => {
    for (const profile of [
      HEALTHY_ADULT_PROFILE,
      METABOLIC_CONDITION_PROFILE,
      OLDER_CARDIAC_PROFILE,
      INCOMPLETE_OTHER_GENDER_PROFILE,
    ]) {
      const output = evaluateBioTwinIntelligence(profile);
      const ids = output.recommendations.map((r) => r.id);
      expect(new Set(ids).size).toBe(ids.length);

      for (const rec of output.recommendations) {
        expect(output.evaluations[rec.domain]).toBeDefined();
        expect(rec.reason.length).toBeGreaterThan(10);
        expect(rec.practicalAction.length).toBeGreaterThan(10);
        expect(rec.limitation.length).toBeGreaterThan(10);
        expect(rec.supportingEvidence).toBeDefined();
        expect(rec.educationalNotice).toMatch(/does not diagnose|replace professional medical advice/i);
      }
    }
  });

  it('never emits diagnostic, prescription, medication, supplement, or calorie-restriction advice', () => {
    const forbiddenPattern =
      /\b(prescribe|prescription|diagnose you|you have diabetes|you have hypertension|take supplements|take b12|calorie deficit|restrict calories|stop taking your medication|medical emergency)\b/i;

    for (const profile of [
      HEALTHY_ADULT_PROFILE,
      METABOLIC_CONDITION_PROFILE,
      OLDER_CARDIAC_PROFILE,
      INCOMPLETE_OTHER_GENDER_PROFILE,
    ]) {
      const output = evaluateBioTwinIntelligence(profile);
      for (const rec of output.recommendations) {
        const combinedText = `${rec.title} ${rec.reason} ${rec.practicalAction} ${rec.limitation}`;
        expect(combinedText).not.toMatch(forbiddenPattern);
      }
    }
  });
});
