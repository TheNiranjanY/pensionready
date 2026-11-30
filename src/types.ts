export type LangCode = 'en' | 'hi' | 'ta';

export type LocalizedText = Record<LangCode, string>;

export type QuestionId = 'age' | 'bpl' | 'non_worker';

export type AnswerValue = 'yes' | 'no' | 'unknown' | number | null;

export interface AnswerRecord {
  raw: string;
  value: AnswerValue;
  confirmed: boolean;
}

export type DocStatus = 'have' | 'missing' | 'unknown';

export interface QuestionDef {
  id: QuestionId;
  kind: 'age' | 'yesno';
}

export interface SchemeRule {
  id: string;
  question_id: QuestionId;
  /** min_age: answer >= compare_value. equals: answer === compare_value. */
  kind: 'min_age' | 'equals';
  compare_value: number | string;
  /** Official requirement wording, kept in the source language of the page. */
  requirement: string;
  /** Plain-language short label shown next to the condition. */
  plain_label: LocalizedText;
  source_url: string;
}

export interface SchemeDocument {
  id: string;
  name: LocalizedText;
  why: LocalizedText;
  source_url: string;
}

export interface ApplicationChannel {
  label: LocalizedText;
  url: string;
  note: LocalizedText;
}

export type ProfileStatus = 'verified' | 'draft';

export interface SchemeProfile {
  scheme_id: string;
  official_name: string;
  former_names: string[];
  jurisdiction: string;
  jurisdiction_label: LocalizedText;
  target_beneficiary: string;
  profile_status: ProfileStatus;
  questions: QuestionDef[];
  rules: SchemeRule[];
  documents: SchemeDocument[];
  application_channel: ApplicationChannel;
  source_urls: string[];
  source_page_updated: string;
  last_verified_at: string;
  verified_by: string;
  language_versions: LangCode[];
}

export interface StateEntry {
  id: string;
  name: string;
  covered: boolean;
  profile_ids: string[];
}

export type ConditionStatus = 'satisfied' | 'not_satisfied' | 'unknown';

export interface ConditionResult {
  rule: SchemeRule;
  status: ConditionStatus;
  answer_value: AnswerValue;
}

export type Outcome = 'potential_match' | 'possible_mismatch' | 'needs_verification';

export interface EvaluationResult {
  outcome: Outcome;
  conditions: ConditionResult[];
}

export type SessionPhase =
  | { name: 'setup' }
  | { name: 'ask'; index: number }
  | { name: 'confirm'; index: number; raw: string; value: AnswerValue; parseOk: boolean }
  | { name: 'result' }
  | { name: 'documents'; index: number }
  | { name: 'sheet' };

export interface SessionState {
  sessionId: string;
  startedAt: number;
  language: LangCode;
  jurisdictionId: string | null;
  profileId: string | null;
  phase: SessionPhase;
  answers: Partial<Record<QuestionId, AnswerRecord>>;
  documentStatus: Record<string, DocStatus>;
}
