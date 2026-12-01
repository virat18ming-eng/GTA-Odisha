import type {
  AchievementDef,
  LandmarkDef,
  OutfitDef,
  RoadSegment,
  VehicleSpec,
  VehicleType,
} from './types';

export const WORLD_HALF_SIZE = 230;
export const PLAYABLE_LIMIT = 205;
export const WATER_LEVEL = 0.0;

/**
 * Major cities, iconic temples, natural wonders, shops, and safe houses across Odisha.
 * Coordinates are in meters (X: West -> East, Z: North -> South).
 * Bay of Bengal is along the East/South-East coast; Chilika Lake in South-West;
 * Mahanadi River runs West (Hirakud Dam) to North (Cuttack) and East to sea.
 */
export const ODISHA_LANDMARKS: LandmarkDef[] = [
  // Cities & Landmarks (12 discoverable icons)
  {
    id: 'bhubaneswar',
    name: 'Bhubaneswar — Janpath',
    district: 'Bhubaneswar',
    subtitle: 'Temple City & Capital Boulevard',
    category: 'city',
    x: 0,
    z: 0,
    discoverRadius: 28,
    color: '#f59e0b',
  },
  {
    id: 'lingaraj',
    name: 'Lingaraj Temple',
    district: 'Old Town, Bhubaneswar',
    subtitle: '11th-Century Kalinga Sandstone Spire',
    category: 'temple',
    x: -28,
    z: -26,
    discoverRadius: 24,
    color: '#ea580c',
  },
  {
    id: 'bbsr_station',
    name: 'Bhubaneswar Railway Station',
    district: 'Master Canteen',
    subtitle: 'East Coast Express Junction',
    category: 'station',
    x: 34,
    z: -16,
    discoverRadius: 24,
    color: '#38bdf8',
  },
  {
    id: 'dhauli',
    name: 'Dhauli Shanti Stupa',
    district: 'Dhauli Hills',
    subtitle: 'White Peace Pagoda overlooking Daya River',
    category: 'temple',
    x: 16,
    z: 62,
    discoverRadius: 26,
    color: '#f8fafc',
  },
  {
    id: 'cuttack',
    name: 'Cuttack — Barabati Bazaar',
    district: 'Cuttack',
    subtitle: 'Silver City across Mahanadi Bridge',
    category: 'city',
    x: 6,
    z: -115,
    discoverRadius: 30,
    color: '#eab308',
  },
  {
    id: 'puri',
    name: 'Puri — Shree Jagannath Temple',
    district: 'Puri',
    subtitle: 'Grand Road (Bada Danda) & Golden Beach',
    category: 'temple',
    x: 108,
    z: 104,
    discoverRadius: 34,
    color: '#f97316',
  },
  {
    id: 'konark',
    name: 'Konark Sun Temple',
    district: 'Konark',
    subtitle: 'Monumental Stone Chariot of Surya',
    category: 'temple',
    x: 146,
    z: 14,
    discoverRadius: 30,
    color: '#d97706',
  },
  {
    id: 'chilika',
    name: 'Chilika Lake — Barkul Jetty',
    district: 'Chilika',
    subtitle: 'Asia’s Largest Brackish Water Lagoon',
    category: 'nature',
    x: -92,
    z: 108,
    discoverRadius: 36,
    color: '#06b6d4',
  },
  {
    id: 'dhenkanal',
    name: 'Dhenkanal Forest Hills',
    district: 'Dhenkanal',
    subtitle: 'Kapilash Foothills & Village Trail',
    category: 'city',
    x: -94,
    z: -62,
    discoverRadius: 30,
    color: '#22c55e',
  },
  {
    id: 'kapilash',
    name: 'Kapilash Hill — Chandrasekhar Mandir',
    district: 'Kapilash · Dhenkanal',
    subtitle: 'Barabanka 12-Circle Mountain Ghat & Summit Shiva Temple',
    category: 'temple',
    x: -112,
    z: -26,
    discoverRadius: 24,
    color: '#f59e0b',
  },
  {
    id: 'sambalpur',
    name: 'Sambalpur — Hirakud Dam',
    district: 'Sambalpur',
    subtitle: 'Iconic Mahanadi Dam & Reservoir',
    category: 'nature',
    x: -144,
    z: 12,
    discoverRadius: 34,
    color: '#3b82f6',
  },
  {
    id: 'rourkela',
    name: 'Rourkela — Steel City',
    district: 'Rourkela',
    subtitle: 'Industrial Sector & Twin Cooling Towers',
    category: 'city',
    x: -136,
    z: -134,
    discoverRadius: 34,
    color: '#94a3b8',
  },
  {
    id: 'puri_beach',
    name: 'Puri Golden Beach',
    district: 'Puri Coast',
    subtitle: 'Bay of Bengal Surf & Coastal Shacks',
    category: 'nature',
    x: 148,
    z: 126,
    discoverRadius: 28,
    color: '#38bdf8',
  },

  // Activity & Utility Hubs (11 Enterable Stores are defined in economyData.ts)
  {
    id: 'petrol_bunk',
    name: 'IndianOil Odisha Fuel Station',
    district: 'Bhubaneswar',
    subtitle: 'Refuel Cars, Bikes, Autos & Trucks (₹220)',
    category: 'activity',
    x: 12,
    z: 40,
    discoverRadius: 16,
    color: '#f97316',
  },
  {
    id: 'cricket_ground',
    name: 'Barabati Street Cricket Ground',
    district: 'Bhubaneswar',
    subtitle: 'Play 6-Ball Over Cricket Challenge · Earn ₹ Cash',
    category: 'activity',
    x: -52,
    z: 38,
    discoverRadius: 18,
    color: '#22c55e',
  },

  // Safe Houses & Properties
  {
    id: 'home_b18xsu',
    name: 'Home of B18XSU',
    district: 'Bhubaneswar',
    subtitle: 'Private Luxury Mansion · Gun Armory · Pool & Shooting Range',
    category: 'house',
    shopType: 'house',
    housePrice: 0,
    x: 38,
    z: 48,
    discoverRadius: 20,
    interactRadius: 9,
    color: '#f59e0b',
  },
  {
    id: 'house_bbsr',
    name: 'Bhubaneswar Safe House',
    district: 'Bhubaneswar',
    subtitle: 'Save Game · Rest · Clear Wanted Heat',
    category: 'house',
    shopType: 'house',
    housePrice: 0,
    x: -18,
    z: 34,
    discoverRadius: 14,
    interactRadius: 8,
    color: '#facc15',
  },
  {
    id: 'house_puri',
    name: 'Puri Beachfront Villa',
    district: 'Puri',
    subtitle: 'Coastal Safe House & Garage',
    category: 'house',
    shopType: 'house',
    housePrice: 12000,
    x: 128,
    z: 124,
    discoverRadius: 16,
    interactRadius: 8,
    color: '#facc15',
  },
  {
    id: 'house_cuttack',
    name: 'Cuttack Silver Mansion',
    district: 'Cuttack',
    subtitle: 'Riverfront Safe House & Garage',
    category: 'house',
    shopType: 'house',
    housePrice: 9000,
    x: 28,
    z: -102,
    discoverRadius: 16,
    interactRadius: 8,
    color: '#facc15',
  },
];

export const DISCOVERABLE_LANDMARKS = ODISHA_LANDMARKS.filter(
  (l) => l.category !== 'shop' && l.category !== 'house' && l.category !== 'activity'
);

/**
 * Seamless Odisha road network linking all 6 cities & major landmarks.
 */
export const ODISHA_ROADS: RoadSegment[] = [
  // Central Bhubaneswar Grid (Janpath & Sachivalaya Marg)
  { id: 'bbsr_ns', name: 'Janpath Avenue', from: { x: 0, z: -55 }, to: { x: 0, z: 58 }, width: 12, isHighway: true },
  { id: 'bbsr_ew', name: 'Master Canteen Road', from: { x: -50, z: 0 }, to: { x: 54, z: 0 }, width: 11, isHighway: true },
  { id: 'bbsr_south_ring', name: 'Kalpana Ring Road', from: { x: -34, z: 34 }, to: { x: 34, z: 34 }, width: 9 },
  { id: 'bbsr_lingaraj', name: 'Rath Road', from: { x: 0, z: -26 }, to: { x: -34, z: -26 }, width: 8 },

  // NH-16 North: Bhubaneswar -> Mahanadi Bridge -> Cuttack
  { id: 'nh16_cuttack', name: 'NH-16 Cuttack Highway', from: { x: 0, z: -55 }, to: { x: 6, z: -120 }, width: 12, isHighway: true },
  { id: 'cuttack_bazaar', name: 'Cuttack Ring Bazaar', from: { x: -30, z: -115 }, to: { x: 42, z: -115 }, width: 10 },

  // NH-316 South-East: Bhubaneswar -> Dhauli -> Puri -> Golden Beach
  { id: 'nh316_dhauli', name: 'Puri Bypass', from: { x: 0, z: 58 }, to: { x: 52, z: 80 }, width: 11, isHighway: true },
  { id: 'nh316_puri', name: 'Bada Danda Highway', from: { x: 52, z: 80 }, to: { x: 112, z: 106 }, width: 11, isHighway: true },
  { id: 'puri_beach_rd', name: 'Marine Drive Puri', from: { x: 112, z: 106 }, to: { x: 146, z: 124 }, width: 9 },

  // Marine Drive Coastal Highway: Puri <-> Konark <-> Bhubaneswar
  { id: 'marine_drive', name: 'Konark Marine Drive', from: { x: 112, z: 106 }, to: { x: 144, z: 16 }, width: 10, isHighway: true },
  { id: 'konark_bbsr', name: 'Pipli–Konark Highway', from: { x: 54, z: 0 }, to: { x: 144, z: 16 }, width: 10, isHighway: true },

  // South-West: Bhubaneswar -> Chilika Lake
  { id: 'nh16_chilika', name: 'NH-16 Chilika Expressway', from: { x: -34, z: 34 }, to: { x: -86, z: 98 }, width: 10, isHighway: true },

  // North-West: Bhubaneswar -> Dhenkanal -> Rourkela + Kapilash Foothill Connector
  { id: 'nh55_dhenkanal', name: 'NH-55 Dhenkanal Hill Road', from: { x: -50, z: 0 }, to: { x: -94, z: -62 }, width: 10, isHighway: true },
  { id: 'kapilash_approach', name: 'Kapilash Foothill Approach', from: { x: -70, z: -28 }, to: { x: -84, z: -26 }, width: 7.2 },
  { id: 'rourkela_hwy', name: 'Biju Expressway (Rourkela)', from: { x: -94, z: -62 }, to: { x: -136, z: -134 }, width: 10, isHighway: true },
  { id: 'cuttack_dhenkanal', name: 'Mahanadi Valley Link', from: { x: -30, z: -115 }, to: { x: -94, z: -62 }, width: 9 },

  // West: Bhubaneswar / Dhenkanal -> Sambalpur & Hirakud Dam (bypassing Kapilash Hill cleanly to the West)
  { id: 'sambalpur_hwy', name: 'Sambalpur–Hirakud Highway', from: { x: -50, z: 0 }, to: { x: -138, z: 12 }, width: 10, isHighway: true },
  { id: 'dhenkanal_kapilash_bypass', name: 'Dhenkanal–Angul Bypass', from: { x: -94, z: -62 }, to: { x: -146, z: -48 }, width: 9 },
  { id: 'dhenkanal_sambalpur', name: 'Angul–Sambalpur Link', from: { x: -146, z: -48 }, to: { x: -138, z: 12 }, width: 9 },
];

export const OUTFITS: OutfitDef[] = [
  {
    id: 'street',
    name: 'Bhubaneswar Street',
    description: 'Charcoal waxed field jacket, stone henley & indigo denim',
    price: 0,
    shirtColor: 0xd4cfc7,
    pantsColor: 0x1e293b,
    accentColor: 0x262b33,
    skinColor: 0xa27050,
  },
  {
    id: 'kurta',
    name: 'Sambalpuri Silk Kurta',
    description: 'Handloom crimson-gold Odia festive kurta & white pajama',
    price: 1800,
    shirtColor: 0x991b1b,
    pantsColor: 0xf5f0e6,
    accentColor: 0xd97706,
    skinColor: 0xa27050,
  },
  {
    id: 'beach',
    name: 'Puri Coastal Linen',
    description: 'Ocean-teal tropical shirt & sand chinos for Golden Beach',
    price: 1400,
    shirtColor: 0x0f766e,
    pantsColor: 0xd6c4a5,
    accentColor: 0xd97706,
    skinColor: 0xa27050,
  },
  {
    id: 'tactical',
    name: 'Kalinga Runner Jacket',
    description: 'Charcoal armored moto jacket with copper trim',
    price: 3200,
    shirtColor: 0x18181b,
    pantsColor: 0x27272a,
    accentColor: 0xf97316,
    skinColor: 0xa27050,
  },
];

export const VEHICLE_CATALOG: Record<VehicleType, VehicleSpec> = {
  auto: {
    type: 'auto',
    name: 'Odisha Auto-Rickshaw',
    localTag: 'OD-02-AU-4021',
    price: 2500,
    maxSpeed: 22,
    accel: 16,
    turnSpeed: 2.8,
    maxHp: 90,
    length: 2.9,
    width: 1.55,
    primaryColor: 0x15803d,
    secondaryColor: 0xfacc15,
  },
  bike: {
    type: 'bike',
    name: 'Kalinga Bullet 350',
    localTag: 'OD-02-BK-8807',
    price: 3800,
    maxSpeed: 34,
    accel: 24,
    turnSpeed: 3.1,
    maxHp: 75,
    length: 2.2,
    width: 0.85,
    primaryColor: 0xb91c1c,
    secondaryColor: 0xd4d4d8,
  },
  sedan: {
    type: 'sedan',
    name: 'Konark Classic Sedan',
    localTag: 'OD-05-CA-1947',
    price: 5200,
    maxSpeed: 30,
    accel: 19,
    turnSpeed: 2.35,
    maxHp: 120,
    length: 4.1,
    width: 1.85,
    primaryColor: 0xf8fafc,
    secondaryColor: 0x334155,
  },
  suv: {
    type: 'suv',
    name: 'Utkal Scorpio 4x4',
    localTag: 'OD-02-SV-7777',
    price: 8500,
    maxSpeed: 35,
    accel: 22,
    turnSpeed: 2.2,
    maxHp: 165,
    length: 4.5,
    width: 2.05,
    primaryColor: 0x1e293b,
    secondaryColor: 0xea580c,
  },
  bus: {
    type: 'bus',
    name: 'Mo Bus — CRUT Express',
    localTag: 'OD-02-MB-0108',
    price: 11000,
    maxSpeed: 24,
    accel: 11,
    turnSpeed: 1.55,
    maxHp: 240,
    length: 7.4,
    width: 2.35,
    primaryColor: 0x0284c7,
    secondaryColor: 0xf8fafc,
  },
  truck: {
    type: 'truck',
    name: 'NH-16 Horn OK Truck',
    localTag: 'OD-14-TK-9090',
    price: 9500,
    maxSpeed: 23,
    accel: 11.5,
    turnSpeed: 1.65,
    maxHp: 260,
    length: 6.4,
    width: 2.3,
    primaryColor: 0xd97706,
    secondaryColor: 0x991b1b,
  },
  police: {
    type: 'police',
    name: 'Odisha Police PCR',
    localTag: 'OD-02-POL-100',
    price: 15000,
    maxSpeed: 37,
    accel: 24,
    turnSpeed: 2.45,
    maxHp: 175,
    length: 4.5,
    width: 2.05,
    primaryColor: 0xf8fafc,
    secondaryColor: 0x1d4ed8,
  },
};

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_wheels',
    title: 'Wheels of Janpath',
    description: 'Steal or board your first Indian vehicle in Odisha.',
    rewardCash: 500,
  },
  {
    id: 'darshan_puri',
    title: 'Darshan at Puri',
    description: 'Discover Shree Jagannath Temple in Puri.',
    rewardCash: 1000,
  },
  {
    id: 'sun_chariot',
    title: 'Chariot of Surya',
    description: 'Visit the Konark Sun Temple on the Marine Drive.',
    rewardCash: 1000,
  },
  {
    id: 'chilika_swimmer',
    title: 'Chilika Lagoon Swimmer',
    description: 'Swim in the waters of Chilika Lake or Puri Golden Beach.',
    rewardCash: 750,
  },
  {
    id: 'heat_escapee',
    title: 'Ghost of NH-16',
    description: 'Evade an Odisha Police chase and lose your Wanted Level.',
    rewardCash: 1500,
  },
  {
    id: 'odisha_explorer',
    title: 'Pride of Utkal',
    description: 'Discover at least 6 iconic cities & landmarks across Odisha.',
    rewardCash: 2500,
  },
  {
    id: 'sambalpuri_style',
    title: 'Sambalpuri Swag',
    description: 'Purchase a custom Indian outfit from Heritage Outfitters.',
    rewardCash: 600,
  },
  {
    id: 'mission_hero',
    title: 'Kalinga Champion',
    description: 'Complete at least 2 story or side missions.',
    rewardCash: 2000,
  },
  {
    id: 'kapilash_darshan',
    title: 'Lord of Barabanka',
    description: 'Climb all 12 circular bends of Barabanka to Kapilash Chandrasekhar Mandir.',
    rewardCash: 1500,
  },
  {
    id: 'b18xsu_homeowner',
    title: 'Home of B18XSU',
    description: 'Step inside the private Bhubaneswar luxury mansion Home of B18XSU.',
    rewardCash: 1000,
  },
  {
    id: 'sharpshooter_odisha',
    title: 'Kalinga Sharpshooter',
    description: 'Score 3 bullseye hits at the Home of B18XSU private shooting range.',
    rewardCash: 1200,
  },
];

/**
 * Kapilash Hill & Barabanka ("12 Bends / 12 Circles") Mountain Ghat Geometry (Dhenkanal, Odisha).
 * Spirals 2.5 revolutions (12 sculpted circular bends) smoothly from NH-55 Foothill Gate up to
 * the summit plateau (y = 26.5m) where Shree Chandrasekhar Jew Shiva Mandir stands.
 */
export const KAPILASH_HILL = {
  x: -112,
  z: -26,
  baseRadius: 30,
  summitRadius: 9.8,
  summitHeight: 25.0,
  roadWidth: 4.3,
  totalBends: 12,
  foothillGateX: -84,
  foothillGateZ: -26,
} as const;

export interface BarabankaSample {
  x: number;
  y: number;
  z: number;
  t: number;
  heading: number;
  bendNumber: number; // 1..12
}

export interface BarabankaTurnDef {
  bendNumber: number;
  label: string;
  x: number;
  y: number;
  z: number;
  outerX: number;
  outerZ: number;
  heading: number;
}

function sampleBarabankaPoint(t: number): { x: number; y: number; z: number } {
  const clamped = Math.max(0, Math.min(1, t));
  const theta = clamped * Math.PI * 5.0; // 2.5 full circular revolutions = 900 deg
  const baseR = 28.0 - clamped * 17.5; // 28m at foothill gate -> 10.5m at summit plaza
  const bendBulge = Math.sin(clamped * KAPILASH_HILL.totalBends * Math.PI) * 0.95;
  const r = baseR + bendBulge;
  const x = KAPILASH_HILL.x + Math.cos(theta) * r;
  const z = KAPILASH_HILL.z + Math.sin(theta) * r;
  const y = 0.95 + clamped * (KAPILASH_HILL.summitHeight - 0.95);
  return { x, y, z };
}

export const BARABANKA_ROAD_SAMPLES: BarabankaSample[] = (() => {
  const count = 168; // 14 smooth segments per bend
  const pts: BarabankaSample[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const p = sampleBarabankaPoint(t);
    const pNext = sampleBarabankaPoint(Math.min(1, t + 0.004));
    const pPrev = sampleBarabankaPoint(Math.max(0, t - 0.004));
    const heading = Math.atan2(pNext.x - pPrev.x, pNext.z - pPrev.z);
    const bendNumber = Math.min(12, Math.max(1, Math.floor(t * KAPILASH_HILL.totalBends) + 1));
    pts.push({ x: p.x, y: p.y, z: p.z, t, heading, bendNumber });
  }
  return pts;
})();

export const BARABANKA_TURNS: BarabankaTurnDef[] = (() => {
  const turns: BarabankaTurnDef[] = [];
  for (let b = 0; b < KAPILASH_HILL.totalBends; b++) {
    const t = (b + 0.5) / KAPILASH_HILL.totalBends;
    const p = sampleBarabankaPoint(t);
    const pNext = sampleBarabankaPoint(Math.min(1, t + 0.005));
    const heading = Math.atan2(pNext.x - p.x, pNext.z - p.z);
    const dx = p.x - KAPILASH_HILL.x;
    const dz = p.z - KAPILASH_HILL.z;
    const rad = Math.max(1, Math.hypot(dx, dz));
    const outerDist = KAPILASH_HILL.roadWidth * 0.5 + 1.0;
    turns.push({
      bendNumber: b + 1,
      label: b === 11 ? 'TURN 12 · MANDIR SUMMIT' : `BARABANKA · TURN ${b + 1}/12`,
      x: p.x,
      y: p.y,
      z: p.z,
      outerX: p.x + (dx / rad) * outerDist,
      outerZ: p.z + (dz / rad) * outerDist,
      heading,
    });
  }
  return turns;
})();

export function getBarabankaRoadInfo(x: number, z: number): {
  onRoad: boolean;
  nearHill: boolean;
  dist: number;
  height: number;
  progress: number;
  bendNumber: number;
} {
  const dCenter = Math.hypot(x - KAPILASH_HILL.x, z - KAPILASH_HILL.z);
  if (dCenter > KAPILASH_HILL.baseRadius + 8) {
    return { onRoad: false, nearHill: false, dist: Infinity, height: 0, progress: 0, bendNumber: 0 };
  }

  let bestDistSq = Infinity;
  let bestHeight = 0;
  let bestT = 0;
  let bestBend = 1;

  for (let i = 0; i < BARABANKA_ROAD_SAMPLES.length - 1; i++) {
    const a = BARABANKA_ROAD_SAMPLES[i];
    const b = BARABANKA_ROAD_SAMPLES[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz;
    let frac = lenSq > 1e-6 ? ((x - a.x) * dx + (z - a.z) * dz) / lenSq : 0;
    if (frac < 0) frac = 0;
    else if (frac > 1) frac = 1;
    const cx = a.x + frac * dx;
    const cz = a.z + frac * dz;
    const ex = x - cx;
    const ez = z - cz;
    const dSq = ex * ex + ez * ez;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestHeight = a.y + frac * (b.y - a.y);
      bestT = a.t + frac * (b.t - a.t);
      bestBend = a.bendNumber;
    }
  }

  const distFromEdge = Math.sqrt(bestDistSq) - KAPILASH_HILL.roadWidth * 0.5;
  return {
    onRoad: distFromEdge <= 0.65,
    nearHill: true,
    dist: distFromEdge,
    height: bestHeight,
    progress: bestT,
    bendNumber: bestBend,
  };
}

/**
 * Shortest distance from point (px, pz) to a line segment AB.
 */
export function distanceToSegmentSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) {
    const ex = px - ax;
    const ez = pz - az;
    return ex * ex + ez * ez;
  }
  let t = ((px - ax) * dx + (pz - az) * dz) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = ax + t * dx;
  const cz = az + t * dz;
  const ex = px - cx;
  const ez = pz - cz;
  return ex * ex + ez * ez;
}

/**
 * Returns true if the world point lies on or immediately beside a paved road.
 */
export function getRoadProximity(x: number, z: number): { onRoad: boolean; dist: number; road: RoadSegment | null } {
  let minDist = Infinity;
  let closest: RoadSegment | null = null;
  for (let i = 0; i < ODISHA_ROADS.length; i++) {
    const r = ODISHA_ROADS[i];
    const d = Math.sqrt(distanceToSegmentSq(x, z, r.from.x, r.from.z, r.to.x, r.to.z));
    const margin = d - r.width * 0.5;
    if (margin < minDist) {
      minDist = margin;
      closest = r;
    }
  }
  const bara = getBarabankaRoadInfo(x, z);
  if (bara.nearHill && bara.dist < minDist) {
    minDist = bara.dist;
  }
  return { onRoad: minDist <= 0.65, dist: minDist, road: closest };
}

/**
 * Pure deterministic terrain elevation across the seamless Odisha map.
 * - Bay of Bengal ocean on the East/South-East (x > 160 or diagonal coastal curve)
 * - Chilika Lake basin around (-106, 128)
 * - Mahanadi River channel at z ≈ -82 (bridge at x ≈ 3 keeps NH-16 above water)
 * - Hirakud Reservoir behind the dam (x < -152, z around 12)
 * - Dhauli Hillock around (16, 62)
 * - Dhenkanal & Eastern Ghats hills in the North-West / West perimeter
 */
export function getTerrainHeight(x: number, z: number): number {
  // Base coastal plain slope
  let h = 0.4;

  // Gentle organic undulations away from central Bhubaneswar
  const wave =
    Math.sin(x * 0.025) * Math.cos(z * 0.025) * 0.65 +
    Math.sin((x + z) * 0.04) * 0.25;
  h += wave;

  // Dhauli Peace Pagoda hillock (x=16, z=62)
  const dDhauli = Math.hypot(x - 16, z - 62);
  if (dDhauli < 26) {
    const t = Math.cos((dDhauli / 26) * (Math.PI * 0.5));
    h += t * t * 6.5;
  }

  // Dhenkanal forest hills (around -94, -62, flanking the town)
  const dHill1 = Math.hypot(x - -118, z - -78);
  if (dHill1 < 38) {
    const t = Math.cos((dHill1 / 38) * (Math.PI * 0.5));
    h += t * t * 11.0;
  }
  const dHill2 = Math.hypot(x - -68, z - -88);
  if (dHill2 < 32) {
    const t = Math.cos((dHill2 / 32) * (Math.PI * 0.5));
    h += t * t * 8.0;
  }

  // Natural Western / Northern mountain rim (Eastern Ghats boundary)
  if (x < -170) {
    h += Math.min(22, (-170 - x) * 0.45);
  }
  if (z < -165) {
    h += Math.min(20, (-165 - z) * 0.42);
  }

  // Bay of Bengal coastline (East & South-East)
  const coastLineX = 166 - Math.max(0, z - 20) * 0.14;
  if (x > coastLineX - 18) {
    const t = (x - (coastLineX - 18)) / 24;
    h -= Math.min(4.2, Math.max(0, t) * 3.4);
  }
  if (z > 152) {
    const t = (z - 152) / 22;
    h -= Math.min(4.0, t * 3.2);
  }

  // Chilika Lake brackish lagoon (South-West basin around -106, 126)
  const dChilika = Math.hypot((x - -108) * 0.85, (z - 128) * 1.05);
  if (dChilika < 42) {
    const t = Math.max(0, 1 - dChilika / 42);
    h -= t * t * 3.6;
  }

  // Mahanadi River channel cutting West-to-East around z = -82 (with Cuttack to its North)
  const riverCenterZ = -82 + Math.sin(x * 0.025) * 6;
  const dRiver = Math.abs(z - riverCenterZ);
  if (dRiver < 13 && x > -145 && x < 170) {
    const t = Math.cos((dRiver / 13) * (Math.PI * 0.5));
    h -= t * t * 2.8;
  }

  // Hirakud Reservoir behind the Dam (x < -149, z in [-32, 54])
  if (x < -148 && z > -36 && z < 56) {
    const dx = Math.min(1, (-148 - x) / 14);
    const dz = 1 - Math.abs(z - 10) / 48;
    if (dz > 0) {
      h = Math.min(h, 0.3 - dx * dz * 3.0);
    }
  }

  // Flatten major cities, temple plazas & lowland roads smoothly for clean grounding
  const baraInfo = getBarabankaRoadInfo(x, z);
  const roadInfo = getRoadProximity(x, z);
  if (roadInfo.dist < 6 && (!baraInfo.nearHill || baraInfo.dist > 3.5)) {
    const blend = Math.max(0, Math.min(1, (6 - roadInfo.dist) / 6));
    // Keep NH-16 bridge over Mahanadi elevated at y = 2.6
    const onMahanadiBridge = Math.abs(x - 3) < 14 && Math.abs(z - -82) < 18;
    const targetH = onMahanadiBridge ? 2.6 : Math.max(0.55, Math.min(h, 4.5));
    h = h * (1 - blend * 0.85) + targetH * (blend * 0.85);
  }

  // Kapilash Hill Mountain (Dhenkanal) with Summit Chandrasekhar Temple Plateau & Carved 12-Bend Barabanka Ghat Road
  const dKap = Math.hypot(x - KAPILASH_HILL.x, z - KAPILASH_HILL.z);
  if (dKap < KAPILASH_HILL.baseRadius + 6) {
    let kapH = h;
    if (dKap <= KAPILASH_HILL.summitRadius) {
      kapH = KAPILASH_HILL.summitHeight;
    } else if (dKap < KAPILASH_HILL.baseRadius + 5) {
      const norm = (dKap - KAPILASH_HILL.summitRadius) / (KAPILASH_HILL.baseRadius + 5 - KAPILASH_HILL.summitRadius);
      // Natural steep-sided Eastern Ghats mountain cone with organic rock ridges
      const slopeCurve = Math.pow(Math.max(0, 1 - norm), 1.08);
      const ridge = Math.sin(Math.atan2(z - KAPILASH_HILL.z, x - KAPILASH_HILL.x) * 7) * 0.65 * Math.sin(norm * Math.PI);
      kapH = Math.max(h, 0.85 + slopeCurve * (KAPILASH_HILL.summitHeight - 0.85) + ridge);
    }

    // Smoothly carve the 12-bend circular Barabanka road deck into the mountainside
    if (baraInfo.nearHill && baraInfo.dist < 2.2) {
      const roadBlend = baraInfo.dist <= 0.35 ? 1.0 : Math.max(0, 1 - (baraInfo.dist - 0.35) / 1.85);
      const smooth = roadBlend * roadBlend * (3 - 2 * roadBlend);
      kapH = kapH * (1 - smooth) + baraInfo.height * smooth;
    }

    h = kapH;
  }

  // Smoothly grade the entire Kapilash Foothill Approach corridor (-70, -28) -> (-84, -26) so the foothill junction has zero grass ridges or steps
  if (x < -64 && x > -92 && z > -38 && z < -16) {
    const ax1 = -70;
    const az1 = -28;
    const ax2 = -84;
    const az2 = -26;
    const adx = ax2 - ax1;
    const adz = az2 - az1;
    const alenSq = adx * adx + adz * adz;
    const at = Math.max(0, Math.min(1, ((x - ax1) * adx + (z - az1) * adz) / alenSq));
    const approachDist = Math.hypot(x - (ax1 + at * adx), z - (az1 + at * adz));
    if (approachDist < 8.4) {
      const aBlend = approachDist <= 4.7 ? 1.0 : Math.max(0, 1 - (approachDist - 4.7) / 3.7);
      const aSmooth = aBlend * aBlend * (3 - 2 * aBlend);
      h = h * (1 - aSmooth) + 0.96 * aSmooth;
    }
  }

  // Keep central Bhubaneswar plaza level
  const dBbsr = Math.hypot(x, z);
  if (dBbsr < 42) {
    const blend = Math.max(0, 1 - dBbsr / 42);
    h = h * (1 - blend) + 0.6 * blend;
  }

  // Keep Home of B18XSU compound (38, 48), courtyard pool & shooting range perfectly level
  const dB18 = Math.hypot(x - 38, z - 48);
  if (dB18 < 22) {
    const blend = dB18 < 14 ? 1.0 : Math.max(0, 1 - (dB18 - 14) / 8);
    const smooth = blend * blend * (3 - 2 * blend);
    h = h * (1 - smooth) + 0.62 * smooth;
  }

  // Keep Puri Temple & Konark plazas gently level above sea level
  if (Math.hypot(x - 108, z - 104) < 22) {
    h = Math.max(h, 0.7);
  }
  if (Math.hypot(x - 146, z - 14) < 18) {
    h = Math.max(h, 0.7);
  }
  // Keep Cuttack town level above river
  if (Math.hypot(x - 6, z - -115) < 26) {
    h = Math.max(h, 0.8);
  }
  // Keep Sambalpur dam approach level
  if (Math.hypot(x - -138, z - 12) < 16) {
    h = Math.max(h, 0.9);
  }
  // Keep Rourkela industrial plaza level
  if (Math.hypot(x - -136, z - -134) < 24) {
    h = Math.max(h, 1.0);
  }

  return h;
}

export function isWaterAt(x: number, z: number): boolean {
  return getTerrainHeight(x, z) < WATER_LEVEL - 0.12;
}

/**
 * Returns the nearest named Odisha district for the HUD nameplate.
 */
export function getDistrictAt(x: number, z: number): { district: string; landmark: LandmarkDef } {
  let best = ODISHA_LANDMARKS[0];
  let bestDist = Infinity;
  for (let i = 0; i < DISCOVERABLE_LANDMARKS.length; i++) {
    const lm = DISCOVERABLE_LANDMARKS[i];
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < bestDist) {
      bestDist = d;
      best = lm;
    }
  }
  return { district: best.district, landmark: best };
}
