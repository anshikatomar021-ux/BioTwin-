import { useState } from 'react';
import BioTwin3DScene from './BioTwin3DScene';

const SYSTEM_LAYERS = [
  { id: 'all', label: 'All Systems' },
  { id: 'neural', label: 'Neural' },
  { id: 'vascular', label: 'Vascular' },
  { id: 'cellular', label: 'Cellular' },
  { id: 'mathematics', label: 'Topology' },
];

/**
 * Shared Digital Twin Stage used on the Dashboard (and compact inspectors).
 * Preserves the exact same 3D biological language introduced on the Landing Page.
 */
export default function AnatomicalTwinVisual({
  mode = 'dashboard',
  overallHealth = 78,
  bioAge = 28,
  bmi = 24.2,
  stressScore = 60,
  hydrationScore = 75,
}) {
  const [focusSystem, setFocusSystem] = useState('all');
  const isDashboard = mode === 'dashboard';

  return (
    <section className="bio-surface-dark relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-5 text-ivory sm:p-6">
      <div className="bio-grid-dark pointer-events-none absolute inset-0 opacity-50" />

      {/* Top Specimen Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-lime/15 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="bio-pulse-dot h-2 w-2 rounded-full bg-lime" />
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-lime">
            {isDashboard ? 'Living Twin Specimen' : 'Anatomical Preview'}
          </span>
        </div>

        <span className="font-mono text-[11px] text-botanical/80">
          Non-Clinical 3D Model
        </span>
      </div>

      {/* System Layer Filter */}
      <div className="relative z-10 mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Biological layer filter">
        {SYSTEM_LAYERS.map((layer) => {
          const active = focusSystem === layer.id;
          return (
            <button
              key={layer.id}
              type="button"
              onClick={() => setFocusSystem(layer.id)}
              className={`rounded-full px-2.5 py-1 font-mono text-[10px] tracking-wide transition ${
                active
                  ? 'bg-lime text-obsidian font-medium'
                  : 'border border-lime/20 bg-obsidian/30 text-botanical hover:border-lime/45 hover:text-ivory'
              }`}
            >
              {layer.label}
            </button>
          );
        })}
      </div>

      {/* Central 3D Biological Sculpture */}
      <div className="relative z-10 my-2 h-[330px] w-full sm:h-[370px]">
        <BioTwin3DScene
          tone="dark"
          cameraMode={isDashboard ? 'dashboard' : 'hero'}
          focusSystem={focusSystem}
          overallHealth={overallHealth}
          stressScore={stressScore}
          hydrationScore={hydrationScore}
          className="h-full w-full"
        />

        {/* Integrated Composite Score Readout */}
        {isDashboard && (
          <div className="pointer-events-none absolute bottom-2 right-1 rounded-2xl border border-lime/25 bg-obsidian/70 px-4 py-2.5 text-right backdrop-blur-md">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-botanical">
              Illustrative Index
            </div>
            <div className="mt-0.5 flex items-baseline justify-end gap-1">
              <span className="font-sans text-3xl font-semibold tabular-nums tracking-tight text-ivory">
                {overallHealth}
              </span>
              <span className="font-mono text-xs text-lime">/100</span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Physiological Rhythm & Anthropometric Strip */}
      <div className="relative z-10 flex items-center justify-between gap-4 border-t border-lime/15 pt-3.5">
        <div className="flex items-center gap-3">
          <svg viewBox="0 0 220 34" className="h-7 w-36 sm:w-44" aria-hidden="true">
            <path
              d="M0 18 L38 18 L46 18 L53 6 L60 28 L67 12 L73 18 L118 18 L126 18 L133 8 L140 27 L147 13 L154 18 L220 18"
              fill="none"
              stroke="rgba(200, 221, 183, 0.22)"
              strokeWidth="1.4"
            />
            <path
              d="M0 18 L38 18 L46 18 L53 6 L60 28 L67 12 L73 18 L118 18 L126 18 L133 8 L140 27 L147 13 L154 18 L220 18"
              fill="none"
              stroke="#C8DDB7"
              strokeWidth="1.8"
              className="bio-wave-trace"
            />
          </svg>
        </div>

        <div className="flex items-center gap-4 font-mono text-[11px] tabular-nums text-botanical">
          <div>
            BMI <span className="text-ivory">{bmi}</span>
          </div>
          <div>
            EST. AGE <span className="text-lime">{bioAge}y</span>
          </div>
        </div>
      </div>
    </section>
  );
}
