import React, { useEffect, useRef, useState } from 'react';
import { WEAPON_CATALOG } from '../game/economyData';
import type { HudSnapshot, TouchInputState } from '../game/types';
import { MinimapCanvas } from './MinimapCanvas';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  showTouchControls: boolean;
  phoneOpen: boolean;
  onOpenMap: () => void;
  onOpenPhone: () => void;
  onExitInterior: () => void;
  onSwingCricket: () => void;
  onExitCricket: () => void;
  onCycleRadio: () => void;
  onCycleCamera: () => void;
  onCycleDocLang: () => void;
  onCycleWeapon: () => void;
  onFireWeapon: () => void;
  onReloadWeapon: () => void;
  onToggleVoice: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onTouchInput: (partial: Partial<TouchInputState>) => void;
  onTriggerAction: (action: 'interact' | 'jump' | 'horn' | 'skipCutscene') => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  showTouchControls,
  phoneOpen,
  onOpenMap,
  onOpenPhone,
  onExitInterior,
  onSwingCricket,
  onExitCricket,
  onCycleWeapon,
  onFireWeapon,
  onToggleMute,
  onPause,
  onTouchInput,
  onTriggerAction,
}) => {
  const [ghostHp, setGhostHp] = useState(hud.hp);
  useEffect(() => {
    if (hud.hp < ghostHp) {
      const t = window.setTimeout(() => setGhostHp(hud.hp), 300);
      return () => clearTimeout(t);
    }
    setGhostHp(hud.hp);
  }, [hud.hp, ghostHp]);

  const stickRef = useRef<HTMLDivElement | null>(null);
  const [stickOffset, setStickOffset] = useState({ x: 0, y: 0 });
  const stickActiveRef = useRef(false);

  const handleStickMove = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.42;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setStickOffset({ x: dx, y: dy });
    onTouchInput({ moveX: dx / maxR, moveY: -dy / maxR });
  };

  const resetStick = () => {
    stickActiveRef.current = false;
    setStickOffset({ x: 0, y: 0 });
    onTouchInput({ moveX: 0, moveY: 0 });
  };

  // Cinematic Mission Cutscene Letterbox View
  if (hud.cutscene?.active) {
    return (
      <div
        data-testid="mission-cutscene"
        className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between"
      >
        <div className="bg-black/90 px-6 py-3 flex items-center justify-between">
          <span className="font-display text-base font-bold tracking-[0.14em] uppercase text-white">
            {hud.cutscene.missionTitle}
          </span>
          <button
            type="button"
            tabIndex={-1}
            data-testid="skip-cutscene-btn"
            onClick={() => onTriggerAction('skipCutscene')}
            className="pointer-events-auto px-3.5 py-1 rounded bg-white/15 hover:bg-white/25 text-xs font-hud font-medium text-white cursor-pointer transition-colors"
          >
            Skip
          </button>
        </div>

        <div className="bg-black/90 px-6 py-4 text-center">
          <p className="font-hud text-base sm:text-lg text-white/95 max-w-3xl mx-auto">
            {hud.cutscene.line}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Low Health Red Peripheral Vignette */}
      {hud.hp <= 30 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px rgba(220, 38, 38, 0.5)',
          }}
        />
      )}

      {/* Clean Minimal Center Crosshair when Armed On Foot */}
      {!phoneOpen && !hud.inVehicle && !hud.activeInterior && !hud.cricket?.active && hud.activeWeapon !== 'unarmed' && (
        <div
          data-testid="weapon-crosshair"
          className="fixed inset-0 pointer-events-none flex items-center justify-center"
        >
          <div className="relative w-6 h-6 flex items-center justify-center opacity-90">
            <span className="absolute top-0 w-[1.5px] h-1.5 bg-white shadow-[0_0_3px_rgba(0,0,0,0.9)]" />
            <span className="absolute bottom-0 w-[1.5px] h-1.5 bg-white shadow-[0_0_3px_rgba(0,0,0,0.9)]" />
            <span className="absolute left-0 h-[1.5px] w-1.5 bg-white shadow-[0_0_3px_rgba(0,0,0,0.9)]" />
            <span className="absolute right-0 h-[1.5px] w-1.5 bg-white shadow-[0_0_3px_rgba(0,0,0,0.9)]" />
            <span className="w-1 h-1 rounded-full bg-white shadow-[0_0_3px_rgba(0,0,0,0.95)]" />
          </div>
        </div>
      )}

      {/* TOP BAR: Ultra-Clean Perimeter (No stacked popups, no row of 7 boxed buttons!) */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Only active interior exit bar when inside a building */}
        <div className="min-w-[120px]">
          {hud.activeInterior && (
            <div className="pointer-events-auto inline-flex items-center gap-3 px-3 py-1.5 rounded bg-black/75 border border-white/15">
              <div>
                <div className="font-hud text-xs font-semibold text-white">
                  {hud.activeInterior.name}
                </div>
                <div className="font-hud text-[11px] text-white/65">
                  {hud.activeInterior.staffName}
                </div>
              </div>
              <button
                type="button"
                tabIndex={-1}
                onClick={onExitInterior}
                className="px-2.5 py-1 rounded bg-white text-neutral-950 hover:bg-neutral-200 text-xs font-hud font-semibold cursor-pointer"
              >
                Exit
              </button>
            </div>
          )}
        </div>

        {/* Top-Center: Quiet Single-Line Objective or Major Milestone Fade (No heavy toast cards!) */}
        <div className="hidden sm:flex flex-col items-center text-center max-w-md">
          {hud.notification ? (
            <div className="px-3.5 py-1 rounded bg-black/60 text-xs font-hud font-medium text-white hud-text-shadow">
              <span className="font-semibold">{hud.notification.title}</span>
              {hud.notification.subtitle ? ` — ${hud.notification.subtitle}` : ''}
            </div>
          ) : hud.activeMission && !hud.cricket?.active ? (
            <div className="text-xs font-hud font-medium text-white/95 hud-text-shadow">
              {hud.activeMission.instruction}
              {hud.activeMission.timeRemaining !== null && (
                <span className="ml-2 font-semibold text-red-400">
                  {hud.activeMission.timeRemaining}s
                </span>
              )}
            </div>
          ) : null}
        </div>

        {/* Top-Right: Crisp Unboxed Cash, Conditional Wanted Stars & 3 Quiet Actions */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-phone-btn"
              aria-label="Open Smartphone"
              title="Phone (Tab)"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenPhone();
              }}
              className="px-2.5 h-7 rounded flex items-center gap-1.5 bg-black/60 hover:bg-black/80 border border-white/15 text-white text-xs font-hud font-medium cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="6" y="2" width="12" height="20" rx="2" />
                <line x1="12" y1="18" x2="12.01" y2="18" />
              </svg>
              <span>Phone</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Open Map"
              title="Map & Missions (M)"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              className="px-2.5 h-7 rounded flex items-center gap-1.5 bg-black/60 hover:bg-black/80 border border-white/15 text-white text-xs font-hud font-medium cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3z" />
                <path d="M9 3v15M15 6v15" />
              </svg>
              <span>Map</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
              title="Mute (V)"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-7 h-7 rounded flex items-center justify-center bg-black/60 hover:bg-black/80 border border-white/15 text-white/85 hover:text-white cursor-pointer transition-colors"
            >
              {muted ? (
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M23 9l-6 6M17 9l6 6" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M15.5 8.5a5 5 0 010 7" />
                </svg>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause Menu"
              title="Menu (Esc)"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-7 h-7 rounded flex items-center justify-center bg-black/60 hover:bg-black/80 border border-white/15 text-white/85 hover:text-white cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
                <rect x="6" y="5" width="3.5" height="14" rx="1" />
                <rect x="14.5" y="5" width="3.5" height="14" rx="1" />
              </svg>
            </button>
          </div>

          {/* Unboxed Tabular Cash Readout (GTA style) */}
          <div
            data-testid="hud-cash"
            className="font-display font-bold text-2xl sm:text-[28px] leading-none text-emerald-400 hud-text-shadow"
          >
            ₹{hud.cash.toLocaleString()}
          </div>

          {/* Wanted Stars ONLY shown when actively wanted! */}
          {hud.wantedLevel > 0 && (
            <div className="flex items-center gap-1" aria-label={`Wanted level ${hud.wantedLevel} of 5`}>
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= hud.wantedLevel;
                return (
                  <svg
                    key={star}
                    viewBox="0 0 24 24"
                    className="w-4 h-4 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]"
                  >
                    <polygon
                      points="12,2 15.1,8.3 22,9.3 17,14.1 18.2,21 12,17.7 5.8,21 7,14.1 2,9.3 8.9,8.3"
                      fill={active ? '#ffffff' : 'rgba(255,255,255,0.2)'}
                    />
                  </svg>
                );
              })}
              <span className="ml-1 text-xs font-hud font-semibold text-red-400 hud-text-shadow">
                {hud.wantedCooldown}s
              </span>
            </div>
          )}
        </div>
      </div>

      {/* CENTER OVERLAY: PLAYABLE BARABATI CRICKET BATTING BAR */}
      {hud.cricket?.active && (
        <div className="self-center pointer-events-auto w-full max-w-md rounded bg-[#111419]/95 border border-white/15 px-4 py-3 shadow-2xl">
          <div className="flex items-center justify-between text-xs font-hud font-medium">
            <span className="text-white font-semibold">Barabati Cricket</span>
            <span className="text-white/75">
              Runs {hud.cricket.runs} · Balls {hud.cricket.ballsLeft}
            </span>
          </div>
          <div className="mt-2.5 relative h-3.5 rounded-sm bg-white/10 overflow-hidden">
            <div
              className="absolute inset-y-0 bg-emerald-500/75"
              style={{ left: '66%', width: '16%' }}
            />
            <div
              className="absolute top-0.5 w-2.5 h-2.5 rounded-full bg-red-500 border border-white"
              style={{ left: `${Math.min(96, Math.max(0, (hud.cricket.ballProgress / 1.28) * 100))}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className="text-xs font-hud text-white/85 truncate">{hud.cricket.lastShotText}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onSwingCricket}
                className="px-3.5 py-1 rounded bg-white hover:bg-neutral-200 text-neutral-950 font-hud font-semibold text-xs cursor-pointer"
              >
                Swing (Space)
              </button>
              <button
                type="button"
                onClick={onExitCricket}
                className="px-2.5 py-1 rounded bg-white/12 hover:bg-white/20 text-xs font-hud text-white cursor-pointer"
              >
                Quit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM BAR: GTA-V Radar + Integrated HP/Stamina (Left), Pure Subtitle (Center), Minimal Interact/Ammo/Speed (Right) */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Radar + Flush Integrated Health & Stamina Bars + Quiet District Name */}
        {!hud.activeInterior && !hud.cricket?.active ? (
          <div className="flex items-end gap-2.5 pointer-events-auto">
            <div className="flex flex-col gap-1">
              {hud.gpsTarget && (
                <div className="text-[11px] font-hud font-medium text-amber-300 hud-text-shadow max-w-[170px] truncate">
                  {hud.gpsTarget.label} · {hud.gpsTarget.distanceM}m
                </div>
              )}
              <MinimapCanvas hud={hud} onOpenFullMap={onOpenMap} />
              {/* Integrated GTA-V Style Health & Stamina Micro-Bars */}
              <div className="grid grid-cols-2 gap-1 w-[156px]">
                <div
                  className="relative h-1.5 rounded-[1px] bg-black/70 overflow-hidden"
                  data-testid="hud-hp"
                  aria-label={`Health ${hud.hp}`}
                >
                  <div
                    className="absolute inset-y-0 left-0 bg-amber-300 transition-all duration-300"
                    style={{ width: `${Math.max(0, Math.min(100, (ghostHp / hud.maxHp) * 100))}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 transition-all duration-100"
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))}%`,
                      backgroundColor: hud.hp <= 30 ? '#ef4444' : '#22c55e',
                    }}
                  />
                </div>
                <div
                  className="relative h-1.5 rounded-[1px] bg-black/70 overflow-hidden"
                  aria-label={`Stamina ${Math.round(hud.stamina)}`}
                >
                  <div
                    className="h-full bg-sky-400"
                    style={{ width: `${Math.max(0, Math.min(100, hud.stamina))}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pb-0.5 max-w-[170px]">
              <div
                data-testid="hud-district"
                className="font-display text-sm font-bold tracking-wide uppercase text-white/95 hud-text-shadow truncate"
              >
                {hud.districtName}
              </div>
              {hud.isSwimming && (
                <div className="text-[11px] font-hud text-sky-300 hud-text-shadow">Swimming</div>
              )}
            </div>
          </div>
        ) : (
          <div />
        )}

        {/* Bottom-Center: Pure Floating Cinema Documentary Subtitle (Zero boxes, zero borders, zero speaker names!) */}
        {hud.subtitle && !hud.cricket?.active && (
          <div
            data-testid="hud-subtitle"
            className={`hidden sm:block text-center px-3 pb-1 ${
              phoneOpen ? 'max-w-lg mr-[348px]' : 'max-w-2xl'
            }`}
          >
            <p className="text-sm sm:text-[15px] font-hud font-medium text-white leading-snug hud-text-shadow">
              {hud.subtitle.text}
            </p>
          </div>
        )}

        {/* Bottom-Right: Minimal Interact Prompt + Armed Weapon Readout + Speedometer (hidden cleanly when phone handset is up) */}
        {!phoneOpen ? (
          <div className="flex flex-col items-end gap-2">
            {hud.interactPrompt && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-interact-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTriggerAction('interact');
                }}
                className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded bg-black/75 hover:bg-black/90 border border-white/20 cursor-pointer transition-colors"
              >
                <span className="px-1.5 py-0.5 rounded-sm bg-white text-neutral-950 font-hud font-bold text-[11px]">
                  {hud.interactPrompt.key}
                </span>
                <span className="font-hud font-medium text-xs sm:text-sm text-white">
                  {hud.interactPrompt.label}
                </span>
              </button>
            )}

            {/* Clean Minimal Armed Weapon Readout (ONLY shown when carrying a gun!) */}
            {!hud.inVehicle && !hud.cricket?.active && hud.activeWeapon !== 'unarmed' && (
              <div
                data-testid="hud-weapon-panel"
                className="pointer-events-auto flex items-baseline gap-2.5 px-3 py-1 rounded bg-black/60 border border-white/15"
              >
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="hud-weapon-cycle-btn"
                  title="Switch Weapon (X or 1-5)"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onCycleWeapon();
                  }}
                  className="font-hud text-xs font-medium text-white/80 hover:text-white cursor-pointer"
                >
                  {WEAPON_CATALOG[hud.activeWeapon].name}
                </button>
                <span data-testid="hud-ammo-readout" className="font-display text-lg font-bold text-white">
                  {hud.isReloading ? (
                    <span className="text-xs font-hud text-amber-300">Reloading...</span>
                  ) : (
                    <>
                      <span>{hud.weaponClip}</span>
                      <span className="text-white/50 text-sm"> / {hud.weaponReserve}</span>
                    </>
                  )}
                </span>
              </div>
            )}

            {/* Clean Minimal Digital Speedometer when Driving */}
            {hud.inVehicle && (
              <div
                data-testid="hud-speedometer"
                className="flex flex-col items-end gap-1 min-w-[140px]"
              >
                <div className="flex items-baseline gap-1.5 hud-text-shadow">
                  <span className="font-display font-extrabold text-4xl leading-none text-white">
                    {hud.vehicleSpeedKmh}
                  </span>
                  <span className="text-xs font-hud font-medium text-white/75">
                    {hud.vehicleAirborne ? 'AIR' : 'km/h'}
                  </span>
                </div>
                <div className="text-[11px] font-hud text-white/75 hud-text-shadow truncate max-w-[165px]">
                  {hud.vehicleName}
                </div>
                <div className="flex items-center gap-1.5 w-36">
                  <div className="flex-1 h-1 rounded-full bg-black/65 overflow-hidden" title="Nitro">
                    <div
                      className="h-full bg-sky-400 transition-all duration-100"
                      style={{ width: `${Math.max(0, Math.min(100, hud.vehicleNitro))}%` }}
                    />
                  </div>
                  <div className="flex-1 h-1 rounded-full bg-black/65 overflow-hidden" title="Fuel">
                    <div
                      className="h-full transition-all duration-150"
                      style={{
                        width: `${Math.max(0, Math.min(100, hud.vehicleFuel))}%`,
                        backgroundColor: hud.vehicleFuel < 20 ? '#ef4444' : '#22c55e',
                      }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div />
        )}
      </div>

      {/* MOBILE / ANDROID LANDSCAPE TOUCH CONTROLS OVERLAY */}
      {showTouchControls && (
        <div className="fixed inset-x-0 bottom-20 px-5 flex items-end justify-between pointer-events-none z-20">
          <div
            ref={stickRef}
            onPointerDown={(e) => {
              stickActiveRef.current = true;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              handleStickMove(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (stickActiveRef.current) handleStickMove(e.clientX, e.clientY);
            }}
            onPointerUp={resetStick}
            onPointerCancel={resetStick}
            className="pointer-events-auto relative w-24 h-24 rounded-full border border-white/25 bg-black/55 flex items-center justify-center"
            aria-label="Virtual Movement Joystick"
          >
            <div
              className="w-10 h-10 rounded-full bg-white/85 shadow-md"
              style={{
                transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
              }}
            />
          </div>

          <div className="pointer-events-auto grid grid-cols-2 gap-2">
            <button
              type="button"
              onPointerDown={() => onTriggerAction('interact')}
              className="w-12 h-12 rounded-full bg-white text-neutral-950 font-hud font-semibold text-[11px]"
            >
              {hud.inVehicle ? 'Exit' : 'Use'}
            </button>
            <button
              type="button"
              onPointerDown={() =>
                hud.inVehicle
                  ? onTriggerAction('horn')
                  : hud.activeWeapon !== 'unarmed'
                    ? onFireWeapon()
                    : onTriggerAction('jump')
              }
              className={`w-12 h-12 rounded-full border font-hud font-semibold text-[11px] ${
                !hud.inVehicle && hud.activeWeapon !== 'unarmed'
                  ? 'bg-red-600 border-red-400 text-white'
                  : 'bg-black/70 border-white/25 text-white'
              }`}
            >
              {hud.inVehicle ? 'Horn' : hud.activeWeapon !== 'unarmed' ? 'Fire' : 'Jump'}
            </button>
            <button
              type="button"
              onPointerDown={() =>
                hud.inVehicle ? onTouchInput({ brake: true }) : onCycleWeapon()
              }
              onPointerUp={() => onTouchInput({ brake: false })}
              onPointerCancel={() => onTouchInput({ brake: false })}
              className="w-12 h-12 rounded-full bg-black/70 border border-white/25 font-hud font-semibold text-[11px] text-white"
            >
              {hud.inVehicle ? 'Drift' : 'Gun'}
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchInput({ sprint: true, moveY: hud.inVehicle ? 1 : 0 })}
              onPointerUp={() => onTouchInput({ sprint: false, moveY: 0 })}
              onPointerCancel={() => onTouchInput({ sprint: false, moveY: 0 })}
              className="w-12 h-12 rounded-full bg-black/70 border border-white/25 font-hud font-semibold text-[11px] text-white"
            >
              {hud.inVehicle ? 'Nitro' : 'Run'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
