import React, { useState } from 'react';
import {
  BEARD_STYLES,
  ENTERABLE_BUILDINGS,
  HAIR_STYLES,
  INVENTORY_CATALOG,
  STORE_ITEM_IDS,
  WEAPON_CATALOG,
  WEAPON_ORDER,
} from '../game/economyData';
import { ODISHA_MISSIONS } from '../game/missions';
import {
  ACHIEVEMENTS,
  BARABANKA_ROAD_SAMPLES,
  DISCOVERABLE_LANDMARKS,
  KAPILASH_HILL,
  ODISHA_LANDMARKS,
  ODISHA_ROADS,
  OUTFITS,
  VEHICLE_CATALOG,
  WORLD_HALF_SIZE,
} from '../game/odishaData';
import type {
  BeardStyleId,
  GraphicsQuality,
  HairStyleId,
  HudSnapshot,
  OutfitId,
  VehicleType,
  WeaponId,
  WeatherMode,
} from '../game/types';

export type ActiveModalType =
  | 'map'
  | 'wardrobe'
  | 'garage'
  | 'house'
  | 'smartphone'
  | 'interior_service'
  | null;

interface WorldModalsProps {
  hud: HudSnapshot;
  activeModal: ActiveModalType;
  selectedHouseId: string;
  quality: GraphicsQuality;
  showTouchControls: boolean;
  onCloseModal: () => void;
  onResume: () => void;
  onReturnTitle: () => void;
  onRestartAfterGameOver: () => void;
  onSetGps: (x: number, z: number, label: string) => void;
  onFastTravel: (landmarkId: string) => void;
  onEnterBuilding: (buildingId: string) => void;
  onExitInterior: () => void;
  onStartMission: (missionId: string) => void;
  onCancelMission: () => void;
  onBuyOrEquipOutfit: (outfitId: OutfitId) => { ok: boolean; message: string };
  onBuyGrooming: (hair: HairStyleId, beard: BeardStyleId) => { ok: boolean; message: string };
  onBuyStoreItem: (itemId: string) => { ok: boolean; message: string };
  onBankDeposit: (amount: number) => { ok: boolean; message: string };
  onBankWithdraw: (amount: number) => { ok: boolean; message: string };
  onHospitalTreat: () => { ok: boolean; message: string };
  onBookHotelSuite: () => { ok: boolean; message: string };
  onBuyOrSummonVehicle: (type: VehicleType) => { ok: boolean; message: string };
  onRepairVehicle: () => { ok: boolean; message: string };
  onBuyOrRestHouse: (houseId: string) => { ok: boolean; message: string };
  onBuyChaiHeal: () => { ok: boolean; message: string };
  onBuyOrEquipWeapon: (weaponId: WeaponId) => { ok: boolean; message: string };
  onRefillArmory: () => { ok: boolean; message: string };
  onSaveGame: () => boolean;
  onLoadGame: () => boolean;
  onSetTime: (hour: number) => void;
  onSetWeather: (w: WeatherMode) => void;
  onSetQuality: (q: GraphicsQuality) => void;
  onToggleTouchControls: () => void;
}

const BTN_PRIMARY =
  'rounded bg-white hover:bg-neutral-200 text-neutral-950 font-hud font-semibold text-xs transition-colors cursor-pointer';
const BTN_SUBTLE =
  'rounded bg-white/10 hover:bg-white/18 text-white font-hud font-medium text-xs transition-colors cursor-pointer';
const BTN_DANGER =
  'rounded bg-red-600 hover:bg-red-500 text-white font-hud font-semibold text-xs transition-colors cursor-pointer';

export const WorldModals: React.FC<WorldModalsProps> = ({
  hud,
  activeModal,
  selectedHouseId,
  quality,
  showTouchControls,
  onCloseModal,
  onResume,
  onReturnTitle,
  onRestartAfterGameOver,
  onSetGps,
  onFastTravel,
  onEnterBuilding,
  onExitInterior,
  onStartMission,
  onCancelMission,
  onBuyOrEquipOutfit,
  onBuyGrooming,
  onBuyStoreItem,
  onBankDeposit,
  onBankWithdraw,
  onHospitalTreat,
  onBookHotelSuite,
  onBuyOrSummonVehicle,
  onRepairVehicle,
  onBuyOrRestHouse,
  onBuyChaiHeal,
  onBuyOrEquipWeapon,
  onRefillArmory,
  onSaveGame,
  onLoadGame,
  onSetTime,
  onSetWeather,
  onSetQuality,
  onToggleTouchControls,
}) => {
  const [mapTab, setMapTab] = useState<'atlas' | 'missions'>('atlas');
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string>('puri');
  const [shopTab, setShopTab] = useState<'wardrobe' | 'garage' | 'house'>(
    activeModal === 'wardrobe' || activeModal === 'garage' || activeModal === 'house'
      ? activeModal
      : 'garage'
  );
  const [feedback, setFeedback] = useState<string>('');
  const [pickHair, setPickHair] = useState<HairStyleId>(hud.activeHair);
  const [pickBeard, setPickBeard] = useState<BeardStyleId>(hud.activeBeard);

  React.useEffect(() => {
    if (activeModal === 'wardrobe' || activeModal === 'garage' || activeModal === 'house') {
      setShopTab(activeModal);
      setFeedback('');
    } else if (activeModal === 'interior_service') {
      setFeedback('');
      setPickHair(hud.activeHair);
      setPickBeard(hud.activeBeard);
    }
  }, [activeModal, hud.activeHair, hud.activeBeard]);

  // 1. GAME OVER (WASTED / BUSTED) MODAL
  if (hud.phase === 'gameover') {
    const isBusted = hud.gameoverReason === 'busted';
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isBusted ? 'Busted' : 'Wasted'}
          className="w-full max-w-md rounded-xl bg-[#111419] border border-white/15 p-6 text-center shadow-2xl"
        >
          <h2 className="font-display text-5xl font-extrabold tracking-wider uppercase text-red-500">
            {isBusted ? 'Busted' : 'Wasted'}
          </h2>
          <p className="mt-2 font-hud text-sm text-white/70">
            {isBusted
              ? 'Intercepted by Odisha Police. Bail posted at Bhubaneswar Safe House.'
              : 'Recovered at Capital Hospital and returned to Bhubaneswar.'}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
            <div className="p-2.5 rounded-lg bg-white/5">
              <div className="text-[11px] font-hud text-white/55">Wallet</div>
              <div className="font-hud font-bold text-base text-emerald-400">
                ₹{hud.statsSummary.cash.toLocaleString()}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-white/5">
              <div className="text-[11px] font-hud text-white/55">Missions</div>
              <div className="font-hud font-bold text-base text-white">{hud.statsSummary.missionsDone}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-white/5">
              <div className="text-[11px] font-hud text-white/55">Places</div>
              <div className="font-hud font-bold text-base text-sky-400">
                {hud.statsSummary.landmarksFound}/{hud.totalLandmarks}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
            <button
              type="button"
              data-start="true"
              onClick={onRestartAfterGameOver}
              className={`px-6 py-2.5 ${BTN_PRIMARY}`}
            >
              Try Again
            </button>
            <button type="button" onClick={onReturnTitle} className={`px-6 py-2.5 ${BTN_SUBTLE}`}>
              Title Screen
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. PAUSE & SETTINGS MODAL
  if (hud.phase === 'paused') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pause Menu"
          className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-xl bg-[#111419] border border-white/15 p-5 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase text-white">Paused</h2>
              <p className="font-hud text-xs text-white/60">
                {hud.rankName} · Wallet ₹{hud.cash.toLocaleString()} · Bank ₹{hud.bankBalance.toLocaleString()}
              </p>
            </div>
            <button type="button" onClick={onResume} className={`px-5 py-2 ${BTN_PRIMARY}`}>
              Resume
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-4">
              <div>
                <div className="text-xs font-hud font-medium text-white/60 mb-1.5">Graphics Quality</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onSetQuality(q)}
                      className={`py-1.5 rounded capitalize font-hud text-xs cursor-pointer ${
                        quality === q
                          ? 'bg-white text-neutral-950 font-semibold'
                          : 'bg-white/8 text-white/80 hover:bg-white/15'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-hud font-medium text-white/60 mb-1.5">Weather</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['clear', 'monsoon', 'mist'] as WeatherMode[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onSetWeather(w)}
                      className={`py-1.5 rounded capitalize font-hud text-xs cursor-pointer ${
                        hud.weather === w
                          ? 'bg-white text-neutral-950 font-semibold'
                          : 'bg-white/8 text-white/80 hover:bg-white/15'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-hud font-medium text-white/60 mb-1.5">Time of Day</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { label: 'Dawn', h: 6.2 },
                    { label: 'Noon', h: 12.0 },
                    { label: 'Sunset', h: 17.8 },
                    { label: 'Night', h: 22.0 },
                  ].map((t) => (
                    <button
                      key={t.label}
                      type="button"
                      onClick={() => onSetTime(t.h)}
                      className={`py-1.5 ${BTN_SUBTLE}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                <div>
                  <div className="font-hud font-medium text-xs text-white">Touch Controls</div>
                  <div className="text-[11px] font-hud text-white/55">On-screen joystick &amp; actions</div>
                </div>
                <button
                  type="button"
                  onClick={onToggleTouchControls}
                  className={`px-3 py-1 rounded text-xs font-hud font-semibold cursor-pointer ${
                    showTouchControls ? 'bg-emerald-500 text-neutral-950' : 'bg-white/12 text-white'
                  }`}
                >
                  {showTouchControls ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSaveGame();
                    setFeedback('Progress saved.');
                  }}
                  className={`py-2 ${BTN_PRIMARY}`}
                >
                  Save Game
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ok = onLoadGame();
                    setFeedback(ok ? 'Saved game loaded.' : 'No save found yet.');
                  }}
                  className={`py-2 ${BTN_SUBTLE}`}
                >
                  Load Save
                </button>
              </div>
              {feedback && <div className="text-xs font-hud text-emerald-400">{feedback}</div>}

              <div>
                <div className="text-xs font-hud font-medium text-white/60 mb-1.5">
                  Achievements ({hud.unlockedAchievements.length}/{ACHIEVEMENTS.length})
                </div>
                <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                  {ACHIEVEMENTS.map((a) => {
                    const done = hud.unlockedAchievements.includes(a.id);
                    return (
                      <div
                        key={a.id}
                        className={`px-3 py-2 rounded-lg text-xs font-hud ${
                          done ? 'bg-emerald-500/15 text-emerald-200' : 'bg-white/5 text-white/55'
                        }`}
                      >
                        <div className="flex justify-between font-semibold">
                          <span>{a.title}</span>
                          <span>{done ? 'Done' : `₹${a.rewardCash}`}</span>
                        </div>
                        <div className="text-[11px] opacity-80">{a.description}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3.5 border-t border-white/10 flex justify-between items-center">
            <button type="button" onClick={onReturnTitle} className="text-xs font-hud text-red-400 hover:text-red-300 cursor-pointer">
              Exit to Title
            </button>
            <span className="text-xs font-hud text-white/45">Esc to resume</span>
          </div>
        </div>
      </div>
    );
  }

  // 3. INTERACTIVE 3D BUILDING INTERIOR SERVICE COUNTER MODAL
  if (activeModal === 'interior_service' && hud.activeInterior) {
    const interior = hud.activeInterior;
    const itemIds = STORE_ITEM_IDS[interior.interiorType] ?? [];

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-3 sm:p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={interior.name}
          data-testid="interior-service-modal"
          className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-xl bg-[#111419] border border-white/15 p-5 shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">{interior.name}</h2>
              <div className="text-xs font-hud text-white/60">
                {interior.staffName} · Wallet ₹{hud.cash.toLocaleString()} · Bank ₹{hud.bankBalance.toLocaleString()}
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={onExitInterior} className={`px-3 py-1.5 ${BTN_DANGER}`}>
                Leave
              </button>
              <button type="button" onClick={onCloseModal} className={`px-3.5 py-1.5 ${BTN_SUBTLE}`}>
                Close
              </button>
            </div>
          </div>

          {feedback && (
            <div className="mt-3 px-3 py-2 rounded-lg bg-white/8 text-xs font-hud text-emerald-300">
              {feedback}
            </div>
          )}

          {/* BANK TELLER SERVICE */}
          {interior.interiorType === 'bank' && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-lg bg-white/5 space-y-3">
                <div className="text-xs font-hud font-medium text-white/70">Deposit Cash</div>
                <div className="grid grid-cols-3 gap-2">
                  {[500, 1500, 5000].map((amt) => (
                    <button
                      key={`bdep_${amt}`}
                      type="button"
                      onClick={() => setFeedback(onBankDeposit(amt).message)}
                      className={`py-2 ${BTN_PRIMARY}`}
                    >
                      +₹{amt}
                    </button>
                  ))}
                </div>
                <div className="text-xs font-hud font-medium text-white/70">Withdraw Cash</div>
                <div className="grid grid-cols-3 gap-2">
                  {[500, 1500, 5000].map((amt) => (
                    <button
                      key={`bwdr_${amt}`}
                      type="button"
                      onClick={() => setFeedback(onBankWithdraw(amt).message)}
                      className={`py-2 ${BTN_SUBTLE}`}
                    >
                      -₹{amt}
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-white/5">
                <div className="text-xs font-hud font-medium text-white/70 mb-2">Recent Transactions</div>
                <div className="max-h-44 overflow-y-auto space-y-1.5">
                  {hud.transactions.map((tx) => (
                    <div key={tx.id} className="flex justify-between py-1 border-b border-white/8 text-xs font-hud">
                      <span className="text-white/85 truncate max-w-[180px]">{tx.label}</span>
                      <span className={tx.amount >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {tx.amount >= 0 ? '+' : ''}₹{tx.amount.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* BARBER GROOMING STUDIO */}
          {interior.interiorType === 'barber' && (
            <div className="mt-4 space-y-4">
              <div>
                <div className="text-xs font-hud text-white/60 mb-1.5">Hairstyle</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {HAIR_STYLES.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setPickHair(h.id)}
                      className={`p-2.5 rounded-lg text-left cursor-pointer ${
                        pickHair === h.id ? 'bg-white text-neutral-950' : 'bg-white/6 text-white hover:bg-white/12'
                      }`}
                    >
                      <div className="text-xs font-hud font-semibold">{h.name}</div>
                      <div className="text-[11px] opacity-70">₹{h.price}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-hud text-white/60 mb-1.5">Beard</div>
                <div className="grid grid-cols-3 gap-2">
                  {BEARD_STYLES.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setPickBeard(b.id)}
                      className={`p-2.5 rounded-lg text-left cursor-pointer ${
                        pickBeard === b.id ? 'bg-white text-neutral-950' : 'bg-white/6 text-white hover:bg-white/12'
                      }`}
                    >
                      <div className="text-xs font-hud font-semibold">{b.name}</div>
                      <div className="text-[11px] opacity-70">₹{b.price}</div>
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(onBuyGrooming(pickHair, pickBeard).message)}
                className={`w-full py-2.5 ${BTN_PRIMARY}`}
              >
                Apply Look
              </button>
            </div>
          )}

          {/* CLOTHING STORE OUTFITS */}
          {(interior.interiorType === 'clothing' || interior.interiorType === 'mall') && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {OUTFITS.map((o) => {
                const owned = hud.ownedOutfits.includes(o.id);
                const equipped = hud.activeOutfit === o.id;
                return (
                  <div key={o.id} className="p-3 rounded-lg bg-white/5 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-hud font-semibold text-white">{o.name}</span>
                        <span
                          className="w-4 h-4 rounded-sm border border-white/30"
                          style={{ backgroundColor: `#${o.shirtColor.toString(16).padStart(6, '0')}` }}
                        />
                      </div>
                      <p className="text-xs font-hud text-white/60 mt-1">{o.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFeedback(onBuyOrEquipOutfit(o.id).message)}
                      className={`w-full py-1.5 ${equipped ? BTN_SUBTLE : BTN_PRIMARY}`}
                    >
                      {equipped ? 'Equipped' : owned ? 'Equip' : `Buy · ₹${o.price.toLocaleString()}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* GARAGE & DEALERSHIP */}
          {interior.interiorType === 'garage' && (
            <div className="mt-4 space-y-3">
              <button
                type="button"
                onClick={() => setFeedback(onRepairVehicle().message)}
                className={`px-4 py-2 ${BTN_PRIMARY}`}
              >
                Repair &amp; Refuel Nearby Vehicle · ₹300
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(Object.keys(VEHICLE_CATALOG) as VehicleType[]).map((vType) => {
                  const spec = VEHICLE_CATALOG[vType];
                  const owned = hud.ownedVehicles.includes(vType);
                  return (
                    <div key={vType} className="p-3 rounded-lg bg-white/5 flex flex-col justify-between gap-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-hud font-semibold text-white">{spec.name}</span>
                        <span className="text-xs font-hud text-white/60">
                          {Math.round(spec.maxSpeed * 4.2)} km/h
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFeedback(onBuyOrSummonVehicle(vType).message)}
                        className={`w-full py-1.5 ${BTN_PRIMARY}`}
                      >
                        {owned ? 'Deliver Outside' : `Buy · ₹${spec.price.toLocaleString()}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* HOSPITAL SPECIAL CARE */}
          {interior.interiorType === 'hospital' && (
            <div className="mt-4 p-4 rounded-lg bg-white/5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-hud font-semibold text-white">Emergency Medical Care</div>
                <div className="text-xs font-hud text-white/60">
                  Restore 100% health and stamina immediately.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(onHospitalTreat().message)}
                className={`px-4 py-2 ${BTN_PRIMARY}`}
              >
                Heal Full · ₹200
              </button>
            </div>
          )}

          {/* HOTEL LUXURY SUITE */}
          {interior.interiorType === 'hotel' && (
            <div className="mt-4 p-4 rounded-lg bg-white/5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-hud font-semibold text-white">Swosti Ocean Suite</div>
                <div className="text-xs font-hud text-white/60">
                  Rest 8 hours, restore health, clear wanted level &amp; save.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(onBookHotelSuite().message)}
                className={`px-4 py-2 ${BTN_PRIMARY}`}
              >
                Check In · ₹450
              </button>
            </div>
          )}

          {/* HOME OF B18XSU — PRIVATE FLAGSHIP RESIDENCE, ARMORY & REST SUITE */}
          {interior.interiorType === 'b18xsu_home' && (
            <div className="mt-4 space-y-4">
              <div className="p-4 rounded-lg bg-white/6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-hud font-semibold text-white">Home of B18XSU</div>
                  <div className="text-xs font-hud text-white/60">
                    Rest to restore health, clear wanted stars &amp; save for free. Range hits: {hud.rangeScore}.
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="b18xsu-rest-btn"
                    onClick={() => setFeedback(onBuyOrRestHouse('home_b18xsu').message)}
                    className={`px-4 py-2 ${BTN_PRIMARY}`}
                  >
                    Rest &amp; Save
                  </button>
                  <button
                    type="button"
                    data-testid="b18xsu-refill-btn"
                    onClick={() => setFeedback(onRefillArmory().message)}
                    className={`px-4 py-2 ${BTN_SUBTLE}`}
                  >
                    Refill Ammo (Free)
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-hud font-medium text-white/60 mb-2">Armory Locker</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {WEAPON_ORDER.map((wId) => {
                    const def = WEAPON_CATALOG[wId];
                    const owned = hud.ownedWeapons.includes(wId);
                    const equipped = hud.activeWeapon === wId;
                    const ammo = hud.weaponAmmo[wId];
                    return (
                      <div key={wId} className="p-3 rounded-lg bg-white/5 flex flex-col justify-between gap-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-hud font-semibold text-white">{def.name}</span>
                          {wId !== 'unarmed' && (
                            <span className="text-[11px] font-hud text-white/60">
                              {ammo?.clip ?? 0}/{ammo?.reserve ?? 0}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setFeedback(onBuyOrEquipWeapon(wId).message)}
                          className={`w-full py-1.5 ${equipped ? BTN_SUBTLE : BTN_PRIMARY}`}
                        >
                          {equipped ? 'Equipped' : owned ? 'Equip' : `Buy · ₹${def.price.toLocaleString()}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-hud font-medium text-white/60 mb-2">Wardrobe</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {OUTFITS.map((o) => {
                    const owned = hud.ownedOutfits.includes(o.id);
                    const equipped = hud.activeOutfit === o.id;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setFeedback(onBuyOrEquipOutfit(o.id).message)}
                        className={`p-2.5 rounded-lg text-left cursor-pointer ${
                          equipped ? 'bg-white text-neutral-950' : 'bg-white/6 hover:bg-white/12 text-white'
                        }`}
                      >
                        <div className="text-xs font-hud font-semibold truncate">{o.name}</div>
                        <div className="text-[11px] opacity-70 mt-0.5">
                          {equipped ? 'Equipped' : owned ? 'Wear' : `₹${o.price.toLocaleString()}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* PRODUCT STOREFRONT */}
          {itemIds.length > 0 && (
            <div className="mt-4">
              <div className="text-xs font-hud font-medium text-white/60 mb-2">Supplies</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {itemIds.map((id) => {
                  const item = INVENTORY_CATALOG[id];
                  if (!item) return null;
                  return (
                    <div key={id} className="p-3 rounded-lg bg-white/5 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-hud font-semibold text-white">{item.name}</span>
                          <span className="text-xs font-hud text-emerald-400">₹{item.price}</span>
                        </div>
                        <p className="text-xs font-hud text-white/60 mt-0.5">{item.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFeedback(onBuyStoreItem(id).message)}
                        className={`w-full py-1.5 ${BTN_PRIMARY}`}
                      >
                        Buy · ₹{item.price}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. INTERACTIVE FULL ODISHA MAP, GPS & MISSIONS MODAL
  if (activeModal === 'map') {
    const selectedLm =
      ODISHA_LANDMARKS.find((l) => l.id === selectedLandmarkId) ?? DISCOVERABLE_LANDMARKS[0];
    const selectedBldg = ENTERABLE_BUILDINGS.find((b) => b.id === selectedLandmarkId) ?? null;

    const mapSize = 360;
    const toSvg = (wx: number, wz: number) => ({
      x: ((wx + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * mapSize,
      y: ((wz + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * mapSize,
    });
    const playerSvg = toSvg(hud.playerX, hud.playerZ);

    const activeTitle = selectedBldg ? selectedBldg.name : selectedLm.name;
    const activeDistrict = selectedBldg ? selectedBldg.district : selectedLm.district;
    const activeSub = selectedBldg
      ? `Enterable · ${selectedBldg.staffName}`
      : selectedLm.subtitle;
    const activeX = selectedBldg ? selectedBldg.x + selectedBldg.doorOffsetX : selectedLm.x;
    const activeZ = selectedBldg ? selectedBldg.z + selectedBldg.doorOffsetZ : selectedLm.z;
    const activeId = selectedBldg ? selectedBldg.id : selectedLm.id;

    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 sm:p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Odisha Map and Missions"
          className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl bg-[#111419] border border-white/15 p-5 shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-2xl font-bold uppercase text-white">Odisha Map</h2>
              <div className="flex rounded bg-white/8 p-0.5">
                <button
                  type="button"
                  onClick={() => setMapTab('atlas')}
                  className={`px-3 py-1 rounded-sm font-hud text-xs cursor-pointer ${
                    mapTab === 'atlas' ? 'bg-white text-neutral-950 font-semibold' : 'text-white/75'
                  }`}
                >
                  Map &amp; GPS
                </button>
                <button
                  type="button"
                  onClick={() => setMapTab('missions')}
                  className={`px-3 py-1 rounded-sm font-hud text-xs cursor-pointer ${
                    mapTab === 'missions' ? 'bg-white text-neutral-950 font-semibold' : 'text-white/75'
                  }`}
                >
                  Missions ({hud.completedMissionIds.length}/{ODISHA_MISSIONS.length})
                </button>
              </div>
            </div>
            <button type="button" onClick={onCloseModal} className={`px-3.5 py-1.5 ${BTN_SUBTLE}`}>
              Close
            </button>
          </div>

          {mapTab === 'atlas' ? (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-7 flex justify-center">
                <svg
                  viewBox={`0 0 ${mapSize} ${mapSize}`}
                  className="w-full max-w-[360px] aspect-square rounded-lg bg-[#181c22] border border-white/15"
                >
                  <polygon
                    points={`${mapSize * 0.84},0 ${mapSize},0 ${mapSize},${mapSize} ${mapSize * 0.65},${mapSize}`}
                    fill="#0f3647"
                  />
                  <ellipse cx={toSvg(-108, 128).x} cy={toSvg(-108, 128).y} rx="34" ry="28" fill="#12465c" />
                  <line
                    x1={toSvg(-155, -82).x}
                    y1={toSvg(-155, -82).y}
                    x2={toSvg(175, -82).x}
                    y2={toSvg(175, -82).y}
                    stroke="#12465c"
                    strokeWidth="12"
                  />
                  {ODISHA_ROADS.map((r) => {
                    const a = toSvg(r.from.x, r.from.z);
                    const b = toSvg(r.to.x, r.to.z);
                    return (
                      <line
                        key={r.id}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={r.isHighway ? '#717a8c' : '#4a5261'}
                        strokeWidth={r.isHighway ? 3.2 : 1.8}
                        strokeLinecap="round"
                      />
                    );
                  })}

                  <circle
                    cx={toSvg(KAPILASH_HILL.x, KAPILASH_HILL.z).x}
                    cy={toSvg(KAPILASH_HILL.x, KAPILASH_HILL.z).y}
                    r={(KAPILASH_HILL.baseRadius / (WORLD_HALF_SIZE * 2)) * mapSize}
                    fill="#263829"
                    stroke="#4d7c0f"
                    strokeWidth="0.8"
                    opacity="0.7"
                  />
                  <polyline
                    points={BARABANKA_ROAD_SAMPLES.filter((_, idx) => idx % 2 === 0)
                      .map((pt) => {
                        const s = toSvg(pt.x, pt.z);
                        return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
                      })
                      .join(' ')}
                    fill="none"
                    stroke="#eab308"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {hud.gpsTarget && (
                    <line
                      x1={playerSvg.x}
                      y1={playerSvg.y}
                      x2={toSvg(hud.gpsTarget.x, hud.gpsTarget.z).x}
                      y2={toSvg(hud.gpsTarget.x, hud.gpsTarget.z).y}
                      stroke="#fde047"
                      strokeWidth="2.2"
                      strokeDasharray="5 4"
                    />
                  )}

                  {ENTERABLE_BUILDINGS.map((b) => {
                    const p = toSvg(b.x, b.z);
                    const isSel = b.id === activeId;
                    const isB18 = b.interiorType === 'b18xsu_home';
                    return (
                      <g key={b.id} onClick={() => setSelectedLandmarkId(b.id)} className="cursor-pointer">
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={isSel ? 7 : isB18 ? 5.5 : 3.5}
                          fill={isB18 ? '#fde047' : b.accentColor}
                          stroke={isSel || isB18 ? '#ffffff' : '#0b0d11'}
                          strokeWidth={isSel || isB18 ? 2 : 1}
                        />
                        {isB18 && (
                          <text
                            x={p.x + 12}
                            y={p.y + 3}
                            textAnchor="start"
                            fill="#fde047"
                            stroke="#0b0d11"
                            strokeWidth="2.5"
                            paintOrder="stroke fill"
                            fontSize="8.5"
                            fontWeight="700"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            B18XSU
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {ODISHA_LANDMARKS.map((lm) => {
                    const p = toSvg(lm.x, lm.z);
                    const isSel = lm.id === activeId;
                    const isDisc = hud.discoveredIds.includes(lm.id);
                    const showLabel = [
                      'bhubaneswar',
                      'cuttack',
                      'puri',
                      'konark',
                      'kapilash',
                      'chilika',
                      'dhenkanal',
                      'sambalpur',
                      'rourkela',
                      'dhauli',
                    ].includes(lm.id);
                    return (
                      <g key={lm.id} onClick={() => setSelectedLandmarkId(lm.id)} className="cursor-pointer">
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={isSel ? 8 : lm.category === 'house' || lm.category === 'activity' ? 4.5 : 5.5}
                          fill={lm.color}
                          stroke={isSel ? '#ffffff' : isDisc ? '#0b0d11' : '#52525b'}
                          strokeWidth={isSel ? 2.2 : 1.4}
                        />
                        {showLabel && (
                          <text
                            x={Math.min(mapSize - 26, Math.max(26, p.x))}
                            y={lm.id === 'dhauli' ? p.y + 15 : p.y - 9}
                            textAnchor="middle"
                            fill="#f4f4f5"
                            stroke="#0b0d11"
                            strokeWidth="2.5"
                            paintOrder="stroke fill"
                            fontSize="8.5"
                            fontWeight="600"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {lm.district}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  <circle cx={playerSvg.x} cy={playerSvg.y} r="5" fill="#22c55e" stroke="#ffffff" strokeWidth="2" />
                </svg>
              </div>

              <div className="md:col-span-5 flex flex-col justify-between gap-3">
                <div className="p-4 rounded-lg bg-white/5">
                  <div className="text-[11px] font-hud text-white/55">{activeDistrict}</div>
                  <h3 className="font-display text-xl font-bold text-white mt-0.5">{activeTitle}</h3>
                  <p className="text-xs font-hud text-white/65 mt-1">{activeSub}</p>

                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSetGps(activeX, activeZ, activeTitle);
                        onCloseModal();
                      }}
                      className={`w-full py-2 ${BTN_PRIMARY}`}
                    >
                      Set GPS Route
                    </button>
                    {selectedBldg ? (
                      <button
                        type="button"
                        onClick={() => {
                          onEnterBuilding(selectedBldg.id);
                          onCloseModal();
                        }}
                        className={`w-full py-2 ${BTN_SUBTLE}`}
                      >
                        Enter Interior
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onFastTravel(activeId);
                          onCloseModal();
                        }}
                        className={`w-full py-2 ${BTN_SUBTLE}`}
                      >
                        Fast Travel
                      </button>
                    )}
                  </div>
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                  {DISCOVERABLE_LANDMARKS.map((lm) => {
                    const disc = hud.discoveredIds.includes(lm.id);
                    return (
                      <button
                        key={lm.id}
                        type="button"
                        onClick={() => setSelectedLandmarkId(lm.id)}
                        className={`w-full text-left px-3 py-1.5 rounded flex items-center justify-between font-hud text-xs cursor-pointer ${
                          activeId === lm.id
                            ? 'bg-white text-neutral-950 font-semibold'
                            : 'bg-white/5 text-white/80 hover:bg-white/10'
                        }`}
                      >
                        <span>{lm.name}</span>
                        <span className={activeId === lm.id ? 'opacity-70' : disc ? 'text-emerald-400' : 'text-white/40'}>
                          {disc ? 'Found' : 'New'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ODISHA_MISSIONS.map((m) => {
                const done = hud.completedMissionIds.includes(m.id);
                const isActive = hud.activeMission?.id === m.id;
                return (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-lg border ${
                      isActive ? 'bg-white/10 border-white/30' : 'bg-white/5 border-white/8'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-hud">
                      <span className="text-white/55 capitalize">
                        {m.category} · {m.district}
                      </span>
                      <span className="text-emerald-400 font-semibold">₹{m.rewardCash.toLocaleString()}</span>
                    </div>
                    <h3 className="text-sm font-hud font-semibold text-white mt-1">{m.title}</h3>
                    <p className="text-xs font-hud text-white/65 mt-1">{m.steps[0].instruction}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[11px] font-hud text-white/45">
                        {done ? 'Completed' : m.giver}
                      </span>
                      {isActive ? (
                        <button type="button" onClick={onCancelMission} className={`px-3 py-1 ${BTN_DANGER}`}>
                          Abort
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onStartMission(m.id);
                            onCloseModal();
                          }}
                          className={`px-3.5 py-1 ${BTN_PRIMARY}`}
                        >
                          Start
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5. WARDROBE / KALINGA MOTORS GARAGE / SAFE HOUSE MODAL
  if (activeModal === 'wardrobe' || activeModal === 'garage' || activeModal === 'house') {
    const houses = ODISHA_LANDMARKS.filter((l) => l.category === 'house');
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 sm:p-5">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Garage, Outfits and Houses"
          className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-xl bg-[#111419] border border-white/15 p-5 shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase text-white">Services</h2>
              <div className="text-xs font-hud text-white/60">
                Wallet ₹{hud.cash.toLocaleString()} · Bank ₹{hud.bankBalance.toLocaleString()}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded bg-white/8 p-0.5">
                {(['garage', 'wardrobe', 'house'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setShopTab(tab);
                      setFeedback('');
                    }}
                    className={`px-3 py-1 rounded-sm font-hud text-xs cursor-pointer ${
                      shopTab === tab ? 'bg-white text-neutral-950 font-semibold' : 'text-white/75'
                    }`}
                  >
                    {tab === 'garage' ? 'Vehicles' : tab === 'wardrobe' ? 'Outfits' : 'Houses'}
                  </button>
                ))}
              </div>
              <button type="button" onClick={onCloseModal} className={`px-3.5 py-1.5 ${BTN_SUBTLE}`}>
                Close
              </button>
            </div>
          </div>

          {feedback && (
            <div className="mt-3 px-3 py-2 rounded-lg bg-white/8 text-xs font-hud text-emerald-300">
              {feedback}
            </div>
          )}

          {shopTab === 'wardrobe' && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {OUTFITS.map((o) => {
                const owned = hud.ownedOutfits.includes(o.id);
                const equipped = hud.activeOutfit === o.id;
                return (
                  <div key={o.id} className="p-3.5 rounded-lg bg-white/5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-hud font-semibold text-white">{o.name}</span>
                        <span
                          className="w-4 h-4 rounded-sm border border-white/30"
                          style={{ backgroundColor: `#${o.shirtColor.toString(16).padStart(6, '0')}` }}
                        />
                      </div>
                      <p className="text-xs font-hud text-white/60 mt-1">{o.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFeedback(onBuyOrEquipOutfit(o.id).message)}
                      className={`w-full py-2 ${equipped ? BTN_SUBTLE : BTN_PRIMARY}`}
                    >
                      {equipped ? 'Equipped' : owned ? 'Equip' : `Buy · ₹${o.price.toLocaleString()}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {shopTab === 'garage' && (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setFeedback(onRepairVehicle().message)}
                  className={`px-4 py-2 ${BTN_PRIMARY}`}
                >
                  Repair &amp; Refuel · ₹300
                </button>
                <button
                  type="button"
                  onClick={() => setFeedback(onBuyChaiHeal().message)}
                  className={`px-4 py-2 ${BTN_SUBTLE}`}
                >
                  Masala Chai &amp; Heal · ₹150
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(Object.keys(VEHICLE_CATALOG) as VehicleType[]).map((vType) => {
                  const spec = VEHICLE_CATALOG[vType];
                  const owned = hud.ownedVehicles.includes(vType);
                  return (
                    <div key={vType} className="p-3.5 rounded-lg bg-white/5 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-hud font-semibold text-white">{spec.name}</span>
                          <span className="text-xs font-hud text-white/60">
                            {Math.round(spec.maxSpeed * 4.2)} km/h
                          </span>
                        </div>
                        <div className="text-[11px] font-hud text-white/50">
                          Plate {spec.localTag} · Armor {spec.maxHp}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const r = onBuyOrSummonVehicle(vType);
                          setFeedback(r.message);
                          if (r.ok) onCloseModal();
                        }}
                        className={`w-full py-1.5 ${BTN_PRIMARY}`}
                      >
                        {owned ? 'Deliver Outside' : `Buy · ₹${spec.price.toLocaleString()}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {shopTab === 'house' && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {houses.map((h) => {
                const owned = hud.ownedHouses.includes(h.id);
                const isSelected = h.id === selectedHouseId;
                return (
                  <div
                    key={h.id}
                    className={`p-3.5 rounded-lg border flex flex-col justify-between gap-3 ${
                      isSelected ? 'bg-white/10 border-white/30' : 'bg-white/5 border-white/8'
                    }`}
                  >
                    <div>
                      <div className="text-[11px] font-hud text-white/55">{h.district}</div>
                      <h3 className="text-sm font-hud font-semibold text-white mt-0.5">{h.name}</h3>
                      <p className="text-xs font-hud text-white/60 mt-1">{h.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFeedback(onBuyOrRestHouse(h.id).message)}
                      className={`w-full py-2 ${BTN_PRIMARY}`}
                    >
                      {owned ? 'Rest & Save' : `Buy · ₹${(h.housePrice ?? 0).toLocaleString()}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
};
