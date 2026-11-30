import type { AnswerValue, LangCode } from '../types.ts';
import { t } from './index.ts';

export function answerText(lang: LangCode, value: AnswerValue): string {
  if (value === 'yes') return t(lang, 'confirm.heardYes');
  if (value === 'no') return t(lang, 'confirm.heardNo');
  if (typeof value === 'number') return t(lang, 'confirm.heardAge', { age: value });
  return t(lang, 'confirm.heardUnknown');
}
