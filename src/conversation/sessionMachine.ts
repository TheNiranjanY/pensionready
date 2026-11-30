import type {
  AnswerValue,
  DocStatus,
  LangCode,
  SchemeProfile,
  SessionPhase,
  SessionState,
} from '../types.ts';

export interface NewSession {
  language: LangCode;
  jurisdictionId: string;
  profileId: string;
  now?: number;
  id?: string;
}

export function newSessionId(): string {
  const globalCrypto = globalThis.crypto as Crypto | undefined;
  if (globalCrypto?.randomUUID) return globalCrypto.randomUUID();
  return `pr-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

export function createSession(params: NewSession): SessionState {
  const now = params.now ?? Date.now();
  return {
    sessionId: params.id ?? newSessionId(),
    startedAt: now,
    language: params.language,
    jurisdictionId: params.jurisdictionId,
    profileId: params.profileId,
    phase: { name: 'ask', index: 0 },
    answers: {},
    documentStatus: {},
  };
}

export function currentQuestionIndex(phase: SessionPhase): number | null {
  if (phase.name === 'ask' || phase.name === 'confirm') return phase.index;
  return null;
}

export function submitAnswer(state: SessionState, raw: string, value: AnswerValue, parseOk: boolean): SessionState {
  if (state.phase.name !== 'ask') return state;
  return {
    ...state,
    phase: { name: 'confirm', index: state.phase.index, raw, value, parseOk },
  };
}

export function rejectConfirmation(state: SessionState): SessionState {
  if (state.phase.name !== 'confirm') return state;
  return { ...state, phase: { name: 'ask', index: state.phase.index } };
}

export function confirmAnswer(
  state: SessionState,
  profile: SchemeProfile,
  override?: AnswerValue,
): SessionState {
  if (state.phase.name !== 'confirm') return state;
  const question = profile.questions[state.phase.index];
  if (!question) return state;

  const value = override === undefined ? state.phase.value : override;
  const answers = {
    ...state.answers,
    [question.id]: { raw: state.phase.raw, value, confirmed: true },
  };

  const nextIndex = state.phase.index + 1;
  const phase: SessionPhase =
    nextIndex < profile.questions.length ? { name: 'ask', index: nextIndex } : { name: 'result' };
  return { ...state, answers, phase };
}

export function goToResult(state: SessionState): SessionState {
  return { ...state, phase: { name: 'result' } };
}

export function beginChecklist(state: SessionState, profile: SchemeProfile): SessionState {
  if (profile.documents.length === 0) return { ...state, phase: { name: 'sheet' } };
  return { ...state, phase: { name: 'documents', index: 0 } };
}

export function setDocumentStatus(
  state: SessionState,
  profile: SchemeProfile,
  docId: string,
  status: DocStatus,
): SessionState {
  if (state.phase.name !== 'documents') return state;
  const documentStatus = { ...state.documentStatus, [docId]: status };
  const nextIndex = state.phase.index + 1;
  const phase: SessionPhase =
    nextIndex < profile.documents.length ? { name: 'documents', index: nextIndex } : { name: 'sheet' };
  return { ...state, documentStatus, phase };
}

export function backToResult(state: SessionState): SessionState {
  return { ...state, phase: { name: 'result' } };
}

export function updateAnswer(
  state: SessionState,
  questionId: SchemeProfile['questions'][number]['id'],
  raw: string,
  value: AnswerValue,
): SessionState {
  return {
    ...state,
    answers: { ...state.answers, [questionId]: { raw, value, confirmed: true } },
  };
}
