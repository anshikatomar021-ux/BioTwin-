// Pure helper functions adapted from the original js/calculations.js
// Preserves the existing calculation logic without introducing unverified medical predictions.

/**
 * Calculates Body Mass Index from weight (kg) and height (cm).
 * Formula: BMI = weight / (height_m^2)
 */
export function calculateBMI(weightKg, heightCm) {
  const weight = parseFloat(weightKg);
  const heightM = parseFloat(heightCm) / 100;

  if (!Number.isFinite(weight) || !Number.isFinite(heightM) || heightM <= 0) {
    return 0;
  }

  return Number((weight / (heightM * heightM)).toFixed(1));
}

/**
 * Maps numeric BMI into a simple readable range label.
 */
export function getBMICategory(bmi) {
  if (!bmi) return 'Pending';
  if (bmi < 18.5) return 'Underweight';
  if (bmi <= 24.9) return 'Optimal Range';
  if (bmi <= 29.9) return 'Elevated';
  return 'High Range';
}

/**
 * Converts nightly sleep hours into a 0-100 score.
 */
export function calculateSleepScore(sleepHours) {
  const sleep = parseFloat(sleepHours);
  if (!Number.isFinite(sleep)) return 0;

  if (sleep >= 7 && sleep <= 9) return 95;
  if (sleep >= 6 && sleep < 7) return 75;
  if (sleep < 6) return Math.max(30, Math.round(sleep * 10));
  return 80; // Oversleeping baseline
}

/**
 * Compares daily water intake (L) against ~33 mL per kg body weight.
 */
export function calculateHydrationScore(waterLiters, weightKg) {
  const water = parseFloat(waterLiters);
  const weight = parseFloat(weightKg);

  if (!Number.isFinite(water) || !Number.isFinite(weight) || weight <= 0) {
    return 0;
  }

  const dailyGoalLiters = weight * 0.033;
  const ratio = water / dailyGoalLiters;
  return Math.min(100, Math.max(0, Math.round(ratio * 100)));
}

/**
 * Combines daily steps and weekly exercise sessions into an activity index (0-100).
 */
export function calculateActivityScore(stepsCount, exerciseDaysPerWeek) {
  const steps = parseInt(stepsCount, 10) || 0;
  const exercise = parseInt(exerciseDaysPerWeek, 10) || 0;

  const score = (steps / 10000) * 60 + (exercise / 5) * 40;
  return Math.min(100, Math.max(0, Math.round(score)));
}

/**
 * Converts self-reported stress (1-10) into a calm/resilience score (0-100).
 */
export function calculateStressScore(stressLevel) {
  const stress = parseInt(stressLevel, 10);
  if (!Number.isFinite(stress)) return 50;

  return Math.min(100, Math.max(0, 100 - stress * 10));
}

/**
 * Computes the overall lifestyle score as the mean of 5 core wellness factors.
 */
export function calculateOverallHealth(profile) {
  const bmi = calculateBMI(profile.basic.weight, profile.basic.height);
  let bmiScore = 100;
  if (bmi < 18.5 || bmi > 25) bmiScore = 70;
  if (bmi > 30) bmiScore = 50;

  const scores = [
    calculateSleepScore(profile.lifestyle.sleep),
    calculateHydrationScore(profile.lifestyle.water, profile.basic.weight),
    calculateActivityScore(profile.lifestyle.steps, profile.lifestyle.exercise),
    calculateStressScore(profile.lifestyle.stress),
    bmiScore,
  ];

  return Math.round(scores.reduce((sum, val) => sum + val, 0) / scores.length);
}

/**
 * Estimates an illustrative wellness-adjusted age relative to chronological age.
 * Note: Educational/UI metric only, not a clinical biological age test.
 */
export function calculateBiologicalAge(profile) {
  const actualAge = parseInt(profile.basic.age, 10) || 28;
  const healthScore = calculateOverallHealth(profile);
  const difference = (75 - healthScore) / 5;

  return Math.max(18, Math.round(actualAge + difference));
}

/**
 * Computes all Phase 1 dashboard metrics in a single object.
 */
export function computeAllMetrics(profile) {
  const bmi = calculateBMI(profile.basic.weight, profile.basic.height);

  return {
    bmi,
    bmiCategory: getBMICategory(bmi),
    sleepScore: calculateSleepScore(profile.lifestyle.sleep),
    hydrationScore: calculateHydrationScore(profile.lifestyle.water, profile.basic.weight),
    activityScore: calculateActivityScore(profile.lifestyle.steps, profile.lifestyle.exercise),
    stressScore: calculateStressScore(profile.lifestyle.stress),
    overallHealth: calculateOverallHealth(profile),
    biologicalAge: calculateBiologicalAge(profile),
  };
}
