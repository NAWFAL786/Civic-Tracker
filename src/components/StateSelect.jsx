// StateSelect.jsx: Dropdown of all 28 States and 8 Union Territories grouped by `kind`,
// with "All India" first.
import { useApp } from '../context/AppContext.jsx';

export default function StateSelect({
  value,
  onChange,
  includeAllIndia = true,
  id = 'state-select',
  ariaLabel = 'Select state or union territory',
  className = '',
}) {
  const { states, t } = useApp();

  const stateItems = states.filter((s) => s.kind === 'state');
  const utItems = states.filter((s) => s.kind === 'ut');

  return (
    <select
      id={id}
      aria-label={ariaLabel}
      value={value || ''}
      onChange={(e) => onChange(e.target.value || null)}
      className={`min-h-[44px] rounded-xl border border-[#DCE4F0] bg-white px-3 py-2 text-sm font-medium text-[#0B1B33] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] ${className}`}
    >
      {includeAllIndia && <option value="">{t.allIndia}</option>}
      {!includeAllIndia && <option value="">Select State / UT...</option>}
      {stateItems.length > 0 && (
        <optgroup label={t.statesGroup}>
          {stateItems.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name}
            </option>
          ))}
        </optgroup>
      )}
      {utItems.length > 0 && (
        <optgroup label={t.utsGroup}>
          {utItems.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}
