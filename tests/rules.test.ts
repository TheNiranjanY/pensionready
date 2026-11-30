import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AnswerRecord, SchemeProfile } from '../src/types.ts';
import { evaluateEligibility } from '../src/rules/evaluateEligibility.ts';

const profile: SchemeProfile = {
  scheme_id: 'test-scheme',
  official_name: 'Test scheme',
  former_names: [],
  jurisdiction: 'IN-XX',
  jurisdiction_label: { en: 'Test', hi: 'परीक्षण', ta: 'சோதனை' },
  target_beneficiary: 'Test',
  profile_status: 'verified',
  questions: [
    { id: 'age', kind: 'age' },
    { id: 'bpl', kind: 'yesno' },
  ],
  rules: [
    {
      id: 'r-age',
      question_id: 'age',
      kind: 'min_age',
      compare_value: 60,
      requirement: 'Age 60 or above.',
      plain_label: { en: 'Age 60+', hi: '60+', ta: '60+' },
      source_url: 'https://example.gov.in',
    },
    {
      id: 'r-bpl',
      question_id: 'bpl',
      kind: 'equals',
      compare_value: 'yes',
      requirement: 'BPL household.',
      plain_label: { en: 'BPL', hi: 'बीपीएल', ta: 'பிபிஎல்' },
      source_url: 'https://example.gov.in',
    },
  ],
  documents: [],
  application_channel: {
    label: { en: 'Office', hi: 'कार्यालय', ta: 'அலுவலகம்' },
    url: 'https://example.gov.in',
    note: { en: 'Note', hi: 'टिप्पणी', ta: 'குறிப்பு' },
  },
  source_urls: ['https://example.gov.in'],
  source_page_updated: 'Not displayed',
  last_verified_at: '2026-11-30',
  verified_by: 'test',
  language_versions: ['en', 'hi', 'ta'],
};

const confirmed = (value: AnswerRecord['value']): AnswerRecord => ({
  raw: String(value),
  value,
  confirmed: true,
});

test('all confirmed answers that match produce potential_match', () => {
  const result = evaluateEligibility(profile, {
    age: confirmed(62),
    bpl: confirmed('yes'),
  });
  assert.equal(result.outcome, 'potential_match');
  assert.deepEqual(
    result.conditions.map((c) => c.status),
    ['satisfied', 'satisfied'],
  );
});

test('age below the minimum produces possible_mismatch', () => {
  const result = evaluateEligibility(profile, {
    age: confirmed(58),
    bpl: confirmed('yes'),
  });
  assert.equal(result.outcome, 'possible_mismatch');
  assert.equal(result.conditions[0].status, 'not_satisfied');
});

test('a no answer to BPL produces possible_mismatch', () => {
  const result = evaluateEligibility(profile, {
    age: confirmed(70),
    bpl: confirmed('no'),
  });
  assert.equal(result.outcome, 'possible_mismatch');
  assert.equal(result.conditions[1].status, 'not_satisfied');
});

test('unconfirmed answers are never treated as satisfied', () => {
  const result = evaluateEligibility(profile, {
    age: { raw: '62', value: 62, confirmed: false },
    bpl: confirmed('yes'),
  });
  assert.equal(result.outcome, 'needs_verification');
  assert.equal(result.conditions[0].status, 'unknown');
});

test('unknown values produce needs_verification', () => {
  const result = evaluateEligibility(profile, {
    age: confirmed(65),
    bpl: confirmed('unknown'),
  });
  assert.equal(result.outcome, 'needs_verification');
  assert.equal(result.conditions[1].status, 'unknown');
});

test('a mismatch takes precedence over unknown conditions', () => {
  const result = evaluateEligibility(profile, {
    age: confirmed(55),
    bpl: confirmed('unknown'),
  });
  assert.equal(result.outcome, 'possible_mismatch');
});
