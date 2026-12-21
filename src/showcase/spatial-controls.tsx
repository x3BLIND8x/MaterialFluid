import { AnimatedIcon, ToggleGroup } from '../kit';

const spatialValues = new Set([
  'ltr', 'rtl', 'left', 'center', 'right', 'start', 'end', 'top', 'bottom',
  'inline-start', 'inline-end', 'top-start', 'top-end', 'top-center',
  'bottom-start', 'bottom-end', 'bottom-center',
]);

export function isSpatialChoice(values: readonly string[]) {
  return values.length > 1 && values.every(value => spatialValues.has(value));
}

function SpatialIcon({ value, rtl }: { value: string; rtl: boolean }) {
  if (value === 'ltr' || value === 'rtl') return <AnimatedIcon name={value === 'ltr' ? 'arrow-right' : 'arrow-left'}/>;
  if (value === 'top' || value === 'bottom') return <AnimatedIcon name={value === 'top' ? 'arrow_upward' : 'arrow_downward'}/>;
  const [block, inline] = value.split('-');
  const left = value === 'left' || ((value === 'start' || value === 'inline-start') && !rtl)
    || ((value === 'end' || value === 'inline-end') && rtl);
  const right = value === 'right' || ((value === 'end' || value === 'inline-end') && !rtl)
    || ((value === 'start' || value === 'inline-start') && rtl);
  if (block === 'top' || block === 'bottom') {
    const x = inline === 'center' ? 12 : (inline === 'start') !== rtl ? 7 : 17;
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
      <rect x="3" y="4" width="18" height="16" rx="3"/>
      <circle cx={x} cy={block === 'top' ? 8 : 16} r="1.75" fill="currentColor" stroke="none"/>
    </svg>;
  }
  const shortLine = left ? 'M4 12h10' : right ? 'M10 12h10' : 'M7 12h10';
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
    <path d={spatialValues.has(value) ? `M4 6h16 ${shortLine} M4 18h16` : 'M6 12h12'}/>
  </svg>;
}

export function SpatialChoices({ label, options, value, onChange, fa, disabled }: {
  label: string;
  options: readonly (readonly [string, string, string])[];
  value: string;
  onChange: (value: string) => void;
  fa: boolean;
  disabled?: boolean;
}) {
  return <ToggleGroup label={label} variant="filled" size="sm" iconOnly value={value} disabled={disabled}
    onValueChange={onChange} options={options.map(([value, en, persian]) => {
      const label = fa ? persian : en;
      return { value, label, ariaLabel:label, icon:<SpatialIcon value={value} rtl={fa}/> };
    })}/>;
}

export const directionChoices = [
  ['ltr', 'LTR', 'چپ‌به‌راست'], ['rtl', 'RTL', 'راست‌به‌چپ'],
] as const;
