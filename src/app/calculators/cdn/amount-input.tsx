import { useState } from 'react';

// Keep the actual unit value in both controls. Editing a partial value must not
// quantize the calculation or clear a quote until the input becomes valid.
export function AmountInput({ label, min, max, value, onChange, presets = [], step = 1 }: {
  label: string; min: number; max: number; value: number; step?: number;
  presets?: number[]; onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const display = (n: number) => n.toLocaleString('en-US');
  return (
    <div className="space-y-2">
      <label className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-sm font-semibold calc-text-primary">
        {label}
        <input type="number" min={min} max={max} step={step} inputMode={step < 1 ? 'decimal' : 'numeric'}
          required value={draft ?? value}
          className="min-w-0 w-[16ch] max-w-full rounded-lg text-right px-2 py-1.5 font-mono calc-panel invalid:text-red-500"
          onFocus={e => e.currentTarget.select()}
          onChange={({currentTarget: field}) => {
            setDraft(field.value);
            if (field.validity.valid) onChange(field.valueAsNumber);
          }}
          onBlur={({currentTarget: field}) => {
            if (field.validity.rangeOverflow) onChange(max);
            if (field.validity.rangeUnderflow) onChange(min);
            setDraft(null);
          }}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
      </label>
      <input type="range" min={min} max={max} step={step} value={value}
        aria-label={label} aria-valuetext={display(value)} className="block w-full h-6 cursor-pointer accent-purple-500"
        onChange={e => onChange(e.currentTarget.valueAsNumber)} />
      <div className="flex justify-between text-xs calc-text-secondary">
        <span>{display(min)}</span><span>{display(max)}</span>
      </div>
      {!!presets.length && <div className="flex flex-wrap gap-2">
        {presets.map(n => <button type="button" key={n} onClick={() => onChange(n)}
          aria-pressed={n === value}
          className="grow px-2 py-2 text-xs font-semibold rounded-lg calc-text-primary calc-bar-bg aria-pressed:ring-2 ring-purple-500">
          {n >= 1e9 ? n / 1e9 + 'B' : n >= 1e6 ? n / 1e6 + 'M' : display(n)}
        </button>)}
      </div>}
    </div>
  );
}
