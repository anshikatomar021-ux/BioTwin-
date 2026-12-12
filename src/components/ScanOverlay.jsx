import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { TextPlugin } from 'gsap/TextPlugin';

gsap.registerPlugin(TextPlugin);

/**
 * GSAP biological calibration transition between Onboarding and Dashboard.
 */
export default function ScanOverlay({ onComplete }) {
  const containerRef = useRef(null);
  const scanLineRef = useRef(null);
  const textRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      const timer = setTimeout(() => onComplete?.(), 500);
      return () => clearTimeout(timer);
    }

    const ctx = gsap.context(() => {
      const stages = [
        'CALIBRATING COORDINATE MATRIX...',
        'READING BIOMETRIC BASELINE...',
        'MAPPING NEURAL & CELLULAR SPECIMEN...',
        'COMPUTING WELLNESS INDICES...',
        'BIOTWIN INTERFACE READY.',
      ];

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.to(containerRef.current, {
            opacity: 0,
            duration: 0.4,
            onComplete: () => onComplete?.(),
          });
        },
      });

      tl.to(scanLineRef.current, { opacity: 1, duration: 0.2 }).to(
        scanLineRef.current,
        {
          top: '100%',
          duration: 2.2,
          ease: 'power1.inOut',
        },
        0
      );

      const stepDuration = 2.2 / stages.length;
      stages.forEach((label, index) => {
        tl.to(
          textRef.current,
          {
            text: label,
            duration: 0,
          },
          index * stepDuration
        );
      });
    }, containerRef);

    return () => ctx.revert();
  }, [onComplete]);

  return (
    <section
      ref={containerRef}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-obsidian px-4 text-ivory"
      style={{
        background:
          'radial-gradient(circle at 50% 45%, rgba(38, 59, 48, 0.72) 0%, #010201 75%)',
      }}
    >
      <div className="bio-grid-dark pointer-events-none absolute inset-0 opacity-45" />

      <div className="relative z-10 flex flex-col items-center">
        <div className="relative flex h-[380px] w-64 items-center justify-center overflow-hidden rounded-3xl border border-lime/25 bg-forest/30 p-6 backdrop-blur-md">
          {/* Sculptural anatomical calibration vector */}
          <svg viewBox="0 0 220 320" className="h-full w-auto opacity-80" aria-hidden="true">
            <circle cx="110" cy="160" r="95" fill="none" stroke="#C8DDB7" strokeOpacity="0.16" strokeDasharray="3 4" />
            <path
              d="M110 34c18 0 30 14 30 34 0 15-7 26-14 33v16c22 7 46 19 54 44l6 46H34l6-46c8-25 32-37 54-44v-16c-7-7-14-18-14-33 0-20 12-34 30-34Z"
              fill="rgba(200, 221, 183, 0.1)"
              stroke="#C8DDB7"
              strokeWidth="1.2"
            />
            <path d="M110 48v170" stroke="#C8DDB7" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.55" />
            <circle cx="110" cy="68" r="4" fill="#F4F3EB" />
            <circle cx="115" cy="148" r="5" fill="#C8DDB7" />
          </svg>

          <div
            ref={scanLineRef}
            className="absolute left-0 top-0 h-0.5 w-full bg-lime opacity-0 shadow-[0_0_18px_2px_rgba(200,221,183,0.75)]"
          />
        </div>

        <div className="mt-6 text-center">
          <p
            ref={textRef}
            className="font-mono text-xs tracking-[0.18em] text-lime sm:text-sm"
          >
            INITIALIZING CALIBRATION...
          </p>
          <p className="mt-1.5 font-mono text-[11px] text-botanical/75">
            SYNCHRONIZING LOCAL PROFILE STATE
          </p>
        </div>
      </div>
    </section>
  );
}
