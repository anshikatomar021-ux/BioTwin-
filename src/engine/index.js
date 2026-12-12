import { normalizeProfile, assessDataCompleteness } from '../utils/profileSchema';
import { evaluateAllDomains } from './domainEvaluators';
import { generateRecommendations } from './recommendationEngine';

export { CLINICAL_REFERENCES } from './clinicalReferences';
export {
  evaluateProfileCompleteness,
  evaluateBMI,
  evaluateBMR,
  evaluateSleep,
  evaluateHydration,
  evaluateActivity,
  evaluateStress,
  evaluateNutrition,
  evaluateMedicalConditions,
  evaluateAllDomains,
} from './domainEvaluators';
export { generateRecommendations } from './recommendationEngine';

export const ENGINE_VERSION = '2A.1';

/**
 * Main Phase 2A intelligence entry point.
 *
 * Pure, React-independent pipeline:
 * 1. Normalizes input using profileSchema.js
 * 2. Assesses data completeness & structural gaps
 * 3. Evaluates supported health/lifestyle domains deterministically
 * 4. Generates conservative, educational recommendations from those evaluations
 */
export function evaluateBioTwinIntelligence(rawProfile) {
  const normalizedProfile = normalizeProfile(rawProfile);
  const completeness = assessDataCompleteness(normalizedProfile);
  const evaluations = evaluateAllDomains(normalizedProfile, completeness);
  const recommendationResult = generateRecommendations({
    normalizedProfile,
    evaluations,
  });

  const uniqueLimitations = Array.from(
    new Set([
      ...completeness.structuralGaps.map((gap) => gap.detail),
      ...Object.values(evaluations).flatMap((ev) => ev.limitations || []),
    ])
  );

  return {
    engineVersion: ENGINE_VERSION,
    isClinicalDiagnostic: false,
    disclaimer: recommendationResult.disclaimer,
    normalizedProfile,
    completeness,
    evaluations,
    recommendations: recommendationResult.recommendations,
    suppressedTopics: recommendationResult.suppressedTopics,
    limitations: uniqueLimitations,
  };
}
