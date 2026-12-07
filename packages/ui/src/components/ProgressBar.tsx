export interface ProgressBarProps {
  value: number;
  max: number;
  /** Spoken value, e.g. "12 of 31 notes indexed". */
  valueText?: string;
  label?: string;
  className?: string;
}

/** Determinate progress, thin and quiet: a 4 px track with the accent fill. */
export function ProgressBar({ value, max, valueText, label, className }: ProgressBarProps) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <div
      className={['doku-progress', className].filter(Boolean).join(' ')}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
    >
      <div className="doku-progress__fill" style={{ transform: `scaleX(${ratio})` }} />
    </div>
  );
}
