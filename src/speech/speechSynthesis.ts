export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window
  );
}

let currentUtterance: SpeechSynthesisUtterance | null = null;

export function cancelSpeech(): void {
  if (!isSpeechSupported()) return;
  currentUtterance = null;
  window.speechSynthesis.cancel();
}

export function speak(text: string, lang: string, rate = 0.9): Promise<void> {
  if (!isSpeechSupported() || !text.trim()) return Promise.resolve();

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = rate;
  utterance.pitch = 1;
  currentUtterance = utterance;

  return new Promise<void>((resolve) => {
    const finish = () => {
      if (currentUtterance === utterance) currentUtterance = null;
      resolve();
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    window.speechSynthesis.speak(utterance);
  });
}
