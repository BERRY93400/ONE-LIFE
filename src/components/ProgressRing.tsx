export function ProgressRing({ percent, label }: { percent: number; label: string }) {
  const safe = Math.max(0, Math.min(100, percent));
  return (
    <div className="progress-ring" aria-label={`${label} : ${safe}%`}>
      <svg viewBox="0 0 120 120" role="img">
        <circle cx="60" cy="60" r="50" className="ring-bg" />
        <circle cx="60" cy="60" r="50" className="ring-value" strokeDasharray={`${safe * 3.14} 314`} />
      </svg>
      <strong>{safe}%</strong>
      <span>{label}</span>
    </div>
  );
}
