import React from 'react';
import type { User } from 'firebase/auth';

interface TitleScreenProps {
  hasSave: boolean;
  hasCloudSave: boolean;
  user: User | null;
  authBusy: boolean;
  authNotice: string;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onStartNew: () => void;
  onContinue: () => void;
  onReplayIntro: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  hasCloudSave,
  user,
  authBusy,
  authNotice,
  onSignInGoogle,
  onSignOut,
  onStartNew,
  onContinue,
  onReplayIntro,
}) => {
  const canContinue = hasSave || hasCloudSave;

  return (
    <div
      data-testid="title-screen"
      className="fixed inset-0 z-20 flex flex-col justify-between px-6 sm:px-12 py-6 sm:py-9 pointer-events-none"
      style={{
        background:
          'linear-gradient(90deg, rgba(8,10,14,0.82) 0%, rgba(8,10,14,0.38) 42%, rgba(8,10,14,0.06) 100%)',
      }}
    >
      {/* Top Bar: Quiet Replay & Account Links */}
      <div className="flex items-center justify-between gap-4 pointer-events-auto">
        <button
          type="button"
          onClick={onReplayIntro}
          className="text-xs font-hud font-medium text-white/75 hover:text-white transition-colors cursor-pointer hud-text-shadow"
        >
          Replay Intro
        </button>

        <div className="flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3 text-xs font-hud text-white/85 hud-text-shadow">
              <span className="max-w-[160px] truncate">{user.displayName || user.email}</span>
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignOut}
                className="px-3 py-1 rounded bg-white/12 hover:bg-white/22 text-white text-xs font-medium cursor-pointer transition-colors"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="google-signin-btn"
              disabled={authBusy}
              onClick={onSignInGoogle}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded bg-black/55 hover:bg-black/75 border border-white/15 text-xs font-hud font-medium text-white cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0">
                <path
                  fill="#EA4335"
                  d="M12 5.4c1.7 0 3.2.6 4.4 1.7l3.2-3.2C17.6 2 15 1 12 1 7.4 1 3.4 3.6 1.5 7.4l3.8 2.9C6.2 7.5 8.9 5.4 12 5.4z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.3 14.3c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.5 6.8C.5 8.6 0 10.7 0 12.9s.5 4.3 1.5 6.1l3.8-4.7z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.8 2.9C3.4 21.4 7.4 24 12 24z"
                />
              </svg>
              <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Left-Third Clean AAA Lockup & Plain Human Actions (Zero Feature Cards!) */}
      <div className="max-w-md pointer-events-auto my-auto">
        <div className="text-xs font-hud font-medium tracking-[0.22em] uppercase text-white/65 hud-text-shadow">
          Bhubaneswar · Puri · Konark · Kapilash
        </div>
        <h1 className="mt-1 font-display text-6xl sm:text-7xl lg:text-8xl font-extrabold leading-[0.9] tracking-tight uppercase text-white hud-text-shadow">
          GTA ODISHA
        </h1>
        <p className="mt-3 font-hud text-sm sm:text-base text-white/80 leading-relaxed max-w-sm hud-text-shadow">
          Open-world Odisha from Bhubaneswar streets and Home of B18XSU to the 12 turns of Barabanka and Puri coast.
        </p>

        {authNotice && (
          <p className="mt-3 text-xs font-hud text-emerald-300 hud-text-shadow">{authNotice}</p>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStartNew}
            className="px-8 py-3 rounded bg-white hover:bg-neutral-200 active:scale-[0.99] text-neutral-950 font-hud font-semibold text-sm tracking-wide transition-all cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
          >
            Play
          </button>

          {canContinue && (
            <button
              type="button"
              onClick={onContinue}
              className="px-6 py-3 rounded bg-black/60 hover:bg-black/80 border border-white/25 text-white font-hud font-medium text-sm tracking-wide transition-colors cursor-pointer"
            >
              {hasCloudSave ? 'Continue Cloud Save' : 'Continue'}
            </button>
          )}
        </div>
      </div>

      {/* Bottom Quiet Controls Hint */}
      <div className="text-[11px] font-hud text-white/55 hud-text-shadow">
        WASD Move · E Interact · 1–5 Weapons · Tab Phone · M Map
      </div>
    </div>
  );
};
