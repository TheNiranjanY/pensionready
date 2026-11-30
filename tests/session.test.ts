import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { SchemeProfile } from '../src/types.ts';
import {
  beginChecklist,
  confirmAnswer,
  createSession,
  setDocumentStatus,
  submitAnswer,
  updateAnswer,
} from '../src/conversation/sessionMachine.ts';

function fixture(documents: number): SchemeProfile {
  return {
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
    rules: [],
    documents: Array.from({ length: documents }, (_, i) => ({
      id: `doc-${i}`,
      name: { en: `Doc ${i}`, hi: `दस्तावेज़ ${i}`, ta: `ஆவணம் ${i}` },
      why: { en: 'Because', hi: 'क्योंकि', ta: 'ஏனெனில்' },
      source_url: 'https://example.gov.in',
    })),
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
}

test('questions advance through confirm to result', () => {
  const profile = fixture(0);
  let state = createSession({
    language: 'en',
    jurisdictionId: 'IN-TN',
    profileId: 'test-scheme',
    id: 's1',
    now: 1,
  });
  assert.equal(state.phase.name, 'ask');

  state = submitAnswer(state, 'sixty two', 62, true);
  assert.equal(state.phase.name, 'confirm');
  state = confirmAnswer(state, profile);
  assert.equal(state.phase.name, 'ask');
  assert.equal(state.answers.age?.confirmed, true);

  state = submitAnswer(state, 'yes', 'yes', true);
  state = confirmAnswer(state, profile);
  assert.equal(state.phase.name, 'result');
  assert.equal(state.answers.bpl?.value, 'yes');
});

test('confirmation can be overridden or marked unknown', () => {
  const profile = fixture(0);
  let state = createSession({ language: 'ta', jurisdictionId: 'IN-TN', profileId: 'test-scheme' });
  state = submitAnswer(state, 'maybe sixty', null, false);
  state = confirmAnswer(state, profile, 60);
  assert.equal(state.answers.age?.value, 60);

  state = submitAnswer(state, '', null, false);
  state = confirmAnswer(state, profile, 'unknown');
  assert.equal(state.answers.bpl?.value, 'unknown');
});

test('answers can be corrected on the result screen', () => {
  const state = updateAnswer(
    createSession({ language: 'hi', jurisdictionId: 'IN-TN', profileId: 'test-scheme' }),
    'age',
    'seventy',
    70,
  );
  assert.equal(state.answers.age?.value, 70);
  assert.equal(state.answers.age?.confirmed, true);
});

test('document checklist advances and ends on the sheet', () => {
  const profile = fixture(2);
  let state = createSession({ language: 'en', jurisdictionId: 'IN-TN', profileId: 'test-scheme' });
  state = beginChecklist(state, profile);
  assert.deepEqual(state.phase, { name: 'documents', index: 0 });
  state = setDocumentStatus(state, profile, 'doc-0', 'have');
  assert.deepEqual(state.phase, { name: 'documents', index: 1 });
  state = setDocumentStatus(state, profile, 'doc-1', 'missing');
  assert.deepEqual(state.phase, { name: 'sheet' });
  assert.equal(state.documentStatus['doc-1'], 'missing');
});

test('profiles without documents go straight to the sheet', () => {
  const profile = fixture(0);
  const state = beginChecklist(
    createSession({ language: 'en', jurisdictionId: 'IN', profileId: 'test-scheme' }),
    profile,
  );
  assert.deepEqual(state.phase, { name: 'sheet' });
});
