import type { LangCode, SchemeProfile, StateEntry } from '../types.ts';
import { LANGUAGE_LABELS, formatVerifiedDate, t } from '../i18n/index.ts';
import { listStates, resolveProfile } from '../data/schemeService.ts';

interface SetupScreenProps {
  lang: LangCode;
  onLang: (lang: LangCode) => void;
  stateId: string;
  onState: (stateId: string) => void;
  onStart: () => void;
  recognitionSupported: boolean;
}

const LANGS: LangCode[] = ['en', 'hi', 'ta'];

function ProfilePreview({ lang, profile }: { lang: LangCode; profile: SchemeProfile }) {
  const verified = profile.jurisdiction !== 'IN';
  return (
    <div className="rounded-xl border border-ink/10 bg-mist p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            verified ? 'bg-green-soft text-green' : 'bg-amber-soft text-amber'
          }`}
        >
          {t(lang, verified ? 'setup.verifiedTag' : 'setup.centralTag')}
        </span>
        <span className="text-sm text-ink-soft/70">{profile.jurisdiction_label[lang]}</span>
      </div>
      <p className="mt-2 font-semibold text-ink">{profile.official_name}</p>
      <ul className="mt-2 space-y-1 text-sm">
        {profile.rules.map((rule) => (
          <li key={rule.id} className="flex gap-2">
            <span aria-hidden="true" className="text-green">
              •
            </span>
            <span>{rule.plain_label[lang]}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ink-soft/70">
        {t(lang, 'result.lastVerified', { date: formatVerifiedDate(lang, profile.last_verified_at) })}
      </p>
      {!verified && <p className="mt-3 text-sm text-amber">{t(lang, 'setup.centralOnly')}</p>}
    </div>
  );
}

export function SetupScreen({
  lang,
  onLang,
  stateId,
  onState,
  onStart,
  recognitionSupported,
}: SetupScreenProps) {
  const states: StateEntry[] = listStates();
  const preview = stateId ? resolveProfile(stateId).profile : null;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="rounded-2xl bg-paper p-6 shadow-sm ring-1 ring-ink/5 sm:p-8">
        <h1 className="text-2xl font-semibold text-ink sm:text-3xl">{t(lang, 'setup.title')}</h1>

        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-soft/70">
            {t(lang, 'language.title')}
          </h2>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {LANGS.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onLang(code)}
                aria-pressed={lang === code}
                data-testid={`language-${code}`}
                className={`rounded-xl border px-3 py-4 text-lg font-medium transition ${
                  lang === code
                    ? 'border-ink bg-ink text-paper'
                    : 'border-ink/15 bg-paper text-ink hover:border-ink/40'
                }`}
              >
                {LANGUAGE_LABELS[code]}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <label htmlFor="state-select" className="text-sm font-semibold uppercase tracking-wide text-ink-soft/70">
            {t(lang, 'setup.stateLabel')}
          </label>
          <select
            id="state-select"
            data-testid="state-select"
            value={stateId}
            onChange={(event) => onState(event.target.value)}
            className="mt-2 w-full rounded-xl border border-ink/20 bg-paper px-4 py-3 text-lg text-ink"
          >
            <option value="" disabled>
              —
            </option>
            {states.map((state) => (
              <option key={state.id} value={state.id}>
                {state.name}
              </option>
            ))}
          </select>
        </section>

        {preview && (
          <section className="mt-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-soft/70">
              {t(lang, 'setup.profileChoose')}
            </h2>
            <div className="mt-3">
              <ProfilePreview lang={lang} profile={preview} />
            </div>
          </section>
        )}

        {!recognitionSupported && (
          <p className="mt-6 rounded-xl bg-amber-soft p-4 text-sm text-ink">{t(lang, 'setup.browserWarn')}</p>
        )}

        <button
          type="button"
          onClick={onStart}
          disabled={!stateId}
          data-testid="start-button"
          className="mt-8 w-full rounded-xl bg-green px-6 py-4 text-xl font-semibold text-white transition enabled:hover:bg-green/90 disabled:cursor-not-allowed disabled:bg-ink/20"
        >
          {t(lang, 'setup.start')}
        </button>

        <p className="mt-6 text-sm text-ink-soft/80">{t(lang, 'privacy.line')}</p>
      </div>
    </main>
  );
}
