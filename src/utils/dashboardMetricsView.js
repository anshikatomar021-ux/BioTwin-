/**
 * Pure presentation builder for the 6 Dashboard MetricCards.
 * Preserves Phase 1 calculated values for compatibility while preventing misleading
 * clinical status labels, age-blind sleep claims, and unsafe Heart Disease hydration targets.
 */
export function buildDashboardMetricCards(profile, metrics, intelligence) {
  const bmiEval = intelligence?.evaluations?.bmi;
  const sleepEval = intelligence?.evaluations?.sleep;
  const conditions =
    intelligence?.evaluations?.medicalConditions?.result?.conditions ||
    profile?.medical?.conditions ||
    [];
  const hasHeartDisease = conditions.includes('Heart Disease');

  const sleepRef = sleepEval?.result?.recommendedRangeHours;
  const sleepHint = sleepRef
    ? `${profile?.lifestyle?.sleep} h/night · Age ${profile?.basic?.age} ref: ${sleepRef.min}–${sleepRef.max}h`
    : `${profile?.lifestyle?.sleep} h/night · Age-specific ref required`;

  const bmiHint =
    bmiEval?.status === 'evaluated'
      ? `${bmiEval.result.category} (WHO 20+ screening)`
      : 'Adult cutoffs withheld (<20y / missing age)';

  const hydrationCard = hasHeartDisease
    ? {
        key: 'hydration',
        label: 'Drinking Water (Recorded)',
        value: profile?.lifestyle?.water,
        unit: 'L/day',
        status: 'neutral',
        statusLabel: 'FLUID CAUTION',
        hint: 'Legacy hydration percentage suppressed (Heart Disease)',
        formula: 'Follow clinician fluid guidance',
      }
    : {
        key: 'hydration',
        label: 'Drinking Water (Recorded)',
        value: profile?.lifestyle?.water,
        unit: 'L/day',
        status: 'neutral',
        statusLabel: 'ILLUSTRATIVE',
        hint: `Unvalidated Phase 1 ratio: ${metrics.hydrationScore}% (drinking water only)`,
        formula: 'Illustrative 33 mL/kg heuristic',
      };

  return [
    {
      key: 'bioAge',
      label: 'Illustrative Bio Age',
      value: metrics.biologicalAge,
      unit: 'yrs',
      status: 'neutral',
      statusLabel: 'NON-CLINICAL',
      hint: `Chronological: ${profile?.basic?.age}y · Illustrative estimate`,
      formula: 'Phase 1 heuristic (not medical age)',
    },
    {
      key: 'bmi',
      label: 'Body Mass Index',
      value: metrics.bmi,
      unit: 'kg/m²',
      status: 'neutral',
      statusLabel: bmiEval?.status === 'evaluated' ? 'WHO SCREENING' : 'AGE-GATED',
      hint: bmiHint,
      formula: 'm / h² (non-diagnostic)',
    },
    {
      key: 'sleep',
      label: 'Sleep Heuristic (Phase 1)',
      value: metrics.sleepScore,
      unit: '/ 100',
      status: 'neutral',
      statusLabel: 'ILLUSTRATIVE',
      hint: sleepHint,
      formula: 'Unvalidated index · see Phase 2',
    },
    {
      key: 'stress',
      label: 'Stress Self-Rating Index',
      value: metrics.stressScore,
      unit: '/ 100',
      status: 'neutral',
      statusLabel: 'NON-CLINICAL',
      hint: `Self-reported ${profile?.lifestyle?.stress}/10 · Not clinical`,
      formula: 'Phase 1 heuristic (100 - 10s)',
    },
    hydrationCard,
    {
      key: 'activity',
      label: 'Activity Index (Phase 1)',
      value: metrics.activityScore,
      unit: '/ 100',
      status: 'neutral',
      statusLabel: 'ILLUSTRATIVE',
      hint: `${profile?.lifestyle?.steps} steps/day · Not WHO compliance`,
      formula: 'Unvalidated step/day index',
    },
  ];
}
