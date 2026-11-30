interface RecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface RecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: RecognitionAlternative;
}

interface RecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: RecognitionResult;
  };
}

interface RecognitionErrorEvent {
  error: string;
  message?: string;
}

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

type RecognitionCtor = new () => RecognitionLike;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isRecognitionSupported(): boolean {
  return recognitionCtor() !== null;
}

export type RecognitionFailure =
  | 'not-allowed'
  | 'service-not-allowed'
  | 'network'
  | 'no-speech'
  | 'aborted'
  | 'other';

export interface RecognitionHandlers {
  lang: string;
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (failure: RecognitionFailure) => void;
  onEnd: () => void;
}

export interface RecognitionSession {
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function createRecognition(handlers: RecognitionHandlers): RecognitionSession | null {
  const Ctor = recognitionCtor();
  if (!Ctor) return null;

  const recognizer = new Ctor();
  recognizer.lang = handlers.lang;
  recognizer.continuous = false;
  recognizer.interimResults = true;
  recognizer.maxAlternatives = 1;

  let active = false;

  recognizer.onresult = (event) => {
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      const transcript = result[0]?.transcript?.trim() ?? '';
      if (!transcript) continue;
      if (result.isFinal) handlers.onFinal(transcript);
      else handlers.onInterim(transcript);
    }
  };

  recognizer.onerror = (event) => {
    const known: RecognitionFailure[] = [
      'not-allowed',
      'service-not-allowed',
      'network',
      'no-speech',
      'aborted',
    ];
    const failure = known.includes(event.error as RecognitionFailure)
      ? (event.error as RecognitionFailure)
      : 'other';
    handlers.onError(failure);
  };

  recognizer.onend = () => {
    active = false;
    handlers.onEnd();
  };

  return {
    start: () => {
      if (active) return;
      try {
        recognizer.start();
        active = true;
      } catch {
        active = false;
      }
    },
    stop: () => {
      try {
        recognizer.stop();
      } catch {
        /* already stopped */
      }
    },
    abort: () => {
      active = false;
      try {
        recognizer.abort();
      } catch {
        /* already stopped */
      }
    },
  };
}
