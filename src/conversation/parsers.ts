import type { AnswerValue } from '../types.ts';

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

export function normalizeTranscript(text: string): string {
  const digits = text
    .normalize('NFKC')
    .replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch)
    .toLowerCase();
  return ` ${digits.replace(/[-_/.,।?!:;]+/g, ' ').replace(/\s+/g, ' ').trim()} `;
}

const ENGLISH_TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

const ENGLISH_UNITS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
};

const WORD_NUMBERS: Record<string, number> = {
  साठ: 60,
  इकसठ: 61,
  बासठ: 62,
  तिरसठ: 63,
  चौंसठ: 64,
  पैंसठ: 65,
  छियासठ: 66,
  सड़सठ: 67,
  अड़सठ: 68,
  उनहत्तर: 69,
  सत्तर: 70,
  इकहत्तर: 71,
  बहत्तर: 72,
  तिहत्तर: 73,
  चौहत्तर: 74,
  पचहत्तर: 75,
  छिहत्तर: 76,
  सतहत्तर: 77,
  अठहत्तर: 78,
  उन्नासी: 79,
  अस्सी: 80,
  इक्यासी: 81,
  बयासी: 82,
  तिरासी: 83,
  चौरासी: 84,
  पचासी: 85,
  छियासी: 86,
  सत्तासी: 87,
  अट्ठासी: 88,
  नवासी: 89,
  नब्बे: 90,
  इक्यानवे: 91,
  बानवे: 92,
  तिरानवे: 93,
  चौरानवे: 94,
  पंचानवे: 95,
  छियानवे: 96,
  सत्तानवे: 97,
  अट्ठानवे: 98,
  निन्यानवे: 99,
  सौ: 100,
  அறுபது: 60,
  அறுபத்திரண்டு: 62,
  அறுபத்தைந்து: 65,
  எழுபது: 70,
  எழுபத்திரண்டு: 72,
  எழுபத்தைந்து: 75,
  எண்பது: 80,
  எண்பத்தைந்து: 85,
  தொண்ணூறு: 90,
  தொண்ணூற்றைந்து: 95,
  நூறு: 100,
};

export interface NumberParse {
  value: number | null;
  ok: boolean;
}

export function parseAge(text: string): NumberParse {
  const padded = normalizeTranscript(text);
  const digitMatch = padded.match(/(\d{1,3})/);
  if (digitMatch) {
    const age = Number.parseInt(digitMatch[1], 10);
    if (age > 0 && age <= 120) return { value: age, ok: true };
    return { value: null, ok: false };
  }

  const tokens = padded.trim().split(' ');
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const direct = WORD_NUMBERS[token];
    if (direct) return { value: direct, ok: true };
    const tens = ENGLISH_TENS[token];
    if (tens) {
      const next = tokens[i + 1];
      const unit = next ? ENGLISH_UNITS[next] : undefined;
      return { value: tens + (unit ?? 0), ok: true };
    }
    if (token === 'hundred') {
      const previous = ENGLISH_UNITS[tokens[i - 1] ?? ''];
      if (previous && previous !== 1) return { value: null, ok: false };
      return { value: 100, ok: true };
    }
  }

  return { value: null, ok: false };
}

const YES_TOKENS = new Set([
  'yes',
  'yeah',
  'yep',
  'y',
  'haan',
  'han',
  'ha',
  'hai',
  'हाँ',
  'हां',
  'जी',
  'हो',
  'ஆம்',
  'ஆமா',
  'ஆமாம்',
  'சரி',
]);

const NO_TOKENS = new Set([
  'no',
  'nope',
  'n',
  'nahi',
  'nahin',
  'नहीं',
  'ना',
  'नही',
  'இல்லை',
  'இல்ல',
  'வேண்டாம்',
]);

const UNKNOWN_PHRASES = [
  "don't know",
  'do not know',
  'not sure',
  "don't remember",
  'dont know',
  'pata nahi',
  'पता नहीं',
  'मालूम नहीं',
  'தெரியாது',
  'தெரியவில்லை',
];

export interface AnswerParse {
  value: AnswerValue;
  ok: boolean;
}

export function parseYesNo(text: string): AnswerParse {
  const padded = normalizeTranscript(text);
  const joined = padded.trim();

  if (UNKNOWN_PHRASES.some((phrase) => joined.includes(phrase))) {
    return { value: 'unknown', ok: true };
  }
  if (/\b(don'?t have|do not have|don'?t do|do not do|no card|no number)\b/.test(joined)) {
    return { value: 'no', ok: true };
  }
  if (/\b(i do|i have|i am|i've)\b/.test(joined) && !NO_TOKENS.has(joined.split(' ')[0])) {
    return { value: 'yes', ok: true };
  }

  const tokens = joined.split(' ').filter(Boolean);
  for (const token of tokens) {
    if (NO_TOKENS.has(token)) return { value: 'no', ok: true };
  }
  for (const token of tokens) {
    if (YES_TOKENS.has(token)) return { value: 'yes', ok: true };
  }
  return { value: null, ok: false };
}

export function parseAnswer(kind: 'age' | 'yesno', text: string): AnswerParse {
  if (kind === 'age') {
    const parsed = parseAge(text);
    return { value: parsed.value, ok: parsed.ok };
  }
  return parseYesNo(text);
}

const WAKE_WORD_PHRASES = [
  'pension ready',
  'hey pension',
  'hello pension',
  'पेंशन रेडी',
  'पेंशन रेडी सुनो',
  'பென்ஷன் ரெடி',
];

export function stripWakeWords(text: string): string {
  let result = text;
  for (const phrase of WAKE_WORD_PHRASES) {
    const pattern = new RegExp(phrase, 'gi');
    result = result.replace(pattern, ' ');
  }
  return result.replace(/\s+/g, ' ').trim();
}

export type SpokenCommand = 'repeat' | 'slow' | 'help' | null;

export function detectSpokenCommand(text: string): SpokenCommand {
  const joined = normalizeTranscript(text).trim();
  if (
    /(help me|need help|call (someone|a person)|talk to (a person|someone)|operator|facilitator|मदद|सहायता|உதவி|ஆளைக் கூப்பிடு)/.test(
      joined,
    )
  ) {
    return 'help';
  }
  if (/(slow(er)?|धीरे|धीमा|மெதுவாக|மெதுவா)/.test(joined)) {
    return 'slow';
  }
  if (/(repeat|say (that|it) again|again please|फिर से|दोबारा|மீண்டும்)/.test(joined)) {
    return 'repeat';
  }
  return null;
}
