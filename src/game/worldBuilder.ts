import * as THREE from 'three';
import { ENTERABLE_BUILDINGS, HOME_B18XSU_COORDS } from './economyData';
import {
  BARABANKA_ROAD_SAMPLES,
  BARABANKA_TURNS,
  getRoadProximity,
  getTerrainHeight,
  KAPILASH_HILL,
  ODISHA_LANDMARKS,
  ODISHA_ROADS,
  WATER_LEVEL,
  WORLD_HALF_SIZE,
} from './odishaData';
import {
  createB18xsuMansion,
  createCricketPitch,
  createDhauliStupa,
  createFestivalChariot,
  createFishingBoat,
  createHirakudDam,
  createInteractiveBuilding,
  createKalingaTemple,
  createKapilashMandir,
  createKonarkSunTemple,
  createPetrolBunk,
  createRailwayStation,
  createRourkelaSteelPlant,
  type RangeTargetRef,
} from './models';
import {
  createBarabankaSignTexture,
  createSignboardTexture,
  type ProceduralTextureSet,
} from './textures';

export interface StaticCollider {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

export interface StuntRampDef {
  id: string;
  name: string;
  x: number;
  z: number;
  heading: number;
  width: number;
  length: number;
  height: number;
}

export interface BuiltOdishaWorld {
  waterMesh: THREE.Mesh;
  waterRippleBump: THREE.CanvasTexture;
  skyDome: THREE.Mesh;
  sunDisk: THREE.Mesh;
  cloudsGroup: THREE.Group;
  roadMaterial: THREE.MeshStandardMaterial;
  trainGroup: THREE.Group;
  boats: { mesh: THREE.Group; baseX: number; baseZ: number; phase: number }[];
  streetLampGlows: THREE.MeshStandardMaterial;
  festivalChariot: THREE.Group;
  diwaliLightsGroup: THREE.Group;
  cricketBall: THREE.Mesh;
  cricketPos: { x: number; z: number };
  fuelPos: { x: number; z: number };
  stuntRamps: StuntRampDef[];
  colliders: StaticCollider[];
  shopRingMeshes: Map<string, THREE.Mesh>;
  rangeTargets: RangeTargetRef[];
}

/**
 * Deterministic seeded PRNG so Odisha's trees, city blocks, and props never shift randomly between sessions.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildOdishaWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet
): BuiltOdishaWorld {
  const rand = mulberry32(20260401);
  const colliders: StaticCollider[] = [];
  const shopRingMeshes = new Map<string, THREE.Mesh>();
  const rangeTargets: RangeTargetRef[] = [];

  // 1. Seamless High-Resolution Odisha Terrain Mesh with Biome & Mountain Strata Vertex Colors
  const size = WORLD_HALF_SIZE * 2;
  const segs = 192;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color(0x3b5930);
  const cLaterite = new THREE.Color(0x7c5138);
  const cSand = new THREE.Color(0xd2b886);
  const cForest = new THREE.Color(0x244220);
  const cRock = new THREE.Color(0x524c46);
  const cSeabed = new THREE.Color(0x12384a);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const h = getTerrainHeight(vx, vz);
    pos.setY(i, h);

    const dKap = Math.hypot(vx - KAPILASH_HILL.x, vz - KAPILASH_HILL.z);
    if (h < WATER_LEVEL - 0.15) {
      tmpColor.copy(cSeabed);
    } else if (h < 0.45 && (vx > 118 || vz > 102 || Math.hypot(vx + 106, vz - 126) < 52)) {
      tmpColor.copy(cSand);
    } else if (dKap < KAPILASH_HILL.baseRadius + 3) {
      // Kapilash Hill lush Eastern Ghats jungle blended with dramatic rocky cliff strata
      const rockMix = Math.max(0, Math.min(0.82, (h - 4) / 22));
      tmpColor.copy(cForest).lerp(cRock, rockMix * 0.62);
    } else if (h > 8.5) {
      tmpColor.copy(cRock).lerp(cForest, 0.35);
    } else if (vx < -65 && vz < -25) {
      tmpColor.copy(cForest);
    } else {
      const latFactor = Math.max(0, Math.min(1, 0.24 + Math.sin(vx * 0.05) * Math.cos(vz * 0.05) * 0.34));
      tmpColor.copy(cGrass).lerp(cLaterite, latFactor);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: textures.terrainMap,
    bumpMap: textures.terrainBump,
    bumpScale: 0.16,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // 2. Expansive Reflective Water Plane with Live Ripple Bump (Bay of Bengal + Chilika + Mahanadi + Hirakud)
  const waterGeo = new THREE.PlaneGeometry(size * 1.45, size * 1.45, 36, 36);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b5f7a,
    bumpMap: textures.waterRippleBump,
    bumpScale: 0.32,
    roughness: 0.07,
    metalness: 0.58,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.92,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = WATER_LEVEL;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // 2B. Photorealistic Rayleigh Gradient Atmospheric Sky Dome, Glowing Sun Corona & Volumetric Cumulus Clouds
  const skyGeo = new THREE.SphereGeometry(410, 32, 20);
  const skyPos = skyGeo.attributes.position;
  const skyColors = new Float32Array(skyPos.count * 3);
  const skyZenith = new THREE.Color(0x1b4e8f);
  const skyMid = new THREE.Color(0x69a7db);
  const skyHorizon = new THREE.Color(0xe9edf2);
  for (let i = 0; i < skyPos.count; i++) {
    const sy = skyPos.getY(i);
    const t = Math.max(0, Math.min(1, (sy + 35) / 360));
    if (t < 0.32) {
      tmpColor.copy(skyHorizon).lerp(skyMid, t / 0.32);
    } else {
      tmpColor.copy(skyMid).lerp(skyZenith, Math.pow((t - 0.32) / 0.68, 0.85));
    }
    skyColors[i * 3] = tmpColor.r;
    skyColors[i * 3 + 1] = tmpColor.g;
    skyColors[i * 3 + 2] = tmpColor.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyDome = new THREE.Mesh(
    skyGeo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      color: 0xffffff,
    })
  );
  scene.add(skyDome);

  const sunDisk = new THREE.Mesh(
    new THREE.SphereGeometry(12, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false })
  );
  sunDisk.position.set(160, 140, 80);
  // Soft additive atmospheric sun corona glow halo
  const sunHaloMat = new THREE.SpriteMaterial({
    map: textures.sunGlowMap,
    color: 0xffe4ad,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sunHalo = new THREE.Sprite(sunHaloMat);
  sunHalo.scale.set(115, 115, 1);
  sunDisk.add(sunHalo);
  scene.add(sunDisk);

  // Soft Volumetric Multi-Puff Cumulus Cloud Layer above Odisha
  const cloudsGroup = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({
    map: textures.cloudMap,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  });
  const cloudGeo = new THREE.PlaneGeometry(54, 26);
  cloudGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 24; i++) {
    const cluster = new THREE.Group();
    const cx = (rand() - 0.5) * 440;
    const cy = 66 + rand() * 34;
    const cz = (rand() - 0.5) * 440;
    const sc = 0.8 + rand() * 1.1;
    cluster.position.set(cx, cy, cz);
    cluster.rotation.y = rand() * Math.PI * 2;
    // 3 stacked volumetric layers per cloud for genuine sunlit depth
    for (let layer = 0; layer < 3; layer++) {
      const cMesh = new THREE.Mesh(cloudGeo, cloudMat);
      cMesh.position.set((layer - 1) * 5.5, layer * 2.4, (layer - 1) * 3.0);
      const ls = sc * (1 - layer * 0.16);
      cMesh.scale.set(ls, 1, ls * (0.72 + rand() * 0.3));
      cluster.add(cMesh);
    }
    cloudsGroup.add(cluster);
  }
  scene.add(cloudsGroup);

  // 3. High-Detail PBR Paved Road Network Ribbons (supports dynamic Monsoon wet-road reflection!)
  const roadMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.asphaltMap,
    bumpMap: textures.asphaltBump,
    bumpScale: 0.025,
    roughnessMap: textures.asphaltRoughness,
    roughness: 0.84,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  ODISHA_ROADS.forEach((road) => {
    const dx = road.to.x - road.from.x;
    const dz = road.to.z - road.from.z;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const segCount = Math.max(6, Math.ceil(len / 4));
    const rGeo = new THREE.PlaneGeometry(road.width, len, 4, segCount);
    rGeo.rotateX(-Math.PI / 2);

    const uvAttr = rGeo.attributes.uv;
    const repeats = len / 10;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setY(i, uvAttr.getY(i) * repeats);
    }

    const rPos = rGeo.attributes.position;
    const midX = (road.from.x + road.to.x) * 0.5;
    const midZ = (road.from.z + road.to.z) * 0.5;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    for (let i = 0; i < rPos.count; i++) {
      const lx = rPos.getX(i);
      const lz = rPos.getZ(i);
      const wx = midX + lx * cosA + lz * sinA;
      const wz = midZ - lx * sinA + lz * cosA;
      const wy = Math.max(WATER_LEVEL + 0.35, getTerrainHeight(wx, wz)) + 0.16;
      rPos.setXYZ(i, wx, wy, wz);
    }
    rGeo.computeVertexNormals();

    const rMesh = new THREE.Mesh(rGeo, roadMaterial);
    rMesh.receiveShadow = true;
    scene.add(rMesh);
  });

  // Mahanadi River Bridge Side Guardrails (NH-16 at x ≈ 3, z ≈ -82)
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
  [-5.9, 5.9].forEach((bx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 28), bridgeMat);
    rail.position.set(2.5 + bx, 3.1, -82);
    rail.castShadow = true;
    scene.add(rail);
  });

  // 3B. KAPILASH HILL & BARABANKA 12-CIRCLE SPIRAL GHAT ROAD + SAFETY GUARDRAILS + 12 TURN BOARDS + FOOTHILL ARCH
  {
    const sampleCount = BARABANKA_ROAD_SAMPLES.length;
    const halfW = KAPILASH_HILL.roadWidth * 0.5;
    const roadPositions = new Float32Array(sampleCount * 2 * 3);
    const roadUvs = new Float32Array(sampleCount * 2 * 2);
    const roadIndices: number[] = [];

    let cumDist = 0;
    for (let i = 0; i < sampleCount; i++) {
      const s = BARABANKA_ROAD_SAMPLES[i];
      if (i > 0) {
        const prev = BARABANKA_ROAD_SAMPLES[i - 1];
        cumDist += Math.hypot(s.x - prev.x, s.z - prev.z);
      }
      // Outward normal from Kapilash Hill center keeps the road deck level radially across the cliff!
      const rx = s.x - KAPILASH_HILL.x;
      const rz = s.z - KAPILASH_HILL.z;
      const rLen = Math.max(0.01, Math.hypot(rx, rz));
      const nx = rx / rLen;
      const nz = rz / rLen;

      const innerX = s.x - nx * halfW;
      const innerZ = s.z - nz * halfW;
      const outerX = s.x + nx * halfW;
      const outerZ = s.z + nz * halfW;
      const deckY = s.y + 0.16;

      const vIdx = i * 2;
      roadPositions[vIdx * 3] = innerX;
      roadPositions[vIdx * 3 + 1] = deckY;
      roadPositions[vIdx * 3 + 2] = innerZ;
      roadPositions[(vIdx + 1) * 3] = outerX;
      roadPositions[(vIdx + 1) * 3 + 1] = deckY;
      roadPositions[(vIdx + 1) * 3 + 2] = outerZ;

      const vRepeat = cumDist / 9.0;
      roadUvs[vIdx * 2] = 0;
      roadUvs[vIdx * 2 + 1] = vRepeat;
      roadUvs[(vIdx + 1) * 2] = 1;
      roadUvs[(vIdx + 1) * 2 + 1] = vRepeat;

      if (i < sampleCount - 1) {
        const a = vIdx;
        const b = vIdx + 1;
        const c = vIdx + 2;
        const d = vIdx + 3;
        roadIndices.push(a, c, b, b, c, d);
      }
    }

    const baraGeo = new THREE.BufferGeometry();
    baraGeo.setAttribute('position', new THREE.BufferAttribute(roadPositions, 3));
    baraGeo.setAttribute('uv', new THREE.BufferAttribute(roadUvs, 2));
    baraGeo.setIndex(roadIndices);
    baraGeo.computeVertexNormals();
    const baraRoadMesh = new THREE.Mesh(baraGeo, roadMaterial);
    baraRoadMesh.receiveShadow = true;
    scene.add(baraRoadMesh);

    // Instanced Yellow-and-Black Concrete Mountain Parapet Blocks along the outer cliff edge of all 12 bends!
    // Start at i = 6 so the Kapilash Foothill approach road entrance stays 100% unobstructed!
    const parapetStart = 6;
    const parapetGeo = new THREE.BoxGeometry(0.42, 0.72, 1.45);
    const parapetMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.08 });
    const parapetCount = Math.max(1, sampleCount - 1 - parapetStart);
    const parapetInst = new THREE.InstancedMesh(parapetGeo, parapetMat, parapetCount);
    const pDummy = new THREE.Object3D();
    const cYellow = new THREE.Color(0xfacc15);
    const cBlack = new THREE.Color(0x1f2937);
    const cWhite = new THREE.Color(0xf8fafc);

    for (let i = parapetStart; i < sampleCount - 1; i++) {
      const s = BARABANKA_ROAD_SAMPLES[i];
      const rx = s.x - KAPILASH_HILL.x;
      const rz = s.z - KAPILASH_HILL.z;
      const rLen = Math.max(0.01, Math.hypot(rx, rz));
      const ox = s.x + (rx / rLen) * (halfW + 0.25);
      const oz = s.z + (rz / rLen) * (halfW + 0.25);
      pDummy.position.set(ox, s.y + 0.44, oz);
      pDummy.rotation.set(0, s.heading, 0);
      pDummy.updateMatrix();
      const idx = i - parapetStart;
      parapetInst.setMatrixAt(idx, pDummy.matrix);
      parapetInst.setColorAt(idx, i % 3 === 0 ? cBlack : i % 2 === 0 ? cYellow : cWhite);
    }
    parapetInst.instanceMatrix.needsUpdate = true;
    if (parapetInst.instanceColor) parapetInst.instanceColor.needsUpdate = true;
    parapetInst.computeBoundingSphere();
    scene.add(parapetInst);

    // 12 Numbered Odisha PWD Hairpin Turn Signboards ("BARABANKA GHAT · TURN 1/12" .. "TURN 12/12")
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.75 });
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.07, 2.5, 8);
    const boardGeo = new THREE.BoxGeometry(1.75, 0.92, 0.08);
    BARABANKA_TURNS.forEach((turn) => {
      const signGroup = new THREE.Group();
      signGroup.position.set(turn.outerX, turn.y + 0.1, turn.outerZ);
      signGroup.rotation.y = turn.heading + Math.PI;
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 1.25;
      const tex = createBarabankaSignTexture(turn.bendNumber);
      const faceMat = new THREE.MeshBasicMaterial({ map: tex });
      const backMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
      const board = new THREE.Mesh(boardGeo, [backMat, backMat, backMat, backMat, faceMat, faceMat]);
      board.position.y = 2.15;
      signGroup.add(pole, board);
      scene.add(signGroup);
    });

    // Grand Kapilash Hill Foothill Welcome Archway seated squarely across the flat carved approach road (zero hillside clipping!)
    const archGroup = new THREE.Group();
    const archX = -79.2;
    const archZ = -26.7;
    const archY = getTerrainHeight(archX, archZ);
    archGroup.position.set(archX, archY, archZ);
    // Align arch perpendicular to kapilash_approach (-70,-28) -> (-84,-26) so drivers pass cleanly between both pillars!
    archGroup.rotation.y = Math.atan2(-14, 2);
    const archPillarMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      map: textures.sandstoneMap,
      roughness: 0.72,
    });
    [-3.85, 3.85].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.4, 0.95), archPillarMat);
      col.position.set(px, 2.7, 0);
      archGroup.add(col);
    });
    const header = new THREE.Mesh(new THREE.BoxGeometry(8.9, 1.38, 1.1), archPillarMat);
    header.position.set(0, 5.65, 0);
    const gateSignTex = createSignboardTexture('KAPILASH HILL · BARABANKA', '12-CIRCLE MOUNTAIN GHAT -> CHANDRASEKHAR MANDIR', '#7c2d12', '#fde047');
    const gateSignMat = new THREE.MeshBasicMaterial({ map: gateSignTex });
    const gFront = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.18), gateSignMat);
    gFront.position.set(0, 5.65, 0.58);
    const gBack = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.18), gateSignMat);
    gBack.rotation.y = Math.PI;
    gBack.position.set(0, 5.65, -0.58);
    archGroup.add(header, gFront, gBack);
    scene.add(archGroup);

    // Instanced Eastern Ghats Stratified Granite Mountain Boulders hugging Kapilash Hill cliff faces
    const boulderGeo = new THREE.DodecahedronGeometry(1.45, 1);
    const boulderMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.cliffRockMap,
      bumpMap: textures.cliffRockBump,
      bumpScale: 0.28,
      roughness: 0.92,
      metalness: 0.04,
    });
    const boulderInst = new THREE.InstancedMesh(boulderGeo, boulderMat, 64);
    let bCount = 0;
    for (let tries = 0; tries < 220 && bCount < 64; tries++) {
      const ang = rand() * Math.PI * 2;
      const dist = KAPILASH_HILL.summitRadius + 1.5 + rand() * (KAPILASH_HILL.baseRadius - KAPILASH_HILL.summitRadius);
      const bx = KAPILASH_HILL.x + Math.cos(ang) * dist;
      const bz = KAPILASH_HILL.z + Math.sin(ang) * dist;
      if (getRoadProximity(bx, bz).dist < 1.3) continue;
      const by = getTerrainHeight(bx, bz);
      const sx = 0.75 + rand() * 1.15;
      const sy = 0.55 + rand() * 0.95;
      const sz = 0.75 + rand() * 1.15;
      pDummy.position.set(bx, by + sy * 0.35, bz);
      pDummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      pDummy.scale.set(sx, sy, sz);
      pDummy.updateMatrix();
      boulderInst.setMatrixAt(bCount++, pDummy.matrix);
    }
    boulderInst.count = bCount;
    boulderInst.instanceMatrix.needsUpdate = true;
    boulderInst.computeBoundingSphere();
    scene.add(boulderInst);
  }

  // 4. Major Iconic Odisha Landmarks
  const lingaraj = createKalingaTemple(0.95, false, textures);
  lingaraj.position.set(-28, getTerrainHeight(-28, -26), -26);
  lingaraj.rotation.y = Math.PI * 0.25;
  scene.add(lingaraj);
  colliders.push({ x: -28, z: -26, halfW: 8.5, halfD: 9.5 });

  const jagannath = createKalingaTemple(1.18, true, textures);
  jagannath.position.set(108, getTerrainHeight(108, 104), 104);
  jagannath.rotation.y = -Math.PI * 0.72;
  scene.add(jagannath);
  colliders.push({ x: 108, z: 104, halfW: 10.5, halfD: 11.5 });

  const konark = createKonarkSunTemple(textures);
  konark.position.set(146, getTerrainHeight(146, 14), 14);
  konark.rotation.y = -Math.PI * 0.5;
  scene.add(konark);
  colliders.push({ x: 146, z: 14, halfW: 9, halfD: 10 });

  const dhauli = createDhauliStupa();
  dhauli.position.set(16, getTerrainHeight(16, 62), 62);
  scene.add(dhauli);
  colliders.push({ x: 16, z: 62, halfW: 8, halfD: 8 });

  // Shree Chandrasekhar Jew (Kapilash Shiva) Mandir perched at Summit of Kapilash Hill!
  const kapilashMandir = createKapilashMandir(textures);
  kapilashMandir.position.set(KAPILASH_HILL.x, KAPILASH_HILL.summitHeight, KAPILASH_HILL.z);
  kapilashMandir.scale.setScalar(0.88);
  kapilashMandir.rotation.y = Math.PI; // Entrance Torana faces West toward Turn 12 arrival!
  scene.add(kapilashMandir);
  colliders.push({ x: KAPILASH_HILL.x + 2.0, z: KAPILASH_HILL.z, halfW: 3.1, halfD: 3.3 });

  const dam = createHirakudDam();
  dam.position.set(-149, 0.2, 12);
  scene.add(dam);
  colliders.push({ x: -149, z: 12, halfW: 4, halfD: 36 });

  const steelPlant = createRourkelaSteelPlant();
  steelPlant.position.set(-136, getTerrainHeight(-136, -148), -148);
  scene.add(steelPlant);
  colliders.push({ x: -136, z: -148, halfW: 16, halfD: 14 });

  const { station, train } = createRailwayStation(textures);
  station.position.set(36, getTerrainHeight(36, -16), -16);
  scene.add(station);
  colliders.push({ x: 36, z: -16, halfW: 8.5, halfD: 11.5 });

  const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.78 });
  [-0.9, 0.9].forEach((rx) => {
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 150), railMat);
    track.position.set(49 + rx, 0.72, -16);
    scene.add(track);
  });
  train.position.set(49, 0.72, -16);
  scene.add(train);

  // Cuttack Barabati Stone Gateway (6, -128)
  const gateMat = new THREE.MeshStandardMaterial({
    color: 0xd6b58c,
    map: textures.sandstoneMap,
    bumpMap: textures.sandstoneBump,
    bumpScale: 0.18,
    roughness: 0.84,
  });
  const barabati = new THREE.Group();
  barabati.position.set(6, getTerrainHeight(6, -128), -128);
  const gL = new THREE.Mesh(new THREE.BoxGeometry(3.2, 8.5, 3.2), gateMat);
  gL.position.set(-4.5, 4.25, 0);
  const gR = new THREE.Mesh(new THREE.BoxGeometry(3.2, 8.5, 3.2), gateMat);
  gR.position.set(4.5, 4.25, 0);
  const gTop = new THREE.Mesh(new THREE.BoxGeometry(13.5, 2.6, 3.8), gateMat);
  gTop.position.set(0, 9.2, 0);
  barabati.add(gL, gR, gTop);
  scene.add(barabati);

  // 5A. All 11 Enterable Interactive Buildings (Clothing, Bank, Restaurant, Grocery, Market, Hospital, Garage, Barber, Hotel, Electronics, Mall)
  const ringGeo = new THREE.RingGeometry(2.0, 2.55, 24);
  ringGeo.rotateX(-Math.PI / 2);

  ENTERABLE_BUILDINGS.forEach((b) => {
    const by = getTerrainHeight(b.x, b.z);
    if (b.interiorType === 'b18xsu_home') {
      const { group: mansion, rangeTargets: mansionTargets } = createB18xsuMansion(textures, b.x, by, b.z);
      mansion.position.set(b.x, by, b.z);
      scene.add(mansion);
      rangeTargets.push(...mansionTargets);
      // Villa body collider (leaves West courtyard, driveway & shooting range fully walkable!)
      colliders.push({ x: b.x + 2.2, z: b.z, halfW: 5.5, halfD: 6.9 });
    } else {
      const bldg = createInteractiveBuilding(
        b.signTitle,
        b.signSubtitle,
        b.wallColor,
        b.accentColor,
        b.signBg,
        textures
      );
      bldg.position.set(b.x, by, b.z);
      bldg.rotation.y = b.doorOffsetX > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      if (b.interiorType === 'mall') {
        bldg.scale.set(1.35, 1.35, 1.35);
      }
      scene.add(bldg);
      const halfScale = b.interiorType === 'mall' ? 6.6 : 5.0;
      colliders.push({ x: b.x, z: b.z, halfW: halfScale, halfD: halfScale * 0.9 });
    }

    const rx = b.x + b.doorOffsetX;
    const rz = b.z + b.doorOffsetZ;
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(b.accentColor),
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(rx, Math.max(WATER_LEVEL + 0.2, getTerrainHeight(rx, rz)) + 0.14, rz);
    scene.add(ring);
    shopRingMeshes.set(b.id, ring);
  });

  // 5B. Safe Houses (Ownable Properties across Bhubaneswar, Puri, Cuttack — Home of B18XSU is built above!)
  ODISHA_LANDMARKS.filter((l) => l.category === 'house' && l.id !== 'home_b18xsu').forEach((loc) => {
    const building = createInteractiveBuilding(
      loc.name.toUpperCase(),
      'SAFE HOUSE · REST & SAVE [E]',
      0xfffbeb,
      loc.color,
      '#1e293b',
      textures
    );
    const by = getTerrainHeight(loc.x, loc.z);
    building.position.set(loc.x, by, loc.z);
    building.rotation.y = loc.x < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    scene.add(building);
    colliders.push({ x: loc.x, z: loc.z, halfW: 5.0, halfD: 4.5 });

    const frontOffset = loc.x < 0 ? 6.2 : -6.2;
    const rx = loc.x + frontOffset;
    const rz = loc.z;
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(loc.color),
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(rx, Math.max(WATER_LEVEL + 0.2, getTerrainHeight(rx, rz)) + 0.14, rz);
    scene.add(ring);
    shopRingMeshes.set(loc.id, ring);
  });

  // 5C. IndianOil Odisha Petrol Bunk (Fuel Station) at (12, 44.5) with drive-up refuel pad at (12, 40)
  const fuelPos = { x: 12, z: 40 };
  const petrolBunk = createPetrolBunk();
  petrolBunk.position.set(12, getTerrainHeight(12, 44.5), 44.5);
  petrolBunk.rotation.y = Math.PI; // Sign facing North toward Kalpana Ring Road
  scene.add(petrolBunk);
  colliders.push({ x: 12, z: 44.5, halfW: 3.4, halfD: 1.5 });
  const fuelRing = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  fuelRing.position.set(fuelPos.x, getTerrainHeight(fuelPos.x, fuelPos.z) + 0.14, fuelPos.z);
  scene.add(fuelRing);
  shopRingMeshes.set('petrol_bunk', fuelRing);

  // 5D. Barabati Street Cricket Ground at (-52, 38)
  const cricketPos = { x: -52, z: 38 };
  const { group: cricketGroup, ball: cricketBall } = createCricketPitch();
  cricketGroup.position.set(cricketPos.x, getTerrainHeight(cricketPos.x, cricketPos.z), cricketPos.z);
  scene.add(cricketGroup);
  const cricketRing = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  cricketRing.position.set(cricketPos.x, getTerrainHeight(cricketPos.x, cricketPos.z + 6.8) + 0.16, cricketPos.z + 6.8);
  scene.add(cricketRing);
  shopRingMeshes.set('cricket_ground', cricketRing);

  // 5E. Odisha Festival Props (Rath Yatra Chariot + Diwali Glowing Lantern Festoons — toggled via Smartphone!)
  const festivalChariot = createFestivalChariot();
  festivalChariot.position.set(0, getTerrainHeight(0, 2) + 0.12, 2);
  festivalChariot.visible = false;
  scene.add(festivalChariot);

  const diwaliLightsGroup = new THREE.Group();
  const diyaMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf97316,
    emissiveIntensity: 3.0,
    roughness: 0.15,
  });
  const lanternGeo = new THREE.OctahedronGeometry(0.38, 0);
  for (let z = -42; z <= 42; z += 7) {
    [-7.8, 0, 7.8].forEach((lx, idx) => {
      const l = new THREE.Mesh(lanternGeo, diyaMat);
      const ly = getTerrainHeight(lx, z);
      l.position.set(lx, ly + (idx === 1 ? 6.6 : 5.6), z);
      diwaliLightsGroup.add(l);
    });
  }
  const diwaliGlow = new THREE.PointLight(0xff9933, 22, 65, 1.4);
  diwaliGlow.position.set(0, 9, 10);
  diwaliLightsGroup.add(diwaliGlow);
  diwaliLightsGroup.visible = false;
  scene.add(diwaliLightsGroup);

  // 6. Instanced Indian City Buildings, Market Shops & Village Houses across all 6 Cities
  const cityHubs = [
    { x: 0, z: 0, count: 32, radius: 56, minH: 5.5, maxH: 14.0 }, // Bhubaneswar
    { x: 6, z: -115, count: 22, radius: 36, minH: 4.5, maxH: 10.5 }, // Cuttack
    { x: 112, z: 106, count: 20, radius: 34, minH: 4.0, maxH: 9.0 }, // Puri
    { x: -94, z: -62, count: 14, radius: 26, minH: 3.2, maxH: 5.8 }, // Dhenkanal villages
    { x: -126, z: 12, count: 14, radius: 26, minH: 4.0, maxH: 8.5 }, // Sambalpur
    { x: -136, z: -126, count: 18, radius: 32, minH: 5.0, maxH: 11.5 }, // Rourkela
  ];

  const bldgTransforms: { x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number; color: number }[] = [];
  // Grounded photorealistic Odisha architectural stucco/sandstone/concrete palette (zero cartoon pastels!)
  const palette = [0xd8cfc2, 0xcabca8, 0xd4c6b2, 0xc0c5cc, 0xc9b4a0, 0xbab4aa, 0xcfc4b4];

  cityHubs.forEach((hub) => {
    let placed = 0;
    let tries = 0;
    while (placed < hub.count && tries < hub.count * 9) {
      tries++;
      const ang = rand() * Math.PI * 2;
      const dist = 10 + rand() * hub.radius;
      const bx = hub.x + Math.cos(ang) * dist;
      const bz = hub.z + Math.sin(ang) * dist;
      const bh = getTerrainHeight(bx, bz);
      if (bh < 0.35) continue;
      if (getRoadProximity(bx, bz).dist < 5.8) continue;
      // Keep Cricket outfield, Petrol Bunk, and Home of B18XSU compound completely clear
      if (Math.hypot(bx - cricketPos.x, bz - cricketPos.z) < 20) continue;
      if (Math.hypot(bx - fuelPos.x, bz - fuelPos.z) < 12) continue;
      if (Math.hypot(bx - HOME_B18XSU_COORDS.x, bz - HOME_B18XSU_COORDS.z) < 23) continue;

      let tooClose = false;
      for (const c of colliders) {
        if (Math.abs(bx - c.x) < c.halfW + 6.8 && Math.abs(bz - c.z) < c.halfD + 6.8) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const sx = 5.5 + rand() * 5.0;
      const sz = 5.5 + rand() * 5.0;
      const sy = hub.minH + rand() * (hub.maxH - hub.minH);
      bldgTransforms.push({
        x: bx,
        y: bh,
        z: bz,
        sx,
        sy,
        sz,
        rot: Math.floor(rand() * 4) * (Math.PI / 2),
        color: palette[Math.floor(rand() * palette.length)],
      });
      colliders.push({ x: bx, z: bz, halfW: sx * 0.52, halfD: sz * 0.52 });
      placed++;
    }
  });

  const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
  bldgGeo.translate(0, 0.5, 0);
  const bldgMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stuccoMap,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.1,
    roughness: 0.84,
    metalness: 0.04,
  });
  const bldgInst = new THREE.InstancedMesh(bldgGeo, bldgMat, bldgTransforms.length);
  bldgInst.castShadow = true;
  bldgInst.receiveShadow = true;

  const roofGeo = new THREE.BoxGeometry(1.06, 0.55, 1.06);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x4b423c, roughness: 0.86 });
  const roofInst = new THREE.InstancedMesh(roofGeo, roofMat, bldgTransforms.length);

  // Authentic Indian rooftop stairwell penthouse + weathered water tanks on city apartment buildings
  const penthouseGeo = new THREE.BoxGeometry(0.32, 1.65, 0.32);
  const penthouseMat = new THREE.MeshStandardMaterial({ color: 0xbcb5aa, roughness: 0.88 });
  const penthouseInst = new THREE.InstancedMesh(penthouseGeo, penthouseMat, bldgTransforms.length);

  const tankGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.95, 10);
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x1e5c82, roughness: 0.52, metalness: 0.1 });
  const tankInst = new THREE.InstancedMesh(tankGeo, tankMat, bldgTransforms.length);

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  bldgTransforms.forEach((b, i) => {
    dummy.position.set(b.x, b.y - 0.2, b.z);
    dummy.rotation.set(0, b.rot, 0);
    dummy.scale.set(b.sx, b.sy, b.sz);
    dummy.updateMatrix();
    bldgInst.setMatrixAt(i, dummy.matrix);
    bldgInst.setColorAt(i, cTmp.setHex(b.color));

    dummy.position.set(b.x, b.y + b.sy - 0.05, b.z);
    dummy.scale.set(b.sx, 1, b.sz);
    dummy.updateMatrix();
    roofInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.x - b.sx * 0.22, b.y + b.sy + 0.85, b.z - b.sz * 0.18);
    dummy.scale.set(b.sx, 1, b.sz);
    dummy.updateMatrix();
    penthouseInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.x + b.sx * 0.24, b.y + b.sy + 0.65, b.z + b.sz * 0.22);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    tankInst.setMatrixAt(i, dummy.matrix);
  });
  bldgInst.instanceMatrix.needsUpdate = true;
  if (bldgInst.instanceColor) bldgInst.instanceColor.needsUpdate = true;
  bldgInst.computeBoundingSphere();
  roofInst.instanceMatrix.needsUpdate = true;
  roofInst.computeBoundingSphere();
  penthouseInst.instanceMatrix.needsUpdate = true;
  penthouseInst.computeBoundingSphere();
  tankInst.instanceMatrix.needsUpdate = true;
  tankInst.computeBoundingSphere();
  scene.add(bldgInst, roofInst, penthouseInst, tankInst);

  // 7. Organic Multi-Lobe Photorealistic Odisha Vegetation (Textured Bark + 3-Cluster Leaf Crowns + 6-Frond Coastal Palms)
  const treeCount = 265;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.36, 4.6, 8);
  trunkGeo.translate(0, 2.3, 0);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.barkMap,
    bumpMap: textures.barkBump,
    bumpScale: 0.18,
    roughness: 0.92,
  });
  const canopyGeo = new THREE.IcosahedronGeometry(2.05, 1);
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.foliageMap,
    bumpMap: textures.foliageBump,
    bumpScale: 0.25,
    roughness: 0.86,
  });

  const frondGeo = new THREE.ConeGeometry(0.52, 3.6, 4);
  frondGeo.scale(1.0, 1.0, 0.22);
  frondGeo.rotateX(Math.PI * 0.44);
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x3b8132,
    map: textures.foliageMap,
    roughness: 0.78,
  });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount * 3);
  const frondInst = new THREE.InstancedMesh(frondGeo, frondMat, treeCount * 6);
  canopyInst.castShadow = true;

  let tIdx = 0;
  let cIdx = 0;
  let fIdx = 0;
  let tTries = 0;
  const foliagePalette = [0x88b074, 0x769f64, 0x99b87a, 0x678f58, 0xa1bd84];
  while (tIdx < treeCount && tTries < treeCount * 10) {
    tTries++;
    const tx = (rand() - 0.5) * (WORLD_HALF_SIZE * 1.85);
    const tz = (rand() - 0.5) * (WORLD_HALF_SIZE * 1.85);
    const ty = getTerrainHeight(tx, tz);
    if (ty < 0.32) continue;
    if (getRoadProximity(tx, tz).dist < 3.6) continue;
    if (Math.hypot(tx - KAPILASH_HILL.x, tz - KAPILASH_HILL.z) < KAPILASH_HILL.summitRadius + 2.2) continue;
    if (Math.hypot(tx - cricketPos.x, tz - cricketPos.z) < 17) continue;
    if (Math.hypot(tx - fuelPos.x, tz - fuelPos.z) < 9.5) continue;
    if (Math.hypot(tx - HOME_B18XSU_COORDS.x, tz - HOME_B18XSU_COORDS.z) < 20) continue;

    let blocked = false;
    for (const c of colliders) {
      if (Math.abs(tx - c.x) < c.halfW + 3.4 && Math.abs(tz - c.z) < c.halfD + 3.4) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    const sc = 0.85 + rand() * 0.48;
    const isPalm = tx > 72 || tz > 68;
    const leanX = (rand() - 0.5) * 0.14;
    const leanZ = (rand() - 0.5) * 0.14;
    dummy.position.set(tx, ty - 0.12, tz);
    dummy.rotation.set(leanX, rand() * Math.PI * 2, leanZ);
    dummy.scale.set(sc * (isPalm ? 0.68 : 1.05), sc * (isPalm ? 1.55 : 0.96), sc * (isPalm ? 0.68 : 1.05));
    dummy.updateMatrix();
    trunkInst.setMatrixAt(tIdx, dummy.matrix);

    const tint = foliagePalette[Math.floor(rand() * foliagePalette.length)];
    if (isPalm) {
      // 6 Arched Drooping Coconut Palm Fronds + Central Heart Cluster
      dummy.position.set(tx, ty + 6.7 * sc, tz);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      dummy.scale.set(sc * 0.45, sc * 0.32, sc * 0.45);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(cIdx, dummy.matrix);
      canopyInst.setColorAt(cIdx++, cTmp.setHex(tint));

      for (let f = 0; f < 6; f++) {
        const ang = (f * Math.PI * 2) / 6 + rand() * 0.25;
        dummy.position.set(tx + Math.sin(ang) * 1.45 * sc, ty + 6.6 * sc, tz + Math.cos(ang) * 1.45 * sc);
        dummy.rotation.set(0.32, ang, 0);
        dummy.scale.set(sc * 1.05, sc * 1.05, sc * 1.05);
        dummy.updateMatrix();
        frondInst.setMatrixAt(fIdx++, dummy.matrix);
      }
    } else {
      // 3 Overlapping Irregular Organic Leaf Boughs (no lollipop spheres!)
      const lobes: [number, number, number, number, number][] = [
        [0, 5.1, 0, 1.15, 0.88],
        [1.15, 4.4, 0.65, 0.86, 0.72],
        [-1.05, 4.55, -0.75, 0.92, 0.76],
      ];
      const baseRot = rand() * Math.PI * 2;
      const cosR = Math.cos(baseRot);
      const sinR = Math.sin(baseRot);
      lobes.forEach(([ox, oy, oz, sx, sy], li) => {
        const wx = tx + (ox * cosR - oz * sinR) * sc;
        const wz = tz + (ox * sinR + oz * cosR) * sc;
        dummy.position.set(wx, ty + oy * sc, wz);
        dummy.rotation.set(rand() * 0.6, rand() * Math.PI * 2, rand() * 0.6);
        dummy.scale.set(sc * sx, sc * sy, sc * sx * (0.9 + li * 0.08));
        dummy.updateMatrix();
        canopyInst.setMatrixAt(cIdx, dummy.matrix);
        canopyInst.setColorAt(cIdx++, cTmp.setHex(tint).multiplyScalar(li === 0 ? 1.0 : 0.88));
      });
    }
    tIdx++;
  }
  trunkInst.count = tIdx;
  canopyInst.count = cIdx;
  frondInst.count = fIdx;
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  frondInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  frondInst.computeBoundingSphere();
  scene.add(trunkInst, canopyInst, frondInst);

  // 8. Sleek Curved Gooseneck Streetlamps along Janpath & Puri Grand Road (glow warmly at dusk/night)
  const streetLampGlows = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.25,
    roughness: 0.15,
  });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x27303f, roughness: 0.38, metalness: 0.78 });
  const lampPositions: [number, number, number][] = [];
  for (let z = -48; z <= 48; z += 16) {
    lampPositions.push([-7.5, z, Math.PI / 2], [7.5, z, -Math.PI / 2]);
  }
  for (let x = -40; x <= 44; x += 16) {
    if (Math.abs(x) > 10) lampPositions.push([x, -7, 0], [x, 7, Math.PI]);
  }
  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.14, 6.4, 8), poleMat, lampPositions.length);
  const armInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 1.45), poleMat, lampPositions.length);
  const bulbInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.12, 0.56), streetLampGlows, lampPositions.length);
  lampPositions.forEach(([lx, lz, yaw], i) => {
    const ly = getTerrainHeight(lx, lz);
    dummy.position.set(lx, ly + 3.2, lz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    dummy.position.set(lx + sinY * 0.65, ly + 6.38, lz + cosY * 0.65);
    dummy.rotation.set(-0.14, yaw, 0);
    dummy.updateMatrix();
    armInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx + sinY * 1.28, ly + 6.42, lz + cosY * 1.28);
    dummy.rotation.set(0, yaw, 0);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  scene.add(poleInst, armInst, bulbInst);

  // 9. Wooden Fishing Boats bobbing on Chilika Lake & Puri Coast
  const boatCoords: [number, number][] = [
    [-104, 122],
    [-116, 134],
    [-95, 136],
    [166, 122],
    [172, 95],
  ];
  const boats = boatCoords.map(([bx, bz], idx) => {
    const mesh = createFishingBoat();
    mesh.position.set(bx, WATER_LEVEL + 0.05, bz);
    mesh.rotation.y = idx * 1.1;
    scene.add(mesh);
    return { mesh, baseX: bx, baseZ: bz, phase: idx * 1.7 };
  });

  // 10. Four High-Visibility Odisha Stunt Jump Ramps (Launch airborne for Stunt Bonus Cash!)
  const stuntRamps: StuntRampDef[] = [
    { id: 'ramp_janpath', name: 'Janpath Express Stunt Ramp', x: 5.0, z: -38, heading: Math.PI, width: 4.8, length: 8.6, height: 2.4 },
    { id: 'ramp_mahanadi', name: 'Mahanadi Highway Ramp', x: 5.0, z: -64, heading: Math.PI, width: 5.2, length: 9.0, height: 2.7 },
    { id: 'ramp_puri', name: 'Puri Marine Drive Launch', x: 132, z: 72, heading: 0, width: 5.8, length: 9.6, height: 2.9 },
    { id: 'ramp_konark', name: 'Konark Dune Jump', x: 122, z: 16, heading: Math.PI * 0.5, width: 5.6, length: 9.0, height: 2.7 },
  ];

  const rampMat = new THREE.MeshStandardMaterial({
    color: 0x3f3f46,
    roughness: 0.55,
    metalness: 0.45,
  });
  const rampStripeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.35,
    roughness: 0.42,
  });

  stuntRamps.forEach((ramp) => {
    const rGroup = new THREE.Group();
    const ry = Math.max(WATER_LEVEL + 0.15, getTerrainHeight(ramp.x, ramp.z));
    rGroup.position.set(ramp.x, ry, ramp.z);
    rGroup.rotation.y = ramp.heading;

    const slopeLen = Math.hypot(ramp.length, ramp.height);
    const slopeAngle = Math.atan2(ramp.height, ramp.length);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(ramp.width, 0.35, slopeLen), rampMat);
    deck.position.set(0, ramp.height * 0.5, 0);
    deck.rotation.x = -slopeAngle;
    deck.castShadow = true;
    deck.receiveShadow = true;

    const support = new THREE.Mesh(new THREE.BoxGeometry(ramp.width * 0.94, ramp.height, 0.8), rampStripeMat);
    support.position.set(0, ramp.height * 0.5, ramp.length * 0.46);
    support.castShadow = true;

    // Glowing side chevron rails
    [-ramp.width * 0.48, ramp.width * 0.48].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.55, slopeLen), rampStripeMat);
      rail.position.set(rx, ramp.height * 0.5 + 0.25, 0);
      rail.rotation.x = -slopeAngle;
      rGroup.add(rail);
    });

    rGroup.add(deck, support);
    scene.add(rGroup);
  });

  return {
    waterMesh,
    waterRippleBump: textures.waterRippleBump,
    skyDome,
    sunDisk,
    cloudsGroup,
    roadMaterial,
    trainGroup: train,
    boats,
    streetLampGlows,
    festivalChariot,
    diwaliLightsGroup,
    cricketBall,
    cricketPos,
    fuelPos,
    stuntRamps,
    colliders,
    shopRingMeshes,
    rangeTargets,
  };
}
