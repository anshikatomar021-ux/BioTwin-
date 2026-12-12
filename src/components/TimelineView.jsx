import { IconArrowLeft, IconTimeline } from './Icons';

/**
 * Displays real persisted LocalStorage timeline events and schema migration metadata.
 */
export default function TimelineView({ profile, onReturnDashboard }) {
  const entries = Array.isArray(profile?.timeline) ? profile.timeline : [];

  return (
    <section className="bio-surface rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-forest/12 pb-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-forest text-lime">
            <IconTimeline className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-moss">
              Persisted Event History · LocalStorage
            </div>
            <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-obsidian">
              Living Health{' '}
              <span className="font-serif text-[1.06em] font-normal italic text-forest">
                Timeline
              </span>
            </h2>
          </div>
        </div>

        <span className="rounded-full border border-forest/20 bg-lime/55 px-3 py-1 font-mono text-[11px] font-medium text-forest">
          SCHEMA v{profile?.schemaVersion || 2}
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-forest/12 bg-ivory p-6 text-sm text-moss">
          No timeline events have been recorded yet. Complete or update your baseline onboarding to
          log an initial timestamped milestone—BioTwin never fabricates historical measurements.
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {entries.map((entry, idx) => (
            <article
              key={entry.id ?? `${entry.date}-${idx}`}
              className="flex flex-col gap-1 rounded-2xl border border-forest/12 bg-ivory p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="text-sm font-semibold text-obsidian">{entry.title}</div>
                <p className="mt-0.5 text-xs text-moss">{entry.description}</p>
              </div>
              <span className="shrink-0 self-start rounded-full border border-forest/15 bg-sage/55 px-3 py-1 font-mono text-[11px] text-forest sm:self-center">
                {entry.date}
              </span>
            </article>
          ))}
        </div>
      )}

      {profile?.meta && (
        <div className="mt-5 rounded-2xl border border-forest/12 bg-sage/35 p-4 font-mono text-[11px] text-moss">
          <div>
            Migrated from Schema v{profile.meta.migratedFromVersion ?? '—'} · Last Updated:{' '}
            {profile.meta.updatedAt ? new Date(profile.meta.updatedAt).toLocaleString() : '—'}
          </div>
          <div className="mt-1">
            Multi-month biomarker trend graphs and uploaded lab checkpoints remain planned for future
            cloud/database phases.
          </div>
        </div>
      )}

      <div className="mt-6">
        <button
          type="button"
          onClick={onReturnDashboard}
          className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-medium text-ivory transition hover:bg-obsidian"
        >
          <IconArrowLeft className="h-3.5 w-3.5 text-lime" />
          Return to Dashboard
        </button>
      </div>
    </section>
  );
}
