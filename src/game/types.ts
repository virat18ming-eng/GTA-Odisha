export type GamePhase = 'intro' | 'title' | 'playing' | 'paused' | 'gameover';

export type WeatherMode = 'clear' | 'monsoon' | 'mist';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type FestivalMode = 'none' | 'rath_yatra' | 'diwali';

export type RadioStationId = 'off' | 'sambalpuri_fm' | 'janpath_synth' | 'puri_chill';

export type CameraViewMode = 'chase' | 'hood' | 'cinematic';

export type DocumentaryLang = 'en' | 'hi' | 'or';

export type WeaponId = 'unarmed' | 'pistol' | 'smg' | 'shotgun' | 'rifle';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortLabel: string;
  price: number;
  ammoPrice: number;
  magSize: number;
  maxReserve: number;
  damage: number;
  fireRateSec: number;
  range: number;
  pellets: number;
  spread: number;
  description: string;
}

export interface WeaponAmmoState {
  clip: number;
  reserve: number;
}

export type NpcAgeGroup = 'child' | 'teen' | 'adult' | 'elder';

export interface DialogueSubtitle {
  id: number;
  speaker: string;
  role: 'commentary' | 'npc' | 'police' | 'radio' | 'story';
  text: string;
}

export type VehicleType =
  | 'auto'
  | 'sedan'
  | 'suv'
  | 'bike'
  | 'bus'
  | 'truck'
  | 'police';

export type OutfitId = 'street' | 'kurta' | 'beach' | 'tactical';
export type HairStyleId = 'classic' | 'pompadour' | 'buzz' | 'long';
export type BeardStyleId = 'none' | 'stubble' | 'full';

export type LandmarkCategory = 'city' | 'temple' | 'nature' | 'shop' | 'house' | 'station' | 'activity';

export type InteriorType =
  | 'clothing'
  | 'bank'
  | 'restaurant'
  | 'grocery'
  | 'market'
  | 'hospital'
  | 'garage'
  | 'barber'
  | 'hotel'
  | 'electronics'
  | 'mall'
  | 'b18xsu_home';

export interface Vec2 {
  x: number;
  z: number;
}

export interface LandmarkDef {
  id: string;
  name: string;
  district: string;
  subtitle: string;
  category: LandmarkCategory;
  x: number;
  z: number;
  discoverRadius: number;
  interactRadius?: number;
  shopType?: 'wardrobe' | 'garage' | 'chai' | 'house';
  interiorType?: InteriorType;
  housePrice?: number;
  color: string;
}

export interface RoadSegment {
  id: string;
  name: string;
  from: Vec2;
  to: Vec2;
  width: number;
  isHighway?: boolean;
}

export interface OutfitDef {
  id: OutfitId;
  name: string;
  description: string;
  price: number;
  shirtColor: number;
  pantsColor: number;
  accentColor: number;
  skinColor: number;
}

export interface VehicleSpec {
  type: VehicleType;
  name: string;
  localTag: string;
  price: number;
  maxSpeed: number;
  accel: number;
  turnSpeed: number;
  maxHp: number;
  length: number;
  width: number;
  primaryColor: number;
  secondaryColor: number;
}

export interface MissionStep {
  id: string;
  instruction: string;
  targetX: number;
  targetZ: number;
  radius: number;
  requiresVehicle?: boolean;
  wantedTrigger?: number;
  checkpointIndex?: number;
}

export interface MissionDef {
  id: string;
  title: string;
  category: 'main' | 'side' | 'race' | 'job';
  giver: string;
  district: string;
  rewardCash: number;
  rewardXp: number;
  cutsceneTitle: string;
  cutsceneLines: string[];
  cutsceneCamPos: [number, number, number];
  cutsceneLookAt: [number, number, number];
  timeLimitSec?: number;
  steps: MissionStep[];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCash: number;
}

export interface InventoryItemDef {
  id: string;
  name: string;
  category: 'food' | 'produce' | 'medical' | 'auto' | 'electronics';
  price: number;
  description: string;
  hpRestore?: number;
  staminaRestore?: number;
  fuelRestore?: number;
  vehicleRepair?: number;
}

export interface InventoryEntry {
  itemId: string;
  qty: number;
}

export interface TransactionRecord {
  id: string;
  timestamp: string;
  label: string;
  category: 'shop' | 'bank' | 'salary' | 'property' | 'vehicle' | 'fuel' | 'service' | 'mission';
  amount: number; // positive credit, negative debit
  account: 'wallet' | 'bank';
}

export interface NpcProfessionDef {
  id: string;
  profession: string;
  odiaName: string;
  ageGroup: NpcAgeGroup;
  district: string;
  workX: number;
  workZ: number;
  homeX: number;
  homeZ: number;
  shiftStart: number; // 0..24
  shiftEnd: number; // 0..24
  shirtColor: number;
  pantsColor: number;
  accentColor: number;
  behavior: 'vendor' | 'patrol' | 'worker' | 'driver' | 'clerk' | 'farmer' | 'artist' | 'coach';
  serviceLabel: string;
  serviceCost: number; // positive = player pays, negative = player earns tip/pay
  serviceRewardItem?: string;
  serviceHeal?: number;
  greeting: string;
  workActionText: string;
}

export interface ActiveInteriorState {
  buildingId: string;
  interiorType: InteriorType;
  name: string;
  staffName: string;
  staffProfession: string;
  returnX: number;
  returnZ: number;
}

export interface CricketState {
  active: boolean;
  ballsLeft: number;
  runs: number;
  ballProgress: number; // 0 (bowler) -> 1 (crease sweet spot) -> 1.3 (past)
  lastShotText: string;
  readyToSwing: boolean;
}

export interface SaveData {
  version: number;
  savedAt: string;
  cash: number;
  bankBalance: number;
  xp: number;
  playerX: number;
  playerZ: number;
  activeOutfit: OutfitId;
  activeHair: HairStyleId;
  activeBeard: BeardStyleId;
  ownedOutfits: OutfitId[];
  ownedVehicles: VehicleType[];
  ownedHouses: string[];
  discoveredIds: string[];
  completedMissionIds: string[];
  unlockedAchievements: string[];
  inventory: InventoryEntry[];
  transactions: TransactionRecord[];
  festivalMode: FestivalMode;
  timeOfDay: number;
  weather: WeatherMode;
  stuntsCompleted?: number;
  ownedWeapons?: WeaponId[];
  activeWeapon?: WeaponId;
  weaponAmmo?: Record<WeaponId, WeaponAmmoState>;
  docLang?: DocumentaryLang;
}

export interface CutsceneState {
  active: boolean;
  missionTitle: string;
  speaker: string;
  line: string;
  progress: number;
}

export interface HudNotification {
  id: number;
  title: string;
  subtitle: string;
  tone: 'gold' | 'crimson' | 'emerald';
}

export interface HudSnapshot {
  phase: GamePhase;
  introBeatIndex: number;
  introTotalBeats: number;
  introTitle: string;
  introSpeaker: string;
  introLine: string;
  cash: number;
  bankBalance: number;
  xp: number;
  rankName: string;
  hp: number;
  maxHp: number;
  stamina: number;
  wantedLevel: number;
  wantedCooldown: number;
  districtName: string;
  nearestLandmarkName: string;
  inVehicle: boolean;
  vehicleName: string;
  vehicleType: VehicleType | null;
  vehicleSpeedKmh: number;
  vehicleHp: number;
  vehicleMaxHp: number;
  vehicleFuel: number;
  vehicleNitro: number;
  vehicleAirborne: boolean;
  cameraMode: CameraViewMode;
  radioStation: RadioStationId;
  radioTrackLabel: string;
  voiceEnabled: boolean;
  docLang: DocumentaryLang;
  subtitle: DialogueSubtitle | null;
  activeWeapon: WeaponId;
  ownedWeapons: WeaponId[];
  weaponClip: number;
  weaponReserve: number;
  weaponMagSize: number;
  weaponAmmo: Record<WeaponId, WeaponAmmoState>;
  isReloading: boolean;
  phoneHeld: boolean;
  rangeScore: number;
  stuntsCompleted: number;
  isSwimming: boolean;
  timeOfDay: number;
  weather: WeatherMode;
  festivalMode: FestivalMode;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  activeInterior: ActiveInteriorState | null;
  cricket: CricketState | null;
  activeNpcCount: number;
  nearbyNpcInfo: {
    id: string;
    name: string;
    profession: string;
    activity: string;
    serviceLabel: string;
    serviceCost: number;
  } | null;
  gpsTarget: { x: number; z: number; label: string; distanceM: number } | null;
  interactPrompt: {
    key: string;
    label: string;
    kind: 'vehicle' | 'shop' | 'house' | 'mission' | 'interior' | 'exit_interior' | 'interior_counter' | 'npc' | 'fuel' | 'cricket';
    targetId: string;
  } | null;
  activeMission: {
    id: string;
    title: string;
    instruction: string;
    stepIndex: number;
    totalSteps: number;
    timeRemaining: number | null;
  } | null;
  cutscene: CutsceneState | null;
  notification: HudNotification | null;
  discoveredCount: number;
  totalLandmarks: number;
  completedMissionsCount: number;
  unlockedAchievementsCount: number;
  ownedOutfits: OutfitId[];
  activeOutfit: OutfitId;
  activeHair: HairStyleId;
  activeBeard: BeardStyleId;
  ownedVehicles: VehicleType[];
  ownedHouses: string[];
  discoveredIds: string[];
  completedMissionIds: string[];
  unlockedAchievements: string[];
  inventory: InventoryEntry[];
  transactions: TransactionRecord[];
  policePositions: Vec2[];
  vehiclePositions: { x: number; z: number; type: VehicleType }[];
  gameoverReason: 'wasted' | 'busted' | null;
  statsSummary: {
    cash: number;
    missionsDone: number;
    landmarksFound: number;
  };
}

export interface TouchInputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  brake: boolean;
  cameraYawDelta: number;
}
