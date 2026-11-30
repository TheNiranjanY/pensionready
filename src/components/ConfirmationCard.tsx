import type { LangCode } from '../types.ts';
import type { SessionPhase } from '../types.ts';
import { t } from '../i18n/index.ts';
import { answerText } from '../i18n/answers.ts';

interface ConfirmationCardProps {
  lang: LangCode;
  phase: Extract<SessionPhase, { name: 'confirm' }>;
  onYes: () => void;
  onNo: () => void;
  onUnknown: () => void;
}

export function ConfirmationCard({ lang, phase, onYes, onNo, onUnknown }: ConfirmationCardProps) {
  const heard = answerText(lang, phase.value);
  const canConfirm = phase.value !== null;

  return (
    <section className="mt-6 rounded-2xl bg-paper p-6 shadow-sm ring-1 ring-ink/5 sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-ink-soft/60">
        {t(lang, 'confirm.question')}
      </p>
      <h2 className="mt-3 text-2xl font-semibold leading-snug text-ink sm:text-3xl">
        {t(lang, 'confirm.title', { answer: heard })}
      </h2>
      {!phase.parseOk && phase.raw && (
        <p className="mt-2 text-sm text-ink-soft/70">“{phase.raw}”</p>
      )}
      {!phase.parseOk && (
        <p className="mt-4 rounded-xl bg-amber-soft p-4 text-sm text-ink">{t(lang, 'confirm.retryPrompt')}</p>
      )}

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={onYes}
          disabled={!canConfirm}
          data-testid="confirm-yes"
          className="rounded-xl bg-green px-4 py-4 text-lg font-semibold text-white hover:bg-green/90 disabled:cursor-not-allowed disabled:bg-ink/20"
        >
          {t(lang, 'confirm.yes')}
        </button>
        <button
          type="button"
          onClick={onNo}
          data-testid="confirm-no"
          className="rounded-xl border border-ink/20 px-4 py-4 text-lg font-semibold text-ink hover:border-ink/50"
        >
          {t(lang, 'confirm.no')}
        </button>
        <button
          type="button"
          onClick={onUnknown}
          data-testid="confirm-unknown"
          className="rounded-xl border border-amber/40 bg-amber-soft px-4 py-4 text-lg font-semibold text-ink hover:border-amber"
        >
          {t(lang, 'confirm.unknown')}
        </button>
      </div>
    </section>
  );
}
