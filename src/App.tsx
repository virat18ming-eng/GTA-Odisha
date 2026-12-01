/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameHud } from './components/GameHud';
import { OpeningIntro } from './components/OpeningIntro';
import { SmartphoneModal } from './components/SmartphoneModal';
import { TitleScreen } from './components/TitleScreen';
import { WorldModals, type ActiveModalType } from './components/WorldModals';
import {
  loadCloudPlayerSave,
  saveCloudPlayerProgress,
  signInWithGoogle,
  signOutPlayer,
  subscribeToAuth,
} from './firebase';
import { OdishaEngine } from './game/OdishaEngine';
import type { GraphicsQuality, HudSnapshot, SaveData } from './game/types';

function OdishaAppContent() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<OdishaEngine | null>(null);
  const userRef = useRef<User | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [selectedHouseId, setSelectedHouseId] = useState<string>('house_bbsr');
  const [hasSave, setHasSave] = useState<boolean>(false);
  const [cloudSave, setCloudSave] = useState<SaveData | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authNotice, setAuthNotice] = useState<string>('');
  const [muted, setMuted] = useState<boolean>(false);
  const [quality, setQuality] = useState<GraphicsQuality>('high');
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  });

  // Top-level Landscape-Only Mobile Orientation Guard (enforced from opening intro through gameplay!)
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  useEffect(() => {
    const checkOrientation = () => {
      setIsPortraitMobile(window.innerHeight > window.innerWidth && window.innerWidth < 768);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  // Firebase Auth listener & automatic Cloud Save retrieval
  useEffect(() => {
    const unsub = subscribeToAuth((nextUser) => {
      userRef.current = nextUser;
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        loadCloudPlayerSave(nextUser.uid)
          .then((saved) => {
            setCloudSave(saved);
            if (saved) {
              setAuthNotice(`Welcome back, ${nextUser.displayName || 'Arjun'}! Cloud save loaded.`);
            } else {
              setAuthNotice(`Signed in as ${nextUser.displayName || nextUser.email}. Cloud sync active!`);
            }
          })
          .catch(() => {
            setAuthNotice('Signed in. Cloud sync will retry automatically.');
          });
      } else {
        setCloudSave(null);
      }
    });
    return unsub;
  }, []);

  // Mount WebGLRenderer & Odisha 3D Engine exactly once in isolated ref container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new OdishaEngine(
      mount,
      (snapshot) => {
        setHud(snapshot);
      },
      (modal, targetId) => {
        if (targetId) setSelectedHouseId(targetId);
        setActiveModal((prev) => (prev === modal ? null : modal));
      },
      (savePayload, rankName) => {
        const currentUser = userRef.current;
        if (currentUser && currentUser.emailVerified) {
          saveCloudPlayerProgress(currentUser, savePayload, rankName)
            .then(() => setCloudSave(savePayload))
            .catch(() => {
              // Local save already succeeded; cloud error logged by handleFirestoreError
            });
        }
      }
    );
    engineRef.current = engine;
    setHasSave(engine.hasSaveData());

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startGame(false, false);
      const goto = params.get('goto');
      if (goto === 'kapilash') {
        engine.teleportToKapilash(false);
      } else if (goto === 'kapilash_summit') {
        engine.teleportToKapilash(true);
      } else if (goto === 'portrait') {
        engine.teleportToPortrait();
      } else if (goto === 'b18xsu') {
        engine.teleportToB18xsu();
      }
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setModalOpen(activeModal !== null, activeModal === 'smartphone');
  }, [activeModal]);

  const handleSignInGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthNotice('');
    try {
      const signedIn = await signInWithGoogle();
      setAuthNotice(`Signed in as ${signedIn.displayName || signedIn.email}!`);
    } catch {
      setAuthNotice('Sign-in cancelled or popup blocked. You can still play locally!');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOutPlayer();
      setCloudSave(null);
      setAuthNotice('Signed out. Local saves remain on this device.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSyncCloudNow = useCallback(async (): Promise<string> => {
    const u = userRef.current;
    const eng = engineRef.current;
    if (!u || !eng || !hud) return 'Sign in with Google first';
    try {
      const payload = eng.getSavePayload();
      await saveCloudPlayerProgress(u, payload, hud.rankName);
      setCloudSave(payload);
      return 'Synced to Odisha Cloud & Leaderboard!';
    } catch {
      return 'Cloud sync failed — check network connection';
    }
  }, [hud]);

  const handleToggleMute = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    setMuted(eng.toggleMute());
  }, []);

  const handleSetQuality = useCallback((q: GraphicsQuality) => {
    setQuality(q);
    engineRef.current?.setGraphicsQuality(q);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0e0b09]">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        data-testid="odisha-canvas-container"
        className="absolute inset-0 w-full h-full"
      />

      {/* Landscape-Only Guard Active From Opening Screen Across Entire App */}
      {isPortraitMobile && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0b0d11] text-center p-6">
          <div className="w-20 h-11 rounded border border-white/25 mb-4 flex items-center justify-center font-hud text-xs font-semibold text-white">
            Landscape
          </div>
          <h2 className="font-display text-2xl font-bold tracking-wider uppercase text-white">
            Rotate Device
          </h2>
          <p className="mt-2 font-hud text-sm text-white/65 max-w-xs">
            GTA Odisha plays in horizontal landscape mode. Rotate your screen to continue.
          </p>
        </div>
      )}

      {/* Stage 1: Short Cinematic Opening Story Intro over Live 3D Odisha Tour */}
      {!isPortraitMobile && hud && hud.phase === 'intro' && (
        <OpeningIntro
          hud={hud}
          onNextBeat={() => engineRef.current?.advanceIntroBeat()}
          onContinueToHome={() => engineRef.current?.skipIntroToTitle()}
          onSelectDocLang={(lang) => engineRef.current?.setDocumentaryLanguage(lang)}
        />
      )}

      {/* Stage 2: Game Home Screen (TitleScreen) with Google Authentication */}
      {!isPortraitMobile && (!hud || hud.phase === 'title') && (
        <TitleScreen
          hasSave={hasSave}
          hasCloudSave={cloudSave !== null}
          user={user}
          authBusy={authBusy}
          authNotice={authNotice}
          onSignInGoogle={handleSignInGoogle}
          onSignOut={handleSignOut}
          onStartNew={() => {
            setActiveModal(null);
            // Click Start -> starts story chapter cutscene before gameplay!
            engineRef.current?.startGame(false, true);
          }}
          onContinue={() => {
            setActiveModal(null);
            if (cloudSave && engineRef.current) {
              engineRef.current.applySaveData(cloudSave, 'CLOUD SAVE LOADED');
              engineRef.current.startGame(false, false);
            } else {
              engineRef.current?.startGame(true, false);
            }
          }}
          onReplayIntro={() => engineRef.current?.replayIntro()}
        />
      )}

      {/* Stage 3: Landscape Playing HUD & Story Cutscenes */}
      {!isPortraitMobile && hud && hud.phase === 'playing' && (
        <GameHud
          hud={hud}
          muted={muted}
          showTouchControls={showTouchControls}
          phoneOpen={activeModal === 'smartphone'}
          onOpenMap={() => setActiveModal((m) => (m === 'map' ? null : 'map'))}
          onOpenPhone={() => setActiveModal((m) => (m === 'smartphone' ? null : 'smartphone'))}
          onExitInterior={() => engineRef.current?.exitInterior()}
          onSwingCricket={() => engineRef.current?.swingCricketBat()}
          onExitCricket={() => engineRef.current?.exitCricket()}
          onCycleRadio={() => engineRef.current?.cycleRadioStation()}
          onCycleCamera={() => engineRef.current?.cycleCameraMode()}
          onCycleDocLang={() => engineRef.current?.cycleDocumentaryLanguage()}
          onCycleWeapon={() => engineRef.current?.cycleWeapon()}
          onFireWeapon={() => engineRef.current?.triggerFireWeapon()}
          onReloadWeapon={() => engineRef.current?.triggerReloadWeapon()}
          onToggleVoice={() => engineRef.current?.toggleVoiceCommentary()}
          onToggleMute={handleToggleMute}
          onPause={() => {
            setActiveModal(null);
            engineRef.current?.pauseGame();
          }}
          onTouchInput={(p) => engineRef.current?.setTouchInput(p)}
          onTriggerAction={(a) => engineRef.current?.triggerAction(a)}
        />
      )}

      {/* Odisha Smartphone Overlay */}
      {!isPortraitMobile && hud && hud.phase === 'playing' && activeModal === 'smartphone' && (
        <SmartphoneModal
          hud={hud}
          user={user}
          authBusy={authBusy}
          onSignInGoogle={handleSignInGoogle}
          onSignOut={handleSignOut}
          onSyncCloudNow={handleSyncCloudNow}
          onClose={() => setActiveModal(null)}
          onBankDeposit={(amt) =>
            engineRef.current?.bankDepositFunds(amt) ?? { ok: false, message: 'Unavailable' }
          }
          onBankWithdraw={(amt) =>
            engineRef.current?.bankWithdrawFunds(amt) ?? { ok: false, message: 'Unavailable' }
          }
          onPayPoliceFine={() =>
            engineRef.current?.payPoliceFine() ?? { ok: false, message: 'Unavailable' }
          }
          onUseInventoryItem={(id) =>
            engineRef.current?.useInventoryItem(id) ?? { ok: false, message: 'Unavailable' }
          }
          onBookTransport={(id) =>
            engineRef.current?.bookPublicTransport(id) ?? { ok: false, message: 'Unavailable' }
          }
          onStartMission={(id) => engineRef.current?.startMission(id, true)}
          onSetGps={(x, z, label) => engineRef.current?.setGpsTarget(x, z, label)}
          onFastTravel={(id) => engineRef.current?.fastTravelTo(id)}
          onEnterBuilding={(id) => engineRef.current?.enterBuilding(id)}
          onSetFestival={(mode) => engineRef.current?.setFestivalMode(mode)}
          onStartCricket={() => engineRef.current?.startCricket()}
          onSetRadioStation={(st) => engineRef.current?.setRadioStation(st)}
          onCycleCamera={() => engineRef.current?.cycleCameraMode()}
          onToggleVoice={() => engineRef.current?.toggleVoiceCommentary()}
          onSelectDocLang={(lang) => engineRef.current?.setDocumentaryLanguage(lang)}
          onBuyOrEquipWeapon={(wId) =>
            engineRef.current?.buyOrEquipWeapon(wId) ?? { ok: false, message: 'Unavailable' }
          }
          onBuyAmmo={(wId) =>
            engineRef.current?.buyAmmoForWeapon(wId) ?? { ok: false, message: 'Unavailable' }
          }
          onCallPhoneService={(svc) =>
            engineRef.current?.callPhoneService(svc) ?? { ok: false, message: 'Unavailable' }
          }
        />
      )}

      {/* World & Interior Service Modals */}
      {!isPortraitMobile && hud && (
        <WorldModals
          hud={hud}
          activeModal={activeModal}
          selectedHouseId={selectedHouseId}
          quality={quality}
          showTouchControls={showTouchControls}
          onCloseModal={() => setActiveModal(null)}
          onResume={() => engineRef.current?.resumeGame()}
          onReturnTitle={() => {
            setActiveModal(null);
            setHasSave(engineRef.current?.hasSaveData() ?? false);
            engineRef.current?.returnToTitle();
          }}
          onRestartAfterGameOver={() => engineRef.current?.restartAfterGameOver()}
          onSetGps={(x, z, label) => engineRef.current?.setGpsTarget(x, z, label)}
          onFastTravel={(id) => engineRef.current?.fastTravelTo(id)}
          onEnterBuilding={(id) => engineRef.current?.enterBuilding(id)}
          onExitInterior={() => engineRef.current?.exitInterior()}
          onStartMission={(id) => engineRef.current?.startMission(id, true)}
          onCancelMission={() => engineRef.current?.cancelMission()}
          onBuyOrEquipOutfit={(id) =>
            engineRef.current?.buyOrEquipOutfit(id) ?? { ok: false, message: 'Unavailable' }
          }
          onBuyGrooming={(hair, beard) =>
            engineRef.current?.buyGrooming(hair, beard) ?? { ok: false, message: 'Unavailable' }
          }
          onBuyStoreItem={(id) =>
            engineRef.current?.buyStoreItem(id) ?? { ok: false, message: 'Unavailable' }
          }
          onBankDeposit={(amt) =>
            engineRef.current?.bankDepositFunds(amt) ?? { ok: false, message: 'Unavailable' }
          }
          onBankWithdraw={(amt) =>
            engineRef.current?.bankWithdrawFunds(amt) ?? { ok: false, message: 'Unavailable' }
          }
          onHospitalTreat={() =>
            engineRef.current?.hospitalTreatment() ?? { ok: false, message: 'Unavailable' }
          }
          onBookHotelSuite={() =>
            engineRef.current?.bookHotelSuite() ?? { ok: false, message: 'Unavailable' }
          }
          onBuyOrSummonVehicle={(t) =>
            engineRef.current?.buyOrSummonVehicle(t) ?? { ok: false, message: 'Unavailable' }
          }
          onRepairVehicle={() =>
            engineRef.current?.repairNearbyVehicle() ?? { ok: false, message: 'Unavailable' }
          }
          onBuyOrRestHouse={(id) =>
            engineRef.current?.buyOrRestHouse(id) ?? { ok: false, message: 'Unavailable' }
          }
          onBuyChaiHeal={() =>
            engineRef.current?.buyChaiHeal() ?? { ok: false, message: 'Unavailable' }
          }
          onBuyOrEquipWeapon={(wId) =>
            engineRef.current?.buyOrEquipWeapon(wId) ?? { ok: false, message: 'Unavailable' }
          }
          onRefillArmory={() =>
            engineRef.current?.refillB18xsuArmory() ?? { ok: false, message: 'Unavailable' }
          }
          onSaveGame={() => {
            const ok = engineRef.current?.saveGameToStorage() ?? false;
            if (ok) setHasSave(true);
            return ok;
          }}
          onLoadGame={() => engineRef.current?.loadGameFromStorage() ?? false}
          onSetTime={(h) => engineRef.current?.setTimeOfDay(h)}
          onSetWeather={(w) => engineRef.current?.setWeather(w)}
          onSetQuality={handleSetQuality}
          onToggleTouchControls={() => setShowTouchControls((v) => !v)}
        />
      )}
    </main>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <OdishaAppContent />
    </ErrorBoundary>
  );
}
