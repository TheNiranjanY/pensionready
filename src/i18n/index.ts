import type { LangCode } from '../types.ts';
import { en, type Dict, type StringKey } from './en.ts';
import { hi } from './hi.ts';
import { ta } from './ta.ts';

export type { Dict, StringKey };

export const DICTS: Record<LangCode, Dict> = { en, hi, ta };

export const LANGUAGE_LABELS: Record<LangCode, string> = {
  en: 'English',
  hi: 'हिन्दी',
  ta: 'தமிழ்',
};

export const SPEECH_LANG: Record<LangCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
};

export const LOCALES: Record<LangCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
};

export function t(lang: LangCode, key: StringKey, vars?: Record<string, string | number>): string {
  const dict = DICTS[lang] ?? en;
  let text = dict[key] ?? en[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

export function formatDate(lang: LangCode, timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleDateString(LOCALES[lang], {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return new Date(timestamp).toISOString().slice(0, 10);
  }
}

export function formatVerifiedDate(lang: LangCode, isoDate: string): string {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return isoDate;
  return formatDate(lang, parsed);
}
