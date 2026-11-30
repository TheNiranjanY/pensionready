import type { QuestionId } from '../types.ts';
import type { StringKey } from './index.ts';

export const QUESTION_KEYS: Record<QuestionId, { text: StringKey; help: StringKey }> = {
  age: { text: 'ask.age', help: 'ask.ageHelp' },
  bpl: { text: 'ask.bpl', help: 'ask.bplHelp' },
  non_worker: { text: 'ask.non_worker', help: 'ask.non_workerHelp' },
};
