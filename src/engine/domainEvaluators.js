import { normalizeProfile, assessDataCompleteness } from '../utils/profileSchema';
import {
  getReferenceList,
  WHO_ADULT_BMI_BANDS,
  HYDRATION_POPULATION_CONTEXT,
} from './clinicalReferences';

function ensureNormalized(profile) {
  return normalizeProfile(profile);
}

function getAdultBmiCategory(bmi) {
  const match = WHO_ADULT_BMI_BANDS.find((band) => bmi < band.maxExclusive);
  return match ? match.category : null;
}

/**
 * 1. Profile completeness & structural data gaps.
 */
export function evaluateProfileCompleteness(profile, existingReport = null) {
  const normalized = ensureNormalized(profile);
  const report = existingReport || assessDataCompleteness(normalized);

  return {
    domain: 'profileCompleteness',
    label: 'Profile Data Completeness',
    availableInputs: {
      enteredCount: report.enteredCount,
      totalCoreFields: report.totalCoreFields,
      enteredFields: report.enteredFields,
    },
    status: report.missingFields.length === 0 ? 'evaluated' : 'incomplete_profile',
    result: {
      value: report.completenessRatio,
      unit: 'ratio (0-1)',
      category: report.isMinimallyCompleteForBaseline
        ? 'Minimally complete for basic anthropometric screening'
        : 'Missing core baseline fields',
      summary: `${report.enteredCount} of ${report.totalCoreFields} core fields provided; ${report.structuralGaps.length} structural measurement gaps identified.`,
      isMinimallyCompleteForBaseline: report.isMinimallyCompleteForBaseline,
      missingFields: report.missingFields,
      structuralGaps: report.structuralGaps,
    },
    derivation:
      'Counts core profile fields that passed type and bounds normalization without falling back to null.',
    missingInformation: [
      ...report.missingFields.map((item) => `${item.path}: ${item.reason}`),
      ...report.structuralGaps.map((gap) => `${gap.code}: ${gap.detail}`),
    ],
    references: [],
    limitations: [
      'Field completeness reflects questionnaire entry only, not clinical data validity or lab verification.',
    ],
    safetyNotes: [
      'Missing fields are never imputed with hidden defaults during Phase 2A domain evaluation.',
    ],
  };
}

/**
 * 2. Body Mass Index (BMI) with strict age-specific reference boundaries.
 */
export function evaluateBMI(profile) {
  const normalized = ensureNormalized(profile);
  const { age, height, weight } = normalized.basic;

  const missingInformation = [];
  if (height === null) missingInformation.push('Height (cm) is missing or invalid.');
  if (weight === null) missingInformation.push('Weight (kg) is missing or invalid.');
  if (age === null) {
    missingInformation.push('Age (years) is missing; needed to determine adult (>=20) vs. under-20 reference applicability.');
  }

  if (height === null || weight === null) {
    return {
      domain: 'bmi',
      label: 'Body Mass Index (BMI)',
      availableInputs: { age, heightCm: height, weightKg: weight },
      status: 'insufficient_data',
      result: {
        value: null,
        unit: 'kg/m²',
        category: null,
        classificationApplied: false,
        summary: 'Cannot compute BMI without valid height and weight.',
      },
      derivation: 'BMI requires finite height (cm) > 0 and weight (kg) > 0.',
      missingInformation,
      references: getReferenceList(['WHO_ADULT_BMI', 'WHO_GROWTH_REF_5_19']),
      limitations: [
        'Height and weight are required to compute BMI = weight_kg / (height_m)^2.',
      ],
      safetyNotes: ['BMI alone never establishes individual health status or disease diagnosis.'],
    };
  }

  const heightMeters = height / 100;
  const bmi = Number((weight / (heightMeters * heightMeters)).toFixed(1));

  if (age === null) {
    return {
      domain: 'bmi',
      label: 'Body Mass Index (BMI)',
      availableInputs: { age, heightCm: height, weightKg: weight },
      status: 'insufficient_data',
      result: {
        value: bmi,
        unit: 'kg/m²',
        category: null,
        classificationApplied: false,
        summary: `Computed raw BMI ${bmi} kg/m², but age is missing so neither adult cutoffs (>=20y) nor under-20 growth references can be safely applied.`,
      },
      derivation: `BMI = ${weight} / (${height} / 100)^2 = ${weight} / ${heightMeters}^2 = ${bmi} kg/m². Classification withheld because age is missing.`,
      missingInformation,
      references: getReferenceList(['WHO_ADULT_BMI', 'WHO_GROWTH_REF_5_19']),
      limitations: [
        'Adult WHO BMI categories apply only to ages 20+.',
        'BMI does not measure body composition or fat distribution.',
      ],
      safetyNotes: ['Do not apply adult cutoffs when age is unknown.'],
    };
  }

  if (age < 5) {
    return {
      domain: 'bmi',
      label: 'Body Mass Index (BMI)',
      availableInputs: { age, heightCm: height, weightKg: weight },
      status: 'age_specific_reference_required',
      result: {
        value: bmi,
        unit: 'kg/m²',
        category: null,
        classificationApplied: false,
        summary: `Computed raw BMI ${bmi} kg/m² for age ${age} (<5 years). Neither adult BMI cutoffs nor the WHO 2007 5–19 years school-age reference apply under age 5.`,
      },
      derivation: `BMI = ${weight} / (${height} / 100)^2 = ${weight} / ${heightMeters}^2 = ${bmi} kg/m². Adult and 5–19 growth cutoffs intentionally withheld for age ${age} (<5).`,
      missingInformation: [
        'Exact age in months, biological sex, and WHO Child Growth Standards (0–5 years) are required for early-childhood growth evaluation.',
      ],
      references: [],
      limitations: [
        'Adult WHO cutoffs (20+) and WHO 2007 growth reference tables (5–19 years) are not applicable below age 5.',
        'BMI does not distinguish lean mass from body fat.',
      ],
      safetyNotes: [
        'Early-childhood growth assessment should be interpreted by a pediatric clinician using age-in-months 0–5 child growth standards.',
      ],
    };
  }

  if (age < 18) {
    return {
      domain: 'bmi',
      label: 'Body Mass Index (BMI)',
      availableInputs: { age, heightCm: height, weightKg: weight },
      status: 'age_specific_reference_required',
      result: {
        value: bmi,
        unit: 'kg/m²',
        category: null,
        classificationApplied: false,
        summary: `Computed raw BMI ${bmi} kg/m² for age ${age}. Adult BMI categories are not applied below age 20; WHO 2007 BMI-for-age Z-scores are required.`,
      },
      derivation: `BMI = ${weight} / (${height} / 100)^2 = ${weight} / ${heightMeters}^2 = ${bmi} kg/m². Adult cutoffs intentionally withheld for age ${age} (<18).`,
      missingInformation: [
        'Exact age in months, biological sex, and embedded WHO 2007 5–19 years LMS Z-score tables are required for adolescent BMI-for-age classification.',
      ],
      references: getReferenceList(['WHO_GROWTH_REF_5_19']),
      limitations: [
        'Fixed adult WHO cutoffs (18.5 / 25 / 30) are invalid for growing children and adolescents.',
        'BMI does not distinguish lean mass from body fat.',
      ],
      safetyNotes: [
        'Adolescent growth assessment should be interpreted by a pediatric clinician using sex- and age-in-months growth charts.',
      ],
    };
  }

  if (age < 20) {
    return {
      domain: 'bmi',
      label: 'Body Mass Index (BMI)',
      availableInputs: { age, heightCm: height, weightKg: weight },
      status: 'transitional_age_reference',
      result: {
        value: bmi,
        unit: 'kg/m²',
        category: null,
        classificationApplied: false,
        summary: `Computed raw BMI ${bmi} kg/m² at transitional age ${age} (18–19 years). Adult WHO cutoffs are reserved for age 20+, as WHO 5–19 BMI-for-age references extend through age 19.`,
      },
      derivation: `BMI = ${weight} / (${height} / 100)^2 = ${weight} / ${heightMeters}^2 = ${bmi} kg/m². Transitional age (18–19) flagged without applying adult cutoffs.`,
      missingInformation: [
        'Exact age in months and WHO 2007 5–19 BMI-for-age LMS tables if assessing on the pediatric/adolescent continuum.',
      ],
      references: getReferenceList(['WHO_GROWTH_REF_5_19', 'WHO_ADULT_BMI']),
      limitations: [
        'Ages 18–19 sit in the transition between WHO 5–19 growth charts and WHO 20+ adult classifications.',
        'BMI does not measure body composition or visceral adiposity.',
      ],
      safetyNotes: ['BMI alone never establishes an individual’s health status.'],
    };
  }

  const category = getAdultBmiCategory(bmi);

  return {
    domain: 'bmi',
    label: 'Body Mass Index (BMI)',
    availableInputs: { age, heightCm: height, weightKg: weight },
    status: 'evaluated',
    result: {
      value: bmi,
      unit: 'kg/m²',
      category,
      classificationApplied: true,
      summary: `BMI ${bmi} kg/m² falls in the WHO adult "${category}" screening band (age ${age} >= 20).`,
    },
    derivation: `BMI = ${weight} / (${height} / 100)^2 = ${weight} / ${heightMeters}^2 = ${bmi} kg/m², mapped against WHO adult fixed cutoffs (<18.5, 18.5–24.9, 25.0–29.9, 30.0–34.9, 35.0–39.9, >=40.0).`,
    missingInformation: [
      'Waist circumference, body fat percentage, and ethnic-specific threshold context are not recorded.',
    ],
    references: getReferenceList(['WHO_ADULT_BMI']),
    limitations: [
      'Does not distinguish muscle mass from adipose tissue.',
      'Does not indicate visceral vs. subcutaneous fat distribution.',
      'Ethnic differences in metabolic risk at a given BMI are not captured.',
    ],
    safetyNotes: [
      'BMI is a population screening ratio only and never establishes individual health status or diagnoses disease risk on its own.',
    ],
  };
}

/**
 * 3. Basal Metabolic Rate (BMR) via Mifflin-St Jeor (1990).
 */
export function evaluateBMR(profile) {
  const normalized = ensureNormalized(profile);
  const { age, gender, binaryBiologicalSex, height, weight } = normalized.basic;

  const missingInformation = [];
  if (age === null) missingInformation.push('Age (years) is missing.');
  if (height === null) missingInformation.push('Height (cm) is missing.');
  if (weight === null) missingInformation.push('Weight (kg) is missing.');
  if (binaryBiologicalSex === null) {
    missingInformation.push(
      gender === 'other'
        ? 'Gender is recorded as "other"; binary biological sex (+5 / -161) is not inferred.'
        : 'Biological sex selection (male or female) is missing.'
    );
  }

  if (age === null || height === null || weight === null || binaryBiologicalSex === null) {
    return {
      domain: 'bmr',
      label: 'Basal Metabolic Rate (Mifflin-St Jeor)',
      availableInputs: { age, gender, binaryBiologicalSex, heightCm: height, weightKg: weight },
      status: 'insufficient_data',
      result: {
        value: null,
        unit: 'kcal/day',
        category: null,
        extrapolatedBeyondValidationAge: false,
        summary: 'Cannot compute Mifflin-St Jeor BMR without age, height, weight, and explicit male or female biological sex.',
      },
      derivation:
        'Mifflin-St Jeor requires weight (kg), height (cm), age (years), and a binary sex constant (+5 male, -161 female).',
      missingInformation,
      references: getReferenceList(['MIFFLIN_ST_JEOR_1990']),
      limitations: [
        'Never infers biological sex when gender is "other" or missing.',
      ],
      safetyNotes: ['Do not substitute unvalidated sex constants or estimate calorie targets without required inputs.'],
    };
  }

  if (age < 19) {
    return {
      domain: 'bmr',
      label: 'Basal Metabolic Rate (Mifflin-St Jeor)',
      availableInputs: { age, gender, binaryBiologicalSex, heightCm: height, weightKg: weight },
      status: 'not_applicable_for_age',
      result: {
        value: null,
        unit: 'kcal/day',
        category: null,
        extrapolatedBeyondValidationAge: false,
        summary: `Mifflin-St Jeor estimate withheld for age ${age}; the 1990 validation cohort covered adults aged 19–78 years.`,
      },
      derivation: `Age ${age} is below the Mifflin-St Jeor adult validation minimum (19 years).`,
      missingInformation: [
        'Pediatric/adolescent resting energy equations are outside this adult model.',
      ],
      references: getReferenceList(['MIFFLIN_ST_JEOR_1990']),
      limitations: ['Equation is not validated for children or adolescents under age 19.'],
      safetyNotes: ['Energy requirements during adolescent growth should be assessed by a qualified clinician or pediatric dietitian.'],
    };
  }

  const sexConstant = binaryBiologicalSex === 'male' ? 5 : -161;
  const rawBmr = 10 * weight + 6.25 * height - 5 * age + sexConstant;
  const bmr = Number(rawBmr.toFixed(2));
  const extrapolatedBeyondValidationAge = age > 78;

  return {
    domain: 'bmr',
    label: 'Basal Metabolic Rate (Mifflin-St Jeor)',
    availableInputs: { age, gender, binaryBiologicalSex, heightCm: height, weightKg: weight },
    status: extrapolatedBeyondValidationAge
      ? 'computed_with_age_extrapolation_caveat'
      : 'evaluated',
    result: {
      value: bmr,
      unit: 'kcal/day',
      category: extrapolatedBeyondValidationAge
        ? 'Extrapolated above 19–78 validation age range'
        : 'Within 19–78 validation age range',
      extrapolatedBeyondValidationAge,
      summary: extrapolatedBeyondValidationAge
        ? `Estimated resting BMR is ${bmr} kcal/day, flagged as age extrapolation because age ${age} exceeds the 19–78 validation study cohort.`
        : `Estimated resting BMR is ${bmr} kcal/day (Mifflin-St Jeor, within 19–78 validation age range).`,
    },
    derivation: `BMR = (10 * ${weight}) + (6.25 * ${height}) - (5 * ${age}) ${sexConstant >= 0 ? `+ ${sexConstant}` : `- ${Math.abs(sexConstant)}`} = ${bmr} kcal/day.`,
    missingInformation: [
      'Lean body mass, thyroid/hormonal status, and total daily activity energy expenditure are not measured.',
    ],
    references: getReferenceList(['MIFFLIN_ST_JEOR_1990']),
    limitations: [
      'Estimates resting energy expenditure only (not Total Daily Energy Expenditure).',
      'Does not incorporate lean muscle mass vs. fat mass.',
      ...(extrapolatedBeyondValidationAge
        ? [`Age ${age} is above the original Mifflin-St Jeor 1990 study range (19–78 years); accuracy is unverified in older adults >78.`]
        : []),
    ],
    safetyNotes: [
      'Predictive BMR equations carry individual variance and must not be used to prescribe calorie restrictions.',
    ],
  };
}

/**
 * 4. Sleep Duration Evaluation against AASM & NSF age-specific references.
 */
export function evaluateSleep(profile) {
  const normalized = ensureNormalized(profile);
  const { age } = normalized.basic;
  const { sleep } = normalized.lifestyle;

  const missingInformation = [];
  if (sleep === null) missingInformation.push('Nightly sleep duration (hours) is missing.');
  if (age === null) missingInformation.push('Age (years) is missing; needed for age-specific sleep duration brackets.');

  if (sleep === null || age === null) {
    return {
      domain: 'sleep',
      label: 'Sleep Duration',
      availableInputs: { age, sleepHours: sleep },
      status: 'insufficient_data',
      result: {
        value: sleep,
        unit: sleep !== null ? 'hours/night' : null,
        category: null,
        alignment: null,
        recommendedRangeHours: null,
        summary:
          sleep === null
            ? 'Cannot evaluate sleep duration without reported nightly sleep hours.'
            : `Reported ${sleep} hours/night, but age is missing so age-specific AASM/NSF sleep brackets cannot be selected.`,
      },
      derivation: 'Requires both nightly sleep hours and age to match age-stratified AASM/NSF duration ranges.',
      missingInformation,
      references: getReferenceList([
        'AASM_PEDIATRIC_SLEEP_2016',
        'AASM_SRS_ADULT_SLEEP_2015',
        'NSF_SLEEP_DURATION_2015',
      ]),
      limitations: [
        'Self-reported duration does not measure sleep quality, continuity, or sleep disorders.',
      ],
      safetyNotes: ['Persistent sleep difficulty or daytime sleepiness warrants discussion with a healthcare professional.'],
    };
  }

  if (age < 1) {
    return {
      domain: 'sleep',
      label: 'Sleep Duration',
      availableInputs: { age, sleepHours: sleep },
      status: 'not_applicable_for_age',
      result: {
        value: sleep,
        unit: 'hours/night',
        category: null,
        alignment: null,
        recommendedRangeHours: null,
        summary: `Reported ${sleep} h/night for age ${age} (<1 year). Pediatric sleep brackets for ages 1–18 do not apply to infants under 1 year; exact age in months is required.`,
      },
      derivation: `Age ${age} is below the 1-year minimum supported by year-based BioTwin sleep brackets; infant sleep recommendations require age in months.`,
      missingInformation: [
        'Exact infant age in months (e.g., 0–3 months vs. 4–11 months) is not captured in BioTwin.',
      ],
      references: [],
      limitations: [
        'Year-based AASM/NSF childhood brackets (1–18 years) cannot be safely applied below age 1.',
      ],
      safetyNotes: ['Infant sleep patterns should be discussed with a pediatrician using age-in-months guidance.'],
    };
  }

  let recommendedRangeHours;
  let bracketLabel;
  let refIds;
  let alignment;

  if (age < 3) {
    recommendedRangeHours = { min: 11, max: 14 };
    bracketLabel = 'Toddlers (1–2 years, AASM Pediatric & NSF)';
    refIds = ['AASM_PEDIATRIC_SLEEP_2016', 'NSF_SLEEP_DURATION_2015'];
    alignment = sleep < 11 ? 'below_reference_range' : sleep > 14 ? 'above_reference_range' : 'within_reference_range';
  } else if (age < 6) {
    recommendedRangeHours = { min: 10, max: 13 };
    bracketLabel = 'Preschoolers (3–5 years, AASM Pediatric & NSF)';
    refIds = ['AASM_PEDIATRIC_SLEEP_2016', 'NSF_SLEEP_DURATION_2015'];
    alignment = sleep < 10 ? 'below_reference_range' : sleep > 13 ? 'above_reference_range' : 'within_reference_range';
  } else if (age < 13) {
    recommendedRangeHours = { min: 9, max: 12 };
    bracketLabel = 'School-age (6–12 years, AASM Pediatric)';
    refIds = ['AASM_PEDIATRIC_SLEEP_2016'];
    alignment = sleep < 9 ? 'below_reference_range' : sleep > 12 ? 'above_reference_range' : 'within_reference_range';
  } else if (age < 18) {
    recommendedRangeHours = { min: 8, max: 10 };
    bracketLabel = 'Teenagers (13–17 years, AASM Pediatric 13–18)';
    refIds =
      age === 13
        ? ['AASM_PEDIATRIC_SLEEP_2016']
        : ['AASM_PEDIATRIC_SLEEP_2016', 'NSF_SLEEP_DURATION_2015'];
    alignment = sleep < 8 ? 'below_reference_range' : sleep > 10 ? 'above_reference_range' : 'within_reference_range';
  } else if (age === 18) {
    recommendedRangeHours = { min: 7, max: 10 };
    bracketLabel = 'Transitional age 18 (AASM 13–18: 8–10 h; AASM/SRS adult: >=7 h; NSF 18–25: 7–9 h)';
    refIds = ['AASM_PEDIATRIC_SLEEP_2016', 'AASM_SRS_ADULT_SLEEP_2015', 'NSF_SLEEP_DURATION_2015'];
    alignment =
      sleep < 7
        ? 'below_reference_range'
        : sleep > 10
          ? 'above_reference_range'
          : 'transitional_age_range';
  } else if (age <= 60) {
    recommendedRangeHours = { min: 7, max: 9 };
    bracketLabel = 'Adults (19–60 years: AASM >=7 h; NSF 7–9 h)';
    refIds = ['AASM_SRS_ADULT_SLEEP_2015', 'NSF_SLEEP_DURATION_2015'];
    alignment = sleep < 7 ? 'below_reference_range' : sleep > 9 ? 'above_reference_range' : 'within_reference_range';
  } else if (age < 65) {
    recommendedRangeHours = { min: 7, max: 9 };
    bracketLabel = 'Adults (61–64 years, NSF 26–64 bracket: 7–9 h)';
    refIds = ['NSF_SLEEP_DURATION_2015'];
    alignment = sleep < 7 ? 'below_reference_range' : sleep > 9 ? 'above_reference_range' : 'within_reference_range';
  } else {
    recommendedRangeHours = { min: 7, max: 8 };
    bracketLabel = 'Older Adults (65+ years, NSF 7–8 h)';
    refIds = ['NSF_SLEEP_DURATION_2015'];
    alignment = sleep < 7 ? 'below_reference_range' : sleep > 8 ? 'above_reference_range' : 'within_reference_range';
  }

  return {
    domain: 'sleep',
    label: 'Sleep Duration',
    availableInputs: { age, sleepHours: sleep },
    status: 'evaluated',
    result: {
      value: sleep,
      unit: 'hours/night',
      category: bracketLabel,
      alignment,
      recommendedRangeHours,
      summary: `Reported ${sleep} h/night compared against ${bracketLabel}: ${alignment.replace(/_/g, ' ')}.`,
    },
    derivation: `Compares user-reported ${sleep} hours/night directly to the ${recommendedRangeHours.min}–${recommendedRangeHours.max} h reference window for age ${age} (no arbitrary percentage score).`,
    missingInformation: [
      'Sleep quality, wake frequency, sleep onset latency, and daytime fatigue are not captured.',
    ],
    references: getReferenceList(refIds),
    limitations: [
      'Self-reported duration does not capture sleep disorders (e.g., sleep apnea or insomnia) or weekend catch-up patterns.',
    ],
    safetyNotes: ['Individual sleep needs can vary; discuss persistent short or excessive sleep with a clinician.'],
  };
}

/**
 * 5. Hydration Context (drinking water only — never equated to total water AI).
 */
export function evaluateHydration(profile) {
  const normalized = ensureNormalized(profile);
  const { age, gender, binaryBiologicalSex } = normalized.basic;
  const { water } = normalized.lifestyle;
  const { conditions } = normalized.medical;

  const hasHeartDisease = conditions.includes('Heart Disease');
  const missingInformation = [
    'Intake of other beverages (milk, tea, coffee, soups, juices) and water from food (~20% of total water in dietary surveys) is not captured.',
    'Ambient climate, sweat rate, and exercise fluid losses are not captured.',
  ];

  if (water === null) {
    missingInformation.unshift('Self-reported drinking water intake (L/day) is missing.');
    return {
      domain: 'hydration',
      label: 'Drinking Water Intake Context',
      availableInputs: { drinkingWaterLitersPerDay: null, age, gender, binaryBiologicalSex },
      status: 'insufficient_data',
      result: {
        value: null,
        unit: 'L/day (drinking water only)',
        inputScope: 'self_reported_drinking_water_only',
        comparisonStatus: 'insufficient_data',
        populationContext: null,
        summary: 'Drinking water intake is missing.',
      },
      derivation: 'Requires finite drinking water intake (L/day).',
      missingInformation,
      references: getReferenceList(['IOM_WATER_DRI_2005', 'EFSA_WATER_DRV_2010']),
      limitations: ['Drinking water logs cannot represent total hydration status.'],
      safetyNotes: hasHeartDisease
        ? ['Heart Disease is self-reported; follow clinician-specified fluid guidance rather than generic fluid rules.']
        : [],
    };
  }

  let populationContext = null;
  let comparisonStatus = 'incompatible_intake_scope';

  if (age === null || binaryBiologicalSex === null) {
    comparisonStatus = 'insufficient_demographic_reference';
    if (age === null) missingInformation.push('Age is missing for age-grouped IOM/EFSA population context.');
    if (binaryBiologicalSex === null) {
      missingInformation.push(
        gender === 'other'
          ? 'IOM/EFSA total-water reference tables are stratified by male/female sex and are not inferred for "other".'
          : 'Biological sex is missing for IOM/EFSA population context.'
      );
    }
  } else if (age < 9) {
    comparisonStatus = 'outside_table_age_range';
  } else {
    const iomBracket = age <= 13 ? '9-13' : age <= 18 ? '14-18' : '19+';
    const efsaBracket = age <= 13 ? '9-13' : '14+';
    populationContext = {
      note: 'Total water Adequate Intake (AI) covers ALL beverages plus moisture from food (~80% beverages / ~20% food in population surveys); these are survey medians, not individual prescriptions.',
      iomTotalWaterLiters: HYDRATION_POPULATION_CONTEXT.iomTotalWaterLiters[iomBracket][binaryBiologicalSex],
      efsaTotalWaterLiters: HYDRATION_POPULATION_CONTEXT.efsaTotalWaterLiters[efsaBracket][binaryBiologicalSex],
    };
  }

  return {
    domain: 'hydration',
    label: 'Drinking Water Intake Context',
    availableInputs: {
      drinkingWaterLitersPerDay: water,
      age,
      gender,
      binaryBiologicalSex,
    },
    status: 'descriptive_with_scope_limitation',
    result: {
      value: water,
      unit: 'L/day (drinking water only)',
      inputScope: 'self_reported_drinking_water_only',
      comparisonStatus,
      populationContext,
      summary: `Recorded ${water} L/day of drinking water only. This input excludes other beverages and food moisture, so it cannot be treated as total hydration or directly compared as equivalent to total-water AI.`,
    },
    derivation:
      'Reports user-entered drinking water (L/day) verbatim without computing an arbitrary hydration percentage or universal target.',
    missingInformation,
    references: getReferenceList(['IOM_WATER_DRI_2005', 'EFSA_WATER_DRV_2010']),
    limitations: [
      'Profile water field captures plain drinking water only, not total water from all beverages and food.',
      'IOM and EFSA Adequate Intakes are population survey benchmarks under temperate conditions, not individualized clinical targets.',
    ],
    safetyNotes: hasHeartDisease
      ? [
          'Heart Disease is self-reported: certain cardiac conditions require clinician-managed fluid restrictions. Do not apply generic fluid-increase goals.',
        ]
      : ['Individual fluid needs vary with heat, activity, diet moisture, and medical history.'],
  };
}

/**
 * 6. Physical Activity & Daily Step Context.
 */
export function evaluateActivity(profile) {
  const normalized = ensureNormalized(profile);
  const { age } = normalized.basic;
  const { steps, exercise } = normalized.lifestyle;

  const missingInformation = [
    'Session duration (minutes/week) is not collected.',
    'Activity intensity (moderate vs. vigorous) and activity type (aerobic, muscle-strengthening, balance) are not collected.',
  ];
  if (steps === null) missingInformation.unshift('Daily steps count is missing.');
  if (exercise === null) missingInformation.unshift('Weekly exercise days (0–7) is missing.');

  if (steps === null && exercise === null) {
    return {
      domain: 'activity',
      label: 'Physical Activity & Daily Steps',
      availableInputs: { age, stepsPerDay: null, exerciseDaysPerWeek: null },
      status: 'insufficient_data',
      result: {
        stepsPerDay: null,
        exerciseDaysPerWeek: null,
        whoGuidelineComplianceStatus: 'insufficient_data',
        observationalStepContext: null,
        summary: 'Neither daily steps nor weekly exercise days are available.',
      },
      derivation: 'Requires daily steps and/or weekly exercise days, plus duration and intensity for WHO guidelines.',
      missingInformation,
      references: getReferenceList(['WHO_PHYSICAL_ACTIVITY_2020', 'PALUCH_STEPS_META_2022']),
      limitations: ['Cannot evaluate physical activity without recorded inputs.'],
      safetyNotes: [],
    };
  }

  let whoStructuralReference = null;
  if (age !== null) {
    if (age < 18) {
      whoStructuralReference =
        'WHO 2020 (ages 5–17): >=60 min/day average moderate-to-vigorous aerobic activity plus >=3 days/week vigorous/muscle- & bone-strengthening.';
    } else if (age < 65) {
      whoStructuralReference =
        'WHO 2020 (ages 18–64): 150–300 min/week moderate or 75–150 min/week vigorous aerobic activity plus >=2 days/week muscle strengthening.';
    } else {
      whoStructuralReference =
        'WHO 2020 (ages 65+): 150–300 min/week moderate or 75–150 min/week vigorous aerobic activity, >=2 days/week strengthening, plus >=3 days/week multicomponent balance & functional training.';
    }
  }

  let observationalStepContext = null;
  if (steps !== null) {
    if (age === null) {
      observationalStepContext = {
        applicable: false,
        cohortPlateauRange: null,
        note: 'Age is missing; adult observational step-count cohort ranges (<60y vs. >=60y) cannot be matched.',
      };
    } else if (age < 18) {
      observationalStepContext = {
        applicable: false,
        cohortPlateauRange: null,
        note: 'Paluch et al. (2022) pooled adult cohorts (18+); adult mortality step-count plateaus do not apply under age 18.',
      };
    } else {
      const plateauRange = age >= 60 ? { min: 6000, max: 8000 } : { min: 8000, max: 10000 };
      observationalStepContext = {
        applicable: true,
        cohortPlateauRange: plateauRange,
        note: `In Paluch et al. (2022) observational adult cohorts, all-cause mortality risk leveled off around ${plateauRange.min.toLocaleString()}–${plateauRange.max.toLocaleString()} steps/day for ages ${age >= 60 ? '60+' : '<60'}. This is observational population context only, NOT a mandatory goal or measure of WHO guideline compliance.`,
      };
    }
  }

  return {
    domain: 'activity',
    label: 'Physical Activity & Daily Steps',
    availableInputs: { age, stepsPerDay: steps, exerciseDaysPerWeek: exercise },
    status: 'partially_evaluable',
    result: {
      stepsPerDay: steps,
      exerciseDaysPerWeek: exercise,
      whoGuidelineComplianceStatus: 'insufficient_data',
      whoStructuralReference,
      observationalStepContext,
      summary: `Recorded ${steps ?? '—'} steps/day and ${exercise ?? '—'} exercise days/week. WHO 2020 guideline compliance cannot be determined because session duration and intensity are missing.`,
    },
    derivation:
      'Reports user-entered daily steps and weekly exercise frequency transparently while withholding WHO guideline compliance due to missing minutes/week and intensity.',
    missingInformation,
    references: getReferenceList(['WHO_PHYSICAL_ACTIVITY_2020', 'PALUCH_STEPS_META_2022']),
    limitations: [
      'Steps alone cannot verify WHO aerobic duration (minutes/week), intensity, or muscle-strengthening/balance guidelines.',
      'Observational step-mortality meta-analysis reflects cohort associations rather than individualized clinical targets.',
    ],
    safetyNotes: [
      'Increase activity gradually and follow clinician guidance if chronic cardiovascular, metabolic, or respiratory symptoms are present.',
    ],
  };
}

/**
 * 7. Perceived Stress Self-Rating (descriptive only, non-clinical).
 */
export function evaluateStress(profile) {
  const normalized = ensureNormalized(profile);
  const { stress } = normalized.lifestyle;

  if (stress === null) {
    return {
      domain: 'stress',
      label: 'Self-Reported Perceived Stress',
      availableInputs: { perceivedStressRating: null },
      status: 'insufficient_data',
      result: {
        value: null,
        unit: '1–10 self-rating',
        descriptiveBand: null,
        summary: 'Perceived stress rating (1–10) is missing.',
      },
      derivation: 'Requires an integer self-rating between 1 and 10.',
      missingInformation: ['Self-reported stress rating (1–10) is missing.'],
      references: getReferenceList(['BIOTWIN_SUBJECTIVE_STRESS_ASSUMPTION']),
      limitations: ['No stress input available.'],
      safetyNotes: [],
    };
  }

  const descriptiveBand =
    stress <= 3
      ? 'Lower self-reported load (1–3)'
      : stress <= 6
        ? 'Moderate self-reported load (4–6)'
        : 'Higher self-reported load (7–10)';

  return {
    domain: 'stress',
    label: 'Self-Reported Perceived Stress',
    availableInputs: { perceivedStressRating: stress },
    status: 'descriptive_only',
    result: {
      value: stress,
      unit: '1–10 self-rating',
      descriptiveBand,
      summary: `User-reported perceived stress is ${stress}/10 (${descriptiveBand}). This is a subjective UI rating, not a clinical assessment.`,
    },
    derivation: `Reflects user-reported ${stress}/10 grouped into BioTwin descriptive bands (1–3, 4–6, 7–10) without fabricating a percentage resilience score.`,
    missingInformation: [
      'Validated stress/mental-health questionnaires (e.g., PSS-10, GAD-7), stressors, and coping context are not collected.',
    ],
    references: getReferenceList(['BIOTWIN_SUBJECTIVE_STRESS_ASSUMPTION']),
    limitations: [
      'Single-item 1–10 slider is not a clinically validated stress or anxiety instrument.',
    ],
    safetyNotes: [
      'Cannot diagnose stress disorders or mental health conditions; seek professional support for persistent distress.',
    ],
  };
}

/**
 * 8. Qualitative Nutrition Baseline (never infers nutritional deficiencies).
 */
export function evaluateNutrition(profile) {
  const normalized = ensureNormalized(profile);
  const { diet, sugar } = normalized.nutrition;

  const missingInformation = [
    'Total daily energy (kcal), macronutrients, fiber, sodium, and quantitative grams of free sugars are not captured.',
  ];
  if (diet === null) missingInformation.unshift('Dietary pattern selection is missing.');
  if (sugar === null) missingInformation.unshift('Qualitative sugar intake selection is missing.');

  if (diet === null && sugar === null) {
    return {
      domain: 'nutrition',
      label: 'Qualitative Nutrition Baseline',
      availableInputs: { diet: null, sugar: null },
      status: 'insufficient_data',
      result: {
        diet: null,
        sugar: null,
        summary: 'Neither dietary pattern nor qualitative sugar intake is available.',
      },
      derivation: 'Requires user-entered diet pattern and/or sugar intake category.',
      missingInformation,
      references: getReferenceList(['WHO_SUGARS_2015']),
      limitations: ['No dietary inputs available.'],
      safetyNotes: [],
    };
  }

  return {
    domain: 'nutrition',
    label: 'Qualitative Nutrition Baseline',
    availableInputs: { diet, sugar },
    status: 'qualitative_only',
    result: {
      diet,
      sugar,
      summary: `Recorded dietary pattern "${diet ?? 'unspecified'}" and qualitative sugar intake "${sugar ?? 'unspecified'}". Quantitative nutrient intake and deficiencies cannot be inferred from these selections.`,
    },
    derivation:
      'Reports user-selected qualitative dietary labels directly without assigning arbitrary nutrition scores or inferring micronutrient deficiencies.',
    missingInformation,
    references: getReferenceList(['WHO_SUGARS_2015']),
    limitations: [
      'WHO free-sugars thresholds (<10% strong / <5% conditional of total energy) require quantitative intake data and cannot be verified from qualitative categories.',
      'Dietary pattern labels (mixed/vegetarian/vegan) do not indicate meal quality or nutrient adequacy.',
    ],
    safetyNotes: [
      'Never infers vitamin, mineral, or macronutrient deficiencies from dietary labels or qualitative sugar answers.',
    ],
  };
}

/**
 * 9. Self-Reported Medical Conditions (strictly conservative, non-diagnostic).
 */
export function evaluateMedicalConditions(profile) {
  const normalized = ensureNormalized(profile);
  const { conditions } = normalized.medical;

  if (conditions.length === 0) {
    return {
      domain: 'medicalConditions',
      label: 'Self-Reported Medical Conditions',
      availableInputs: { conditions: [] },
      status: 'none_reported',
      result: {
        conditions: [],
        count: 0,
        summary: 'No medical conditions were selected in the self-reported profile.',
      },
      derivation: 'Reads deduplicated medical.conditions array from the normalized profile.',
      missingInformation: [
        'Absence of checked conditions does not verify absence of medical diagnoses, medications, or clinical history.',
      ],
      references: getReferenceList(['BIOTWIN_CONDITION_CAUTION_ASSUMPTION']),
      limitations: [
        'Onboarding lists only four broad checkboxes (Diabetes, Hypertension, Asthma, Heart Disease) and does not ask "none" vs. "prefer not to disclose".',
      ],
      safetyNotes: [],
    };
  }

  return {
    domain: 'medicalConditions',
    label: 'Self-Reported Medical Conditions',
    availableInputs: { conditions },
    status: 'self_reported_context_only',
    result: {
      conditions,
      count: conditions.length,
      summary: `Self-reported condition marker(s): ${conditions.join(', ')}. Clinical subtype, severity, medications, and labs are unknown.`,
    },
    derivation: 'Reports only the exact deduplicated conditions entered by the user without inferring severity or treatment.',
    missingInformation: [
      'Clinical subtype (e.g., Type 1 vs. Type 2 diabetes, specific cardiac diagnosis), severity, current medications, and laboratory values are not captured.',
    ],
    references: getReferenceList(['BIOTWIN_CONDITION_CAUTION_ASSUMPTION']),
    limitations: [
      'Broad condition names alone are insufficient for condition-specific clinical advice.',
    ],
    safetyNotes: [
      'Do not diagnose, infer severity, infer medications, or override clinician-directed nutrition, fluid, or exercise limits.',
    ],
  };
}

/**
 * Evaluates all supported Phase 2A domains deterministically for a given profile.
 */
export function evaluateAllDomains(profile, completenessReport = null) {
  const normalized = ensureNormalized(profile);
  const completeness = completenessReport || assessDataCompleteness(normalized);

  return {
    profileCompleteness: evaluateProfileCompleteness(normalized, completeness),
    bmi: evaluateBMI(normalized),
    bmr: evaluateBMR(normalized),
    sleep: evaluateSleep(normalized),
    hydration: evaluateHydration(normalized),
    activity: evaluateActivity(normalized),
    stress: evaluateStress(normalized),
    nutrition: evaluateNutrition(normalized),
    medicalConditions: evaluateMedicalConditions(normalized),
  };
}
