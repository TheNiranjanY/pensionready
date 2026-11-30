import type {
  AnswerRecord,
  AnswerValue,
  ConditionResult,
  EvaluationResult,
  Outcome,
  QuestionId,
  SchemeProfile,
  SchemeRule,
} from '../types.ts';

function usableAnswer(answer: AnswerRecord | undefined): AnswerValue | null {
  if (!answer || !answer.confirmed) return null;
  if (answer.value === null || answer.value === 'unknown') return null;
  return answer.value;
}

export function evaluateCondition(
  rule: SchemeRule,
  answers: Partial<Record<QuestionId, AnswerRecord>>,
): ConditionResult {
  const stored = answers[rule.question_id];
  const value = usableAnswer(stored);

  if (value === null) {
    return { rule, status: 'unknown', answer_value: stored?.value ?? null };
  }

  if (rule.kind === 'min_age') {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return { rule, status: 'unknown', answer_value: value };
    }
    const minimum = Number(rule.compare_value);
    return {
      rule,
      status: value >= minimum ? 'satisfied' : 'not_satisfied',
      answer_value: value,
    };
  }

  return {
    rule,
    status: value === rule.compare_value ? 'satisfied' : 'not_satisfied',
    answer_value: value,
  };
}

export function outcomeFromConditions(conditions: ConditionResult[]): Outcome {
  if (conditions.some((c) => c.status === 'not_satisfied')) return 'possible_mismatch';
  if (conditions.some((c) => c.status === 'unknown')) return 'needs_verification';
  return 'potential_match';
}

export function evaluateEligibility(
  profile: SchemeProfile,
  answers: Partial<Record<QuestionId, AnswerRecord>>,
): EvaluationResult {
  const conditions = profile.rules.map((rule) => evaluateCondition(rule, answers));
  return { outcome: outcomeFromConditions(conditions), conditions };
}
