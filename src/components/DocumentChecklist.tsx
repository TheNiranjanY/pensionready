import type { DocStatus, LangCode, SchemeProfile } from '../types.ts';
import { t } from '../i18n/index.ts';

const STATUS_KEYS: Record<DocStatus, 'docs.have' | 'docs.missing' | 'docs.unknown'> = {
  have: 'docs.have',
  missing: 'docs.missing',
  unknown: 'docs.unknown',
};

interface DocumentChecklistProps {
  lang: LangCode;
  profile: SchemeProfile;
  index: number;
  statuses: Record<string, DocStatus>;
  onStatus: (status: DocStatus) => void;
  onBack: () => void;
}

export function DocumentChecklist({
  lang,
  profile,
  index,
  statuses,
  onStatus,
  onBack,
}: DocumentChecklistProps) {
  const document = profile.documents[index];
  if (!document) return null;
  const done = profile.documents.slice(0, index);

  return (
    <section className="mt-6 rounded-2xl bg-paper p-6 shadow-sm ring-1 ring-ink/5 sm:p-8">
      <div className="flex items-center justify-between text-sm text-ink-soft/70">
        <span>{t(lang, 'ask.progress', { n: index + 1, total: profile.documents.length })}</span>
        <span>{t(lang, 'docs.title')}</span>
      </div>

      <h2 className="mt-5 text-2xl font-semibold leading-snug text-ink sm:text-3xl">
        {t(lang, 'docs.ask', { doc: document.name[lang] })}
      </h2>
      <p className="mt-2 text-base text-ink-soft/80">{document.why[lang]}</p>
      <a
        href={document.source_url}
        target="_blank"
        rel="noreferrer"
        className="mt-2 inline-block text-xs font-medium text-green underline underline-offset-4"
      >
        {t(lang, 'docs.source')} ↗
      </a>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onStatus('have')}
          data-testid="doc-have"
          className="rounded-xl bg-green px-4 py-4 text-lg font-semibold text-white hover:bg-green/90"
        >
          ✓ {t(lang, 'docs.have')}
        </button>
        <button
          type="button"
          onClick={() => onStatus('missing')}
          data-testid="doc-missing"
          className="rounded-xl border border-amber/40 bg-amber-soft px-4 py-4 text-lg font-semibold text-ink hover:border-amber"
        >
          ↑ {t(lang, 'docs.missing')}
        </button>
        <button
          type="button"
          onClick={() => onStatus('unknown')}
          data-testid="doc-unknown"
          className="rounded-xl border border-ink/20 px-4 py-4 text-lg font-semibold text-ink hover:border-ink/50"
        >
          ? {t(lang, 'docs.unknown')}
        </button>
      </div>

      <p className="mt-6 text-sm text-ink-soft/70">{t(lang, 'docs.intro')}</p>

      {done.length > 0 && (
        <ul className="mt-4 space-y-1 text-sm text-ink-soft/80">
          {done.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-2 border-b border-ink/5 pb-1">
              <span>{item.name[lang]}</span>
              <span className="text-xs font-semibold uppercase text-ink-soft/60">
                {t(lang, STATUS_KEYS[statuses[item.id] ?? 'unknown'])}
              </span>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={onBack}
        className="mt-6 text-sm font-medium text-ink-soft/70 underline underline-offset-4 hover:text-ink"
      >
        ← {t(lang, 'docs.back')}
      </button>
    </section>
  );
}
