import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import BioTwin3DScene from '../components/BioTwin3DScene';
import { IconArrowRight, IconDna, IconPulse } from '../components/Icons';

gsap.registerPlugin(ScrollTrigger);

const HERO_SYSTEMS = [
  { id: 'all', label: 'Whole Specimen' },
  { id: 'neural', label: 'Neural Lattice' },
  { id: 'vascular', label: 'Vascular Core' },
  { id: 'cellular', label: 'DNA & Cellular' },
];

const CHAPTERS = [
  {
    id: 'biology',
    index: '01',
    discipline: 'Biology',
    cameraMode: 'biology',
    focusSystem: 'neural',
    title: 'Anatomical systems in continuous dialogue.',
    body: 'Human physiology operates as coupled networks—neural signaling, cardiopulmonary rhythm, metabolic turnover, and cellular hydration. BioTwin maps these biological layers onto a coherent spatial specimen rather than isolating numbers in disconnected tables.',
    highlights: [
      'Cranial & spinal neural pathways paired with resting autonomic tone',
      'Thoracic vascular core reflecting cardiovascular cadence',
      'Helical molecular & cellular matrix framing structural vitality',
    ],
  },
  {
    id: 'mathematics',
    index: '02',
    discipline: 'Mathematics',
    cameraMode: 'mathematics',
    focusSystem: 'mathematics',
    title: 'Transparent quantitative relationships, never black-box guesses.',
    body: 'Every baseline index in BioTwin is computed from explicit, inspectable formulas. Where established anthropometric standards exist, they are used directly; where lifestyle heuristics are visualized, their assumptions are stated openly.',
    highlights: [
      'WHO Quetelet Body Mass Index: BMI = mass (kg) / height (m)²',
      'General hydration heuristic: ~33 mL per kg of body mass',
      'Illustrative 0–100 composite wellness vector (non-clinical prototype)',
    ],
  },
  {
    id: 'computing',
    index: '03',
    discipline: 'Computer Science',
    cameraMode: 'computing',
    focusSystem: 'cellular',
    title: 'Deterministic state paired with real-time spatial rendering.',
    body: 'User-entered baselines flow through pure JavaScript calculation modules into a 6-axis vector model and an interactive WebGL specimen—stored locally in your browser without fabricated server predictions.',
    highlights: [
      'Controlled React state synchronized automatically to localStorage',
      '6-axis normalized profile rendered via Chart.js and Three.js',
      'Graceful WebGL fallback and reduced-motion accessibility built in',
    ],
  },
];

const CAPABILITIES = [
  {
    num: '01',
    title: 'Five-Stage Baseline Calibration',
    detail:
      'Structured capture of anthropometrics, daily sleep, steps, hydration, perceived stress, medical history markers, and dietary patterns.',
  },
  {
    num: '02',
    title: 'Interactive 3D Biological Twin',
    detail:
      'Inspect neural, vascular, cellular, and topographic contour layers on the same sculptural specimen across landing and dashboard.',
  },
  {
    num: '03',
    title: 'Documented Quantitative Telemetry',
    detail:
      'Inspectable formulas for BMI, hydration target ratio, sleep windows, activity index, and an illustrative wellness-adjusted age.',
  },
  {
    num: '04',
    title: 'Modular Foundation for Phase 2+',
    detail:
      'Dedicated architectural views prepared for future longitudinal timelines, scenario simulation, lab report parsing, and grounded guidance.',
  },
];

/**
 * Editorial botanical-biotech landing page with 3D biological hero
 * and scroll-linked Biology -> Mathematics -> Computer Science storytelling.
 */
export default function LandingPage({ onInitialize, onOpenDashboard, hasProfile = false }) {
  const pageRef = useRef(null);
  const [heroSystem, setHeroSystem] = useState('all');
  const [activeChapter, setActiveChapter] = useState('biology');

  // Interactive illustrative hydration/BMI preview slider inside Mathematics chapter
  const [sampleMass, setSampleMass] = useState(72);
  const sampleHydrationLiters = (sampleMass * 0.033).toFixed(2);
  const sampleBmiAt175 = (sampleMass / (1.75 * 1.75)).toFixed(1);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 22,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
        ease: 'power3.out',
      });

      CHAPTERS.forEach((chapter) => {
        const el = document.getElementById(`chapter-${chapter.id}`);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 52%',
          end: 'bottom 48%',
          onEnter: () => setActiveChapter(chapter.id),
          onEnterBack: () => setActiveChapter(chapter.id),
        });
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const currentChapter = CHAPTERS.find((c) => c.id === activeChapter) || CHAPTERS[0];

  return (
    <div ref={pageRef} className="min-h-screen w-full bg-ivory text-obsidian">
      {/* Sticky Minimal Editorial Navigation */}
      <header className="sticky top-0 z-40 border-b border-forest/10 bg-ivory/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-8 lg:px-12">
          <a href="#top" className="flex shrink-0 items-center gap-2 text-obsidian">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-forest/25 bg-forest text-lime">
              <IconDna className="h-4 w-4" />
            </span>
            <span className="whitespace-nowrap text-sm font-semibold tracking-tight sm:text-base">
              BioTwin <span className="font-serif text-base italic font-normal text-moss sm:text-lg">AI</span>
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-xs font-medium tracking-wide text-moss md:flex" aria-label="Landing sections">
            <a href="#storytelling" className="transition hover:text-obsidian">
              Methodology
            </a>
            <a href="#digital-twin" className="transition hover:text-obsidian">
              Digital Twin
            </a>
            <a href="#capabilities" className="transition hover:text-obsidian">
              Capabilities
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {hasProfile && onOpenDashboard && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="whitespace-nowrap rounded-full border border-forest/25 px-3 py-1.5 text-[11px] font-medium text-forest transition hover:border-forest hover:bg-sage/40 sm:px-4 sm:py-2 sm:text-xs"
              >
                Open Twin
              </button>
            )}
            <button
              type="button"
              onClick={onInitialize}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-forest px-3.5 py-1.5 text-[11px] font-medium text-ivory transition hover:bg-obsidian sm:gap-2 sm:px-4 sm:py-2 sm:text-xs"
            >
              <span>
                Initialize<span className="hidden sm:inline"> BioTwin</span>
              </span>
              <IconArrowRight className="h-3.5 w-3.5 text-lime" />
            </button>
          </div>
        </div>
      </header>

      {/* SECTION 1: CINEMATIC 3D BIOLOGICAL HERO */}
      <section
        id="top"
        className="relative overflow-hidden bg-obsidian text-ivory"
        style={{
          background:
            'radial-gradient(circle at 72% 44%, rgba(38, 59, 48, 0.72) 0%, rgba(12, 20, 15, 0.94) 48%, #010201 100%)',
        }}
      >
        <div className="bio-grid-dark pointer-events-none absolute inset-0 opacity-45" />

        <div className="relative z-10 mx-auto grid min-h-[calc(100vh-61px)] max-w-7xl items-center gap-8 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:px-12 lg:py-16">
          {/* Left Editorial Narrative */}
          <div className="space-y-7 lg:col-span-5">
            <div className="hero-stagger inline-flex items-center gap-2.5 rounded-full border border-lime/25 bg-forest/60 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-lime">
              <span className="bio-pulse-dot h-2 w-2 rounded-full bg-lime" />
              Personal Biomedical Prototype
            </div>

            <h1 className="hero-stagger text-4xl font-semibold leading-[1.04] tracking-tight text-ivory sm:text-5xl lg:text-[3.5rem]">
              Your biology, rendered as a{' '}
              <span className="font-serif text-[1.08em] font-normal italic text-lime">
                living
              </span>{' '}
              mathematical model.
            </h1>

            <p className="hero-stagger max-w-md text-base leading-relaxed text-botanical">
              BioTwin AI unifies anthropometric inputs, lifestyle rhythms, and transparent quantitative
              scoring into an interactive 3D digital human specimen—running locally in your browser.
            </p>

            <div className="hero-stagger flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={onInitialize}
                className="inline-flex items-center gap-3 rounded-full bg-lime px-7 py-3.5 text-sm font-semibold text-obsidian transition hover:bg-ivory"
              >
                <span>Initialize BioTwin</span>
                <IconArrowRight className="h-4 w-4" />
              </button>

              <a
                href="#storytelling"
                className="inline-flex items-center gap-2 rounded-full border border-botanical/30 px-5 py-3.5 text-sm font-medium text-ivory transition hover:border-lime/60 hover:text-lime"
              >
                Explore Methodology
              </a>
            </div>

            <div className="hero-stagger grid grid-cols-3 gap-4 border-t border-lime/15 pt-6 font-mono text-[11px] text-botanical/85">
              <div>
                <div className="text-ivory">3D Specimen</div>
                <div className="mt-0.5 text-botanical/65">Sculpted WebGL</div>
              </div>
              <div>
                <div className="text-ivory">5-Step Setup</div>
                <div className="mt-0.5 text-botanical/65">Local Persistence</div>
              </div>
              <div>
                <div className="text-ivory">Non-Clinical</div>
                <div className="mt-0.5 text-botanical/65">Wellness Prototype</div>
              </div>
            </div>
          </div>

          {/* Right Cinematic 3D Biological Sculpture */}
          <div className="relative lg:col-span-7">
            <div className="relative h-[440px] w-full sm:h-[530px] lg:h-[620px]">
              <BioTwin3DScene
                tone="dark"
                cameraMode="hero"
                focusSystem={heroSystem}
                overallHealth={84}
                stressScore={72}
                hydrationScore={82}
                className="h-full w-full"
              />

              {/* Subtle floating biological layer switcher */}
              <div
                className="absolute bottom-2 left-1/2 flex w-max max-w-[95%] -translate-x-1/2 flex-nowrap items-center gap-1 overflow-x-auto rounded-full border border-lime/20 bg-obsidian/75 p-1.5 backdrop-blur-md"
                role="group"
                aria-label="Inspect biological layers"
              >
                {HERO_SYSTEMS.map((sys) => {
                  const active = heroSystem === sys.id;
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      onClick={() => setHeroSystem(sys.id)}
                      className={`whitespace-nowrap rounded-full px-3 py-1 font-mono text-[10px] tracking-wide transition ${
                        active
                          ? 'bg-lime text-obsidian font-medium'
                          : 'text-botanical hover:text-ivory'
                      }`}
                    >
                      {sys.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: INTEGRATED SCIENTIFIC STORYTELLING (BIOLOGY x MATH x CS) */}
      <section id="storytelling" className="relative bg-ivory py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          {/* Section Header */}
          <div className="mb-14 flex flex-col justify-between gap-6 border-b border-forest/15 pb-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-moss">
                Scientific Architecture
              </div>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-obsidian sm:text-4xl lg:text-[2.75rem]">
                Three disciplines woven into one{' '}
                <span className="font-serif text-[1.08em] font-normal italic text-forest">
                  cohesive
                </span>{' '}
                specimen.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-moss">
              Scroll or select a chapter to watch the biological model shift between anatomical,
              mathematical, and computational perspectives.
            </p>
          </div>

          {/* Sticky 3D Specimen + Scrolling Narrative Chapters */}
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Sticky Specimen Viewport */}
            <div className="lg:sticky lg:top-24 lg:col-span-5">
              <div className="bio-surface-dark relative overflow-hidden rounded-3xl p-5 text-ivory">
                <div className="flex items-center justify-between border-b border-lime/15 pb-3 font-mono text-[11px]">
                  <span className="text-lime">
                    {currentChapter.index} · {currentChapter.discipline.toUpperCase()}
                  </span>
                  <span className="text-botanical/75">Illustrative View</span>
                </div>

                <div className="h-[340px] w-full sm:h-[400px]">
                  <BioTwin3DScene
                    tone="dark"
                    cameraMode={currentChapter.cameraMode}
                    focusSystem={currentChapter.focusSystem}
                    overallHealth={82}
                    stressScore={70}
                    hydrationScore={80}
                    className="h-full w-full"
                  />
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5 border-t border-lime/15 pt-3">
                  {CHAPTERS.map((chap) => {
                    const isActive = chap.id === activeChapter;
                    return (
                      <button
                        key={chap.id}
                        type="button"
                        onClick={() => {
                          setActiveChapter(chap.id);
                          document
                            .getElementById(`chapter-${chap.id}`)
                            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        className={`rounded-full px-3 py-1 font-mono text-[10px] transition ${
                          isActive
                            ? 'bg-lime text-obsidian font-medium'
                            : 'border border-lime/20 text-botanical hover:border-lime/50 hover:text-ivory'
                        }`}
                      >
                        {chap.index} {chap.discipline}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Narrative Chapters */}
            <div className="space-y-8 lg:col-span-7">
              {/* Chapter 01: Biology */}
              <article
                id="chapter-biology"
                className={`rounded-3xl border p-7 transition-colors duration-300 sm:p-9 ${
                  activeChapter === 'biology'
                    ? 'border-forest/30 bg-ivory-soft shadow-sm'
                    : 'border-forest/12 bg-ivory-soft/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-forest">
                    01 · Biology
                  </span>
                  <IconPulse className="h-4 w-4 text-moss" />
                </div>
                <h3 className="mt-4 text-2xl font-semibold text-obsidian sm:text-3xl">
                  {CHAPTERS[0].title}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-moss">{CHAPTERS[0].body}</p>

                {/* Subtle Biological Diagram Strip */}
                <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-forest/12 bg-sage/35 p-4 sm:grid-cols-3">
                  <div>
                    <div className="font-mono text-[10px] uppercase text-moss">Neural Axis</div>
                    <div className="mt-1 text-sm font-medium text-obsidian">
                      Cranial &amp; Spinal Pathways
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase text-moss">Cardiopulmonary</div>
                    <div className="mt-1 text-sm font-medium text-obsidian">
                      Thoracic Rhythm Core
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase text-moss">Molecular</div>
                    <div className="mt-1 text-sm font-medium text-obsidian">
                      Helical &amp; Cellular Field
                    </div>
                  </div>
                </div>
              </article>

              {/* Chapter 02: Mathematics */}
              <article
                id="chapter-mathematics"
                className={`rounded-3xl border p-7 transition-colors duration-300 sm:p-9 ${
                  activeChapter === 'mathematics'
                    ? 'border-forest/30 bg-sage/55 shadow-sm'
                    : 'border-forest/12 bg-sage/35'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-forest">
                    02 · Mathematics
                  </span>
                  <span className="font-mono text-[10px] text-moss">
                    Documented Heuristics &amp; Standards
                  </span>
                </div>
                <h3 className="mt-4 text-2xl font-semibold text-obsidian sm:text-3xl">
                  {CHAPTERS[1].title}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-moss">{CHAPTERS[1].body}</p>

                {/* Interactive Quantitative Explorer (Strictly using real prototype formulas) */}
                <div className="mt-6 rounded-2xl border border-forest/15 bg-ivory-soft p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-forest/10 pb-3">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-forest">
                      Interactive Formula Explorer
                    </span>
                    <span className="font-mono text-[10px] text-moss">
                      Assumes 1.75 m reference height
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between font-mono text-xs">
                      <span className="text-moss">Body Mass (m)</span>
                      <span className="font-medium text-obsidian tabular-nums">{sampleMass} kg</span>
                    </div>
                    <input
                      type="range"
                      min="45"
                      max="115"
                      value={sampleMass}
                      onChange={(e) => setSampleMass(Number(e.target.value))}
                      aria-label="Sample body mass in kilograms"
                      className="bio-slider"
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-forest/10 bg-ivory p-3.5">
                      <div className="font-mono text-[10px] uppercase text-moss">
                        WHO Quetelet BMI · m / h²
                      </div>
                      <div className="mt-1 text-xl font-semibold tabular-nums text-obsidian">
                        {sampleBmiAt175} <span className="font-mono text-xs text-moss">kg/m²</span>
                      </div>
                    </div>
                    <div className="rounded-xl border border-forest/10 bg-ivory p-3.5">
                      <div className="font-mono text-[10px] uppercase text-moss">
                        Hydration Baseline · 0.033 L/kg
                      </div>
                      <div className="mt-1 text-xl font-semibold tabular-nums text-obsidian">
                        {sampleHydrationLiters}{' '}
                        <span className="font-mono text-xs text-moss">L / day</span>
                      </div>
                    </div>
                  </div>

                  {/* Illustrative Response Curve SVG */}
                  <div className="mt-4 border-t border-forest/10 pt-3">
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-moss">
                      <span>Illustrative composite curve (Sleep · Hydration · Activity · Stress)</span>
                      <span>[0..100]</span>
                    </div>
                    <svg viewBox="0 0 360 72" className="h-16 w-full" aria-hidden="true">
                      <line x1="0" y1="56" x2="360" y2="56" stroke="rgba(38,59,48,0.16)" strokeWidth="1" />
                      <path
                        d="M 10 54 C 75 50, 120 18, 185 20 C 245 22, 295 36, 350 14"
                        fill="none"
                        stroke="#263B30"
                        strokeWidth="1.8"
                      />
                      <path
                        d="M 10 58 C 85 44, 150 38, 220 26 C 275 17, 315 24, 350 28"
                        fill="none"
                        stroke="#4E6156"
                        strokeWidth="1.3"
                        strokeDasharray="4 4"
                      />
                      <circle cx="185" cy="20" r="3.5" fill="#263B30" />
                    </svg>
                  </div>
                </div>
              </article>

              {/* Chapter 03: Computer Science */}
              <article
                id="chapter-computing"
                className="bio-surface-dark rounded-3xl p-7 text-ivory sm:p-9"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-lime">
                    03 · Computer Science
                  </span>
                  <span className="font-mono text-[10px] text-botanical/80">
                    Client-Side Architecture
                  </span>
                </div>
                <h3 className="mt-4 text-2xl font-semibold text-ivory sm:text-3xl">
                  {CHAPTERS[2].title}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-botanical">{CHAPTERS[2].body}</p>

                <div className="mt-6 grid grid-cols-1 gap-3 border-t border-lime/15 pt-5 sm:grid-cols-3">
                  {CHAPTERS[2].highlights.map((item) => (
                    <div
                      key={item}
                      className="rounded-2xl border border-lime/15 bg-obsidian/35 p-3.5 text-xs leading-relaxed text-botanical"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: INTRODUCING THE DIGITAL TWIN CONCEPT */}
      <section id="digital-twin" className="border-y border-forest/12 bg-sage/40 py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
          <div className="lg:col-span-6">
            <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-moss">
              The Digital Twin Concept
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-obsidian sm:text-4xl">
              From scattered numbers to a{' '}
              <span className="font-serif text-[1.08em] font-normal italic text-forest">
                unified
              </span>{' '}
              personal baseline.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-moss">
              Rather than scattering height, weight, sleep duration, hydration, and perceived stress
              across isolated logs, a digital twin links your daily habits to an inspectable
              multi-axis profile and a living spatial representation.
            </p>
          </div>

          <div className="space-y-4 lg:col-span-6">
            <div className="bio-surface rounded-2xl p-6">
              <div className="font-mono text-[11px] uppercase tracking-wider text-forest">
                Prototype Integrity &amp; Scope
              </div>
              <p className="mt-2 text-sm leading-relaxed text-moss">
                BioTwin AI is a personal wellness and educational technology prototype. All scores
                are derived deterministically from your self-reported profile in browser storage.
                Visual simulations and illustrative bio-age estimates are not clinical diagnoses or
                validated medical predictions.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bio-surface rounded-2xl p-5">
                <div className="font-mono text-[10px] uppercase text-moss">Data Ownership</div>
                <div className="mt-1.5 text-sm font-semibold text-obsidian">
                  100% Local Browser State
                </div>
              </div>
              <div className="bio-surface rounded-2xl p-5">
                <div className="font-mono text-[10px] uppercase text-moss">Visualization</div>
                <div className="mt-1.5 text-sm font-semibold text-obsidian">
                  Shared 3D Twin &amp; 6-Axis Radar
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: CONCISE CAPABILITIES INDEX */}
      <section id="capabilities" className="bg-ivory py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="mb-10 max-w-xl">
            <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-moss">
              Capabilities
            </div>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-obsidian sm:text-4xl">
              Built for clarity, restraint, and daily utility.
            </h2>
          </div>

          <div className="divide-y divide-forest/15 border-y border-forest/15">
            {CAPABILITIES.map((cap) => (
              <div
                key={cap.num}
                className="grid gap-4 py-6 sm:grid-cols-12 sm:items-baseline sm:gap-8"
              >
                <div className="font-mono text-xs text-moss sm:col-span-2">{cap.num}</div>
                <div className="text-lg font-semibold text-obsidian sm:col-span-4">{cap.title}</div>
                <div className="text-sm leading-relaxed text-moss sm:col-span-6">{cap.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CLOSING CTA & FOOTER */}
      <section className="bg-forest px-5 py-20 text-ivory sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-lime">
              Begin Calibration
            </div>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Establish your personal{' '}
              <span className="font-serif text-[1.08em] font-normal italic text-lime">
                BioTwin
              </span>{' '}
              baseline.
            </h2>
            <p className="mt-2 max-w-lg text-sm text-botanical">
              Complete the 5-step profile matrix in under two minutes. Edit or reset your local
              twin state anytime.
            </p>
          </div>

          <button
            type="button"
            onClick={onInitialize}
            className="inline-flex shrink-0 items-center gap-3 rounded-full bg-lime px-8 py-4 text-sm font-semibold text-obsidian transition hover:bg-ivory"
          >
            <span>Initialize BioTwin</span>
            <IconArrowRight className="h-4 w-4" />
          </button>
        </div>

        <footer className="mx-auto mt-16 flex max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-lime/15 pt-6 font-mono text-[11px] text-botanical/75">
          <span>BIOTWIN AI · PERSONAL WELLNESS PROTOTYPE</span>
          <span>EDUCATIONAL &amp; ILLUSTRATIVE INTERFACE · NOT A MEDICAL DEVICE</span>
        </footer>
      </section>
    </div>
  );
}
