import { describe, it, expect } from 'vitest';
import { computeAllMetrics } from '../calculations';
import { evaluateBioTwinIntelligence } from '../../engine';
import { buildDashboardMetricCards } from '../dashboardMetricsView';

describe('buildDashboardMetricCards legacy presentation safeguards', () => {
  it('never applies misleading OPTIMAL or REVIEW status labels to unvalidated heuristics', () => {
    const profile = {
      basic: { name: 'Elena', age: 26, gender: 'female', height: 165, weight: 58 },
      lifestyle: { exercise: 4, steps: 9200, water: 2.3, sleep: 7.5, stress: 3 },
      medical: { conditions: [] },
      nutrition: { diet: 'mixed', sugar: 'low' },
    };
    const metrics = computeAllMetrics(profile);
    const intelligence = evaluateBioTwinIntelligence(profile);
    const cards = buildDashboardMetricCards(profile, metrics, intelligence);

    for (const card of cards) {
      expect(card.statusLabel).not.toBe('OPTIMAL');
      expect(card.statusLabel).not.toBe('REVIEW');
      expect(card.status).toBe('neutral');
    }

    const bioAgeCard = cards.find((c) => c.key === 'bioAge');
    expect(bioAgeCard.statusLabel).toBe('NON-CLINICAL');
    expect(bioAgeCard.formula).toMatch(/not medical age/i);
  });

  it('suppresses legacy hydration percentage and 33 mL/kg target when Heart Disease is reported', () => {
    const cardiacProfile = {
      basic: { name: 'Clara', age: 68, gender: 'female', height: 160, weight: 64 },
      lifestyle: { exercise: 2, steps: 6500, water: 1.8, sleep: 7.5, stress: 4 },
      medical: { conditions: ['Heart Disease'] },
      nutrition: { diet: 'vegetarian', sugar: 'low' },
    };
    const metrics = computeAllMetrics(cardiacProfile);
    const intelligence = evaluateBioTwinIntelligence(cardiacProfile);
    const cards = buildDashboardMetricCards(cardiacProfile, metrics, intelligence);

    const hydrationCard = cards.find((c) => c.key === 'hydration');
    expect(hydrationCard.value).toBe(1.8);
    expect(hydrationCard.unit).toBe('L/day');
    expect(hydrationCard.statusLabel).toBe('FLUID CAUTION');
    expect(hydrationCard.hint).not.toMatch(/%/);
    expect(hydrationCard.hint).not.toMatch(/33 mL\/kg/i);
    expect(hydrationCard.formula).not.toMatch(/33 mL\/kg/i);
  });

  it('produces age-aware sleep explanations instead of a universal 7–9h claim for every age', () => {
    const teenProfile = {
      basic: { age: 15, gender: 'female', height: 162, weight: 54 },
      lifestyle: { exercise: 3, steps: 8000, water: 1.8, sleep: 7.5, stress: 4 },
      medical: { conditions: [] },
      nutrition: { diet: 'mixed', sugar: 'low' },
    };
    const teenCards = buildDashboardMetricCards(
      teenProfile,
      computeAllMetrics(teenProfile),
      evaluateBioTwinIntelligence(teenProfile)
    );
    const teenSleep = teenCards.find((c) => c.key === 'sleep');
    expect(teenSleep.hint).toContain('Age 15 ref: 8–10h');
    expect(teenSleep.hint).not.toContain('7–9h');
    expect(teenSleep.formula).not.toContain('7–9h');

    const olderProfile = {
      basic: { age: 68, gender: 'male', height: 172, weight: 74 },
      lifestyle: { exercise: 2, steps: 6200, water: 1.8, sleep: 7.5, stress: 4 },
      medical: { conditions: [] },
      nutrition: { diet: 'mixed', sugar: 'low' },
    };
    const olderCards = buildDashboardMetricCards(
      olderProfile,
      computeAllMetrics(olderProfile),
      evaluateBioTwinIntelligence(olderProfile)
    );
    const olderSleep = olderCards.find((c) => c.key === 'sleep');
    expect(olderSleep.hint).toContain('Age 68 ref: 7–8h');
  });
});
