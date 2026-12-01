import { INVENTORY_CATALOG, WEAPON_CATALOG } from './economyData';
import {
  ACHIEVEMENTS,
  DISCOVERABLE_LANDMARKS,
  ODISHA_LANDMARKS,
  OUTFITS,
  VEHICLE_CATALOG,
} from './odishaData';
import type {
  BeardStyleId,
  DocumentaryLang,
  FestivalMode,
  HairStyleId,
  InventoryEntry,
  OutfitId,
  SaveData,
  TransactionRecord,
  VehicleType,
  WeaponAmmoState,
  WeaponId,
  WeatherMode,
} from './types';

export const SAVE_STORAGE_KEY = 'gta_odisha_save_v1';

export interface PlayerProgressionState {
  cash: number;
  bankBalance: number;
  xp: number;
  activeOutfit: OutfitId;
  activeHair: HairStyleId;
  activeBeard: BeardStyleId;
  ownedOutfits: OutfitId[];
  ownedVehicles: VehicleType[];
  ownedHouses: string[];
  ownedWeapons: WeaponId[];
  activeWeapon: WeaponId;
  weaponAmmo: Record<WeaponId, WeaponAmmoState>;
  docLang: DocumentaryLang;
  discoveredIds: string[];
  completedMissionIds: string[];
  unlockedAchievements: string[];
  inventory: InventoryEntry[];
  transactions: TransactionRecord[];
  festivalMode: FestivalMode;
  stuntsCompleted: number;
}

export function createDefaultWeaponAmmo(): Record<WeaponId, WeaponAmmoState> {
  return {
    unarmed: { clip: 0, reserve: 0 },
    pistol: { clip: WEAPON_CATALOG.pistol.magSize, reserve: 48 },
    smg: { clip: WEAPON_CATALOG.smg.magSize, reserve: 84 },
    shotgun: { clip: WEAPON_CATALOG.shotgun.magSize, reserve: 24 },
    rifle: { clip: WEAPON_CATALOG.rifle.magSize, reserve: 90 },
  };
}

export function createInitialProgression(): PlayerProgressionState {
  return {
    cash: 4500,
    bankBalance: 6500,
    xp: 0,
    activeOutfit: 'street',
    activeHair: 'classic',
    activeBeard: 'none',
    ownedOutfits: ['street'],
    ownedVehicles: ['auto', 'bike'],
    ownedHouses: ['home_b18xsu', 'house_bbsr'],
    ownedWeapons: ['unarmed', 'pistol'],
    activeWeapon: 'unarmed',
    weaponAmmo: createDefaultWeaponAmmo(),
    docLang: 'en',
    discoveredIds: ['bhubaneswar'],
    completedMissionIds: [],
    unlockedAchievements: [],
    inventory: [
      { itemId: 'dahibara_aloo', qty: 2 },
      { itemId: 'jerrycan', qty: 1 },
    ],
    transactions: [
      {
        id: 'tx_init',
        timestamp: '09:00',
        label: 'State Bank of Odisha Opening Balance',
        category: 'bank',
        amount: 6500,
        account: 'bank',
      },
    ],
    festivalMode: 'none',
    stuntsCompleted: 0,
  };
}

export function appendTransaction(
  state: PlayerProgressionState,
  label: string,
  category: TransactionRecord['category'],
  amount: number,
  account: 'wallet' | 'bank',
  clockText = 'ODISHA'
): PlayerProgressionState {
  const tx: TransactionRecord = {
    id: `tx_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    timestamp: clockText,
    label,
    category,
    amount: Math.round(amount),
    account,
  };
  return {
    ...state,
    transactions: [tx, ...state.transactions].slice(0, 30),
  };
}

export function getRankFromXp(xp: number): string {
  if (xp >= 4500) return 'King of Kalinga';
  if (xp >= 2800) return 'Utkal Legend';
  if (xp >= 1600) return 'NH-16 Boss';
  if (xp >= 800) return 'Bhubaneswar Enforcer';
  if (xp >= 300) return 'Janpath Runner';
  return 'Odisha Rookie';
}

export function computeGpsInfo(
  playerX: number,
  playerZ: number,
  targetX: number,
  targetZ: number
): { distanceM: number; bearingRad: number } {
  const dx = targetX - playerX;
  const dz = targetZ - playerZ;
  const distanceM = Math.hypot(dx, dz);
  const bearingRad = Math.atan2(dx, dz);
  return { distanceM, bearingRad };
}

export function checkLandmarkDiscovery(
  x: number,
  z: number,
  discoveredIds: string[]
): { newlyDiscovered: (typeof DISCOVERABLE_LANDMARKS)[number] | null; rewardCash: number } {
  for (let i = 0; i < DISCOVERABLE_LANDMARKS.length; i++) {
    const lm = DISCOVERABLE_LANDMARKS[i];
    if (discoveredIds.includes(lm.id)) continue;
    const dist = Math.hypot(x - lm.x, z - lm.z);
    if (dist <= lm.discoverRadius) {
      return { newlyDiscovered: lm, rewardCash: 500 };
    }
  }
  return { newlyDiscovered: null, rewardCash: 0 };
}

export function bankDeposit(
  state: PlayerProgressionState,
  amount: number,
  clockText = 'BANK'
): { ok: boolean; reason?: string; next: PlayerProgressionState } {
  const amt = Math.round(amount);
  if (amt <= 0) return { ok: false, reason: 'Enter a positive amount', next: state };
  if (state.cash < amt) return { ok: false, reason: 'Not enough cash in wallet', next: state };
  const next = appendTransaction(
    { ...state, cash: state.cash - amt, bankBalance: state.bankBalance + amt },
    'Cash Deposit to Bank',
    'bank',
    amt,
    'bank',
    clockText
  );
  return { ok: true, next };
}

export function bankWithdraw(
  state: PlayerProgressionState,
  amount: number,
  clockText = 'BANK'
): { ok: boolean; reason?: string; next: PlayerProgressionState } {
  const amt = Math.round(amount);
  if (amt <= 0) return { ok: false, reason: 'Enter a positive amount', next: state };
  if (state.bankBalance < amt) return { ok: false, reason: 'Insufficient bank balance', next: state };
  const next = appendTransaction(
    { ...state, cash: state.cash + amt, bankBalance: state.bankBalance - amt },
    'ATM Cash Withdrawal',
    'bank',
    amt,
    'wallet',
    clockText
  );
  return { ok: true, next };
}

export function buyInventoryItem(
  state: PlayerProgressionState,
  itemId: string,
  clockText = 'SHOP'
): { ok: boolean; reason?: string; next: PlayerProgressionState } {
  const def = INVENTORY_CATALOG[itemId];
  if (!def) return { ok: false, reason: 'Item not found', next: state };
  if (state.cash < def.price) {
    return { ok: false, reason: `Need ₹${def.price.toLocaleString()}`, next: state };
  }
  const existing = state.inventory.find((e) => e.itemId === itemId);
  const nextInv = existing
    ? state.inventory.map((e) => (e.itemId === itemId ? { ...e, qty: e.qty + 1 } : e))
    : [...state.inventory, { itemId, qty: 1 }];

  const next = appendTransaction(
    { ...state, cash: state.cash - def.price, inventory: nextInv },
    `Bought ${def.name}`,
    'shop',
    -def.price,
    'wallet',
    clockText
  );
  return { ok: true, next };
}

export function addInventoryItemFree(
  state: PlayerProgressionState,
  itemId: string
): PlayerProgressionState {
  const existing = state.inventory.find((e) => e.itemId === itemId);
  const nextInv = existing
    ? state.inventory.map((e) => (e.itemId === itemId ? { ...e, qty: e.qty + 1 } : e))
    : [...state.inventory, { itemId, qty: 1 }];
  return { ...state, inventory: nextInv };
}

export function consumeInventoryItem(
  state: PlayerProgressionState,
  itemId: string
): { ok: boolean; item?: (typeof INVENTORY_CATALOG)[string]; next: PlayerProgressionState } {
  const entry = state.inventory.find((e) => e.itemId === itemId && e.qty > 0);
  const def = INVENTORY_CATALOG[itemId];
  if (!entry || !def) return { ok: false, next: state };
  const nextInv = state.inventory
    .map((e) => (e.itemId === itemId ? { ...e, qty: e.qty - 1 } : e))
    .filter((e) => e.qty > 0);
  return { ok: true, item: def, next: { ...state, inventory: nextInv } };
}

export function purchaseOutfit(
  state: PlayerProgressionState,
  outfitId: OutfitId,
  clockText = 'SHOP'
): { ok: boolean; reason?: string; next: PlayerProgressionState } {
  const outfit = OUTFITS.find((o) => o.id === outfitId);
  if (!outfit) return { ok: false, reason: 'Outfit not found', next: state };
  if (state.ownedOutfits.includes(outfitId)) {
    return { ok: true, next: { ...state, activeOutfit: outfitId } };
  }
  if (state.cash < outfit.price) {
    return { ok: false, reason: `Need ₹${outfit.price.toLocaleString()}`, next: state };
  }
  const next = appendTransaction(
    {
      ...state,
      cash: state.cash - outfit.price,
      activeOutfit: outfitId,
      ownedOutfits: [...state.ownedOutfits, outfitId],
    },
    `Outfit: ${outfit.name}`,
    'shop',
    -outfit.price,
    'wallet',
    clockText
  );
  return { ok: true, next };
}

export function purchaseVehicle(
  state: PlayerProgressionState,
  vehicleType: VehicleType,
  clockText = 'DEALER'
): { ok: boolean; reason?: string; next: PlayerProgressionState } {
  const spec = VEHICLE_CATALOG[vehicleType];
  if (!spec) return { ok: false, reason: 'Vehicle not found', next: state };
  if (state.ownedVehicles.includes(vehicleType)) {
    return { ok: true, next: state };
  }
  if (state.cash < spec.price) {
    return { ok: false, reason: `Need ₹${spec.price.toLocaleString()}`, next: state };
  }
  const next = appendTransaction(
    {
      ...state,
      cash: state.cash - spec.price,
      ownedVehicles: [...state.ownedVehicles, vehicleType],
    },
    `Vehicle: ${spec.name}`,
    'vehicle',
    -spec.price,
    'wallet',
    clockText
  );
  return { ok: true, next };
}

export function purchaseHouse(
  state: PlayerProgressionState,
  houseId: string,
  clockText = 'PROPERTY'
): { ok: boolean; reason?: string; next: PlayerProgressionState } {
  const house = ODISHA_LANDMARKS.find((l) => l.id === houseId && l.category === 'house');
  if (!house) return { ok: false, reason: 'Property not found', next: state };
  if (state.ownedHouses.includes(houseId)) {
    return { ok: true, next: state };
  }
  const price = house.housePrice ?? 0;
  if (state.cash < price) {
    return { ok: false, reason: `Need ₹${price.toLocaleString()}`, next: state };
  }
  const next = appendTransaction(
    {
      ...state,
      cash: state.cash - price,
      ownedHouses: [...state.ownedHouses, houseId],
    },
    `Property: ${house.name}`,
    'property',
    -price,
    'wallet',
    clockText
  );
  return { ok: true, next };
}

export function purchaseWeapon(
  state: PlayerProgressionState,
  weaponId: WeaponId,
  clockText = 'ARMORY'
): { ok: boolean; reason?: string; next: PlayerProgressionState } {
  const def = WEAPON_CATALOG[weaponId];
  if (!def) return { ok: false, reason: 'Weapon not found', next: state };
  if (state.ownedWeapons.includes(weaponId)) {
    return { ok: true, next: { ...state, activeWeapon: weaponId } };
  }
  if (state.cash < def.price) {
    return { ok: false, reason: `Need ₹${def.price.toLocaleString()}`, next: state };
  }
  const nextAmmo: Record<WeaponId, WeaponAmmoState> = {
    ...state.weaponAmmo,
    [weaponId]: { clip: def.magSize, reserve: Math.min(def.maxReserve, def.magSize * 3) },
  };
  const next = appendTransaction(
    {
      ...state,
      cash: state.cash - def.price,
      ownedWeapons: [...state.ownedWeapons, weaponId],
      activeWeapon: weaponId,
      weaponAmmo: nextAmmo,
    },
    `Armory: ${def.name}`,
    'shop',
    -def.price,
    'wallet',
    clockText
  );
  return { ok: true, next };
}

export function buyWeaponAmmo(
  state: PlayerProgressionState,
  weaponId: WeaponId,
  clockText = 'ARMORY'
): { ok: boolean; reason?: string; next: PlayerProgressionState } {
  const def = WEAPON_CATALOG[weaponId];
  if (!def || weaponId === 'unarmed') return { ok: false, reason: 'Select a firearm first', next: state };
  if (!state.ownedWeapons.includes(weaponId)) return { ok: false, reason: 'Unlock this firearm first', next: state };
  const cur = state.weaponAmmo[weaponId] ?? { clip: def.magSize, reserve: 0 };
  if (cur.reserve >= def.maxReserve && cur.clip >= def.magSize) {
    return { ok: false, reason: 'Ammo already full', next: state };
  }
  if (state.cash < def.ammoPrice) {
    return { ok: false, reason: `Need ₹${def.ammoPrice}`, next: state };
  }
  const addedReserve = Math.min(def.maxReserve, cur.reserve + def.magSize * 2);
  const next = appendTransaction(
    {
      ...state,
      cash: state.cash - def.ammoPrice,
      weaponAmmo: {
        ...state.weaponAmmo,
        [weaponId]: { clip: def.magSize, reserve: addedReserve },
      },
    },
    `Ammo: ${def.shortLabel}`,
    'shop',
    -def.ammoPrice,
    'wallet',
    clockText
  );
  return { ok: true, next };
}

export function fireWeaponShot(
  state: PlayerProgressionState
): { fired: boolean; needsReload: boolean; weaponId: WeaponId; next: PlayerProgressionState } {
  const wid = state.activeWeapon;
  if (wid === 'unarmed' || !state.ownedWeapons.includes(wid)) {
    return { fired: false, needsReload: false, weaponId: wid, next: state };
  }
  const cur = state.weaponAmmo[wid];
  if (!cur || cur.clip <= 0) {
    return { fired: false, needsReload: (cur?.reserve ?? 0) > 0, weaponId: wid, next: state };
  }
  const nextClip = cur.clip - 1;
  return {
    fired: true,
    needsReload: nextClip === 0 && cur.reserve > 0,
    weaponId: wid,
    next: {
      ...state,
      weaponAmmo: {
        ...state.weaponAmmo,
        [wid]: { ...cur, clip: nextClip },
      },
    },
  };
}

export function reloadWeaponClip(
  state: PlayerProgressionState
): { reloaded: boolean; next: PlayerProgressionState } {
  const wid = state.activeWeapon;
  const def = WEAPON_CATALOG[wid];
  if (!def || wid === 'unarmed') return { reloaded: false, next: state };
  const cur = state.weaponAmmo[wid];
  if (!cur || cur.clip >= def.magSize || cur.reserve <= 0) {
    return { reloaded: false, next: state };
  }
  const needed = def.magSize - cur.clip;
  const loaded = Math.min(needed, cur.reserve);
  return {
    reloaded: true,
    next: {
      ...state,
      weaponAmmo: {
        ...state.weaponAmmo,
        [wid]: { clip: cur.clip + loaded, reserve: cur.reserve - loaded },
      },
    },
  };
}

export function refillAllOwnedWeaponsFree(state: PlayerProgressionState): PlayerProgressionState {
  const nextAmmo: Record<WeaponId, WeaponAmmoState> = { ...state.weaponAmmo };
  for (const wid of state.ownedWeapons) {
    const def = WEAPON_CATALOG[wid];
    if (def && wid !== 'unarmed') {
      nextAmmo[wid] = { clip: def.magSize, reserve: def.maxReserve };
    }
  }
  return { ...state, weaponAmmo: nextAmmo };
}

export function unlockAchievement(
  state: PlayerProgressionState,
  achievementId: string
): { unlocked: (typeof ACHIEVEMENTS)[number] | null; next: PlayerProgressionState } {
  if (state.unlockedAchievements.includes(achievementId)) {
    return { unlocked: null, next: state };
  }
  const def = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!def) return { unlocked: null, next: state };
  return {
    unlocked: def,
    next: appendTransaction(
      {
        ...state,
        cash: state.cash + def.rewardCash,
        xp: state.xp + 250,
        unlockedAchievements: [...state.unlockedAchievements, achievementId],
      },
      `Achievement: ${def.title}`,
      'mission',
      def.rewardCash,
      'wallet'
    ),
  };
}

export function updateWantedTimer(
  wantedLevel: number,
  cooldown: number,
  policeInSight: boolean,
  dt: number
): { wantedLevel: number; cooldown: number; evaded: boolean } {
  if (wantedLevel <= 0) {
    return { wantedLevel: 0, cooldown: 0, evaded: false };
  }
  if (policeInSight) {
    return { wantedLevel, cooldown: Math.min(28, 12 + wantedLevel * 3.5), evaded: false };
  }
  const nextCooldown = Math.max(0, cooldown - dt);
  if (nextCooldown <= 0) {
    return { wantedLevel: 0, cooldown: 0, evaded: true };
  }
  return { wantedLevel, cooldown: nextCooldown, evaded: false };
}

/**
 * Cricket batting timing judge: evaluates swing accuracy when ball reaches crease (0.85..1.08).
 */
export function evaluateCricketSwing(ballProgress: number): { runs: number; label: string } {
  const delta = Math.abs(ballProgress - 0.96);
  if (delta <= 0.055) return { runs: 6, label: 'MASSIVE SIX! (+₹300)' };
  if (delta <= 0.11) return { runs: 4, label: 'CRISP FOUR! (+₹200)' };
  if (delta <= 0.18) return { runs: 2, label: 'DOUBLE RUN! (+₹100)' };
  if (delta <= 0.26) return { runs: 1, label: 'QUICK SINGLE (+₹50)' };
  return { runs: 0, label: 'DOT BALL / SWING MISS' };
}

/**
 * Computes realistic 4-wheel vehicle pitch & roll angles from sampled terrain elevations.
 */
export function computeTerrainTilt(
  hFront: number,
  hBack: number,
  hLeft: number,
  hRight: number,
  wheelBase = 2.6,
  trackWidth = 1.6
): { pitch: number; roll: number } {
  const pitch = Math.atan2(hBack - hFront, Math.max(0.5, wheelBase));
  const roll = Math.atan2(hRight - hLeft, Math.max(0.5, trackWidth));
  return {
    pitch: Math.max(-0.55, Math.min(0.55, pitch)),
    roll: Math.max(-0.42, Math.min(0.42, roll)),
  };
}

export type SurfaceTractionType = 'asphalt' | 'wet_asphalt' | 'offroad';

/**
 * Pure realistic mountain hill-climb & surface traction physics (used on Kapilash Barabanka & off-road trails).
 * - forwardGrade > 0 means climbing uphill (applies real gravitational pullback)
 * - forwardGrade < 0 means descending downhill (applies gravity acceleration)
 * - modulates tire grip & rolling drag across dry asphalt, wet monsoon asphalt, and off-road dirt/grass
 */
export function computeSlopePhysics(
  forwardGrade: number,
  surface: SurfaceTractionType,
  handbrake: boolean
): {
  gravityAccel: number;
  gripFactor: number;
  rollingDrag: number;
  accelMultiplier: number;
} {
  const clampedGrade = Math.max(-0.48, Math.min(0.48, forwardGrade));
  // Real gravitational component along slope (-g * sin(theta)), tuned so all vehicles can climb Barabanka's ~7-10% grade smoothly
  const gravityAccel = -9.81 * Math.sin(Math.atan(clampedGrade)) * 0.72;

  const baseGrip =
    surface === 'asphalt' ? 0.94 : surface === 'wet_asphalt' ? 0.62 : 0.56;
  const gripFactor = handbrake ? Math.min(0.28, baseGrip * 0.35) : baseGrip;
  const rollingDrag =
    surface === 'asphalt' ? 1.75 : surface === 'wet_asphalt' ? 1.5 : 2.9;
  const accelMultiplier =
    surface === 'offroad' ? 0.8 : surface === 'wet_asphalt' ? 0.92 : 1.0;

  return {
    gravityAccel,
    gripFactor,
    rollingDrag,
    accelMultiplier,
  };
}

/**
 * Computes realistic suspension chassis weight transfer (acceleration squat, braking nose-dive, and hairpin body roll).
 */
export function computeChassisWeightTransfer(
  accelDelta: number,
  steerInput: number,
  speed: number,
  isBike: boolean
): { pitchOffset: number; rollOffset: number } {
  const speedRatio = Math.min(1, Math.abs(speed) / 14);
  // Negative pitch lifts nose slightly under hard acceleration; positive pitch dives nose under braking
  const pitchOffset = Math.max(-0.11, Math.min(0.11, -accelDelta * 0.0052));
  const rollOffset = steerInput * speedRatio * (isBike ? -0.42 : 0.135);
  return { pitchOffset, rollOffset };
}

/**
 * Evaluates vehicle air-time stunt ramp jumps for Odisha Stunt Bonus cash & XP.
 */
export function computeStuntJumpReward(
  airTimeSec: number,
  peakHeightAboveGround: number
): { qualifies: boolean; cash: number; xp: number; label: string } {
  if (airTimeSec < 0.55 || peakHeightAboveGround < 1.1) {
    return { qualifies: false, cash: 0, xp: 0, label: '' };
  }
  const tier = Math.min(4, Math.max(1, Math.floor(airTimeSec * 1.4 + peakHeightAboveGround * 0.25)));
  const cash = 200 + tier * 150;
  const xp = 60 + tier * 40;
  const label =
    tier >= 4
      ? 'INSANE KALINGA SKY STUNT!'
      : tier === 3
        ? 'SUPER MONSOON AIR JUMP!'
        : tier === 2
          ? 'GREAT STUNT JUMP!'
          : 'CLEAN AIR STUNT!';
  return { qualifies: true, cash, xp, label };
}

/**
 * Updates vehicle Nitro boost tank (drains while boosting with throttle, recharges smoothly otherwise).
 */
export function updateNitroGauge(
  currentNitro: number,
  boosting: boolean,
  hasThrottle: boolean,
  dt: number
): { nitro: number; isBoosting: boolean } {
  const clamped = Math.max(0, Math.min(100, currentNitro));
  if (boosting && hasThrottle && clamped > 2) {
    return {
      nitro: Math.max(0, clamped - 34 * dt),
      isBoosting: true,
    };
  }
  return {
    nitro: Math.min(100, clamped + 13 * dt),
    isBoosting: false,
  };
}

export type PlayerExpression = 'calm' | 'focused' | 'happy' | 'surprised' | 'hurt' | 'angry';
export type NpcReactionMode = 'working' | 'greeted' | 'startled' | 'fleeing';

export interface PlayerExpressionInput {
  hurtTimer: number;
  surpriseTimer: number;
  happyTimer: number;
  angryTimer: number;
  wantedLevel: number;
  airborne: boolean;
  sprinting: boolean;
  speed: number;
}

/**
 * Deterministic priority state machine selecting Arjun's live 3D facial expression.
 */
export function computePlayerExpression(input: PlayerExpressionInput): PlayerExpression {
  if (input.hurtTimer > 0) return 'hurt';
  if (input.airborne || input.surpriseTimer > 0) return 'surprised';
  if (input.wantedLevel >= 1 || input.angryTimer > 0) return 'angry';
  if (input.happyTimer > 0) return 'happy';
  if (input.sprinting || Math.abs(input.speed) > 14) return 'focused';
  return 'calm';
}

export interface NpcReactionInput {
  wantedLevel: number;
  distToPlayer: number;
  isPolice: boolean;
  startleTimer: number;
  greetTimer: number;
}

/**
 * Deterministic priority state machine for how each of Odisha's 52 living citizens reacts physically.
 */
export function computeNpcReaction(input: NpcReactionInput): NpcReactionMode {
  if (input.wantedLevel >= 2 && input.distToPlayer < 16 && !input.isPolice) return 'fleeing';
  if (input.startleTimer > 0) return 'startled';
  if (input.greetTimer > 0) return 'greeted';
  return 'working';
}

/**
 * Pays Odisha Police fine / bail settlement via Smartphone to clear active Wanted Stars.
 */
export function payPoliceBribe(
  state: PlayerProgressionState,
  wantedLevel: number,
  clockText = 'POLICE'
): { ok: boolean; cost: number; reason?: string; next: PlayerProgressionState } {
  if (wantedLevel <= 0) {
    return { ok: false, cost: 0, reason: 'No active wanted level to clear', next: state };
  }
  const cost = wantedLevel * 350;
  if (state.cash < cost) {
    return { ok: false, cost, reason: `Need ₹${cost.toLocaleString()} cash to settle fine`, next: state };
  }
  const next = appendTransaction(
    { ...state, cash: state.cash - cost },
    `Odisha Police Fine Settlement (★${wantedLevel})`,
    'service',
    -cost,
    'wallet',
    clockText
  );
  return { ok: true, cost, next };
}

export function buildSavePayload(
  prog: PlayerProgressionState,
  playerX: number,
  playerZ: number,
  timeOfDay: number,
  weather: WeatherMode
): SaveData {
  return {
    version: 2,
    savedAt: new Date().toISOString(),
    cash: prog.cash,
    bankBalance: prog.bankBalance,
    xp: prog.xp,
    playerX,
    playerZ,
    activeOutfit: prog.activeOutfit,
    activeHair: prog.activeHair,
    activeBeard: prog.activeBeard,
    ownedOutfits: prog.ownedOutfits,
    ownedVehicles: prog.ownedVehicles,
    ownedHouses: prog.ownedHouses,
    discoveredIds: prog.discoveredIds,
    completedMissionIds: prog.completedMissionIds,
    unlockedAchievements: prog.unlockedAchievements,
    inventory: prog.inventory,
    transactions: prog.transactions.slice(0, 30),
    festivalMode: prog.festivalMode,
    timeOfDay,
    weather,
    stuntsCompleted: prog.stuntsCompleted,
    ownedWeapons: prog.ownedWeapons,
    activeWeapon: prog.activeWeapon,
    weaponAmmo: prog.weaponAmmo,
    docLang: prog.docLang,
  };
}

export function serializeSaveData(
  prog: PlayerProgressionState,
  playerX: number,
  playerZ: number,
  timeOfDay: number,
  weather: WeatherMode
): string {
  return JSON.stringify(buildSavePayload(prog, playerX, playerZ, timeOfDay, weather));
}

export function parseSaveData(raw: string | null): SaveData | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<SaveData>;
    if (
      (data.version !== 1 && data.version !== 2) ||
      typeof data.cash !== 'number' ||
      !Array.isArray(data.ownedOutfits)
    ) {
      return null;
    }
    const baseHouses = Array.isArray(data.ownedHouses) && data.ownedHouses.length > 0 ? data.ownedHouses : ['house_bbsr'];
    const mergedHouses = baseHouses.includes('home_b18xsu') ? baseHouses : ['home_b18xsu', ...baseHouses];
    const ownedWeapons: WeaponId[] =
      Array.isArray(data.ownedWeapons) && data.ownedWeapons.length > 0
        ? (data.ownedWeapons.includes('unarmed') ? data.ownedWeapons : ['unarmed', ...data.ownedWeapons])
        : ['unarmed', 'pistol'];
    const defaultAmmo = createDefaultWeaponAmmo();
    const mergedAmmo: Record<WeaponId, WeaponAmmoState> = {
      ...defaultAmmo,
      ...(data.weaponAmmo && typeof data.weaponAmmo === 'object' ? data.weaponAmmo : {}),
    };
    return {
      version: 2,
      savedAt: typeof data.savedAt === 'string' ? data.savedAt : new Date().toISOString(),
      cash: Math.max(0, Math.round(data.cash)),
      bankBalance: typeof data.bankBalance === 'number' ? Math.max(0, Math.round(data.bankBalance)) : 6500,
      xp: Math.max(0, Math.round(data.xp ?? 0)),
      playerX: typeof data.playerX === 'number' && Number.isFinite(data.playerX) ? data.playerX : 0,
      playerZ: typeof data.playerZ === 'number' && Number.isFinite(data.playerZ) ? data.playerZ : 14,
      activeOutfit: data.activeOutfit ?? 'street',
      activeHair: data.activeHair ?? 'classic',
      activeBeard: data.activeBeard ?? 'none',
      ownedOutfits: data.ownedOutfits.length > 0 ? data.ownedOutfits : ['street'],
      ownedVehicles: Array.isArray(data.ownedVehicles) && data.ownedVehicles.length > 0 ? data.ownedVehicles : ['auto', 'bike'],
      ownedHouses: mergedHouses,
      discoveredIds: Array.isArray(data.discoveredIds) ? data.discoveredIds : ['bhubaneswar'],
      completedMissionIds: Array.isArray(data.completedMissionIds) ? data.completedMissionIds : [],
      unlockedAchievements: Array.isArray(data.unlockedAchievements) ? data.unlockedAchievements : [],
      inventory: Array.isArray(data.inventory) ? data.inventory : [{ itemId: 'dahibara_aloo', qty: 2 }],
      transactions: Array.isArray(data.transactions) ? data.transactions : [],
      festivalMode: data.festivalMode === 'rath_yatra' || data.festivalMode === 'diwali' ? data.festivalMode : 'none',
      timeOfDay: typeof data.timeOfDay === 'number' ? data.timeOfDay % 24 : 9.5,
      weather: data.weather === 'monsoon' || data.weather === 'mist' ? data.weather : 'clear',
      stuntsCompleted: typeof data.stuntsCompleted === 'number' ? Math.max(0, Math.floor(data.stuntsCompleted)) : 0,
      ownedWeapons,
      activeWeapon: data.activeWeapon && ownedWeapons.includes(data.activeWeapon) ? data.activeWeapon : 'unarmed',
      weaponAmmo: mergedAmmo,
      docLang: data.docLang === 'hi' || data.docLang === 'or' ? data.docLang : 'en',
    };
  } catch {
    return null;
  }
}
