import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENTERABLE_BUILDINGS,
  HOME_B18XSU_COORDS,
  INVENTORY_CATALOG,
  PUBLIC_TRANSPORT_ROUTES,
} from './economyData';
import {
  BARABANKA_ROAD_SAMPLES,
  BARABANKA_TURNS,
  getBarabankaRoadInfo,
  getDistrictAt,
  getRoadProximity,
  getTerrainHeight,
  isWaterAt,
  KAPILASH_HILL,
} from './odishaData';
import { ODISHA_RADIO_STATIONS } from './audio';
import {
  bankDeposit,
  bankWithdraw,
  buyInventoryItem,
  buyWeaponAmmo,
  checkLandmarkDiscovery,
  computeChassisWeightTransfer,
  computeGpsInfo,
  computeNpcReaction,
  computePlayerExpression,
  computeSlopePhysics,
  computeStuntJumpReward,
  computeTerrainTilt,
  consumeInventoryItem,
  createInitialProgression,
  evaluateCricketSwing,
  fireWeaponShot,
  getRankFromXp,
  parseSaveData,
  payPoliceBribe,
  purchaseHouse,
  purchaseOutfit,
  purchaseVehicle,
  purchaseWeapon,
  refillAllOwnedWeaponsFree,
  reloadWeaponClip,
  serializeSaveData,
  unlockAchievement,
  updateNitroGauge,
  updateWantedTimer,
} from './gameLogic';
import { ODISHA_MISSIONS } from './missions';
import { getNpcSchedulePhase, ODISHA_NPC_PROFESSIONS } from './npcSystem';
import {
  DISTRICT_DOCUMENTARY,
  OPENING_STORY_BEATS,
  OPENING_STORY_BEATS_I18N,
  sanitizeDocumentarySpeech,
} from './voiceSystem';

test('Odisha terrain keeps Bhubaneswar dry, Dhauli elevated, and Chilika/Bay of Bengal under water', () => {
  assert.equal(isWaterAt(0, 12), false, 'Bhubaneswar spawn should be dry land');
  assert.ok(getTerrainHeight(16, 62) > 4.0, 'Dhauli Shanti Stupa hillock should be elevated');
  assert.equal(isWaterAt(-108, 128), true, 'Chilika Lake center should be swimmable water');
  assert.equal(isWaterAt(185, 90), true, 'Bay of Bengal east of Puri should be water');
  assert.equal(isWaterAt(3, -82), false, 'NH-16 Mahanadi Bridge road should remain above water');
});

test('Road proximity detects Janpath Avenue and nearest Odisha district', () => {
  const onJanpath = getRoadProximity(0, 12);
  assert.equal(onJanpath.onRoad, true);
  assert.equal(onJanpath.road?.id, 'bbsr_ns');

  const puriInfo = getDistrictAt(108, 104);
  assert.equal(puriInfo.district, 'Puri');
});

test('64 living multi-age NPC citizens and 12 enterable buildings (including Home of B18XSU) are defined', () => {
  assert.ok(ODISHA_NPC_PROFESSIONS.length >= 64, 'Must have 64+ living Odisha citizens across all ages');
  const uniqueProfessions = new Set(ODISHA_NPC_PROFESSIONS.map((n) => n.profession));
  assert.ok(uniqueProfessions.size >= 50, 'At least 50 distinct profession titles');

  const ageCounts = { child: 0, teen: 0, adult: 0, elder: 0 };
  for (const n of ODISHA_NPC_PROFESSIONS) {
    ageCounts[n.ageGroup] += 1;
  }
  assert.ok(ageCounts.child >= 5, `Expected at least 5 children, got ${ageCounts.child}`);
  assert.ok(ageCounts.teen >= 6, `Expected at least 6 teenagers, got ${ageCounts.teen}`);
  assert.ok(ageCounts.adult >= 35, `Expected at least 35 adults, got ${ageCounts.adult}`);
  assert.ok(ageCounts.elder >= 6, `Expected at least 6 elders, got ${ageCounts.elder}`);

  const bankManager = ODISHA_NPC_PROFESSIONS.find((n) => n.profession === 'Bank Manager')!;
  assert.equal(getNpcSchedulePhase(bankManager, 11), 'working');
  assert.equal(getNpcSchedulePhase(bankManager, 22), 'resting');

  assert.equal(ENTERABLE_BUILDINGS.length, 12, 'All 12 enterable building types including Home of B18XSU present');
  const interiorTypes = new Set(ENTERABLE_BUILDINGS.map((b) => b.interiorType));
  for (const required of ['clothing', 'bank', 'restaurant', 'grocery', 'market', 'hospital', 'garage', 'barber', 'hotel', 'electronics', 'mall', 'b18xsu_home']) {
    assert.ok(interiorTypes.has(required as never), `Missing interior type: ${required}`);
  }
  assert.ok(PUBLIC_TRANSPORT_ROUTES.length >= 6);
});

test('Expanded 15 story/action missions (including Kapilash Barabanka), 3 opening beats, and 3 FM stations exist', () => {
  assert.ok(ODISHA_MISSIONS.length >= 15, 'Should include expanded story & Kapilash hill climb missions');
  assert.ok(
    ODISHA_MISSIONS.some((m) => m.id === 'm15_kapilash_barabanka'),
    'Should include Kapilash Barabanka Hill Climb mission'
  );
  assert.ok(OPENING_STORY_BEATS.length >= 3, 'Should include cinematic opening story prologue beats');
  assert.ok(ODISHA_RADIO_STATIONS.length >= 4, 'Should include Off + 3 live Odisha FM radio stations');
});

test('Kapilash Hill summit, Barabanka 12 circular bends, and mountain ghat road elevation are smooth and ascending', () => {
  assert.equal(BARABANKA_TURNS.length, 12, 'Barabanka must have exactly 12 circular turns');
  assert.ok(BARABANKA_ROAD_SAMPLES.length >= 120, 'Barabanka spiral road should have high-res samples');

  // Summit plateau should be elevated cleanly to ~25.0m for Chandrasekhar Shiva Mandir
  const summitH = getTerrainHeight(KAPILASH_HILL.x, KAPILASH_HILL.z);
  assert.ok(summitH >= 24.5 && summitH <= 25.5, `Expected Kapilash summit ~25.0m, got ${summitH}`);

  // Every consecutive bend among the 12 turns must strictly ascend in height and detect as onRoad
  for (let i = 0; i < BARABANKA_TURNS.length; i++) {
    const turn = BARABANKA_TURNS[i];
    if (i > 0) {
      assert.ok(turn.y > BARABANKA_TURNS[i - 1].y, `Turn ${turn.bendNumber} must be higher than previous turn`);
    }
    const info = getBarabankaRoadInfo(turn.x, turn.z);
    assert.equal(info.onRoad, true, `Turn ${turn.bendNumber} center should be on Barabanka road`);
    const terrainAtTurn = getTerrainHeight(turn.x, turn.z);
    assert.ok(
      Math.abs(terrainAtTurn - turn.y) < 0.75,
      `Terrain at Turn ${turn.bendNumber} (${terrainAtTurn.toFixed(2)}) should track Barabanka deck (${turn.y.toFixed(2)})`
    );
  }
});

test('Mountain slope gravity physics, surface traction, and chassis weight transfer behave realistically', () => {
  const uphill = computeSlopePhysics(0.12, 'asphalt', false);
  const downhill = computeSlopePhysics(-0.12, 'asphalt', false);
  assert.ok(uphill.gravityAccel < -0.5, 'Uphill slope should pull vehicle back');
  assert.ok(downhill.gravityAccel > 0.5, 'Downhill slope should accelerate vehicle');

  const wet = computeSlopePhysics(0, 'wet_asphalt', false);
  const offroad = computeSlopePhysics(0, 'offroad', false);
  assert.ok(uphill.gripFactor > wet.gripFactor, 'Dry asphalt should have higher grip than wet monsoon road');
  assert.ok(offroad.rollingDrag > uphill.rollingDrag, 'Off-road dirt should have higher rolling drag than asphalt');

  const accelSquat = computeChassisWeightTransfer(12, 0, 10, false);
  const brakeDive = computeChassisWeightTransfer(-12, 0, 10, false);
  assert.ok(accelSquat.pitchOffset < 0, 'Hard acceleration should squat rear / lift nose');
  assert.ok(brakeDive.pitchOffset > 0, 'Hard braking should dive nose downward');

  const bikeLean = computeChassisWeightTransfer(0, 1, 14, true);
  const carRoll = computeChassisWeightTransfer(0, 1, 14, false);
  assert.ok(bikeLean.rollOffset < -0.2, 'Motorcycle should lean into turn');
  assert.ok(carRoll.rollOffset > 0.05, '4-wheel chassis should roll outward in turn');
});

test('Realistic vehicle physics helpers compute terrain tilt, nitro drain/regen, and stunt rewards', () => {
  const flat = computeTerrainTilt(1.0, 1.0, 1.0, 1.0, 2.4, 1.6);
  assert.equal(flat.pitch, 0);
  assert.equal(flat.roll, 0);

  // In Three.js +Z forward right-handed coords, negative rotation.x pitches the front nose UP
  const uphill = computeTerrainTilt(2.2, 1.0, 1.5, 1.5, 2.4, 1.6);
  assert.ok(uphill.pitch < -0.3, 'Nose-up slope should yield negative Three.js X pitch');

  const drained = updateNitroGauge(50, true, true, 1.0);
  assert.equal(drained.isBoosting, true);
  assert.ok(drained.nitro < 50);

  const regened = updateNitroGauge(50, false, true, 1.0);
  assert.equal(regened.isBoosting, false);
  assert.ok(regened.nitro > 50);

  const smallJump = computeStuntJumpReward(0.4, 0.8);
  assert.equal(smallJump.qualifies, false);
  const bigStunt = computeStuntJumpReward(1.6, 5.0);
  assert.equal(bigStunt.qualifies, true);
  assert.ok(bigStunt.cash >= 400);
});

test('Landmark discovery and GPS calculation work deterministically', () => {
  const gps = computeGpsInfo(0, 0, 30, 40);
  assert.equal(Math.round(gps.distanceM), 50);

  const disc = checkLandmarkDiscovery(108, 104, ['bhubaneswar']);
  assert.equal(disc.newlyDiscovered?.id, 'puri');
  assert.equal(disc.rewardCash, 500);

  const already = checkLandmarkDiscovery(108, 104, ['bhubaneswar', 'puri']);
  assert.equal(already.newlyDiscovered, null);
});

test('Wallet, Bank deposit/withdraw, Police Fine, Inventory buy/use, and Transaction Ledger update accurately', () => {
  const init = createInitialProgression();
  const dep = bankDeposit(init, 1000, '10:15');
  assert.equal(dep.ok, true);
  assert.equal(dep.next.cash, init.cash - 1000);
  assert.equal(dep.next.bankBalance, init.bankBalance + 1000);
  assert.equal(dep.next.transactions[0].amount, 1000);

  const wd = bankWithdraw(dep.next, 500, '10:20');
  assert.equal(wd.ok, true);
  assert.equal(wd.next.cash, init.cash - 500);
  assert.equal(wd.next.bankBalance, init.bankBalance + 500);

  const over = bankWithdraw(wd.next, 999999);
  assert.equal(over.ok, false);

  const fine = payPoliceBribe(wd.next, 2, '11:00');
  assert.equal(fine.ok, true);
  assert.equal(fine.cost, 700);
  assert.equal(fine.next.cash, wd.next.cash - 700);

  const bought = buyInventoryItem(fine.next, 'pakhala_thali', '12:00');
  assert.equal(bought.ok, true);
  assert.equal(bought.next.cash, fine.next.cash - INVENTORY_CATALOG.pakhala_thali.price);
  const used = consumeInventoryItem(bought.next, 'pakhala_thali');
  assert.equal(used.ok, true);
  assert.equal(used.item?.hpRestore, 65);
});

test('Economy purchases validate funds and mutate immutably', () => {
  const init = createInitialProgression();
  const buyKurta = purchaseOutfit(init, 'kurta');
  assert.equal(buyKurta.ok, true);
  assert.equal(buyKurta.next.activeOutfit, 'kurta');
  assert.equal(buyKurta.next.cash, init.cash - 1800);

  const buyExpensiveSuv = purchaseVehicle(buyKurta.next, 'suv');
  assert.equal(buyExpensiveSuv.ok, false);

  const rich = { ...init, cash: 25000 };
  const buyVilla = purchaseHouse(rich, 'house_puri');
  assert.equal(buyVilla.ok, true);
  assert.ok(buyVilla.next.ownedHouses.includes('house_puri'));
});

test('Cricket batting timing judge and wanted timer behave accurately', () => {
  assert.equal(evaluateCricketSwing(0.96).runs, 6);
  assert.equal(evaluateCricketSwing(1.04).runs, 4);
  assert.equal(evaluateCricketSwing(0.3).runs, 0);

  const sighted = updateWantedTimer(2, 5, true, 1);
  assert.equal(sighted.wantedLevel, 2);
  assert.ok(sighted.cooldown > 10);

  const evaded = updateWantedTimer(2, 0.5, false, 1.0);
  assert.equal(evaded.wantedLevel, 0);
  assert.equal(evaded.evaded, true);
});

test('Achievements, ranks, and save/load v2 round-trip preserve bank, inventory, stunts & transactions', () => {
  const init = createInitialProgression();
  const ach = unlockAchievement(init, 'darshan_puri');
  assert.equal(ach.unlocked?.id, 'darshan_puri');
  assert.equal(ach.next.cash, init.cash + 1000);
  assert.equal(getRankFromXp(4800), 'King of Kalinga');

  const withBank = { ...bankDeposit(ach.next, 1200, '14:30').next, stuntsCompleted: 3 };
  const raw = serializeSaveData(withBank, 108, 104, 17.5, 'monsoon');
  const parsed = parseSaveData(raw);
  assert.ok(parsed);
  assert.equal(parsed?.cash, withBank.cash);
  assert.equal(parsed?.bankBalance, withBank.bankBalance);
  assert.equal(parsed?.stuntsCompleted, 3);
  assert.ok((parsed?.transactions.length ?? 0) >= 2);
  assert.equal(parsed?.weather, 'monsoon');
  assert.equal(parsed?.playerX, 108);
  assert.equal(parseSaveData('not-json'), null);
});

test('Player facial expression and living NPC reaction state machines prioritize events accurately', () => {
  const base = {
    hurtTimer: 0,
    surpriseTimer: 0,
    happyTimer: 0,
    angryTimer: 0,
    wantedLevel: 0,
    airborne: false,
    sprinting: false,
    speed: 0,
  };
  assert.equal(computePlayerExpression(base), 'calm');
  assert.equal(computePlayerExpression({ ...base, sprinting: true }), 'focused');
  assert.equal(computePlayerExpression({ ...base, speed: 18 }), 'focused');
  assert.equal(computePlayerExpression({ ...base, happyTimer: 2.0, sprinting: true }), 'happy');
  assert.equal(computePlayerExpression({ ...base, wantedLevel: 1, happyTimer: 2.0 }), 'angry');
  assert.equal(computePlayerExpression({ ...base, airborne: true, wantedLevel: 2 }), 'surprised');
  assert.equal(computePlayerExpression({ ...base, hurtTimer: 0.5, airborne: true }), 'hurt');

  assert.equal(
    computeNpcReaction({ wantedLevel: 0, distToPlayer: 5, isPolice: false, startleTimer: 0, greetTimer: 0 }),
    'working'
  );
  assert.equal(
    computeNpcReaction({ wantedLevel: 0, distToPlayer: 5, isPolice: false, startleTimer: 0, greetTimer: 2 }),
    'greeted'
  );
  assert.equal(
    computeNpcReaction({ wantedLevel: 0, distToPlayer: 5, isPolice: false, startleTimer: 1.5, greetTimer: 2 }),
    'startled'
  );
  assert.equal(
    computeNpcReaction({ wantedLevel: 2, distToPlayer: 10, isPolice: false, startleTimer: 1.5, greetTimer: 2 }),
    'fleeing'
  );
  assert.equal(
    computeNpcReaction({ wantedLevel: 3, distToPlayer: 8, isPolice: true, startleTimer: 0, greetTimer: 0 }),
    'working',
    'Police officers should never flee from wanted chases'
  );
});

test('Kapilash Foothill approach road corridor stays flat and glitch-free all the way to the Welcome Arch', () => {
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const x = -70 + t * -14;
    const z = -28 + t * 2;
    const h = getTerrainHeight(x, z);
    assert.ok(
      h >= 0.8 && h <= 1.25,
      `Kapilash approach at (${x.toFixed(1)}, ${z.toFixed(1)}) should be cleanly carved flat (~0.96m), got ${h.toFixed(2)}m`
    );
  }
});

test('Weapon purchases, firing, reloading, ammo top-up, and free B18XSU armory refill work deterministically', () => {
  const init = createInitialProgression();
  assert.ok(init.ownedHouses.includes('home_b18xsu'), 'Player owns Home of B18XSU from start');
  assert.ok(init.ownedWeapons.includes('pistol'), 'Player starts with Kalinga 9mm Pistol');

  // Fire pistol shot
  const equipPistol = purchaseWeapon(init, 'pistol');
  assert.equal(equipPistol.ok, true);
  const startClip = equipPistol.next.weaponAmmo.pistol.clip;
  const fired = fireWeaponShot(equipPistol.next);
  assert.equal(fired.fired, true);
  assert.equal(fired.next.weaponAmmo.pistol.clip, startClip - 1);

  // Reload restores clip from reserve
  const reloaded = reloadWeaponClip(fired.next);
  assert.equal(reloaded.reloaded, true);
  assert.equal(reloaded.next.weaponAmmo.pistol.clip, startClip);
  assert.equal(reloaded.next.weaponAmmo.pistol.reserve, equipPistol.next.weaponAmmo.pistol.reserve - 1);

  // Buy SMG with funds
  const rich = { ...reloaded.next, cash: 10000 };
  const boughtSmg = purchaseWeapon(rich, 'smg');
  assert.equal(boughtSmg.ok, true);
  assert.equal(boughtSmg.next.activeWeapon, 'smg');
  assert.ok(boughtSmg.next.ownedWeapons.includes('smg'));

  // Buy ammo & refill free at Home of B18XSU
  const afterShot = fireWeaponShot(boughtSmg.next).next;
  const boughtAmmo = buyWeaponAmmo(afterShot, 'smg');
  assert.equal(boughtAmmo.ok, true);
  const refilled = refillAllOwnedWeaponsFree(afterShot);
  assert.equal(refilled.weaponAmmo.smg.clip, 28);
  assert.equal(refilled.weaponAmmo.smg.reserve, 140);
});

test('Documentary speech sanitizer strips speaker prefixes and EN/HI/OR scripts are pure documentary narration', () => {
  assert.equal(
    sanitizeDocumentarySpeech('RJ Lipi (104.8 FM): Welcome to Bhubaneswar.'),
    'Welcome to Bhubaneswar.'
  );
  assert.equal(
    sanitizeDocumentarySpeech('Street Voice: "Fresh chai on Janpath."'),
    'Fresh chai on Janpath.'
  );
  for (const lang of ['en', 'hi', 'or'] as const) {
    assert.ok(OPENING_STORY_BEATS_I18N[lang].length >= 3, `Missing intro beats for ${lang}`);
    for (const beat of OPENING_STORY_BEATS_I18N[lang]) {
      assert.equal(beat.line.includes(':'), false, `Beat in ${lang} should not have speaker colon: ${beat.line}`);
    }
    assert.ok(DISTRICT_DOCUMENTARY[lang].Bhubaneswar.length >= 2, `Missing Bhubaneswar documentary in ${lang}`);
  }
});

test('Home of B18XSU courtyard terrain is cleanly leveled at (38, 48)', () => {
  for (const [dx, dz] of [
    [0, 0],
    [-8, 0],
    [8, 0],
    [0, -8],
    [0, 8],
  ]) {
    const h = getTerrainHeight(HOME_B18XSU_COORDS.x + dx, HOME_B18XSU_COORDS.z + dz);
    assert.ok(
      Math.abs(h - 0.62) < 0.08,
      `Home of B18XSU courtyard at offset (${dx},${dz}) should be flat ~0.62m, got ${h.toFixed(2)}m`
    );
  }
});
