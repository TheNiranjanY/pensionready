import type { LangCode } from '../types.ts';
import { t } from '../i18n/index.ts';

export interface TranscriptEntry {
  role: 'assistant' | 'you';
  text: string;
}

interface TranscriptProps {
  lang: LangCode;
  entries: TranscriptEntry[];
}

export function Transcript({ lang, entries }: TranscriptProps) {
  if (entries.length === 0) return null;
  const visible = entries.slice(-8);
  return (
    <section aria-label={t(lang, 'transcript.title')} className="no-print mt-6">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-soft/60">
        {t(lang, 'transcript.title')}
      </h2>
      <ol
        role="log"
        aria-live="polite"
        className="mt-2 max-h-56 space-y-2 overflow-y-auto pr-1 text-sm"
      >
        {visible.map((entry, index) => (
          <li
            key={`${index}-${entry.text.slice(0, 12)}`}
            className={`rounded-lg px-3 py-2 ${
              entry.role === 'you' ? 'bg-green-soft text-ink' : 'bg-white text-ink-soft ring-1 ring-ink/5'
            }`}
          >
            <span className="mr-2 text-xs font-semibold uppercase text-ink-soft/60">
              {t(lang, entry.role === 'you' ? 'transcript.you' : 'transcript.assistant')}
            </span>
            {entry.text}
          </li>
        ))}
      </ol>
    </section>
  );
}
