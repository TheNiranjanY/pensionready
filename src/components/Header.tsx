import type { LangCode } from '../types.ts';
import { t } from '../i18n/index.ts';

interface HeaderProps {
  lang: LangCode;
  active: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
  onEnd: () => void;
}

export function Header({ lang, active, soundOn, onToggleSound, onEnd }: HeaderProps) {
  return (
    <header className="no-print">
      <div className="bg-ink text-paper">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-baseline gap-3">
            <span className="text-xl font-semibold tracking-wide">{t(lang, 'app.name')}</span>
            <span className="hidden text-sm text-white/70 sm:inline">{t(lang, 'app.tagline')}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundOn}
              data-testid="sound-toggle"
              className="rounded-full border border-white/25 px-3 py-1 text-xs font-medium text-white/85 hover:bg-white/10"
            >
              {soundOn ? `♪ ${t(lang, 'sound.mute')}` : `♪ ${t(lang, 'sound.unmute')}`}
            </button>
            <span className="rounded-full border border-white/25 px-3 py-1 text-xs font-medium text-white/85">
              {t(lang, 'facilitator.mode')}
            </span>
            {active && (
              <button
                type="button"
                onClick={onEnd}
                data-testid="end-session"
                className="rounded-md bg-white/10 px-3 py-2 text-sm font-medium text-white hover:bg-white/20"
              >
                {t(lang, 'facilitator.end')}
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="border-b border-amber/30 bg-amber-soft">
        <p className="mx-auto max-w-5xl px-4 py-2 text-sm font-medium text-ink">
          {t(lang, 'banner.notOfficial')}
        </p>
      </div>
    </header>
  );
}
