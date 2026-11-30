import { useEffect, useState } from 'react';
import type { LangCode, SchemeProfile } from '../types.ts';
import { t } from '../i18n/index.ts';
import { QUESTION_KEYS } from '../i18n/questions.ts';
import { MicButton } from './MicButton.tsx';

interface QuestionCardProps {
  lang: LangCode;
  profile: SchemeProfile;
  index: number;
  listening: boolean;
  interim: string;
  micSupported: boolean;
  micError: string | null;
  textMode: boolean;
  onToggleMic: () => void;
  onRepeat: () => void;
  onToggleText: () => void;
  onSkip: () => void;
  onTextSubmit: (text: string) => void;
}

export function QuestionCard({
  lang,
  profile,
  index,
  listening,
  interim,
  micSupported,
  micError,
  textMode,
  onToggleMic,
  onRepeat,
  onToggleText,
  onSkip,
  onTextSubmit,
}: QuestionCardProps) {
  const [draft, setDraft] = useState('');
  const question = profile.questions[index];
  const keys = QUESTION_KEYS[question?.id ?? 'age'];

  useEffect(() => {
    setDraft('');
  }, [index]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onTextSubmit(text);
    setDraft('');
  };

  return (
    <section className="mt-6 rounded-2xl bg-paper p-6 shadow-sm ring-1 ring-ink/5 sm:p-8">
      <div className="flex items-center justify-between text-sm text-ink-soft/70">
        <span>{t(lang, 'ask.progress', { n: index + 1, total: profile.questions.length })}</span>
        <span>{profile.jurisdiction_label[lang]}</span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-mist">
        <div
          className="h-full rounded-full bg-green transition-all"
          style={{ width: `${((index + 1) / profile.questions.length) * 100}%` }}
        />
      </div>

      <h2 className="mt-6 text-2xl font-semibold leading-snug text-ink sm:text-3xl">
        {t(lang, keys.text)}
      </h2>
      <p className="mt-2 text-base text-ink-soft/80">{t(lang, keys.help)}</p>

      <div className="mt-8 flex flex-col items-center">
        {micSupported ? (
          <>
            <MicButton
              listening={listening}
              label={t(lang, listening ? 'mic.stop' : 'mic.start')}
              onToggle={onToggleMic}
            />
            <p aria-live="polite" className="mt-2 min-h-6 text-center text-sm">
              {listening && (
                <span className="font-medium text-danger">{t(lang, 'mic.listening')}</span>
              )}
              {interim && <span className="ml-2 italic text-ink-soft/70">“{interim}”</span>}
            </p>
          </>
        ) : (
          <p className="rounded-xl bg-amber-soft p-4 text-center text-sm text-ink">
            {t(lang, 'mic.unsupported')}
          </p>
        )}
        {micError && (
          <p role="alert" className="mt-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            {micError}
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRepeat}
          className="rounded-lg border border-ink/15 px-4 py-2 text-sm font-medium text-ink hover:border-ink/40"
        >
          ♪ {t(lang, 'mic.replay')}
        </button>
        <button
          type="button"
          onClick={onToggleText}
          aria-pressed={textMode}
          className="rounded-lg border border-ink/15 px-4 py-2 text-sm font-medium text-ink hover:border-ink/40"
        >
          ⌨ {t(lang, 'mic.type')}
        </button>
      </div>

      {textMode && (
        <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="text-answer" className="sr-only">
            {t(lang, 'mic.typePlaceholder')}
          </label>
          <input
            id="text-answer"
            data-testid="text-answer"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t(lang, 'mic.typePlaceholder')}
            autoComplete="off"
            className="flex-1 rounded-lg border border-ink/20 px-4 py-3 text-base"
          />
          <button
            type="submit"
            data-testid="text-submit"
            className="rounded-lg bg-ink px-6 py-3 text-base font-semibold text-white hover:bg-ink/90"
          >
            {t(lang, 'mic.submit')}
          </button>
        </form>
      )}

      <div className="mt-4 text-center">
        <button
          type="button"
          onClick={onSkip}
          data-testid="skip-answer"
          className="text-sm font-medium text-ink-soft/70 underline underline-offset-4 hover:text-ink"
        >
          {t(lang, 'ask.unknown')}
        </button>
      </div>
    </section>
  );
}
