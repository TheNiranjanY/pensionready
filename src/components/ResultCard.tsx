import { useState } from 'react';
import type {
  AnswerRecord,
  AnswerValue,
  ConditionStatus,
  LangCode,
  Outcome,
  QuestionId,
  SchemeProfile,
  SessionState,
} from '../types.ts';
import type { EvaluationResult } from '../types.ts';
import { formatVerifiedDate, t } from '../i18n/index.ts';
import { answerText } from '../i18n/answers.ts';
import { QUESTION_KEYS } from '../i18n/questions.ts';

const OUTCOME_STYLE: Record<Outcome, { box: string; badge: string; icon: string }> = {
  potential_match: { box: 'bg-green-soft border-green/30', badge: 'bg-green text-white', icon: '✓' },
  possible_mismatch: { box: 'bg-danger-soft border-danger/30', badge: 'bg-danger text-white', icon: '!' },
  needs_verification: { box: 'bg-amber-soft border-amber/30', badge: 'bg-amber text-white', icon: '?' },
};

const STATUS_STYLE: Record<ConditionStatus, { badge: string; label: 'condition.satisfied' | 'condition.not_satisfied' | 'condition.unknown' }> = {
  satisfied: { badge: 'bg-green-soft text-green', label: 'condition.satisfied' },
  not_satisfied: { badge: 'bg-danger-soft text-danger', label: 'condition.not_satisfied' },
  unknown: { badge: 'bg-amber-soft text-amber', label: 'condition.unknown' },
};

function AgeEditor({
  lang,
  value,
  onSave,
}: {
  lang: LangCode;
  value: AnswerValue;
  onSave: (raw: string, value: AnswerValue) => void;
}) {
  const [draft, setDraft] = useState(typeof value === 'number' ? String(value) : '');
  const parsed = Number.parseInt(draft, 10);
  const valid = Number.isFinite(parsed) && parsed > 0 && parsed <= 120;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor="edit-age" className="sr-only">
        {t(lang, 'confirm.editAge')}
      </label>
      <input
        id="edit-age"
        type="number"
        min={1}
        max={120}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={t(lang, 'confirm.editAge')}
        className="w-28 rounded-lg border border-ink/20 px-3 py-2 text-base"
      />
      <button
        type="button"
        disabled={!valid}
        onClick={() => onSave(draft, parsed)}
        className="rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white disabled:bg-ink/20"
      >
        {t(lang, 'mic.submit')}
      </button>
    </div>
  );
}

interface ResultCardProps {
  lang: LangCode;
  profile: SchemeProfile;
  session: SessionState;
  evaluation: EvaluationResult;
  onUpdateAnswer: (questionId: QuestionId, raw: string, value: AnswerValue) => void;
  onNext: () => void;
  onRestart: () => void;
}

export function ResultCard({
  lang,
  profile,
  session,
  evaluation,
  onUpdateAnswer,
  onNext,
  onRestart,
}: ResultCardProps) {
  const [editing, setEditing] = useState(false);
  const style = OUTCOME_STYLE[evaluation.outcome];

  const renderEditor = (questionId: QuestionId, record: AnswerRecord | undefined) => {
    if (questionId === 'age') {
      return (
        <AgeEditor
          lang={lang}
          value={record?.value ?? null}
          onSave={(raw, value) => onUpdateAnswer(questionId, raw, value)}
        />
      );
    }
    const options: AnswerValue[] = ['yes', 'no', 'unknown'];
    return (
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={String(option)}
            type="button"
            onClick={() => onUpdateAnswer(questionId, answerText(lang, option), option)}
            aria-pressed={record?.value === option}
            className={`rounded-lg border px-3 py-2 text-sm font-medium ${
              record?.value === option
                ? 'border-ink bg-ink text-paper'
                : 'border-ink/15 text-ink hover:border-ink/40'
            }`}
          >
            {answerText(lang, option)}
          </button>
        ))}
      </div>
    );
  };

  return (
    <section data-testid="result-card" className="mt-6 space-y-5">
      <div className={`rounded-2xl border p-6 shadow-sm ${style.box}`}>
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className={`flex h-9 w-9 items-center justify-center rounded-full text-lg font-bold ${style.badge}`}
          >
            {style.icon}
          </span>
          <h2 className="text-xl font-semibold text-ink sm:text-2xl">
            {t(lang, `result.outcome.${evaluation.outcome}.title`)}
          </h2>
        </div>
        <p className="mt-3 text-base text-ink-soft">
          {t(lang, `result.outcome.${evaluation.outcome}.body`)}
        </p>
        <p className="mt-4 text-sm text-ink-soft/70">
          {t(lang, 'result.lastVerified', {
            date: formatVerifiedDate(lang, profile.last_verified_at),
          })}
        </p>
      </div>

      <div className="rounded-2xl bg-paper p-6 shadow-sm ring-1 ring-ink/5">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-soft/60">
          {t(lang, 'result.conditions')}
        </h3>
        <ul className="mt-3 space-y-4">
          {evaluation.conditions.map((condition) => {
            const status = STATUS_STYLE[condition.status];
            return (
              <li key={condition.rule.id} className="rounded-xl border border-ink/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">{condition.rule.plain_label[lang]}</p>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.badge}`}>
                    {t(lang, status.label)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-soft/80">{condition.rule.requirement}</p>
                <a
                  href={condition.rule.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-xs font-medium text-green underline underline-offset-4"
                >
                  {t(lang, 'docs.source')} ↗
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-2xl bg-paper p-6 shadow-sm ring-1 ring-ink/5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-soft/60">
            {t(lang, 'sheet.answers')}
          </h3>
          <button
            type="button"
            onClick={() => setEditing((value) => !value)}
            aria-expanded={editing}
            data-testid="edit-answers"
            className="text-sm font-medium text-green underline underline-offset-4"
          >
            {t(lang, 'result.changeAnswer')}
          </button>
        </div>
        <ul className="mt-3 space-y-3">
          {profile.questions.map((question) => {
            const record = session.answers[question.id];
            return (
              <li key={question.id} className="rounded-xl bg-mist p-3">
                <p className="text-sm text-ink-soft/70">{t(lang, QUESTION_KEYS[question.id].text)}</p>
                {editing ? (
                  <div className="mt-2">{renderEditor(question.id, record)}</div>
                ) : (
                  <p className="mt-1 text-lg font-semibold text-ink">
                    {record ? answerText(lang, record.value) : '—'}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-2xl bg-paper p-6 shadow-sm ring-1 ring-ink/5">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-ink-soft/60">
          {t(lang, 'result.sources')}
        </h3>
        <ul className="mt-2 space-y-1 text-sm">
          {profile.source_urls.map((url) => (
            <li key={url}>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="break-all text-green underline underline-offset-4"
              >
                {url}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-ink-soft/60">
          {profile.verified_by} · {profile.source_page_updated}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onNext}
          data-testid="next-documents"
          className="flex-1 rounded-xl bg-green px-6 py-4 text-lg font-semibold text-white hover:bg-green/90"
        >
          {t(lang, 'result.next')}
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="rounded-xl border border-ink/20 px-6 py-4 text-lg font-semibold text-ink hover:border-ink/50"
        >
          {t(lang, 'result.restart')}
        </button>
      </div>
    </section>
  );
}
