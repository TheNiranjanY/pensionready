import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectSpokenCommand,
  normalizeTranscript,
  parseAge,
  parseYesNo,
  stripWakeWords,
} from '../src/conversation/parsers.ts';

test('parseAge understands digits', () => {
  assert.deepEqual(parseAge('I am 62 years old'), { value: 62, ok: true });
  assert.deepEqual(parseAge('aged 60'), { value: 60, ok: true });
});

test('parseAge understands English number words', () => {
  assert.deepEqual(parseAge('sixty two'), { value: 62, ok: true });
  assert.deepEqual(parseAge('seventy five years'), { value: 75, ok: true });
  assert.deepEqual(parseAge('eighty'), { value: 80, ok: true });
});

test('parseAge understands Hindi and Tamil words and digits', () => {
  assert.deepEqual(parseAge('बासठ साल'), { value: 62, ok: true });
  assert.deepEqual(parseAge('पचहत्तर'), { value: 75, ok: true });
  assert.deepEqual(parseAge('அறுபத்தைந்து'), { value: 65, ok: true });
  assert.deepEqual(parseAge('தொண்ணூறு'), { value: 90, ok: true });
  assert.deepEqual(parseAge('६८'), { value: 68, ok: true });
});

test('parseAge rejects answers with no age', () => {
  assert.equal(parseAge('I am not sure').ok, false);
  assert.equal(parseAge('two hundred and ten').value, null);
});

test('parseYesNo handles all three languages', () => {
  assert.equal(parseYesNo('yes').value, 'yes');
  assert.equal(parseYesNo('हाँ').value, 'yes');
  assert.equal(parseYesNo('ஆம்').value, 'yes');
  assert.equal(parseYesNo('no').value, 'no');
  assert.equal(parseYesNo('नहीं').value, 'no');
  assert.equal(parseYesNo('இல்லை').value, 'no');
});

test('parseYesNo distinguishes unknown from negative', () => {
  assert.equal(parseYesNo("I don't know").value, 'unknown');
  assert.equal(parseYesNo('पता नहीं').value, 'unknown');
  assert.equal(parseYesNo('தெரியாது').value, 'unknown');
  assert.equal(parseYesNo("I don't have a BPL card").value, 'no');
  assert.equal(parseYesNo('I have a BPL number').value, 'yes');
});

test('normalizeTranscript strips punctuation and maps Devanagari digits', () => {
  assert.equal(normalizeTranscript('  Age: ६२! ').trim(), 'age 62');
});

test('stripWakeWords removes the wake phrase', () => {
  const cleaned = stripWakeWords('Pension ready, I am 62 years old');
  assert.equal(parseAge(cleaned).value, 62);
});

test('detectSpokenCommand finds repeat, slow and help requests', () => {
  assert.equal(detectSpokenCommand('please say that again'), 'repeat');
  assert.equal(detectSpokenCommand('धीरे बोलिए'), 'slow');
  assert.equal(detectSpokenCommand('I need help'), 'help');
  assert.equal(detectSpokenCommand('sixty two'), null);
});
