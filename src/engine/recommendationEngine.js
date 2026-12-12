import { CLINICAL_REFERENCES } from './clinicalReferences';

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
const EDUCATIONAL_NOTICE =
  'Educational wellness information only; does not diagnose conditions or replace professional medical advice.';

function toRefSummaries(references = []) {
  return references.map((ref) => ({
    id: ref.id,
    name: ref.name,
    shortCitation: ref.shortCitation,
    referenceType: ref.referenceType,
    url: ref.url,
  }));
}

function createRecommendation({
  id,
  domain,
  priority,
  category,
  title,
  reason,
  supportingEvidence,
  practicalAction,
  limitation,
  references = [],
}) {
  return {
    id,
    domain,
    priority,
    category,
    title,
    reason,
    supportingEvidence,
    practicalAction,
    limitation,
    references: toRefSummaries(references),
    educationalNotice: EDUCATIONAL_NOTICE,
  };
}

/**
 * Generates deterministic, conservative, non-prescriptive educational recommendations
 * driven strictly by domain evaluation results.
 */
export function generateRecommendations({ normalizedProfile, evaluations }) {
  if (!evaluations || typeof evaluations !== 'object') {
    throw new Error('generateRecommendations requires domain evaluations.');
  }

  const recommendations = [];
  const suppressedTopics = [];
  const seenIds = new Set();

  const addRec = (rec) => {
    if (!rec || !rec.id || seenIds.has(rec.id)) return;
    seenIds.add(rec.id);
    recommendations.push(rec);
  };

  const age = normalizedProfile?.basic?.age ?? null;
  const conditions = evaluations.medicalConditions?.result?.conditions || [];
  const hasAnyCondition = conditions.length > 0;
  const hasHeartDisease = conditions.includes('Heart Disease');
  const hasDiabetes = conditions.includes('Diabetes');
  const hasHypertension = conditions.includes('Hypertension');
  const hasAsthma = conditions.includes('Asthma');

  // 1. Self-reported medical conditions (conservative caution & conflict suppression)
  if (hasAnyCondition) {
    addRec(
      createRecommendation({
        id: 'medical-condition-clinician-context',
        domain: 'medicalConditions',
        priority: 'high',
        category: 'clinical_caution',
        title: 'Confirm personalized boundaries with your healthcare provider',
        reason: `Self-reported condition marker(s) present (${conditions.join(', ')}), and BioTwin does not capture clinical subtype, severity, or medications.`,
        supportingEvidence: {
          status: evaluations.medicalConditions.status,
          conditions,
        },
        practicalAction:
          'Keep a brief log of your sleep, daily movement, and nutrition habits to review with your clinician so any lifestyle adjustments align with your personal care plan.',
        limitation:
          'Broad condition labels are insufficient to infer clinical status or provide condition-specific medical guidance.',
        references: evaluations.medicalConditions.references,
      })
    );
  }

  if (hasHeartDisease) {
    suppressedTopics.push({
      topic: 'generic_fluid_increase_guidance',
      domain: 'hydration',
      reason:
        'Heart Disease is self-reported; generic fluid-increase suggestions are suppressed because certain cardiac conditions require clinician-directed fluid limits.',
    });
  }

  // 2. Profile completeness & missing core inputs
  const completenessEval = evaluations.profileCompleteness;
  const missingFields = completenessEval?.result?.missingFields || [];
  if (missingFields.length > 0) {
    const missingNames = missingFields.map((item) => item.label);
    addRec(
      createRecommendation({
        id: 'profile-complete-missing-fields',
        domain: 'profileCompleteness',
        priority: completenessEval.result.isMinimallyCompleteForBaseline ? 'medium' : 'high',
        category: 'data_completion',
        title: 'Provide missing baseline profile inputs',
        reason: `${missingFields.length} core profile field(s) are currently missing or out of valid range.`,
        supportingEvidence: {
          status: completenessEval.status,
          enteredCount: completenessEval.availableInputs.enteredCount,
          totalCoreFields: completenessEval.availableInputs.totalCoreFields,
          missingPaths: missingFields.map((item) => item.path),
        },
        practicalAction: `Complete the missing fields (${missingNames.join(', ')}) so BioTwin can evaluate those domains accurately instead of leaving them unassessed.`,
        limitation:
          'Domain evaluators return insufficient data rather than estimating missing personal measurements.',
        references: [],
      })
    );
  }

  // 3. BMI evaluation rules (strictly age-gated)
  const bmiEval = evaluations.bmi;
  if (bmiEval?.status === 'age_specific_reference_required' || bmiEval?.status === 'transitional_age_reference') {
    addRec(
      createRecommendation({
        id: 'bmi-under-20-growth-reference',
        domain: 'bmi',
        priority: 'low',
        category: 'data_completion',
        title: 'Use age- and sex-specific growth charts under age 20',
        reason: `At age ${age}, adult BMI cutoffs do not apply; raw BMI (${bmiEval.result.value} kg/m²) requires WHO BMI-for-age Z-score tables with exact age in months.`,
        supportingEvidence: {
          status: bmiEval.status,
          bmi: bmiEval.result.value,
          age,
        },
        practicalAction:
          'If you want an accurate growth-reference interpretation, ask a clinician or pediatrician to plot weight and height on age-in-months growth charts.',
        limitation:
          'BioTwin Phase 2A does not embed pediatric/adolescent LMS tables or capture exact age in months.',
        references: bmiEval.references,
      })
    );
  } else if (bmiEval?.status === 'evaluated') {
    const bmiVal = bmiEval.result.value;
    const bmiCat = bmiEval.result.category;
    if (bmiCat === 'Underweight') {
      addRec(
        createRecommendation({
          id: 'bmi-underweight-educational-context',
          domain: 'bmi',
          priority: 'medium',
          category: 'educational_lifestyle',
          title: 'Discuss screening BMI below 18.5 kg/m² in full clinical context',
          reason: `BMI (${bmiVal} kg/m²) falls in the WHO adult Underweight screening band (<18.5 kg/m²).`,
          supportingEvidence: {
            status: bmiEval.status,
            bmi: bmiVal,
            category: bmiCat,
          },
          practicalAction:
            'Consider discussing weight history, appetite, and overall body composition with a healthcare professional rather than relying on BMI alone.',
          limitation:
            'BMI does not distinguish low lean mass from normal slender build or establish health status on its own.',
          references: bmiEval.references,
        })
      );
    } else if (bmiVal >= 25.0) {
      addRec(
        createRecommendation({
          id: 'bmi-elevated-screening-context',
          domain: 'bmi',
          priority: 'medium',
          category: 'educational_lifestyle',
          title: 'Interpret BMI alongside body composition and daily habits',
          reason: `BMI (${bmiVal} kg/m²) falls in the WHO adult "${bmiCat}" screening band (>=25.0 kg/m²).`,
          supportingEvidence: {
            status: bmiEval.status,
            bmi: bmiVal,
            category: bmiCat,
          },
          practicalAction:
            'Pair this screening ratio with regular physical movement, balanced whole foods, and waist or clinician assessments rather than focusing on weight numbers alone.',
          limitation:
            'BMI cannot distinguish muscle mass from adipose tissue or diagnose metabolic risk by itself.',
          references: bmiEval.references,
        })
      );
    }
  }

  // 4. BMR applicability & missing sex/age handling
  const bmrEval = evaluations.bmr;
  if (bmrEval?.status === 'insufficient_data') {
    const genderVal = bmrEval.availableInputs?.gender;
    if (genderVal === 'other' || genderVal === null) {
      addRec(
        createRecommendation({
          id: 'bmr-sex-input-limitation',
          domain: 'bmr',
          priority: 'low',
          category: 'data_completion',
          title: 'Mifflin-St Jeor resting energy estimate withheld',
          reason:
            genderVal === 'other'
              ? 'Mifflin-St Jeor uses binary sex constants (+5 or -161) and is intentionally withheld when "other" is selected.'
              : 'Required biological sex, age, height, or weight is unavailable for Mifflin-St Jeor.',
          supportingEvidence: {
            status: bmrEval.status,
            gender: genderVal,
          },
          practicalAction:
            'Focus on non-formula lifestyle habits (sleep regularity, enjoyable daily movement, whole foods) or consult a registered dietitian if you need individualized energy-expenditure testing.',
          limitation: 'BioTwin never guesses or substitutes unvalidated sex constants.',
          references: bmrEval.references,
        })
      );
    }
  } else if (bmrEval?.status === 'computed_with_age_extrapolation_caveat') {
    addRec(
      createRecommendation({
        id: 'bmr-age-extrapolation-notice',
        domain: 'bmr',
        priority: 'low',
        category: 'educational_lifestyle',
        title: 'Treat resting energy estimate cautiously above age 78',
        reason: `Age ${age} exceeds the 19–78 validation population of the Mifflin-St Jeor study, so the ${bmrEval.result.value} kcal/day figure is an extrapolation.`,
        supportingEvidence: {
          status: bmrEval.status,
          bmrKcalPerDay: bmrEval.result.value,
          age,
        },
        practicalAction:
          'Use this figure strictly as rough educational context and prioritize maintaining strength, appetite, and protein-rich meals with clinician or dietitian input.',
        limitation:
          'Resting energy equations do not capture muscle mass changes in older adulthood and are never used to set calorie restrictions.',
        references: bmrEval.references,
      })
    );
  }

  // 5. Sleep recommendations (only when outside age-appropriate reference window)
  const sleepEval = evaluations.sleep;
  if (sleepEval?.status === 'evaluated') {
    const { value: sleepHours, alignment, recommendedRangeHours } = sleepEval.result;
    if (alignment === 'below_reference_range') {
      addRec(
        createRecommendation({
          id: 'sleep-below-age-range',
          domain: 'sleep',
          priority: 'high',
          category: 'educational_lifestyle',
          title: 'Build a steadier wind-down routine for longer nightly sleep',
          reason: `Reported sleep (${sleepHours} h/night) is below the ${recommendedRangeHours.min}–${recommendedRangeHours.max} h reference window for age ${age}.`,
          supportingEvidence: {
            status: sleepEval.status,
            sleepHours,
            alignment,
            recommendedRangeHours,
            age,
          },
          practicalAction:
            'Try keeping a consistent wake time, dimming screens 30–60 minutes before bed, and shifting bedtime earlier in small 15–20 minute steps.',
          limitation:
            'Sleep duration alone cannot identify sleep quality issues or sleep disorders; discuss persistent short sleep with a healthcare professional.',
          references: sleepEval.references,
        })
      );
    } else if (alignment === 'above_reference_range') {
      addRec(
        createRecommendation({
          id: 'sleep-above-age-range',
          domain: 'sleep',
          priority: 'medium',
          category: 'educational_lifestyle',
          title: 'Observe daytime energy alongside longer sleep duration',
          reason: `Reported sleep (${sleepHours} h/night) is above the typical ${recommendedRangeHours.min}–${recommendedRangeHours.max} h reference window for age ${age}.`,
          supportingEvidence: {
            status: sleepEval.status,
            sleepHours,
            alignment,
            recommendedRangeHours,
            age,
          },
          practicalAction:
            'Track whether you feel rested on waking and maintain a regular sleep-wake schedule; mention persistent fatigue or unrefreshing long sleep to a clinician.',
          limitation:
            'Longer sleep can reflect individual variation, recovery from prior sleep debt, or unassessed health factors.',
          references: sleepEval.references,
        })
      );
    }
  }

  // 6. Activity & step context recommendations
  const activityEval = evaluations.activity;
  if (activityEval?.status === 'partially_evaluable') {
    const { stepsPerDay, exerciseDaysPerWeek, observationalStepContext } = activityEval.result;

    // Data completion recommendation for WHO 2020 duration & intensity gap
    addRec(
      createRecommendation({
        id: 'activity-track-duration-and-intensity',
        domain: 'activity',
        priority: 'medium',
        category: 'data_completion',
        title: 'Track exercise session minutes, intensity, and muscle-strengthening days',
        reason:
          'BioTwin captures steps/day and exercise days/week only, which is insufficient to evaluate WHO 2020 physical activity guidelines.',
        supportingEvidence: {
          whoGuidelineComplianceStatus: activityEval.result.whoGuidelineComplianceStatus,
          stepsPerDay,
          exerciseDaysPerWeek,
        },
        practicalAction:
          'Note approximate minutes per session, whether breathing feels light/moderate/vigorous, and how many days include muscle-strengthening activities.',
        limitation:
          'Daily step counts cannot substitute for WHO duration, intensity, or resistance-training guidelines.',
        references: activityEval.references,
      })
    );

    const lowStepsAdult =
      observationalStepContext?.applicable &&
      stepsPerDay !== null &&
      stepsPerDay < observationalStepContext.cohortPlateauRange.min;
    const lowExerciseFreq = exerciseDaysPerWeek !== null && exerciseDaysPerWeek < 2;

    // Internal UI sorting heuristic only (4,000 steps is NOT a WHO or clinical threshold)
    const INTERNAL_LOW_STEP_PRIORITY_CUTOFF = 4000;

    if (lowStepsAdult || lowExerciseFreq) {
      const cautiousPacingNote =
        hasHeartDisease || hasHypertension || hasAsthma
          ? ' Because you self-reported a cardiovascular, blood-pressure, or respiratory condition, progress gradually and follow any pacing or medical-clearance advice from your clinician.'
          : '';

      const olderAdultBalanceNote =
        age !== null && age >= 65
          ? ' For adults 65+, WHO 2020 also highlights multicomponent balance and functional strength activities on 3+ days/week as safety permits.'
          : '';

      addRec(
        createRecommendation({
          id: 'activity-gradual-movement-expansion',
          domain: 'activity',
          priority:
            stepsPerDay !== null && stepsPerDay < INTERNAL_LOW_STEP_PRIORITY_CUTOFF
              ? 'high'
              : 'medium',
          category: 'educational_lifestyle',
          title: 'Add short, approachable bouts of daily movement',
          reason: `Current inputs (${stepsPerDay ?? '—'} steps/day, ${exerciseDaysPerWeek ?? '—'} exercise days/week) suggest room for gentle, regular movement.`,
          supportingEvidence: {
            stepsPerDay,
            exerciseDaysPerWeek,
            observationalCohortRange: observationalStepContext?.cohortPlateauRange || null,
          },
          practicalAction: `Start with brief 10–15 minute walks or light mobility sessions on most days and build up gradually at a comfortable pace.${cautiousPacingNote}${olderAdultBalanceNote}`,
          limitation:
            'Observational step ranges are population context only, not mandatory targets; WHO compliance remains unverified without duration and intensity.',
          references: activityEval.references,
        })
      );
    } else if (age !== null && age >= 65 && exerciseDaysPerWeek !== null && exerciseDaysPerWeek < 3) {
      addRec(
        createRecommendation({
          id: 'activity-older-adult-balance-context',
          domain: 'activity',
          priority: 'medium',
          category: 'educational_lifestyle',
          title: 'Include gentle balance and functional strength routines',
          reason: `At age ${age} with ${exerciseDaysPerWeek} structured exercise day(s)/week, WHO 2020 highlights multicomponent balance and strength work on 3+ days/week.`,
          supportingEvidence: {
            age,
            exerciseDaysPerWeek,
            stepsPerDay,
          },
          practicalAction:
            'Explore clinician-approved, low-impact balance and leg-strength exercises (such as supported heel-to-toe stands or chair sit-to-stands) to support everyday stability.',
          limitation: 'Exercise type and balance capability are not currently recorded in BioTwin.',
          references: [CLINICAL_REFERENCES.WHO_PHYSICAL_ACTIVITY_2020],
        })
      );
    }
  }

  // 7. Hydration scope clarification (respecting Heart Disease suppression)
  const hydrationEval = evaluations.hydration;
  if (hydrationEval?.status === 'descriptive_with_scope_limitation' && !hasHeartDisease) {
    addRec(
      createRecommendation({
        id: 'hydration-clarify-total-fluid-scope',
        domain: 'hydration',
        priority: 'low',
        category: 'data_completion',
        title: 'Consider all beverages and food moisture alongside plain water',
        reason: `Recorded water (${hydrationEval.result.value} L/day) reflects drinking water only, which cannot represent total daily fluid intake.`,
        supportingEvidence: {
          drinkingWaterLitersPerDay: hydrationEval.result.value,
          comparisonStatus: hydrationEval.result.comparisonStatus,
        },
        practicalAction:
          'When reviewing daily hydration, keep in mind tea, milk, soups, and water-rich fruits/vegetables alongside plain water, and use thirst and pale-yellow urine as everyday practical cues.',
        limitation:
          'Population Adequate Intakes (IOM/EFSA) cover total water from all beverages and food and are not individualized fluid prescriptions.',
        references: hydrationEval.references,
      })
    );
  }

  // 8. Qualitative nutrition & free-sugar context
  const nutritionEval = evaluations.nutrition;
  if (nutritionEval?.status === 'qualitative_only') {
    const { diet, sugar } = nutritionEval.result;
    if (sugar === 'high' || sugar === 'medium') {
      addRec(
        createRecommendation({
          id: 'nutrition-free-sugar-awareness',
          domain: 'nutrition',
          priority: sugar === 'high' && hasDiabetes ? 'high' : sugar === 'high' ? 'medium' : 'low',
          category: 'educational_lifestyle',
          title: 'Check common sources of free sugars in drinks and packaged foods',
          reason: `Qualitative sugar intake is recorded as "${sugar}"${hasDiabetes ? ' alongside self-reported Diabetes' : ''}.`,
          supportingEvidence: {
            diet,
            sugar,
            hasDiabetes,
          },
          practicalAction: hasDiabetes
            ? 'Review sweetened drinks, syrups, and snack labels and discuss personalized carbohydrate and sugar goals with your clinician or dietitian.'
            : 'Read nutrition labels for added sugars in beverages, sauces, and snacks, and swap sweetened drinks for unsweetened options or whole fruit where practical.',
          limitation:
            'WHO (<10% / <5% energy) guidelines apply to quantitative free-sugar intake; qualitative answers cannot measure grams or calorie share.',
          references: nutritionEval.references,
        })
      );
    }

    if (diet === 'vegan' || diet === 'vegetarian') {
      addRec(
        createRecommendation({
          id: 'nutrition-plant-forward-planning',
          domain: 'nutrition',
          priority: 'low',
          category: 'educational_lifestyle',
          title: 'Plan varied plant-forward meals and periodic lab check-ins',
          reason: `Dietary pattern is recorded as "${diet}", and BioTwin does not capture food variety or blood biomarkers.`,
          supportingEvidence: {
            diet,
            status: nutritionEval.status,
          },
          practicalAction:
            'Aim for a wide variety of legumes, whole grains, nuts, seeds, and vegetables, and review whether routine lab checks are appropriate with a healthcare provider or dietitian.',
          limitation:
            'BioTwin never infers nutrient deficiencies or recommends supplements from dietary pattern labels alone.',
          references: [],
        })
      );
    }
  }

  // 9. Perceived stress context (descriptive only)
  const stressEval = evaluations.stress;
  if (stressEval?.status === 'descriptive_only' && stressEval.result.value >= 7) {
    addRec(
      createRecommendation({
        id: 'stress-recovery-practices',
        domain: 'stress',
        priority: 'medium',
        category: 'educational_lifestyle',
        title: 'Build brief daily recovery pauses for higher perceived stress',
        reason: `Self-reported stress is ${stressEval.result.value}/10 (${stressEval.result.descriptiveBand}).`,
        supportingEvidence: {
          perceivedStressRating: stressEval.result.value,
          descriptiveBand: stressEval.result.descriptiveBand,
        },
        practicalAction:
          'Schedule short 5-minute breathing breaks, gentle outdoor walks, or protected screen-free downtime, and consider speaking with a healthcare or mental-health professional if high stress persists.',
        limitation:
          'The 1–10 slider is a non-clinical self-rating and cannot evaluate clinical stress or anxiety disorders.',
        references: stressEval.references,
      })
    );
  }

  recommendations.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

  return {
    disclaimer: EDUCATIONAL_NOTICE,
    recommendations,
    suppressedTopics,
  };
}
