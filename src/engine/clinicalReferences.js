/**
 * Centralized registry of authoritative clinical/public-health references,
 * observational research context, and transparent BioTwin product assumptions.
 *
 * Every entry explicitly separates established clinical/public-health sources
 * from observational research and internal educational heuristics.
 */

export const CLINICAL_REFERENCES = Object.freeze({
  WHO_ADULT_BMI: Object.freeze({
    id: 'WHO_ADULT_BMI',
    name: 'WHO Adult Body Mass Index (BMI) Classification',
    shortCitation: 'World Health Organization (WHO), Obesity and Overweight Fact Sheet',
    organization: 'World Health Organization',
    year: 2024,
    referenceType: 'established_clinical_reference',
    url: 'https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight',
    applicablePopulation: 'Adults aged 20 years and older (fixed BMI = weight_kg / height_m^2 thresholds)',
    whereNotApplicable:
      'Does not apply to children or adolescents under 20 years (who require age- and sex-specific BMI-for-age growth charts). May misclassify muscular athletes, sarcopenic older adults, pregnant individuals, and populations with differing body-fat risk profiles (e.g., Asian-Pacific thresholds).',
    assumptions: [
      'Uses total body mass relative to height squared as a population-level screening proxy.',
    ],
    limitations: [
      'Does not distinguish lean muscle mass, bone density, or water from adipose tissue.',
      'Does not capture visceral vs. subcutaneous fat distribution.',
      'BMI alone never establishes an individual clinical health status or diagnosis.',
    ],
  }),

  WHO_GROWTH_REF_5_19: Object.freeze({
    id: 'WHO_GROWTH_REF_5_19',
    name: 'WHO Growth Reference Data for 5–19 Years (BMI-for-Age)',
    shortCitation: 'WHO Reference 2007 (5–19 years, 61–228 months)',
    organization: 'World Health Organization',
    year: 2007,
    referenceType: 'established_clinical_reference',
    url: 'https://www.who.int/tools/growth-reference-data-for-5to19-years',
    applicablePopulation: 'School-aged children and adolescents aged 5 to 19 years',
    whereNotApplicable:
      'Cannot be computed accurately without exact age in months, biological sex, and embedded WHO LMS Z-score tables.',
    assumptions: [
      'Child and adolescent adiposity changes physiologically with growth and differs by sex.',
    ],
    limitations: [
      'BioTwin Phase 2A captures integer age in years only and does not embed WHO LMS percentile tables, so adolescent BMI classification is intentionally withheld.',
    ],
  }),

  MIFFLIN_ST_JEOR_1990: Object.freeze({
    id: 'MIFFLIN_ST_JEOR_1990',
    name: 'Mifflin-St Jeor Resting Energy Expenditure Equation',
    shortCitation: 'Mifflin MD, St Jeor ST, et al. Am J Clin Nutr. 1990;51(2):241-247 (PMID: 2305711)',
    organization: 'American Journal of Clinical Nutrition',
    year: 1990,
    referenceType: 'established_clinical_reference',
    url: 'https://pubmed.ncbi.nlm.nih.gov/2305711/',
    applicablePopulation: 'Healthy normal-weight and obese adults aged 19–78 years (n = 498)',
    whereNotApplicable:
      'Not validated for individuals under age 19. Ages above 78 exceed the original 19–78 study cohort and represent age extrapolation. Cannot be applied when binary biological sex (+5 male / -161 female) is unknown or recorded as "other".',
    assumptions: [
      'Assumes resting, post-absorptive conditions and average body composition for height, weight, age, and binary sex.',
    ],
    limitations: [
      'Original sample had limited ethnic diversity (predominantly Caucasian) and no participants over age 78.',
      'Does not measure lean body mass vs. fat mass, thyroid/hormonal conditions, medications, or metabolic adaptation.',
      'Estimates resting BMR only, not Total Daily Energy Expenditure (TDEE).',
    ],
  }),

  AASM_PEDIATRIC_SLEEP_2016: Object.freeze({
    id: 'AASM_PEDIATRIC_SLEEP_2016',
    name: 'AASM Pediatric Consensus Sleep Duration Recommendations',
    shortCitation: 'Paruthi S, et al. J Clin Sleep Med. 2016;12(6):785-786 (PMID: 27250809)',
    organization: 'American Academy of Sleep Medicine',
    year: 2016,
    referenceType: 'established_clinical_reference',
    url: 'https://pubmed.ncbi.nlm.nih.gov/27250809/',
    applicablePopulation:
      'Pediatric populations: 1–2 years (11–14 h/24h), 3–5 years (10–13 h/24h), 6–12 years (9–12 h/24h), and 13–18 years (8–10 h/24h)',
    whereNotApplicable:
      'Does not apply to adults 19+ (use adult consensus statements); infants 4–12 months require age in months (12–16 h/24h).',
    assumptions: ['Refers to habitual total sleep per 24 hours on a regular basis.'],
    limitations: [
      'Duration alone does not measure sleep quality, sleep fragmentation, disorders, or daytime impairment.',
    ],
  }),

  AASM_SRS_ADULT_SLEEP_2015: Object.freeze({
    id: 'AASM_SRS_ADULT_SLEEP_2015',
    name: 'AASM & SRS Adult Consensus Sleep Duration Statement',
    shortCitation: 'Watson NF, et al. Sleep / J Clin Sleep Med. 2015 (PMID: 26039963)',
    organization: 'American Academy of Sleep Medicine & Sleep Research Society',
    year: 2015,
    referenceType: 'established_clinical_reference',
    url: 'https://pubmed.ncbi.nlm.nih.gov/26039963/',
    applicablePopulation: 'Adults aged 18–60 years (7 or more hours per night regularly)',
    whereNotApplicable:
      'Panel specifically addressed adults aged 18–60; age 18 also overlaps pediatric 13–18 consensus (8–10 h).',
    assumptions: ['Assumes healthy adult physiology without acute sleep debt or illness recovery.'],
    limitations: [
      'Self-reported hours do not assess sleep architecture, insomnia, sleep apnea, or circadian misalignment.',
    ],
  }),

  NSF_SLEEP_DURATION_2015: Object.freeze({
    id: 'NSF_SLEEP_DURATION_2015',
    name: 'National Sleep Foundation Sleep Time Duration Recommendations',
    shortCitation: 'Hirshkowitz M, et al. Sleep Health. 2015;1(1):40-43 (PMID: 25737987)',
    organization: 'National Sleep Foundation',
    year: 2015,
    referenceType: 'established_clinical_reference',
    url: 'https://pubmed.ncbi.nlm.nih.gov/25737987/',
    applicablePopulation:
      'Age-stratified lifespan brackets including Teens 14–17 (8–10 h), Young Adults 18–25 (7–9 h), Adults 26–64 (7–9 h), and Older Adults 65+ (7–8 h)',
    whereNotApplicable: 'Individual sleep requirements can vary around expert-panel ranges.',
    assumptions: ['Evaluates typical habitual nightly sleep duration.'],
    limitations: [
      'Duration alone does not confirm restorative sleep or screen for sleep disorders.',
    ],
  }),

  WHO_PHYSICAL_ACTIVITY_2020: Object.freeze({
    id: 'WHO_PHYSICAL_ACTIVITY_2020',
    name: 'WHO Guidelines on Physical Activity and Sedentary Behaviour',
    shortCitation: 'World Health Organization (2020), ISBN 9789240015128',
    organization: 'World Health Organization',
    year: 2020,
    referenceType: 'established_clinical_reference',
    url: 'https://www.who.int/publications/i/item/9789240015128',
    applicablePopulation:
      'Children/adolescents 5–17 years (>=60 min/day avg MVPA + >=3d/wk muscle/bone strengthening), Adults 18–64 (150–300 min/wk moderate or 75–150 min/wk vigorous + >=2d/wk muscle strengthening), Older adults 65+ (same + >=3d/wk multicomponent balance & strength)',
    whereNotApplicable:
      'Cannot be directly evaluated from daily step counts or exercise days/week alone without session duration (minutes) and intensity.',
    assumptions: [
      'Guideline attainment requires measuring weekly aerobic minutes, intensity, and strengthening/balance frequency.',
    ],
    limitations: [
      'BioTwin onboarding lacks session duration, intensity, and resistance/balance activity type, preventing evaluation of WHO compliance.',
      'Individuals with chronic conditions should adapt activity progressively and follow clinician clearance if complications exist.',
    ],
  }),

  PALUCH_STEPS_META_2022: Object.freeze({
    id: 'PALUCH_STEPS_META_2022',
    name: 'Daily Steps and All-Cause Mortality Meta-Analysis (Observational Context)',
    shortCitation: 'Paluch AE, et al. Steps for Health Collaborative. Lancet Public Health. 2022 (PMID: 35247352)',
    organization: 'The Lancet Public Health (15-Cohort Meta-Analysis)',
    year: 2022,
    referenceType: 'observational_cohort_research',
    url: 'https://pubmed.ncbi.nlm.nih.gov/35247352/',
    applicablePopulation:
      'Adults aged 18+ in pooled observational cohorts (n = 47,471; mortality plateau around 8,000–10,000 steps/day for <60y and 6,000–8,000 steps/day for >=60y)',
    whereNotApplicable:
      'Not applicable to children/adolescents (<18 years). Not a clinical prescription, mandatory target, or measure of WHO physical-activity guideline compliance.',
    assumptions: [
      'Based on device-measured step counts in observational cohorts.',
    ],
    limitations: [
      'Observational association cannot prove causality or eliminate residual confounding.',
      'Device models vary across cohorts, and step counts do not capture non-ambulatory exercise or strength training.',
    ],
  }),

  IOM_WATER_DRI_2005: Object.freeze({
    id: 'IOM_WATER_DRI_2005',
    name: 'National Academies / IOM Dietary Reference Intakes for Total Water',
    shortCitation: 'Institute of Medicine (2005), Dietary Reference Intakes for Water, Potassium, Sodium, Chloride, and Sulfate',
    organization: 'National Academies of Sciences, Engineering, and Medicine',
    year: 2005,
    referenceType: 'established_clinical_reference',
    url: 'https://nap.nationalacademies.org/catalog/10925',
    applicablePopulation:
      'Healthy US/Canadian populations under temperate conditions: Total water AI (beverages + food moisture) — Boys 9–13: 2.4 L, Girls 9–13: 2.1 L; Boys 14–18: 3.3 L, Girls 14–18: 2.3 L; Adult Men 19+: 3.7 L, Adult Women 19+: 2.7 L (~80% typically from beverages, ~20% from food)',
    whereNotApplicable:
      'Does not apply as a direct benchmark for plain drinking water alone when other beverages and food moisture are unrecorded. Does not apply to individuals on clinician-prescribed fluid restrictions (e.g., certain heart failure or kidney conditions).',
    assumptions: [
      'Adequate Intakes (AIs) reflect observed population survey medians in temperate climates with moderate activity, not strict physiological minimums.',
    ],
    limitations: [
      'BioTwin collects self-reported drinking water (L/day) only, which is incompatible in scope with total water AIs.',
      'Individual fluid needs shift markedly with heat, humidity, sweat loss, diet moisture, and medical conditions.',
    ],
  }),

  EFSA_WATER_DRV_2010: Object.freeze({
    id: 'EFSA_WATER_DRV_2010',
    name: 'EFSA Scientific Opinion on Dietary Reference Values for Water',
    shortCitation: 'EFSA NDA Panel. EFSA Journal. 2010;8(3):1459',
    organization: 'European Food Safety Authority',
    year: 2010,
    referenceType: 'established_clinical_reference',
    url: 'https://www.efsa.europa.eu/en/efsajournal/pub/1459',
    applicablePopulation:
      'Healthy European populations under moderate temperature and physical activity: Total water AI — Ages 9–13: 2.1 L (boys), 1.9 L (girls); Ages 14+ & Adults: 2.5 L (males), 2.0 L (females)',
    whereNotApplicable:
      'Incompatible with plain drinking-water-only logs that exclude other beverages and food moisture; inapplicable under fluid-restricted medical regimens.',
    assumptions: ['Assumes ~80% of total water comes from all beverages and ~20% from food moisture.'],
    limitations: [
      'Population-level Adequate Intake under temperate conditions, not an individualized prescription.',
    ],
  }),

  WHO_SUGARS_2015: Object.freeze({
    id: 'WHO_SUGARS_2015',
    name: 'WHO Guideline: Sugars Intake for Adults and Children',
    shortCitation: 'World Health Organization (2015), ISBN 9789241549028',
    organization: 'World Health Organization',
    year: 2015,
    referenceType: 'established_clinical_reference',
    url: 'https://www.who.int/publications/i/item/9789241549028',
    applicablePopulation:
      'Adults and children: Strong recommendation to keep free sugars <10% of total energy intake; conditional recommendation <5% for additional benefit',
    whereNotApplicable:
      'Applies to free sugars (added sugars, syrups, honey, fruit juices), NOT intrinsic sugars naturally present in whole fruits, vegetables, and milk.',
    assumptions: ['Requires quantitative gram and total daily energy (kcal) tracking to evaluate strictly.'],
    limitations: [
      'BioTwin collects qualitative self-rated sugar intake (low/medium/high) only, so percentage of energy cannot be calculated.',
    ],
  }),

  BIOTWIN_SUBJECTIVE_STRESS_ASSUMPTION: Object.freeze({
    id: 'BIOTWIN_SUBJECTIVE_STRESS_ASSUMPTION',
    name: 'BioTwin Self-Reported Stress Rating Descriptive Banding',
    shortCitation: 'BioTwin Internal UI Assumption (Non-Clinical)',
    organization: 'BioTwin AI Product Specification',
    year: 2026,
    referenceType: 'educational_product_assumption',
    url: null,
    applicablePopulation: 'Self-reported 1–10 perceived stress slider in BioTwin onboarding',
    whereNotApplicable:
      'Not a clinically validated psychological instrument (such as PSS-10, GAD-7, or PHQ-9) and cannot diagnose stress disorders or mental health conditions.',
    assumptions: ['Groups 1–3, 4–6, and 7–10 strictly as descriptive self-rating bands for educational framing.'],
    limitations: [
      'Single-item subjective ratings vary widely by momentary mood and interpretation.',
      'Not clinically validated.',
    ],
  }),

  BIOTWIN_CONDITION_CAUTION_ASSUMPTION: Object.freeze({
    id: 'BIOTWIN_CONDITION_CAUTION_ASSUMPTION',
    name: 'BioTwin Conservative Broad-Condition Handling',
    shortCitation: 'BioTwin Internal Safety Assumption (Non-Clinical)',
    organization: 'BioTwin AI Product Specification',
    year: 2026,
    referenceType: 'educational_product_assumption',
    url: null,
    applicablePopulation: 'Broad self-reported condition checkboxes (Diabetes, Hypertension, Asthma, Heart Disease)',
    whereNotApplicable: 'Cannot substitute for clinical records, diagnoses, severity grading, or medication lists.',
    assumptions: [
      'Treats broad condition labels as safety-caution markers prompting conservative educational framing and clinician discussion.',
    ],
    limitations: [
      'Does not distinguish condition subtype, severity, current control, or medications.',
      'Not a clinical decision-support system.',
    ],
  }),
});

export const WHO_ADULT_BMI_BANDS = Object.freeze([
  { maxExclusive: 18.5, category: 'Underweight' },
  { maxExclusive: 25.0, category: 'Normal weight' },
  { maxExclusive: 30.0, category: 'Overweight' },
  { maxExclusive: 35.0, category: 'Obesity Class I' },
  { maxExclusive: 40.0, category: 'Obesity Class II' },
  { maxExclusive: Infinity, category: 'Obesity Class III' },
]);

export const HYDRATION_POPULATION_CONTEXT = Object.freeze({
  iomTotalWaterLiters: Object.freeze({
    '9-13': Object.freeze({ male: 2.4, female: 2.1 }),
    '14-18': Object.freeze({ male: 3.3, female: 2.3 }),
    '19+': Object.freeze({ male: 3.7, female: 2.7 }),
  }),
  efsaTotalWaterLiters: Object.freeze({
    '9-13': Object.freeze({ male: 2.1, female: 1.9 }),
    '14+': Object.freeze({ male: 2.5, female: 2.0 }),
  }),
});

export function getReferenceList(ids) {
  return ids.map((id) => CLINICAL_REFERENCES[id]).filter(Boolean);
}
