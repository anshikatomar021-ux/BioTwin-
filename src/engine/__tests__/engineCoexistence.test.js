import { describe, it, expect } from 'vitest';
import { computeAllMetrics } from '../../utils/calculations';
import { migrateProfile } from '../../utils/profileSchema';
import { evaluateBioTwinIntelligence } from '../index';

describe('Phase 1 and Phase 2A coexistence', () => {
  it('runs Phase 2A alongside Phase 1 without altering Phase 1 metric outputs or mutating profile state', () => {
    const phase1Profile = {
      onboardingComplete: true,
      basic: {
        name: 'John Doe',
        age: 28,
        gender: 'male',
        height: 175,
        weight: 82,
        bloodGroup: 'O+',
      },
      lifestyle: {
        exercise: 2,
        steps: 3200,
        water: 1.5,
        sleep: 5.5,
        stress: 7,
      },
      medical: { conditions: ['Diabetes'] },
      nutrition: { diet: 'mixed', sugar: 'high' },
      timeline: [
        {
          id: 1,
          date: 'Dec 10, 2026',
          title: 'BioTwin Initialized',
          description: 'Baseline captured.',
          isHealthy: true,
        },
      ],
    };

    const originalSnapshot = JSON.stringify(phase1Profile);

    // Phase 1 metrics before migration / Phase 2A evaluation
    const phase1MetricsBefore = computeAllMetrics(phase1Profile);

    // Run schema migration + Phase 2A intelligence engine
    const migrated = migrateProfile(phase1Profile, { now: '2026-12-10T18:00:00.000Z' });
    const intelligence = evaluateBioTwinIntelligence(migrated);

    // Phase 1 metrics after running Phase 2A on both original and migrated objects
    const phase1MetricsAfter = computeAllMetrics(phase1Profile);
    const phase1MetricsFromMigrated = computeAllMetrics(migrated);

    expect(phase1MetricsBefore).toEqual({
      bmi: 26.8,
      bmiCategory: 'Elevated',
      sleepScore: 55,
      hydrationScore: 55,
      activityScore: 35,
      stressScore: 30,
      overallHealth: 49,
      biologicalAge: 33,
    });
    expect(phase1MetricsAfter).toEqual(phase1MetricsBefore);
    expect(phase1MetricsFromMigrated).toEqual(phase1MetricsBefore);

    // Original profile object was never mutated
    expect(JSON.stringify(phase1Profile)).toBe(originalSnapshot);

    // Phase 2A intelligence ran independently and flagged clinical safety disclaimer
    expect(intelligence.isClinicalDiagnostic).toBe(false);
    expect(intelligence.evaluations.bmi.result.value).toBe(26.8);
    expect(intelligence.evaluations.bmr.result.value).toBe(1778.75);
  });

  it('handles null, undefined, and severely incomplete profiles without crashing', () => {
    for (const edgeProfile of [null, undefined, {}, { basic: { age: '', weight: 'bad' } }]) {
      const intelligence = evaluateBioTwinIntelligence(edgeProfile);
      expect(intelligence.isClinicalDiagnostic).toBe(false);
      expect(intelligence.evaluations.bmi.status).toBe('insufficient_data');
      expect(intelligence.evaluations.bmr.status).toBe('insufficient_data');
      expect(intelligence.recommendations.length).toBeGreaterThan(0);
    }
  });
});
