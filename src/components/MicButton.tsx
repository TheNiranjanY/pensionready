interface MicButtonProps {
  listening: boolean;
  disabled?: boolean;
  label: string;
  onToggle: () => void;
}

export function MicButton({ listening, disabled, label, onToggle }: MicButtonProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        aria-pressed={listening}
        aria-label={label}
        data-testid="mic-button"
        className={`flex h-32 w-32 items-center justify-center rounded-full text-white shadow-lg transition ${
          listening ? 'mic-listening bg-danger' : 'bg-ink hover:bg-ink/90'
        } disabled:cursor-not-allowed disabled:bg-ink/25`}
      >
        <svg viewBox="0 0 24 24" className="h-14 w-14" aria-hidden="true" fill="currentColor">
          <path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 1 0-7 0v5A3.5 3.5 0 0 0 12 15Z" />
          <path d="M18 11.5a1 1 0 1 1 2 0 8 8 0 0 1-7 7.93V22a1 1 0 1 1-2 0v-2.57a8 8 0 0 1-7-7.93 1 1 0 1 1 2 0 6 6 0 0 0 12 0Z" />
        </svg>
      </button>
      <span className="text-sm font-medium text-ink-soft">{label}</span>
    </div>
  );
}
