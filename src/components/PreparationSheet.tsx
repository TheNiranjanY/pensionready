import type { EvaluationResult, LangCode, SchemeProfile, SessionState } from '../types.ts';
import { LANGUAGE_LABELS, formatDate, formatVerifiedDate, t } from '../i18n/index.ts';
import { answerText } from '../i18n/answers.ts';
import { QUESTION_KEYS } from '../i18n/questions.ts';

const DOC_LABEL: Record<string, 'docs.have' | 'docs.missing' | 'docs.unknown'> = {
  have: 'docs.have',
  missing: 'docs.missing',
  unknown: 'docs.unknown',
};

const COND_LABEL = {
  satisfied: 'condition.satisfied',
  not_satisfied: 'condition.not_satisfied',
  unknown: 'condition.unknown',
} as const;

interface PreparationSheetProps {
  lang: LangCode;
  profile: SchemeProfile;
  session: SessionState;
  evaluation: EvaluationResult;
  onRestart: () => void;
}

export function PreparationSheet({
  lang,
  profile,
  session,
  evaluation,
  onRestart,
}: PreparationSheetProps) {
  const createdAt = session.startedAt;

  return (
    <div className="mt-6">
      <section
        data-testid="preparation-sheet"
        className="print-sheet mx-auto max-w-3xl rounded-2xl bg-paper p-6 shadow-sm ring-1 ring-ink/10 sm:p-10"
      >
        <header className="border-b border-ink/10 pb-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber">
            {t(lang, 'app.name')}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-ink sm:text-3xl">{t(lang, 'sheet.title')}</h1>
          <p className="mt-1 text-sm text-ink-soft/80">{t(lang, 'sheet.subtitle')}</p>
        </header>

        <div className="mt-4 rounded-lg border border-amber/40 bg-amber-soft p-3 text-sm font-medium text-ink">
          {t(lang, 'sheet.disclaimer')}
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-soft/60">{t(lang, 'sheet.date')}</dt>
            <dd className="font-medium text-ink">{formatDate(lang, createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-ink-soft/60">{t(lang, 'sheet.language')}</dt>
            <dd className="font-medium text-ink">{LANGUAGE_LABELS[lang]}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase tracking-wide text-ink-soft/60">{t(lang, 'sheet.scheme')}</dt>
            <dd className="font-medium text-ink">
              {profile.official_name} — {profile.jurisdiction_label[lang]}
            </dd>
          </div>
        </dl>

        <section className="mt-6">
          <h2 className="border-b border-ink/10 pb-1 text-base font-bold text-ink">
            {t(lang, 'sheet.answers')}
          </h2>
          <table className="mt-2 w-full text-left text-sm">
            <tbody>
              {profile.questions.map((question) => {
                const record = session.answers[question.id];
                return (
                  <tr key={question.id} className="border-b border-ink/5">
                    <th scope="row" className="py-2 pr-3 font-normal text-ink-soft/80">
                      {t(lang, QUESTION_KEYS[question.id].text)}
                    </th>
                    <td className="py-2 font-semibold text-ink">
                      {record ? answerText(lang, record.value) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="mt-6">
          <h2 className="border-b border-ink/10 pb-1 text-base font-bold text-ink">
            {t(lang, 'sheet.conditions')}
          </h2>
          <ul className="mt-2 space-y-2 text-sm">
            {evaluation.conditions.map((condition) => (
              <li key={condition.rule.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium text-ink">{condition.rule.plain_label[lang]}</span>
                  <span className="text-xs font-semibold uppercase text-ink-soft/70">
                    {t(lang, COND_LABEL[condition.status])}
                  </span>
                </div>
                <p className="text-ink-soft/70">{condition.rule.requirement}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-6">
          <h2 className="border-b border-ink/10 pb-1 text-base font-bold text-ink">
            {t(lang, 'sheet.documents')}
          </h2>
          {profile.documents.length > 0 ? (
            <ul className="mt-2 space-y-1 text-sm">
              {profile.documents.map((document) => (
                <li key={document.id} className="flex items-baseline justify-between gap-3">
                  <span className="text-ink">{document.name[lang]}</span>
                  <span className="shrink-0 text-xs font-semibold uppercase text-ink-soft/70">
                    {t(lang, DOC_LABEL[session.documentStatus[document.id] ?? 'unknown'])}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ink-soft/80">{t(lang, 'docs.empty')}</p>
          )}
        </section>

        <section className="mt-6">
          <h2 className="border-b border-ink/10 pb-1 text-base font-bold text-ink">
            {t(lang, 'sheet.next')}
          </h2>
          <p className="mt-2 text-sm text-ink">
            {t(lang, 'sheet.nextBody', { channel: profile.application_channel.label[lang] })}
          </p>
          <p className="mt-1 break-all text-sm text-ink-soft/80">{profile.application_channel.note[lang]}</p>
          <p className="mt-1 break-all text-sm">
            <a
              href={profile.application_channel.url}
              target="_blank"
              rel="noreferrer"
              className="text-green underline underline-offset-4"
            >
              {profile.application_channel.url}
            </a>
          </p>
        </section>

        <section className="mt-6">
          <h2 className="border-b border-ink/10 pb-1 text-base font-bold text-ink">
            {t(lang, 'sheet.sources')}
          </h2>
          <ul className="mt-2 space-y-1 text-xs">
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
          <p className="mt-2 text-xs text-ink-soft/70">
            {t(lang, 'result.lastVerified', {
              date: formatVerifiedDate(lang, profile.last_verified_at),
            })}
            {profile.source_page_updated !== 'Not displayed on page' &&
              ` · ${profile.source_page_updated}`}
          </p>
        </section>

        <footer className="mt-6 border-t border-ink/10 pt-3 text-xs text-ink-soft/70">
          <p className="font-semibold text-ink-soft">{t(lang, 'banner.notOfficial')}</p>
          <p className="mt-1">{t(lang, 'privacy.line')}</p>
          <p className="mt-1">{t(lang, 'footer.build')}</p>
        </footer>
      </section>

      <div className="no-print mx-auto mt-5 flex max-w-3xl flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => window.print()}
          data-testid="print-button"
          className="flex-1 rounded-xl bg-ink px-6 py-4 text-lg font-semibold text-white hover:bg-ink/90"
        >
          ⎙ {t(lang, 'sheet.print')}
        </button>
        <button
          type="button"
          onClick={onRestart}
          data-testid="new-session"
          className="rounded-xl border border-ink/20 px-6 py-4 text-lg font-semibold text-ink hover:border-ink/50"
        >
          {t(lang, 'sheet.newSession')}
        </button>
      </div>
      <p className="no-print mt-3 text-center text-xs text-ink-soft/60">{t(lang, 'footer.noStore')}</p>
    </div>
  );
}
