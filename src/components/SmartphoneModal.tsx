import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { fetchTopOdishaLeaderboard, type LeaderboardEntryData } from '../firebase';
import { ODISHA_RADIO_STATIONS } from '../game/audio';
import {
  ENTERABLE_BUILDINGS,
  INVENTORY_CATALOG,
  PUBLIC_TRANSPORT_ROUTES,
  WEAPON_CATALOG,
  WEAPON_ORDER,
} from '../game/economyData';
import { ODISHA_MISSIONS } from '../game/missions';
import { DOCUMENTARY_LANG_LABELS } from '../game/voiceSystem';
import type {
  DocumentaryLang,
  FestivalMode,
  HudSnapshot,
  RadioStationId,
  WeaponId,
} from '../game/types';

interface SmartphoneModalProps {
  hud: HudSnapshot;
  user: User | null;
  authBusy: boolean;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onSyncCloudNow: () => Promise<string>;
  onClose: () => void;
  onBankDeposit: (amount: number) => { ok: boolean; message: string };
  onBankWithdraw: (amount: number) => { ok: boolean; message: string };
  onPayPoliceFine: () => { ok: boolean; message: string };
  onUseInventoryItem: (itemId: string) => { ok: boolean; message: string };
  onBookTransport: (routeId: string) => { ok: boolean; message: string };
  onStartMission: (missionId: string) => void;
  onSetGps: (x: number, z: number, label: string) => void;
  onFastTravel: (id: string) => void;
  onEnterBuilding: (id: string) => void;
  onSetFestival: (mode: FestivalMode) => void;
  onStartCricket: () => void;
  onSetRadioStation: (station: RadioStationId) => void;
  onCycleCamera: () => void;
  onToggleVoice: () => void;
  onSelectDocLang: (lang: DocumentaryLang) => void;
  onBuyOrEquipWeapon: (weaponId: WeaponId) => { ok: boolean; message: string };
  onBuyAmmo: (weaponId: WeaponId) => { ok: boolean; message: string };
  onCallPhoneService: (service: 'valet' | 'medic' | 'mechanic' | 'b18xsu') => { ok: boolean; message: string };
}

type PhoneAppScreen =
  | 'home'
  | 'contacts'
  | 'armory'
  | 'bank'
  | 'radio'
  | 'cloud'
  | 'inventory'
  | 'transport'
  | 'places'
  | 'festivals'
  | 'cricket';

const DOC_LANGS: DocumentaryLang[] = ['en', 'hi', 'or'];

function formatPhoneClock(hourFloat: number): string {
  const totalMin = Math.floor((((hourFloat % 24) + 24) % 24) * 60);
  const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
  const mm = String(totalMin % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const SmartphoneModal: React.FC<SmartphoneModalProps> = ({
  hud,
  user,
  authBusy,
  onSignInGoogle,
  onSignOut,
  onSyncCloudNow,
  onClose,
  onBankDeposit,
  onBankWithdraw,
  onPayPoliceFine,
  onUseInventoryItem,
  onBookTransport,
  onStartMission,
  onSetGps,
  onFastTravel,
  onEnterBuilding,
  onSetFestival,
  onStartCricket,
  onSetRadioStation,
  onCycleCamera,
  onToggleVoice,
  onSelectDocLang,
  onBuyOrEquipWeapon,
  onBuyAmmo,
  onCallPhoneService,
}) => {
  const [screen, setScreen] = useState<PhoneAppScreen>('home');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryData[]>([]);
  const [lbLoading, setLbLoading] = useState(false);

  const jobMissions = ODISHA_MISSIONS.filter((m) => m.category === 'job');
  const bagCount = hud.inventory.reduce((s, e) => s + e.qty, 0);

  useEffect(() => {
    if (screen !== 'cloud' || !user) return;
    let active = true;
    setLbLoading(true);
    fetchTopOdishaLeaderboard()
      .then((rows) => {
        if (active) setLeaderboard(rows);
      })
      .catch(() => {
        if (active) setLeaderboard([]);
      })
      .finally(() => {
        if (active) setLbLoading(false);
      });
    return () => {
      active = false;
    };
  }, [screen, user]);

  const openApp = (next: PhoneAppScreen) => {
    setScreen(next);
    setStatusMsg('');
  };

  const apps: { id: PhoneAppScreen; label: string; accent: string; sub: string }[] = [
    { id: 'contacts', label: 'Calls & B18XSU', accent: 'bg-emerald-500', sub: 'Home · Valet' },
    { id: 'armory', label: 'Armory', accent: 'bg-red-500', sub: 'Guns & Ammo' },
    { id: 'bank', label: 'Bank', accent: 'bg-sky-500', sub: `₹${hud.bankBalance.toLocaleString()}` },
    { id: 'radio', label: 'Voice & FM', accent: 'bg-amber-500', sub: DOCUMENTARY_LANG_LABELS[hud.docLang].code },
    { id: 'places', label: 'Places', accent: 'bg-indigo-500', sub: '12 Interiors' },
    { id: 'inventory', label: 'Bag', accent: 'bg-teal-500', sub: `${bagCount} items` },
    { id: 'transport', label: 'Jobs & Bus', accent: 'bg-orange-500', sub: 'Shifts · Mo Bus' },
    { id: 'cloud', label: user ? 'Cloud Rank' : 'Account', accent: 'bg-blue-500', sub: user ? 'Synced' : 'Sign in' },
    { id: 'festivals', label: 'Festivals', accent: 'bg-rose-500', sub: 'Rath · Diwali' },
    { id: 'cricket', label: 'Cricket', accent: 'bg-green-600', sub: 'Barabati' },
  ];

  const appTitle: Record<PhoneAppScreen, string> = {
    home: 'Phone',
    contacts: 'Calls & B18XSU',
    armory: 'Armory',
    bank: 'State Bank',
    radio: 'Voice, Radio & Cam',
    cloud: 'Cloud & Rank',
    inventory: 'Bag',
    transport: 'Jobs & Mo Bus',
    places: 'Enterable Places',
    festivals: 'Festivals',
    cricket: 'Barabati Cricket',
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Smartphone"
      data-testid="smartphone-modal"
      className="fixed bottom-4 right-4 z-40 w-[312px] sm:w-[336px] max-h-[82vh] flex flex-col rounded-[26px] bg-[#0f1218] border-[3px] border-neutral-700 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden"
    >
      {/* Realistic Top Smartphone Status Bar & Dynamic Notch */}
      <div className="px-4 pt-2.5 pb-2 bg-[#141821] border-b border-white/10">
        <div className="flex items-center justify-between text-[11px] font-hud font-medium text-white/75">
          <span>{formatPhoneClock(hud.timeOfDay)}</span>
          <span className="w-14 h-3 rounded-full bg-black" />
          <span>5G · 94%</span>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          {screen !== 'home' ? (
            <button
              type="button"
              onClick={() => openApp('home')}
              className="text-xs font-hud font-medium text-sky-400 hover:text-sky-300 cursor-pointer"
            >
              ← Apps
            </button>
          ) : (
            <span className="text-xs font-hud font-semibold text-white">
              ₹{hud.cash.toLocaleString()}
            </span>
          )}

          <span className="text-xs font-hud font-semibold text-white truncate">
            {appTitle[screen]}
          </span>

          <button
            type="button"
            onClick={onClose}
            className="text-xs font-hud font-medium text-white/60 hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-1.5 bg-white/10 text-[11px] font-hud text-emerald-300 border-b border-white/10">
          {statusMsg}
        </div>
      )}

      {/* Handset Screen Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {screen === 'home' && (
          <>
            {/* Quick Home of B18XSU Shortcut */}
            <button
              type="button"
              data-testid="phone-call-b18xsu"
              onClick={() => {
                const res = onCallPhoneService('b18xsu');
                setStatusMsg(res.message);
                if (res.ok) onClose();
              }}
              className="w-full p-3 rounded-xl bg-white text-neutral-950 hover:bg-neutral-200 text-left transition-colors cursor-pointer"
            >
              <div className="text-xs font-hud font-bold">Go to Home of B18XSU</div>
              <div className="text-[11px] font-hud text-neutral-600 mt-0.5">
                Private estate, armory &amp; shooting range (Hits: {hud.rangeScore})
              </div>
            </button>

            {/* Clean App Icon Grid */}
            <div className="grid grid-cols-2 gap-2">
              {apps.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  data-testid={`phone-app-${a.id}`}
                  onClick={() => openApp(a.id)}
                  className="p-2.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/8 text-left transition-colors cursor-pointer flex items-center gap-2.5"
                >
                  <span className={`w-7 h-7 rounded-lg ${a.accent} shrink-0 flex items-center justify-center text-white font-display text-sm font-bold`}>
                    {a.label.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-hud font-semibold text-white truncate">{a.label}</div>
                    <div className="text-[10px] font-hud text-white/55 truncate">{a.sub}</div>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}

        {screen === 'contacts' && (
          <div className="space-y-2.5">
            <button
              type="button"
              data-testid="phone-call-b18xsu"
              onClick={() => {
                const res = onCallPhoneService('b18xsu');
                setStatusMsg(res.message);
                if (res.ok) onClose();
              }}
              className="w-full p-3 rounded-xl bg-white text-neutral-950 hover:bg-neutral-200 text-left cursor-pointer"
            >
              <div className="text-xs font-hud font-bold">Home of B18XSU</div>
              <div className="text-[11px] font-hud text-neutral-600">Fast travel to your private estate (Free)</div>
            </button>

            <button
              type="button"
              data-testid="phone-call-valet"
              onClick={() => {
                const res = onCallPhoneService('valet');
                setStatusMsg(res.message);
                if (res.ok) onClose();
              }}
              className="w-full p-3 rounded-xl bg-white/8 hover:bg-white/14 text-left cursor-pointer"
            >
              <div className="text-xs font-hud font-semibold text-white">Call Valet Delivery</div>
              <div className="text-[11px] font-hud text-white/60">Deliver personal vehicle nearby (Free)</div>
            </button>

            <button
              type="button"
              onClick={() => setStatusMsg(onCallPhoneService('medic').message)}
              className="w-full p-3 rounded-xl bg-white/8 hover:bg-white/14 text-left cursor-pointer"
            >
              <div className="text-xs font-hud font-semibold text-white">108 Field Medic · ₹250</div>
              <div className="text-[11px] font-hud text-white/60">Restore full health and stamina</div>
            </button>

            <button
              type="button"
              onClick={() => setStatusMsg(onCallPhoneService('mechanic').message)}
              className="w-full p-3 rounded-xl bg-white/8 hover:bg-white/14 text-left cursor-pointer"
            >
              <div className="text-xs font-hud font-semibold text-white">Roadside Mechanic · ₹300</div>
              <div className="text-[11px] font-hud text-white/60">Repair, refuel &amp; refill nitro</div>
            </button>

            {hud.wantedLevel > 0 && (
              <button
                type="button"
                onClick={() => setStatusMsg(onPayPoliceFine().message)}
                className="w-full p-3 rounded-xl bg-red-600 hover:bg-red-500 text-left cursor-pointer"
              >
                <div className="text-xs font-hud font-semibold text-white">
                  Pay Police Bail · ₹{(hud.wantedLevel * 350).toLocaleString()}
                </div>
                <div className="text-[11px] font-hud text-red-100">Clear wanted level immediately</div>
              </button>
            )}
          </div>
        )}

        {screen === 'armory' && (
          <div className="space-y-2.5">
            <div className="text-[11px] font-hud text-white/60">
              Press 1–5 or X to switch, J or Click to shoot, U to reload.
            </div>
            {WEAPON_ORDER.map((wId) => {
              const def = WEAPON_CATALOG[wId];
              const owned = hud.ownedWeapons.includes(wId);
              const equipped = hud.activeWeapon === wId;
              const ammo = hud.weaponAmmo[wId];
              return (
                <div
                  key={wId}
                  className={`p-3 rounded-xl border ${
                    equipped ? 'bg-white/12 border-white/35' : 'bg-white/5 border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-hud font-semibold text-white">{def.name}</span>
                    {wId !== 'unarmed' && (
                      <span className="text-[11px] font-hud text-white/70">
                        {ammo?.clip ?? 0}/{ammo?.reserve ?? 0}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      data-testid={`phone-weapon-${wId}`}
                      onClick={() => setStatusMsg(onBuyOrEquipWeapon(wId).message)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-hud font-semibold cursor-pointer ${
                        equipped
                          ? 'bg-emerald-500 text-neutral-950'
                          : 'bg-white text-neutral-950 hover:bg-neutral-200'
                      }`}
                    >
                      {equipped ? 'Equipped' : owned ? 'Equip' : `Buy ₹${def.price.toLocaleString()}`}
                    </button>
                    {wId !== 'unarmed' && owned && (
                      <button
                        type="button"
                        onClick={() => setStatusMsg(onBuyAmmo(wId).message)}
                        className="px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-xs font-hud text-white cursor-pointer"
                      >
                        +Ammo ₹{def.ammoPrice}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {screen === 'bank' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-white/6">
                <div className="text-[10px] font-hud text-white/55">Wallet</div>
                <div data-testid="phone-wallet" className="text-sm font-hud font-bold text-emerald-400">
                  ₹{hud.cash.toLocaleString()}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-white/6">
                <div className="text-[10px] font-hud text-white/55">Bank</div>
                <div data-testid="phone-bank" className="text-sm font-hud font-bold text-sky-400">
                  ₹{hud.bankBalance.toLocaleString()}
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-hud text-white/60 mb-1.5">Deposit to Bank</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[500, 1500, 5000].map((amt) => (
                  <button
                    key={`dep_${amt}`}
                    type="button"
                    onClick={() => setStatusMsg(onBankDeposit(amt).message)}
                    className="py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-xs font-hud font-medium text-white cursor-pointer"
                  >
                    +₹{amt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-hud text-white/60 mb-1.5">Withdraw to Wallet</div>
              <div className="grid grid-cols-3 gap-1.5">
                {[500, 1500, 5000].map((amt) => (
                  <button
                    key={`wdr_${amt}`}
                    type="button"
                    onClick={() => setStatusMsg(onBankWithdraw(amt).message)}
                    className="py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-xs font-hud font-medium text-white cursor-pointer"
                  >
                    -₹{amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-hud text-white/60">Recent Activity</div>
              {hud.transactions.slice(0, 6).map((tx) => (
                <div key={tx.id} className="flex justify-between text-xs font-hud py-1 border-b border-white/8">
                  <span className="text-white/80 truncate max-w-[175px]">{tx.label}</span>
                  <span className={tx.amount >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                    {tx.amount >= 0 ? '+' : ''}₹{tx.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {screen === 'radio' && (
          <div className="space-y-3.5">
            <div>
              <div className="text-[11px] font-hud text-white/60 mb-1.5">Documentary Language (L)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {DOC_LANGS.map((lang) => {
                  const active = hud.docLang === lang;
                  const meta = DOCUMENTARY_LANG_LABELS[lang];
                  return (
                    <button
                      key={lang}
                      type="button"
                      data-testid={`phone-lang-${lang}`}
                      onClick={() => {
                        onSelectDocLang(lang);
                        setStatusMsg(`Language: ${meta.native}`);
                      }}
                      className={`py-2 rounded-lg text-xs font-hud font-medium cursor-pointer ${
                        active ? 'bg-white text-neutral-950 font-semibold' : 'bg-white/8 text-white hover:bg-white/15'
                      }`}
                    >
                      {meta.native}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onToggleVoice}
                className="py-2 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-hud font-medium text-white cursor-pointer"
              >
                Voice: {hud.voiceEnabled ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={onCycleCamera}
                className="py-2 rounded-lg bg-white/10 hover:bg-white/18 text-xs font-hud font-medium text-white cursor-pointer capitalize"
              >
                Cam: {hud.cameraMode}
              </button>
            </div>

            <div>
              <div className="text-[11px] font-hud text-white/60 mb-1.5">Odisha FM Radio (B)</div>
              <div className="space-y-1.5">
                {ODISHA_RADIO_STATIONS.map((st) => {
                  const active = hud.radioStation === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        onSetRadioStation(st.id);
                        setStatusMsg(`${st.freq} · ${st.name}`);
                      }}
                      className={`w-full p-2.5 rounded-xl text-left flex items-center justify-between cursor-pointer ${
                        active ? 'bg-white text-neutral-950' : 'bg-white/6 hover:bg-white/12 text-white'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-hud font-semibold">{st.name}</div>
                        <div className={`text-[10px] font-hud ${active ? 'text-neutral-600' : 'text-white/55'}`}>
                          {st.freq} · {st.vibe}
                        </div>
                      </div>
                      {active && <span className="text-[10px] font-hud font-bold">Live</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {screen === 'cloud' && (
          <div className="space-y-3">
            {user ? (
              <>
                <div className="p-3 rounded-xl bg-white/6">
                  <div className="text-xs font-hud font-semibold text-white">
                    {user.displayName || 'Player'}
                  </div>
                  <div className="text-[11px] font-hud text-white/60 truncate">{user.email}</div>
                  <div className="mt-1 text-[11px] font-hud text-emerald-400">
                    {hud.rankName} · {hud.completedMissionsCount}/14 Missions
                  </div>
                </div>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={async () => setStatusMsg(await onSyncCloudNow())}
                  className="w-full py-2 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-hud font-semibold cursor-pointer"
                >
                  Sync Cloud Save
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onSignOut}
                  className="w-full py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-red-300 text-xs font-hud cursor-pointer"
                >
                  Sign out
                </button>
              </>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs font-hud text-white/70">
                  Sign in with Google to save progress in the cloud and join the Odisha leaderboard.
                </p>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onSignInGoogle}
                  className="w-full py-2 rounded-lg bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-hud font-semibold cursor-pointer"
                >
                  {authBusy ? 'Connecting...' : 'Sign in with Google'}
                </button>
              </div>
            )}

            {user && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-hud text-white/60">Leaderboard</div>
                {lbLoading ? (
                  <div className="text-xs font-hud text-white/50">Loading...</div>
                ) : leaderboard.length === 0 ? (
                  <div className="text-xs font-hud text-white/50">No entries synced yet.</div>
                ) : (
                  leaderboard.slice(0, 6).map((row, idx) => (
                    <div key={row.uid} className="flex justify-between text-xs font-hud py-1 border-b border-white/8">
                      <span className="text-white">#{idx + 1} {row.displayName}</span>
                      <span className="text-emerald-400">₹{row.cash.toLocaleString()}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {screen === 'inventory' && (
          <div className="space-y-2">
            {hud.inventory.length === 0 ? (
              <div className="text-xs font-hud text-white/60 py-4 text-center">
                Your bag is empty. Visit shops in Bhubaneswar to stock up.
              </div>
            ) : (
              hud.inventory.map((entry) => {
                const item = INVENTORY_CATALOG[entry.itemId];
                if (!item) return null;
                return (
                  <div key={entry.itemId} className="p-2.5 rounded-xl bg-white/6 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-hud font-semibold text-white truncate">
                        {item.name} ×{entry.qty}
                      </div>
                      <div className="text-[10px] font-hud text-white/55 truncate">{item.description}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStatusMsg(onUseInventoryItem(entry.itemId).message)}
                      className="px-3 py-1 rounded-lg bg-white text-neutral-950 text-xs font-hud font-semibold cursor-pointer shrink-0"
                    >
                      Use
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {screen === 'transport' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-hud text-white/60">Jobs</div>
              {jobMissions.map((job) => (
                <div key={job.id} className="p-2.5 rounded-xl bg-white/6 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-hud font-semibold text-white truncate">{job.title}</div>
                    <div className="text-[10px] font-hud text-emerald-400">+₹{job.rewardCash}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onStartMission(job.id);
                      onClose();
                    }}
                    className="px-3 py-1 rounded-lg bg-white text-neutral-950 text-xs font-hud font-semibold cursor-pointer shrink-0"
                  >
                    Start
                  </button>
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-hud text-white/60">Mo Bus &amp; Rail</div>
              {PUBLIC_TRANSPORT_ROUTES.map((r) => (
                <div key={r.id} className="p-2 rounded-lg bg-white/6 flex items-center justify-between gap-2">
                  <span className="text-xs font-hud text-white truncate">{r.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onBookTransport(r.id);
                      setStatusMsg(res.message);
                      if (res.ok) onClose();
                    }}
                    className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-xs font-hud text-white cursor-pointer shrink-0"
                  >
                    ₹{r.fare}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {screen === 'places' && (
          <div className="space-y-2">
            {ENTERABLE_BUILDINGS.map((b) => (
              <div key={b.id} className="p-2.5 rounded-xl bg-white/6 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-hud font-semibold text-white truncate">{b.name}</div>
                  <div className="text-[10px] font-hud text-white/55 truncate">{b.district}</div>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onSetGps(b.x + b.doorOffsetX, b.z + b.doorOffsetZ, b.name);
                      onClose();
                    }}
                    className="px-2 py-1 rounded bg-white/12 hover:bg-white/22 text-[11px] font-hud text-white cursor-pointer"
                  >
                    GPS
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onEnterBuilding(b.id);
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded bg-white text-neutral-950 text-[11px] font-hud font-semibold cursor-pointer"
                  >
                    Enter
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {screen === 'festivals' && (
          <div className="space-y-2">
            {[
              { id: 'rath_yatra' as FestivalMode, title: 'Puri Rath Yatra', desc: 'Chariot procession on Janpath' },
              { id: 'diwali' as FestivalMode, title: 'Diwali Nights', desc: 'Warm lanterns across Bhubaneswar' },
              { id: 'none' as FestivalMode, title: 'Regular Day', desc: 'Normal traffic and sky cycle' },
            ].map((f) => {
              const active = hud.festivalMode === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    onSetFestival(f.id);
                    setStatusMsg(`${f.title} active`);
                  }}
                  className={`w-full p-3 rounded-xl text-left cursor-pointer ${
                    active ? 'bg-white text-neutral-950' : 'bg-white/6 hover:bg-white/12 text-white'
                  }`}
                >
                  <div className="text-xs font-hud font-semibold">{f.title}</div>
                  <div className={`text-[11px] font-hud ${active ? 'text-neutral-600' : 'text-white/60'}`}>
                    {f.desc}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {screen === 'cricket' && (
          <div className="space-y-3">
            <p className="text-xs font-hud text-white/75 leading-relaxed">
              Play a 6-ball over at Barabati Cricket Ground. Time your swing with Space to smash fours and sixes.
            </p>
            <button
              type="button"
              onClick={() => {
                onStartCricket();
                onClose();
              }}
              className="w-full py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-hud font-semibold cursor-pointer"
            >
              Play Cricket Now
            </button>
            <button
              type="button"
              onClick={() => {
                onFastTravel('cricket_ground');
                onClose();
              }}
              className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/18 text-white text-xs font-hud cursor-pointer"
            >
              Travel to Pitch
            </button>
          </div>
        )}
      </div>

      {/* Bottom Gesture Home Pill */}
      <div className="py-2 bg-[#0f1218] flex justify-center">
        <button
          type="button"
          onClick={() => (screen === 'home' ? onClose() : openApp('home'))}
          aria-label="Phone Home"
          className="w-24 h-1 rounded-full bg-white/30 hover:bg-white/60 cursor-pointer"
        />
      </div>
    </div>
  );
};
