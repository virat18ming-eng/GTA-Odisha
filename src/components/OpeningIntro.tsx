import React from 'react';
import { DOCUMENTARY_LANG_LABELS } from '../game/voiceSystem';
import type { DocumentaryLang, HudSnapshot } from '../game/types';

interface OpeningIntroProps {
  hud: HudSnapshot;
  onNextBeat: () => void;
  onContinueToHome: () => void;
  onSelectDocLang: (lang: DocumentaryLang) => void;
}

const DOC_LANGS: DocumentaryLang[] = ['en', 'hi', 'or'];

export const OpeningIntro: React.FC<OpeningIntroProps> = ({
  hud,
  onNextBeat,
  onContinueToHome,
  onSelectDocLang,
}) => {
  return (
    <div
      data-testid="opening-intro"
      className="fixed inset-0 z-30 flex flex-col justify-between pointer-events-none"
    >
      {/* Top Cinema Letterbox Bar */}
      <div className="pointer-events-auto bg-black/90 px-5 sm:px-10 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <span className="font-display text-lg font-bold tracking-[0.14em] uppercase text-white">
            GTA ODISHA
          </span>
          <span className="text-xs font-hud text-white/55">
            {hud.introBeatIndex + 1} / {hud.introTotalBeats} · {hud.introTitle}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="flex items-center rounded bg-white/8 p-0.5"
            role="group"
            aria-label="Documentary Language"
          >
            {DOC_LANGS.map((lang) => {
              const active = hud.docLang === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  data-testid={`intro-lang-${lang}`}
                  onClick={() => onSelectDocLang(lang)}
                  className={`px-2.5 py-1 rounded-sm text-xs font-hud font-medium cursor-pointer transition-colors ${
                    active ? 'bg-white text-neutral-950' : 'text-white/70 hover:text-white'
                  }`}
                >
                  {DOCUMENTARY_LANG_LABELS[lang].code}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onNextBeat}
            className="px-3.5 py-1.5 rounded bg-white/12 hover:bg-white/20 text-xs font-hud font-medium text-white cursor-pointer transition-colors"
          >
            Next
          </button>
          <button
            type="button"
            data-testid="intro-continue-btn"
            onClick={onContinueToHome}
            className="px-4 py-1.5 rounded bg-white hover:bg-neutral-200 text-xs font-hud font-semibold text-neutral-950 cursor-pointer transition-colors"
          >
            Skip to Home
          </button>
        </div>
      </div>

      {/* Bottom Cinema Documentary Narration Bar (strictly zero speaker names) */}
      <div className="pointer-events-auto bg-black/90 px-6 sm:px-12 py-4">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p
            data-testid="intro-narration-line"
            className="font-hud text-sm sm:text-[17px] font-normal text-white/95 leading-relaxed text-center sm:text-left"
          >
            {hud.introLine}
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            {Array.from({ length: hud.introTotalBeats }).map((_, idx) => (
              <span
                key={idx}
                className={`h-1 rounded-full transition-all ${
                  idx === hud.introBeatIndex
                    ? 'w-7 bg-white'
                    : idx < hud.introBeatIndex
                      ? 'w-3.5 bg-white/45'
                      : 'w-3.5 bg-white/20'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
