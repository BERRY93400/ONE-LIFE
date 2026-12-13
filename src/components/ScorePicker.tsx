export function ScorePicker({ label, value, onChange }: { label: string; value: number; onChange: (value: 1 | 2 | 3 | 4 | 5) => void }) {
  return (
    <fieldset className="score-picker">
      <legend>{label}</legend>
      <div>
        {[1, 2, 3, 4, 5].map((score) => (
          <button key={score} type="button" className={score === value ? 'selected' : ''} onClick={() => onChange(score as 1 | 2 | 3 | 4 | 5)} aria-pressed={score === value}>
            {score}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
