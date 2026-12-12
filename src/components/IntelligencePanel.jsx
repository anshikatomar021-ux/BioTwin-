import { IconShield } from './Icons';
import {
  PROVENANCE_CATEGORIES,
  summarizeProfileProvenance,
} from '../utils/profileSchema';

const STATUS_BADGE_MAP = {
  evaluated: { label: 'EVALUATED', cls: 'border-forest/20 bg-lime/55 text-forest' },
  computed_with_age_extrapolation_caveat: {
    label: 'AGE EXTRAPOLATION >78Y',
    cls: 'border-amber-earth/35 bg-amber-earth/12 text-amber-earth',
  },
  age_specific_reference_required: {
    label: 'GROWTH CHART REQUIRED',
    cls: 'border-amber-earth/35 bg-amber-earth/12 text-amber-earth',
  },
  transitional_age_reference: {
    label: 'TRANSITIONAL AGE',
    cls: 'border-forest/20 bg-sage/70 text-forest',
  },
  not_applicable_for_age: {
    label: 'AGE NOT APPLICABLE',
    cls: 'border-amber-earth/35 bg-amber-earth/12 text-amber-earth',
  },
  descriptive_with_scope_limitation: {
    label: 'SCOPE LIMITED',
    cls: 'border-forest/20 bg-sage/70 text-forest',
  },
  partially_evaluable: {
    label: 'PARTIAL DATA',
    cls: 'border-forest/20 bg-sage/70 text-forest',
  },
  descriptive_only: {
    label: 'DESCRIPTIVE ONLY',
    cls: 'border-forest/20 bg-sage/70 text-forest',
  },
  qualitative_only: {
    label: 'QUALITATIVE ONLY',
    cls: 'border-forest/20 bg-sage/70 text-forest',
  },
  self_reported_context_only: {
    label: 'SELF-REPORTED CAUTION',
    cls: 'border-amber-earth/35 bg-amber-earth/12 text-amber-earth',
  },
  none_reported: {
    label: 'NONE REPORTED',
    cls: 'border-forest/20 bg-sage/55 text-moss',
  },
  insufficient_data: {
    label: 'INSUFFICIENT DATA',
    cls: 'border-amber-earth/35 bg-amber-earth/12 text-amber-earth',
  },
};

const PRIORITY_STYLE_MAP = {
  high: 'border-amber-earth/35 bg-amber-earth/12 text-amber-earth',
  medium: 'border-forest/20 bg-lime/55 text-forest',
  low: 'border-forest/15 bg-sage/60 text-moss',
};

function formatUserInputs(domain, availableInputs = {}) {
  switch (domain) {
    case 'bmi':
      return `Age: ${availableInputs.age ?? 'Missing'} · Height: ${
        availableInputs.heightCm !== null && availableInputs.heightCm !== undefined
          ? `${availableInputs.heightCm} cm`
          : 'Missing'
      } · Weight: ${
        availableInputs.weightKg !== null && availableInputs.weightKg !== undefined
          ? `${availableInputs.weightKg} kg`
          : 'Missing'
      }`;
    case 'bmr':
      return `Age: ${availableInputs.age ?? 'Missing'} · Sex selection: ${
        availableInputs.gender ?? 'Missing'
      } · ${availableInputs.heightCm ?? '—'} cm · ${availableInputs.weightKg ?? '—'} kg`;
    case 'sleep':
      return `Sleep: ${
        availableInputs.sleepHours !== null && availableInputs.sleepHours !== undefined
          ? `${availableInputs.sleepHours} h/night`
          : 'Missing'
      } · Age: ${availableInputs.age ?? 'Missing'}`;
    case 'hydration':
      return `Drinking water only: ${
        availableInputs.drinkingWaterLitersPerDay !== null &&
        availableInputs.drinkingWaterLitersPerDay !== undefined
          ? `${availableInputs.drinkingWaterLitersPerDay} L/day`
          : 'Missing'
      }`;
    case 'activity':
      return `Steps: ${
        availableInputs.stepsPerDay !== null && availableInputs.stepsPerDay !== undefined
          ? `${availableInputs.stepsPerDay.toLocaleString()}/day`
          : 'Missing'
      } · Exercise: ${
        availableInputs.exerciseDaysPerWeek !== null &&
        availableInputs.exerciseDaysPerWeek !== undefined
          ? `${availableInputs.exerciseDaysPerWeek} days/wk`
          : 'Missing'
      }`;
    case 'stress':
      return `Self-rating: ${
        availableInputs.perceivedStressRating !== null &&
        availableInputs.perceivedStressRating !== undefined
          ? `${availableInputs.perceivedStressRating} / 10`
          : 'Missing'
      }`;
    case 'nutrition':
      return `Diet: ${availableInputs.diet ?? 'Missing'} · Sugar intake: ${
        availableInputs.sugar ?? 'Missing'
      }`;
    case 'medicalConditions':
      return `Selected markers: ${
        availableInputs.conditions?.length > 0
          ? availableInputs.conditions.join(', ')
          : 'None selected'
      }`;
    default:
      return '';
  }
}

/**
 * Displays deterministic domain evaluations, completeness gaps, and educational recommendations.
 */
export default function IntelligencePanel({ intelligence, onEditProfile, onOpenNutrition }) {
  if (!intelligence) return null;

  const {
    engineVersion,
    disclaimer,
    normalizedProfile,
    completeness,
    evaluations,
    recommendations = [],
    suppressedTopics = [],
  } = intelligence;

  const provenanceSummary = summarizeProfileProvenance(normalizedProfile?.provenance);
  const provenanceChip =
    provenanceSummary.overallStatus === PROVENANCE_CATEGORIES.USER
      ? 'ALL USER-REPORTED'
      : provenanceSummary.overallStatus === PROVENANCE_CATEGORIES.MIXED
        ? `MIXED: ${provenanceSummary.userReportedCount} USER · ${provenanceSummary.defaultBaselineCount} SAMPLE`
        : 'SAMPLE DEMO BASELINE';

  const getDomainProvenanceTag = (domain) => {
    const fields = provenanceSummary.fields;
    const domainPaths = {
      bmi: ['basic.age', 'basic.height', 'basic.weight'],
      bmr: ['basic.age', 'basic.gender', 'basic.height', 'basic.weight'],
      sleep: ['basic.age', 'lifestyle.sleep'],
      hydration: ['lifestyle.water'],
      activity: ['lifestyle.steps', 'lifestyle.exercise'],
      stress: ['lifestyle.stress'],
      nutrition: ['nutrition.diet', 'nutrition.sugar'],
      medicalConditions: ['medical.conditions'],
    }[domain];

    if (!domainPaths) return '';
    const statuses = new Set(domainPaths.map((p) => fields[p]));
    if (statuses.size === 1) {
      return statuses.has(PROVENANCE_CATEGORIES.USER) ? 'USER REPORTED' : 'SAMPLE DEFAULT';
    }
    return 'MIXED INPUTS';
  };

  const domainKeys = [
    'bmi',
    'bmr',
    'sleep',
    'hydration',
    'activity',
    'stress',
    'nutrition',
    'medicalConditions',
  ];

  return (
    <div className="space-y-5">
      {/* Intelligence Header & Data Completeness Summary */}
      <section className="bio-surface rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-forest/12 pb-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-moss">
              Deterministic Health Intelligence · Engine v{engineVersion}
            </div>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-obsidian sm:text-2xl">
              Profile-Derived{' '}
              <span className="font-serif text-[1.08em] font-normal italic text-forest">
                Evaluations
              </span>{' '}
              &amp; Guidance
            </h2>
            <p className="mt-1 text-xs text-moss">{disclaimer}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-lime/55 px-3 py-1 font-mono text-[11px] font-medium text-forest">
              <IconShield className="h-3.5 w-3.5" />
              {completeness.enteredCount} / {completeness.totalCoreFields} CORE FIELDS
            </span>
            <span className="rounded-full border border-forest/15 bg-sage/60 px-3 py-1 font-mono text-[11px] text-moss">
              {provenanceChip}
            </span>
            <span className="rounded-full border border-forest/15 bg-sage/60 px-3 py-1 font-mono text-[11px] text-moss">
              {completeness.structuralGaps.length} MEASUREMENT GAPS NOTED
            </span>
          </div>
        </div>

        {/* Missing Fields State */}
        {completeness.missingFields.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-earth/30 bg-amber-earth/10 p-4">
            <div className="space-y-1">
              <div className="font-mono text-[11px] font-medium uppercase tracking-wider text-amber-earth">
                Missing or Out-of-Bounds Profile Data ({completeness.missingFields.length})
              </div>
              <p className="text-xs text-obsidian">
                Unentered values are never silently guessed:{' '}
                {completeness.missingFields.map((item) => item.label).join(', ')}.
              </p>
            </div>
            {onEditProfile && (
              <button
                type="button"
                onClick={onEditProfile}
                className="rounded-full bg-forest px-4 py-1.5 font-mono text-[11px] font-medium text-ivory transition hover:bg-obsidian"
              >
                Complete Baseline
              </button>
            )}
          </div>
        )}

        {/* Suppressed Topics Notice (e.g. Heart Disease fluid caution) */}
        {suppressedTopics.length > 0 && (
          <div className="mt-4 rounded-2xl border border-amber-earth/30 bg-ivory p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-amber-earth">
              Safety Guardrail Active
            </div>
            <ul className="mt-1.5 space-y-1 text-xs text-moss">
              {suppressedTopics.map((item) => (
                <li key={item.topic}>{item.reason}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Personalized Recommendations & Daily Actions */}
      <section className="bio-surface rounded-3xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-forest/12 pb-3.5">
          <div>
            <h3 className="text-lg font-semibold text-obsidian">
              Personalized Recommendations &amp; Daily Actions
            </h3>
            <p className="font-mono text-[11px] text-moss">
              Generated strictly from your domain evaluations · Educational only
            </p>
          </div>
          <span className="rounded-full border border-forest/20 bg-sage/60 px-3 py-1 font-mono text-[11px] text-forest">
            {recommendations.length} ACTIVE ITEM{recommendations.length === 1 ? '' : 'S'}
          </span>
        </div>

        {recommendations.length === 0 ? (
          <div className="rounded-2xl border border-forest/12 bg-ivory p-5 text-sm text-moss">
            No domain alerts triggered for your current profile baseline. Continue maintaining your
            regular habits and discuss routine checkups with a clinician.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {recommendations.map((rec) => (
              <article
                key={rec.id}
                className="flex flex-col justify-between rounded-2xl border border-forest/14 bg-ivory p-5"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-moss">
                      {rec.domain} · {rec.category.replace(/_/g, ' ')}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase ${
                        PRIORITY_STYLE_MAP[rec.priority] || PRIORITY_STYLE_MAP.low
                      }`}
                    >
                      {rec.priority} priority
                    </span>
                  </div>

                  <h4 className="text-base font-semibold text-obsidian">{rec.title}</h4>
                  <p className="text-xs leading-relaxed text-moss">{rec.reason}</p>

                  <div className="rounded-xl border border-forest/12 bg-ivory-soft p-3">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-forest">
                      Practical Action
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-obsidian">
                      {rec.practicalAction}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-forest/10 pt-3">
                  <p className="text-[11px] leading-relaxed text-moss">
                    <span className="font-mono uppercase text-forest">Limitation: </span>
                    {rec.limitation}
                  </p>
                  {rec.references?.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {rec.references.map((ref) =>
                        ref.url ? (
                          <a
                            key={ref.id}
                            href={ref.url}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full border border-forest/15 bg-sage/45 px-2.5 py-0.5 font-mono text-[10px] text-forest transition hover:border-forest hover:bg-sage"
                          >
                            {ref.name}
                          </a>
                        ) : (
                          <span
                            key={ref.id}
                            className="rounded-full border border-forest/15 bg-sage/35 px-2.5 py-0.5 font-mono text-[10px] text-moss"
                          >
                            {ref.shortCitation}
                          </span>
                        )
                      )}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Domain Evaluation Breakdown */}
      <section className="bio-surface rounded-3xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-forest/12 pb-3.5">
          <div>
            <h3 className="text-lg font-semibold text-obsidian">
              Domain-by-Domain Clinical &amp; Scope Audit
            </h3>
            <p className="font-mono text-[11px] text-moss">
              Separates user-entered values from interpretations, derivations, and reference limits
            </p>
          </div>
          {onOpenNutrition && (
            <button
              type="button"
              onClick={onOpenNutrition}
              className="rounded-full border border-forest/25 bg-lime/45 px-3.5 py-1.5 font-mono text-[11px] font-medium text-forest transition hover:bg-forest hover:text-ivory"
            >
              Open USDA Food Lookup
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {domainKeys.map((key) => {
            const ev = evaluations[key];
            if (!ev) return null;
            const badge = STATUS_BADGE_MAP[ev.status] || {
              label: ev.status.toUpperCase(),
              cls: 'border-forest/20 bg-sage/60 text-forest',
            };

            return (
              <article
                key={ev.domain}
                className="flex flex-col justify-between rounded-2xl border border-forest/12 bg-ivory p-5"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h4 className="text-sm font-semibold text-obsidian">{ev.label}</h4>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="rounded-xl border border-forest/10 bg-white px-3 py-2 font-mono text-[11px] text-moss">
                    <span className="text-forest">INPUT ({getDomainProvenanceTag(ev.domain)}): </span>
                    {formatUserInputs(ev.domain, ev.availableInputs)}
                  </div>

                  <p className="text-xs leading-relaxed text-obsidian">{ev.result?.summary}</p>

                  {ev.domain === 'bmr' && ev.result?.value !== null && (
                    <div className="font-mono text-xs font-medium text-forest">
                      Estimated Resting BMR: {ev.result.value} {ev.result.unit}
                    </div>
                  )}

                  {ev.domain === 'hydration' && ev.result?.populationContext && (
                    <div className="rounded-xl border border-forest/10 bg-sage/30 px-3 py-2 font-mono text-[11px] text-moss">
                      Population Total-Water AI Context (all beverages + food): IOM{' '}
                      {ev.result.populationContext.iomTotalWaterLiters} L · EFSA{' '}
                      {ev.result.populationContext.efsaTotalWaterLiters} L
                    </div>
                  )}
                </div>

                <div className="mt-3 space-y-2 border-t border-forest/10 pt-2.5 text-[11px] text-moss">
                  <div>
                    <span className="font-mono uppercase text-forest">Derivation: </span>
                    {ev.derivation}
                  </div>
                  {ev.limitations?.length > 0 && (
                    <div>
                      <span className="font-mono uppercase text-forest">Limitation: </span>
                      {ev.limitations[0]}
                    </div>
                  )}
                  {ev.references?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {ev.references.map((ref) =>
                        ref.url ? (
                          <a
                            key={ref.id}
                            href={ref.url}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-full border border-forest/15 bg-ivory-soft px-2 py-0.5 font-mono text-[10px] text-forest hover:border-forest"
                          >
                            {ref.name}
                          </a>
                        ) : (
                          <span
                            key={ref.id}
                            className="rounded-full border border-forest/15 bg-ivory-soft px-2 py-0.5 font-mono text-[10px] text-moss"
                          >
                            {ref.name}
                          </span>
                        )
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
