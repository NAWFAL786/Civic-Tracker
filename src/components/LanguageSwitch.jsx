// LanguageSwitch.jsx: Switch between English, Hindi, Kannada, and Tamil.
import { LANGUAGE_OPTIONS } from '../lib/translations.js';
import { useApp } from '../context/AppContext.jsx';

export default function LanguageSwitch() {
  const { lang, setLang } = useApp();

  return (
    <div>
      <label htmlFor="language-select" className="sr-only">
        Select language
      </label>
      <select
        id="language-select"
        aria-label="Select language"
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        className="min-h-[44px] rounded-xl border border-[#DCE4F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B1B33] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
