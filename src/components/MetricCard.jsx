/**
 * Editorial biometric metric card with restrained hairline styling and documented formula labels.
 */
export default function MetricCard({
  label,
  value,
  unit = '',
  status = 'neutral', // 'positive' | 'neutral' | 'attention'
  statusLabel = '',
  formula = '',
  hint = '',
}) {
  const statusStyles = {
    positive: {
      badge: 'border-forest/20 bg-lime/55 text-forest',
      dot: 'bg-forest',
      text: 'OPTIMAL',
    },
    neutral: {
      badge: 'border-forest/20 bg-sage/70 text-forest',
      dot: 'bg-moss',
      text: 'TRACKED',
    },
    attention: {
      badge: 'border-amber-earth/30 bg-amber-earth/12 text-amber-earth',
      dot: 'bg-amber-earth',
      text: 'REVIEW',
    },
  };

  const currentStatus = statusStyles[status] || statusStyles.neutral;

  return (
    <article className="bio-surface flex flex-col justify-between rounded-2xl p-5 transition duration-200 hover:border-forest/30">
      {/* Top row: Label + status pill */}
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-moss">
          {label}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium ${currentStatus.badge}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${currentStatus.dot}`} />
          {statusLabel || currentStatus.text}
        </span>
      </div>

      {/* Main numerical readout */}
      <div className="my-4 flex items-baseline gap-1.5">
        <span className="text-3xl font-semibold tracking-tight tabular-nums text-obsidian">
          {value}
        </span>
        {unit && <span className="font-mono text-xs text-moss">{unit}</span>}
      </div>

      {/* Footer note & formula */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-forest/10 pt-2.5 font-mono text-[11px] text-moss">
        <span>{hint}</span>
        {formula && <span className="text-forest/80">{formula}</span>}
      </div>
    </article>
  );
}
