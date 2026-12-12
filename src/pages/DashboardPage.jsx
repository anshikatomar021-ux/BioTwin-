import { useState } from 'react';
import { useBioTwin } from '../context/BioTwinContext';
import {
  PROVENANCE_CATEGORIES,
  summarizeProfileProvenance,
} from '../utils/profileSchema';
import { buildDashboardMetricCards } from '../utils/dashboardMetricsView';
import Sidebar from '../components/Sidebar';
import AnatomicalTwinVisual from '../components/AnatomicalTwinVisual';
import MetricCard from '../components/MetricCard';
import HealthRadarChart from '../components/HealthRadarChart';
import IntelligencePanel from '../components/IntelligencePanel';
import NutritionSearchView from '../components/NutritionSearchView';
import TimelineView from '../components/TimelineView';
import PlaceholderView from '../components/PlaceholderView';
import {
  IconDna,
  IconDocument,
  IconEdit,
  IconMenu,
  IconSliders,
  IconSpark,
} from '../components/Icons';

const PLACEHOLDER_MODULES = {
  simulator: {
    title: 'Health Future Simulator',
    moduleCode: 'SIMULATOR',
    Icon: IconSliders,
    description:
      'Interactive scenario sandbox to explore how sleep, steps, hydration, and weight targets affect your baseline model.',
    plannedFeatures: [
      'Live multi-variable lifestyle sliders with comparative projections',
      'Save target goals directly back into your active BioTwin profile',
      'Transparent formula readouts showing how each metric changes',
    ],
  },
  reports: {
    title: 'Medical Report Analyzer',
    moduleCode: 'REPORT_PARSER',
    Icon: IconDocument,
    description:
      'Structured ingestion pipeline for laboratory PDFs and biomarker summaries (reserved for future phases).',
    plannedFeatures: [
      'Client/server PDF upload and text extraction pipeline',
      'Structured biomarker parsing with reference range highlights',
      'Optional MedlinePlus Connect integration once clinical codes are extracted',
    ],
  },
  coach: {
    title: 'AI Wellness Coach',
    moduleCode: 'WELLNESS_COACH',
    Icon: IconSpark,
    description:
      'Conversational guidance slot intentionally kept uncoupled from paid AI APIs under the free-only build policy.',
    plannedFeatures: [
      'Express backend architecture is structured to add a /api/coach route later',
      'Requires explicit privacy consent and free/self-hosted or user-approved LLM routing',
      'Deterministic profile evaluations and recommendations are already live on the Dashboard',
    ],
  },
};

/**
 * Editorial Botanical-Biotech Command Center Dashboard.
 */
export default function DashboardPage({ onEditProfile, onViewLanding, onResetComplete }) {
  const { profile, metrics, intelligence, resetProfile } = useBioTwin();
  const [activeView, setActiveView] = useState('dashboard');
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleReset = () => {
    if (window.confirm('Reset all Digital Twin profile data and return to the landing page?')) {
      resetProfile();
      onResetComplete?.();
    }
  };

  const conditionsList =
    profile.medical?.conditions?.length > 0
      ? profile.medical.conditions.join(', ')
      : 'None recorded';

  const provenanceSummary = summarizeProfileProvenance(profile.provenance);
  const metricCards = buildDashboardMetricCards(profile, metrics, intelligence);

  const provenanceBadgeLabel =
    provenanceSummary.overallStatus === PROVENANCE_CATEGORIES.USER
      ? 'USER REPORTED'
      : provenanceSummary.overallStatus === PROVENANCE_CATEGORIES.MIXED
        ? 'MIXED PROVENANCE'
        : 'SAMPLE DEFAULT';

  const provenanceSubtitle =
    provenanceSummary.overallStatus === PROVENANCE_CATEGORIES.USER
      ? 'User-entered or confirmed profile attributes'
      : provenanceSummary.overallStatus === PROVENANCE_CATEGORIES.MIXED
        ? `${provenanceSummary.userReportedCount} user-reported · ${provenanceSummary.defaultBaselineCount} sample default fields`
        : 'Sample demo baseline (John Doe) — not yet user-reported';

  const fieldTag = (fieldPath) =>
    provenanceSummary.fields[fieldPath] === PROVENANCE_CATEGORIES.USER
      ? 'User'
      : 'Sample';

  return (
    <div className="min-h-screen w-full bg-ivory p-3 text-obsidian sm:p-5 lg:p-6">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-5 lg:flex-row">
        {/* Mobile Top Bar */}
        <header className="bio-surface flex items-center justify-between rounded-2xl px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-lime">
              <IconDna className="h-4 w-4" />
            </span>
            <span className="text-base font-semibold text-obsidian">
              BioTwin <span className="font-serif italic font-normal text-moss">AI</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-ivory px-3.5 py-1.5 font-mono text-xs text-forest"
          >
            <IconMenu className="h-3.5 w-3.5" />
            MENU
          </button>
        </header>

        {/* Deep Forest Sidebar */}
        <Sidebar
          activeView={activeView}
          onSelectView={setActiveView}
          onViewLanding={onViewLanding}
          onReset={handleReset}
          userName={profile.basic.name}
          provenanceStatus={provenanceSummary.overallStatus}
          isMobileOpen={isMobileOpen}
          onCloseMobile={() => setIsMobileOpen(false)}
        />

        {/* Workspace Area */}
        <main className="min-w-0 flex-1 space-y-5">
          {/* Top Workspace Header */}
          <header className="bio-surface flex flex-wrap items-center justify-between gap-4 rounded-3xl px-6 py-4">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-moss">
                Digital Twin Workspace · {activeView}
                {provenanceSummary.overallStatus === PROVENANCE_CATEGORIES.DEFAULT
                  ? ' · SAMPLE DEMO PROFILE'
                  : provenanceSummary.overallStatus === PROVENANCE_CATEGORIES.MIXED
                    ? ' · PARTIAL SAMPLE DEFAULTS'
                    : ''}
              </div>
              <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-obsidian sm:text-3xl">
                {profile.basic.name}&rsquo;s{' '}
                <span className="font-serif text-[1.06em] font-normal italic text-forest">
                  Baseline
                </span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="hidden rounded-full border border-forest/15 bg-ivory px-4 py-1.5 font-mono text-xs tabular-nums text-moss sm:block">
                AGE {profile.basic.age} · {profile.basic.height} cm · {profile.basic.weight} kg ·{' '}
                <span className="font-medium text-forest">{profile.basic.bloodGroup}</span>
              </div>
              <button
                type="button"
                onClick={onEditProfile}
                className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2 text-xs font-medium text-ivory transition hover:bg-obsidian"
              >
                <IconEdit className="h-3.5 w-3.5 text-lime" />
                Edit Baseline
              </button>
            </div>
          </header>

          {activeView === 'dashboard' ? (
            <div className="space-y-5">
              {/* Top Row: Shared 3D Biological Twin + 6 Clear Metric Cards */}
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <div className="xl:col-span-5">
                  <AnatomicalTwinVisual
                    mode="dashboard"
                    overallHealth={metrics.overallHealth}
                    bioAge={metrics.biologicalAge}
                    bmi={metrics.bmi}
                    stressScore={metrics.stressScore}
                    hydrationScore={metrics.hydrationScore}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-7">
                  {metricCards.map((card) => (
                    <MetricCard
                      key={card.key}
                      label={card.label}
                      value={card.value}
                      unit={card.unit}
                      status={card.status}
                      statusLabel={card.statusLabel}
                      hint={card.hint}
                      formula={card.formula}
                    />
                  ))}
                </div>
              </div>

              {/* Bottom Row: 6-Axis Radar + Profile Baseline & Honest Phase 2 Slot */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <HealthRadarChart profile={profile} metrics={metrics} />
                </div>

                <div className="grid grid-cols-1 gap-5 lg:col-span-6">
                  {/* Profile Baseline Biomarker Indicators */}
                  <section className="bio-surface rounded-3xl p-6">
                    <div className="mb-4 flex items-center justify-between border-b border-forest/12 pb-3.5">
                      <div>
                        <h3 className="text-lg font-semibold text-obsidian">
                          Profile Indicators
                        </h3>
                        <p className="font-mono text-[11px] text-moss">
                          {provenanceSubtitle}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveView('nutrition')}
                          className="rounded-full border border-forest/25 bg-ivory px-3 py-1 font-mono text-[10px] font-medium text-forest transition hover:bg-forest hover:text-ivory"
                        >
                          USDA SEARCH
                        </button>
                        <span className="rounded-full border border-forest/20 bg-lime/55 px-2.5 py-1 font-mono text-[10px] font-medium text-forest">
                          {provenanceBadgeLabel}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div className="rounded-2xl border border-forest/12 bg-ivory p-3.5">
                        <div className="font-mono text-[10px] text-moss">
                          BLOOD GROUP ({fieldTag('basic.bloodGroup')})
                        </div>
                        <div className="mt-1 text-lg font-semibold text-forest">
                          {profile.basic.bloodGroup}
                        </div>
                      </div>
                      <div className="rounded-2xl border border-forest/12 bg-ivory p-3.5">
                        <div className="font-mono text-[10px] text-moss">
                          DIET PATTERN ({fieldTag('nutrition.diet')})
                        </div>
                        <div className="mt-1 text-lg font-semibold capitalize text-obsidian">
                          {profile.nutrition.diet}
                        </div>
                      </div>
                      <div className="col-span-2 rounded-2xl border border-forest/12 bg-ivory p-3.5 sm:col-span-1">
                        <div className="font-mono text-[10px] text-moss">
                          SUGAR INTAKE ({fieldTag('nutrition.sugar')})
                        </div>
                        <div className="mt-1 text-lg font-semibold capitalize text-obsidian">
                          {profile.nutrition.sugar}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 rounded-2xl border border-forest/12 bg-ivory px-4 py-3 font-mono text-xs text-obsidian">
                      <span className="text-moss">
                        CONDITIONS ({fieldTag('medical.conditions')}):{' '}
                      </span>
                      {conditionsList}
                    </div>
                  </section>

                  {/* Phase 2 Report Summary Slot */}
                  <section className="bio-surface-sage flex flex-col justify-between rounded-3xl p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-moss">
                          Biomarker &amp; Report Slot · Phase 2
                        </div>
                        <h3 className="mt-1 text-lg font-semibold text-obsidian">
                          Lab Report Summary
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveView('reports')}
                        className="rounded-full border border-forest/25 bg-ivory px-3.5 py-1 font-mono text-[11px] font-medium text-forest transition hover:border-forest hover:bg-forest hover:text-ivory"
                      >
                        OPEN SLOT
                      </button>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-moss">
                      No medical PDFs analyzed yet. In Phase 2, extracted lab markers (lipid
                      panel, glucose, CBC) and grounded explanations will appear here without
                      fabricated values.
                    </p>
                  </section>
                </div>
              </div>

              {/* Deterministic Clinical & Lifestyle Intelligence */}
              <IntelligencePanel
                intelligence={intelligence}
                onEditProfile={onEditProfile}
                onOpenNutrition={() => setActiveView('nutrition')}
              />

              {/* Footer Prototype Disclaimer */}
              <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1 font-mono text-[11px] text-moss">
                <span>BIOTWIN AI · PERSONAL WELLNESS PROTOTYPE (LOCAL STORAGE)</span>
                <span>ILLUSTRATIVE INDICES ONLY · NOT A MEDICAL DIAGNOSTIC DEVICE</span>
              </footer>
            </div>
          ) : activeView === 'nutrition' ? (
            <NutritionSearchView
              profile={profile}
              nutritionEval={intelligence?.evaluations?.nutrition}
              onReturnDashboard={() => setActiveView('dashboard')}
            />
          ) : activeView === 'timeline' ? (
            <TimelineView
              profile={profile}
              onReturnDashboard={() => setActiveView('dashboard')}
            />
          ) : (
            <PlaceholderView
              {...PLACEHOLDER_MODULES[activeView]}
              onReturnDashboard={() => setActiveView('dashboard')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
