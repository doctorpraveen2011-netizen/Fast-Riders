import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export function LanguageSelector({ compact = false }) {
  const { language, setLanguage, languages } = useLanguage();

  return (
    <div className="no-translate inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 shadow-2xs text-xs">
      <Globe className="w-3.5 h-3.5 text-blue-600 shrink-0" />
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        aria-label="Select Interface Language"
        className="bg-transparent font-bold text-slate-700 focus:outline-none cursor-pointer text-[11px]"
      >
        {languages.map((l) => (
          <option key={l.code} value={l.code}>
            {compact ? l.native : `${l.native} (${l.label})`}
          </option>
        ))}
      </select>
    </div>
  );
}
