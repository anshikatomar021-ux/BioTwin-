import { IconArrowLeft } from './Icons';

/**
 * Honest Phase 1 placeholder panel for modules scheduled for Phase 2+.
 */
export default function PlaceholderView({
  title,
  moduleCode,
  description,
  Icon,
  plannedFeatures = [],
  onReturnDashboard,
}) {
  return (
    <section className="bio-surface rounded-3xl p-6 sm:p-9">
      <div className="max-w-2xl space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-sage/55 px-3 py-1 font-mono text-[11px] text-forest">
          <span className="h-1.5 w-1.5 rounded-full bg-forest" />
          {moduleCode} · PHASE 2+ ROADMAP
        </div>

        <div className="flex items-start gap-4">
          {Icon && (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-forest/15 bg-forest text-lime">
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-obsidian sm:text-3xl">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-moss">{description}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-forest/12 bg-ivory p-5">
          <div className="mb-3 font-mono text-[11px] uppercase tracking-wider text-forest">
            Planned Capabilities (Not Yet Connected)
          </div>
          <ul className="space-y-2.5 text-sm text-moss">
            {plannedFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-forest" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            type="button"
            onClick={onReturnDashboard}
            className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-medium text-ivory transition hover:bg-obsidian"
          >
            <IconArrowLeft className="h-3.5 w-3.5 text-lime" />
            Return to Dashboard
          </button>
          <span className="font-mono text-[11px] text-moss">
            UI Route Verified · Backend &amp; AI deferred to Phase 2
          </span>
        </div>
      </div>
    </section>
  );
}
