import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AnswerValue,
  DocStatus,
  LangCode,
  QuestionId,
  SchemeProfile,
  SessionState,
} from './types.ts';
import { SPEECH_LANG, t } from './i18n/index.ts';
import { answerText } from './i18n/answers.ts';
import { QUESTION_KEYS } from './i18n/questions.ts';
import { evaluateEligibility } from './rules/evaluateEligibility.ts';
import type { EvaluationResult } from './types.ts';
import {
  backToResult,
  beginChecklist,
  confirmAnswer,
  createSession,
  rejectConfirmation,
  setDocumentStatus,
  submitAnswer,
  updateAnswer,
} from './conversation/sessionMachine.ts';
import {
  detectSpokenCommand,
  parseAnswer,
  parseYesNo,
  stripWakeWords,
} from './conversation/parsers.ts';
import { centralProfile, getProfile, resolveProfile } from './data/schemeService.ts';
import { createRecognition, isRecognitionSupported } from './speech/speechRecognition.ts';
import type { RecognitionSession } from './speech/speechRecognition.ts';
import { cancelSpeech, speak } from './speech/speechSynthesis.ts';
import { Header } from './components/Header.tsx';
import { SetupScreen } from './components/SetupScreen.tsx';
import { Transcript } from './components/Transcript.tsx';
import type { TranscriptEntry } from './components/Transcript.tsx';
import { QuestionCard } from './components/QuestionCard.tsx';
import { ConfirmationCard } from './components/ConfirmationCard.tsx';
import { ResultCard } from './components/ResultCard.tsx';
import { DocumentChecklist } from './components/DocumentChecklist.tsx';
import { PreparationSheet } from './components/PreparationSheet.tsx';

const IDLE_MS = 5 * 60 * 1000;

function describeHeard(
  lang: LangCode,
  phase: Extract<SessionState['phase'], { name: 'confirm' }>,
): string {
  if (!phase.parseOk) return phase.raw || t(lang, 'confirm.heardUnknown');
  return answerText(lang, phase.value);
}

function promptText(
  session: SessionState,
  profile: SchemeProfile,
  evaluation: EvaluationResult,
): string {
  const lang = session.language;
  const phase = session.phase;
  switch (phase.name) {
    case 'ask': {
      const question = profile.questions[phase.index];
      if (!question) return '';
      return `${t(lang, QUESTION_KEYS[question.id].text)} ${t(lang, QUESTION_KEYS[question.id].help)}`;
    }
    case 'confirm': {
      const heard = describeHeard(lang, phase);
      const base = `${t(lang, 'confirm.title', { answer: heard })} ${t(lang, 'confirm.question')}`;
      return phase.parseOk ? base : `${base} ${t(lang, 'confirm.retryPrompt')}`;
    }
    case 'result':
      return `${t(lang, `result.outcome.${evaluation.outcome}.title`)} ${t(
        lang,
        `result.outcome.${evaluation.outcome}.body`,
      )}`;
    case 'documents': {
      const document = profile.documents[phase.index];
      return document ? t(lang, 'docs.ask', { doc: document.name[lang] }) : '';
    }
    case 'sheet':
      return `${t(lang, 'sheet.title')} ${t(lang, 'sheet.subtitle')}`;
    default:
      return '';
  }
}

function phaseKey(session: SessionState, evaluation: EvaluationResult): string {
  const phase = session.phase;
  switch (phase.name) {
    case 'ask':
      return `ask:${phase.index}`;
    case 'confirm':
      return `confirm:${phase.index}:${phase.raw}:${String(phase.value)}:${String(phase.parseOk)}`;
    case 'documents':
      return `documents:${phase.index}`;
    case 'result':
      return `result:${evaluation.outcome}`;
    case 'sheet':
      return 'sheet';
    default:
      return 'setup';
  }
}

export default function App() {
  const [lang, setLang] = useState<LangCode>('en');
  const [stateId, setStateId] = useState('');
  const [session, setSession] = useState<SessionState | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [textMode, setTextMode] = useState(() => !isRecognitionSupported());
  const [soundOn, setSoundOn] = useState(true);

  const profile = useMemo<SchemeProfile | null>(() => {
    if (!session?.profileId) return null;
    return getProfile(session.profileId) ?? centralProfile();
  }, [session]);

  const evaluation = useMemo<EvaluationResult | null>(() => {
    if (!session || !profile) return null;
    return evaluateEligibility(profile, session.answers);
  }, [session, profile]);

  const activeLang = session?.language ?? lang;
  const recognizerRef = useRef<RecognitionSession | null>(null);
  const lastPromptRef = useRef('');
  const handleSpokenRef = useRef<(text: string) => void>(() => {});

  const appendTranscript = (role: TranscriptEntry['role'], text: string) => {
    setTranscript((previous) => [...previous, { role, text }]);
  };

  const speakText = (text: string, rate = 0.9) => {
    if (!soundOn || !text) return;
    void speak(text, SPEECH_LANG[activeLang], rate);
  };

  const announce = (text: string) => {
    appendTranscript('assistant', text);
    speakText(text);
  };

  const clearSession = () => {
    recognizerRef.current?.abort();
    recognizerRef.current = null;
    cancelSpeech();
    setSession(null);
    setStateId('');
    setTranscript([]);
    setListening(false);
    setInterim('');
    setMicError(null);
    lastPromptRef.current = '';
  };

  const startSession = () => {
    if (!stateId) return;
    const resolved = resolveProfile(stateId);
    const next = createSession({
      language: lang,
      jurisdictionId: stateId,
      profileId: resolved.profile.scheme_id,
    });
    cancelSpeech();
    lastPromptRef.current = '';
    setTranscript([]);
    setMicError(null);
    setSession(next);
  };

  const endSession = () => {
    if (window.confirm(t(activeLang, 'facilitator.endConfirm'))) clearSession();
  };

  const toggleSound = () => {
    if (soundOn) cancelSpeech();
    setSoundOn(!soundOn);
  };

  const speakQuestion = (index: number, rate = 0.9) => {
    if (!profile) return;
    const question = profile.questions[index];
    if (!question) return;
    speakText(
      `${t(activeLang, QUESTION_KEYS[question.id].text)} ${t(activeLang, QUESTION_KEYS[question.id].help)}`,
      rate,
    );
  };

  const speakCurrentPrompt = (rate = 0.9) => {
    if (!session || !profile || !evaluation) return;
    speakText(promptText(session, profile, evaluation), rate);
  };

  const submitSpokenAnswer = (raw: string) => {
    if (!session || !profile || session.phase.name !== 'ask') return;
    const question = profile.questions[session.phase.index];
    if (!question) return;
    const parsed = parseAnswer(question.kind, raw);
    appendTranscript('you', raw);
    setSession(submitAnswer(session, raw, parsed.value, parsed.ok));
  };

  const handleSpoken = (rawText: string) => {
    if (!session || !profile) return;
    const text = stripWakeWords(rawText).trim();
    if (!text) return;

    const command = detectSpokenCommand(text);
    if (command === 'help') {
      announce(t(activeLang, 'voice.helpNeeded'));
      return;
    }

    const phase = session.phase;
    if (phase.name === 'ask') {
      if (command === 'repeat') {
        speakQuestion(phase.index);
        return;
      }
      if (command === 'slow') {
        speakQuestion(phase.index, 0.65);
        return;
      }
      submitSpokenAnswer(text);
      return;
    }

    if (phase.name === 'confirm') {
      if (command === 'repeat') {
        speakCurrentPrompt();
        return;
      }
      if (command === 'slow') {
        speakCurrentPrompt(0.65);
        return;
      }
      const parsed = parseYesNo(text);
      appendTranscript('you', text);
      if (parsed.value === 'yes' && phase.value !== null) {
        setSession(confirmAnswer(session, profile));
      } else if (parsed.value === 'no') {
        setSession(rejectConfirmation(session));
      } else if (parsed.value === 'unknown') {
        setSession(confirmAnswer(session, profile, 'unknown'));
      } else if (parsed.value === 'yes') {
        setSession(rejectConfirmation(session));
      }
    }
  };
  handleSpokenRef.current = handleSpoken;

  const toggleMic = () => {
    if (listening) {
      recognizerRef.current?.stop();
      setListening(false);
      return;
    }
    if (!isRecognitionSupported()) {
      setTextMode(true);
      setMicError(t(activeLang, 'mic.unsupported'));
      return;
    }
    cancelSpeech();
    setMicError(null);
    setInterim('');
    const recognizer = createRecognition({
      lang: SPEECH_LANG[activeLang],
      onInterim: (text) => setInterim(text),
      onFinal: (text) => {
        setInterim('');
        recognizerRef.current?.stop();
        handleSpokenRef.current(text);
      },
      onError: (failure) => {
        if (failure === 'not-allowed' || failure === 'service-not-allowed') {
          setMicError(t(activeLang, 'mic.permission'));
        } else if (failure !== 'no-speech' && failure !== 'aborted') {
          setMicError(t(activeLang, 'mic.error'));
        }
      },
      onEnd: () => {
        setListening(false);
        setInterim('');
      },
    });
    if (!recognizer) {
      setTextMode(true);
      return;
    }
    recognizerRef.current = recognizer;
    setListening(true);
    recognizer.start();
  };

  const skipQuestion = () => {
    if (!session || !profile || session.phase.name !== 'ask') return;
    appendTranscript('you', t(activeLang, 'confirm.heardUnknown'));
    const marked = submitAnswer(session, '', 'unknown', true);
    setSession(confirmAnswer(marked, profile));
  };

  const confirmYes = () => {
    if (!session || !profile || session.phase.name !== 'confirm') return;
    if (session.phase.value === null) return;
    setSession(confirmAnswer(session, profile));
  };

  const confirmNo = () => {
    if (!session) return;
    setSession(rejectConfirmation(session));
  };

  const confirmUnknown = () => {
    if (!session || !profile) return;
    setSession(confirmAnswer(session, profile, 'unknown'));
  };

  const goToDocuments = () => {
    if (!session || !profile) return;
    setSession(beginChecklist(session, profile));
  };

  const markDocument = (status: DocStatus) => {
    if (!session || !profile || session.phase.name !== 'documents') return;
    const document = profile.documents[session.phase.index];
    if (!document) return;
    setSession(setDocumentStatus(session, profile, document.id, status));
  };

  const changeAnswer = (questionId: QuestionId, raw: string, value: AnswerValue) => {
    setSession((previous) => (previous ? updateAnswer(previous, questionId, raw, value) : previous));
  };

  useEffect(() => {
    if (!session || !profile || !evaluation) return;
    const key = `${session.sessionId}:${phaseKey(session, evaluation)}`;
    if (lastPromptRef.current === key) return;
    lastPromptRef.current = key;
    const text = promptText(session, profile, evaluation);
    if (!text) return;
    appendTranscript('assistant', text);
    speakText(text);
  }, [session, profile, evaluation]);

  useEffect(() => {
    if (!session || session.phase.name === 'sheet') return;
    let timer = window.setTimeout(() => {
      clearSession();
    }, IDLE_MS);
    const bump = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        clearSession();
      }, IDLE_MS);
    };
    window.addEventListener('pointerdown', bump);
    window.addEventListener('keydown', bump);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', bump);
      window.removeEventListener('keydown', bump);
    };
  }, [session]);

  useEffect(
    () => () => {
      recognizerRef.current?.abort();
      cancelSpeech();
    },
    [],
  );

  const stopListeningIfNeeded = () => {
    recognizerRef.current?.abort();
    setListening(false);
    setInterim('');
  };

  const toggleTextMode = () => {
    stopListeningIfNeeded();
    setTextMode((value) => !value);
  };

  const repeatQuestion = () => {
    if (!session || session.phase.name !== 'ask') return;
    speakQuestion(session.phase.index, 0.8);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        lang={activeLang}
        active={Boolean(session)}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        onEnd={endSession}
      />

      {!session || !profile || !evaluation ? (
        <SetupScreen
          lang={lang}
          onLang={setLang}
          stateId={stateId}
          onState={setStateId}
          onStart={startSession}
          recognitionSupported={isRecognitionSupported()}
        />
      ) : (
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 print:max-w-none print:p-0">
          <Transcript lang={activeLang} entries={transcript} />

          {session.phase.name === 'ask' && (
            <QuestionCard
              key={`ask-${session.phase.index}`}
              lang={activeLang}
              profile={profile}
              index={session.phase.index}
              listening={listening}
              interim={interim}
              micSupported={isRecognitionSupported()}
              micError={micError}
              textMode={textMode}
              onToggleMic={toggleMic}
              onRepeat={repeatQuestion}
              onToggleText={toggleTextMode}
              onSkip={skipQuestion}
              onTextSubmit={(text) => {
                const cleaned = stripWakeWords(text).trim();
                if (cleaned) submitSpokenAnswer(cleaned);
              }}
            />
          )}

          {session.phase.name === 'confirm' && (
            <ConfirmationCard
              lang={activeLang}
              phase={session.phase}
              onYes={confirmYes}
              onNo={confirmNo}
              onUnknown={confirmUnknown}
            />
          )}

          {session.phase.name === 'result' && (
            <ResultCard
              lang={activeLang}
              profile={profile}
              session={session}
              evaluation={evaluation}
              onUpdateAnswer={changeAnswer}
              onNext={goToDocuments}
              onRestart={clearSession}
            />
          )}

          {session.phase.name === 'documents' && (
            <DocumentChecklist
              lang={activeLang}
              profile={profile}
              index={session.phase.index}
              statuses={session.documentStatus}
              onStatus={markDocument}
              onBack={() => setSession(backToResult(session))}
            />
          )}

          {session.phase.name === 'sheet' && (
            <PreparationSheet
              lang={activeLang}
              profile={profile}
              session={session}
              evaluation={evaluation}
              onRestart={clearSession}
            />
          )}
        </main>
      )}

      <footer className="no-print border-t border-ink/10 bg-paper">
        <div className="mx-auto max-w-5xl px-4 py-3 text-xs text-ink-soft/70">
          <p>{t(activeLang, 'privacy.line')}</p>
          <p className="mt-1">
            {t(activeLang, 'footer.build')} · {t(activeLang, 'footer.noStore')}
          </p>
        </div>
      </footer>
    </div>
  );
}
