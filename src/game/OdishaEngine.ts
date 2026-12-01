import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OdishaAudio } from './audio';
import {
  BEARD_STYLES,
  ENTERABLE_BUILDINGS,
  HAIR_STYLES,
  HOME_B18XSU_COORDS,
  INVENTORY_CATALOG,
  PUBLIC_TRANSPORT_ROUTES,
  WEAPON_CATALOG,
  WEAPON_ORDER,
} from './economyData';
import {
  addInventoryItemFree,
  appendTransaction,
  bankDeposit,
  bankWithdraw,
  buildSavePayload,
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
  createDefaultWeaponAmmo,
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
  SAVE_STORAGE_KEY,
  unlockAchievement,
  updateNitroGauge,
  updateWantedTimer,
  type PlayerExpression,
  type PlayerProgressionState,
  type SurfaceTractionType,
} from './gameLogic';
import {
  buildWalkableInterior,
  INTERIOR_BASE_Y,
  INTERIOR_HALF_D,
  INTERIOR_HALF_W,
  type ActiveInteriorScene,
} from './interiors';
import { ODISHA_MISSIONS } from './missions';
import {
  createCharacterModel,
  createVehicleModel,
  type CharacterRig,
  type VehicleRig,
} from './models';
import { getNpcSchedulePhase, ODISHA_NPC_PROFESSIONS } from './npcSystem';
import {
  DISCOVERABLE_LANDMARKS,
  getBarabankaRoadInfo,
  getDistrictAt,
  getRoadProximity,
  getTerrainHeight,
  isWaterAt,
  KAPILASH_HILL,
  ODISHA_LANDMARKS,
  ODISHA_ROADS,
  PLAYABLE_LIMIT,
  VEHICLE_CATALOG,
  WATER_LEVEL,
} from './odishaData';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import type {
  ActiveInteriorState,
  BeardStyleId,
  CameraViewMode,
  CricketState,
  CutsceneState,
  DocumentaryLang,
  FestivalMode,
  GamePhase,
  GraphicsQuality,
  HairStyleId,
  HudNotification,
  HudSnapshot,
  MissionDef,
  NpcProfessionDef,
  OutfitId,
  RadioStationId,
  SaveData,
  TouchInputState,
  VehicleType,
  WeaponId,
  WeatherMode,
} from './types';
import {
  B18XSU_DOCUMENTARY,
  DOCUMENTARY_LANG_LABELS,
  getAmbientDocumentaryLine,
  getDistrictDocumentaryLine,
  getPoliceDocumentaryLine,
  getRadioDocumentaryLine,
  OdishaVoiceSystem,
  OPENING_STORY_BEATS_I18N,
} from './voiceSystem';
import { buildOdishaWorld, type BuiltOdishaWorld } from './worldBuilder';

export type EngineModalType =
  | 'wardrobe'
  | 'garage'
  | 'house'
  | 'map'
  | 'smartphone'
  | 'interior_service'
  | null;

interface VehicleActor {
  id: string;
  type: VehicleType;
  rig: VehicleRig;
  x: number;
  y: number;
  z: number;
  vy: number;
  heading: number;
  speed: number;
  lateralVel: number;
  pitch: number;
  roll: number;
  nitro: number;
  airborne: boolean;
  airTime: number;
  peakAirHeight: number;
  steer: number;
  hp: number;
  maxHp: number;
  fuel: number; // 0..100
  isTraffic: boolean;
  isPolice: boolean;
  policeRole?: 'pursuer' | 'interceptor' | 'flanker';
  roadIndex: number;
  roadDir: 1 | -1;
  roadT: number;
  hitFlashTimer: number;
  telegraphTimer: number;
}

interface LivingNpcActor {
  def: NpcProfessionDef;
  rig: CharacterRig;
  x: number;
  z: number;
  heading: number;
  speed: number;
  walkPhase: number;
  workTimer: number;
  reactionTimer: number;
  startleTimer: number;
  activityText: string;
  interactCooldown: number;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  colorHex: number;
}

// Pre-allocated scratch math helpers (Zero GC in render loop)
const _v1 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _skyDay = new THREE.Color(0x7cc4f8);
const _skyDawn = new THREE.Color(0xf4a261);
const _skySunset = new THREE.Color(0xd96b43);
const _skyNight = new THREE.Color(0x0c1428);
const _skyMonsoon = new THREE.Color(0x465869);
const _fogColor = new THREE.Color();

export class OdishaEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onOpenModal: (modal: EngineModalType, targetId?: string) => void;
  private onCloudSync?: (save: SaveData, rankName: string) => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private world: BuiltOdishaWorld;
  private audio = new OdishaAudio();
  private voice = new OdishaVoiceSystem();

  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private sky: Sky;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  // Player & World Actors
  private playerRig: CharacterRig;
  private playerX = 0;
  private playerY = 0.6;
  private playerZ = 14;
  private playerVy = 0;
  private playerHeading = Math.PI * 0.92;
  private playerGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private squashX = 1;
  private squashY = 1;
  private walkDist = 0;
  private footstepAccum = 0;
  private hp = 100;
  private maxHp = 100;
  private stamina = 100;
  private isSwimming = false;
  private damageCooldown = 0;

  // Live Player Facial Expression, Blinking, Gaze & Emote Reaction State
  private hurtExprTimer = 0;
  private happyExprTimer = 0;
  private surpriseExprTimer = 0;
  private angryExprTimer = 0;
  private emoteWaveTimer = 0;
  private hitFlinchTimer = 0;
  private blinkProgress = 0;
  private isBlinking = false;
  private nextBlinkIn = 2.6;
  private gazeTargetX = 0;
  private gazeTargetY = 0;
  private gazeSwitchTimer = 1.8;
  private currentExpression: PlayerExpression = 'calm';
  private portraitMode = false;

  private vehicles: VehicleActor[] = [];
  private activeVehicle: VehicleActor | null = null;
  private livingNpcs: LivingNpcActor[] = [];
  private npcTickCounter = 0;

  // Walkable 3D Interior State
  private activeInterior: ActiveInteriorState | null = null;
  private interiorScene: ActiveInteriorScene | null = null;

  // Playable Barabati Street Cricket State
  private cricketState: CricketState | null = null;
  private cricketSwingCooldown = 0;
  private cricketBetweenBallsTimer = 0;

  // Waypoint & Mission Beacon
  private beaconGroup: THREE.Group;
  private beaconBeamMat: THREE.MeshBasicMaterial;
  private gpsTarget: { x: number; z: number; label: string } | null = null;

  // Pooled Particle Ring Buffer + Monsoon Rain
  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;
  private rainMesh: THREE.InstancedMesh;
  private rainOffsets: Float32Array;

  // Simulation & Game State (starts with Short Cinematic Opening Story Intro -> Home Screen -> Start Story!)
  private phase: GamePhase = 'intro';
  private introBeatIndex = 0;
  private introBeatTimer = 0;
  private cameraMode: CameraViewMode = 'chase';
  private isNitroBoosting = false;
  private nitroSfxCooldown = 0;
  private lastDistrictName = 'Bhubaneswar';
  private lastBarabankaBend = 0;
  private streetChatterCooldown = 10;
  private policeChatterCooldown = 6;
  private lastCutsceneLineIdx = -1;

  private modalOpen = false;
  private gameoverReason: 'wasted' | 'busted' | null = null;
  private progression: PlayerProgressionState = createInitialProgression();
  private wantedLevel = 0;
  private wantedCooldown = 0;
  private bustedTimer = 0;
  private timeOfDay = 15.6; // Cinematic golden Odisha afternoon for AAA directional sculpting
  private weather: WeatherMode = 'clear';
  private quality: GraphicsQuality = 'high';

  // Missions & Cutscenes
  private activeMission: MissionDef | null = null;
  private missionStepIndex = 0;
  private missionTimer: number | null = null;
  private cutsceneTimer = 0;
  private cutsceneDuration = 4.2;
  private cutsceneState: CutsceneState | null = null;
  private notification: HudNotification | null = null;
  private notificationTimer = 0;
  private notifSeq = 1;

  // Camera & Juice
  private camYaw = Math.PI * 0.92;
  private camPitch = 0.28;
  private camPos = new THREE.Vector3(0, 6, 24);
  private camLook = new THREE.Vector3(0, 2, 0);
  private shakeTrauma = 0;
  private hitstopTimer = 0;
  private elapsedTime = 0;
  private titleAngle = 0;
  private trainZ = -60;
  private hudEmitAccum = 0;

  // Weapons, Phone Prop, Pooled Bullet Tracers & Shooting Range State
  private fireCooldown = 0;
  private reloadTimer = 0;
  private muzzleFlashTimer = 0;
  private recoilKick = 0;
  private phoneHeld = false;
  private rangeScore = 0;
  private tracerPool: { mesh: THREE.Mesh; life: number; maxLife: number }[] = [];
  private tracerCursor = 0;
  private tmpMuzzlePos = new THREE.Vector3();
  private tmpTracerEnd = new THREE.Vector3();
  private tmpTracerMid = new THREE.Vector3();

  // Input State (Unified held + edge-triggered justPressed)
  private keysHeld = new Set<string>();
  private keysJustPressed = new Set<string>();
  private pointerDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerMovedDist = 0;
  private touchInput: TouchInputState = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    brake: false,
    cameraYawDelta: 0,
  };

  // Loop management
  private frameId = 0;
  private lastFrameMs = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snap: HudSnapshot) => void,
    onOpenModal: (modal: EngineModalType, targetId?: string) => void,
    onCloudSync?: (save: SaveData, rankName: string) => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onOpenModal = onOpenModal;
    this.onCloudSync = onCloudSync;

    // Detect software WebGL via GPU renderer string
    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene, Environment Reflection (RoomEnvironment on every device), Physical Sky, Fog & Lights
    this.scene = new THREE.Scene();
    this.scene.background = _skyDay.clone();
    this.fog = new THREE.FogExp2(0x88b8d8, 0.0028);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.82;
    pmrem.dispose();

    // Physically based Rayleigh/Mie atmospheric sky (identical across GPU & software WebGL)
    this.sky = new Sky();
    this.sky.scale.setScalar(900);
    const skyUniforms = this.sky.material.uniforms;
    skyUniforms.turbidity.value = 1.8;
    skyUniforms.rayleigh.value = 1.15;
    skyUniforms.mieCoefficient.value = 0.0025;
    skyUniforms.mieDirectionalG.value = 0.76;
    this.scene.add(this.sky);

    const initW = container.clientWidth || window.innerWidth;
    const initH = Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(56, initW / initH, 0.2, 480);

    // GPU-only ACES + subtle highlight bloom pipeline (software WebGL skips post-processing for speed while preserving identical lighting)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.composer.setSize(initW, initH);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.22, 0.42, 0.9);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    this.hemiLight = new THREE.HemisphereLight(0x78b0e6, 0x4f3d2d, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffdfb0, 2.55);
    this.sunLight.position.set(-55, 72, 42);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(this.isSoftwareGl ? 1024 : 2048, this.isSoftwareGl ? 1024 : 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 210;
    const d = 52;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.022;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Cool sky back-rim light opposite the sun for photographic edge separation on characters & clearcoat cars
    this.rimLight = new THREE.DirectionalLight(0xa4ccff, 0.62);
    this.rimLight.position.set(58, 36, -48);
    this.scene.add(this.rimLight);

    // Procedural PBR textures & Odisha 3D world
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildOdishaWorld(this.scene, this.textures);

    // Player protagonist Arjun
    this.playerRig = createCharacterModel(this.progression.activeOutfit, this.textures, false);
    this.playerRig.applyGrooming(this.progression.activeHair, this.progression.activeBeard);
    this.playerRig.setEquippedItem(this.progression.activeWeapon);
    this.playerY = getTerrainHeight(this.playerX, this.playerZ);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;
    this.scene.add(this.playerRig.group);

    // Pre-allocated pool of 12 glowing bullet tracer beams (zero per-shot allocations)
    const tracerGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 6);
    tracerGeo.rotateX(Math.PI / 2);
    const tracerMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(tracerGeo, tracerMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.tracerPool.push({ mesh, life: 0, maxLife: 0.09 });
    }

    // Spawn vehicles + 64 multi-age living working Odisha citizens (children, teens, adults, elders)
    this.spawnInitialVehicles();
    this.spawnLivingNpcs();

    // Glowing World GPS / Mission Waypoint Beacon
    this.beaconGroup = new THREE.Group();
    this.beaconBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 42, 12, 1, true), this.beaconBeamMat);
    beam.position.y = 21;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.8, 3.6, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.position.y = 0.25;
    this.beaconGroup.add(beam, ring);
    this.beaconGroup.visible = false;
    this.scene.add(this.beaconGroup);

    // Pooled Zero-GC Particle InstancedMesh (180 particles)
    const pCount = 180;
    const pGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, pCount);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < pCount; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
        colorHex: 0xffffff,
      });
      _mat4.makeTranslation(0, -50, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);

    // Pooled Odisha Monsoon Rain Streaks (140 drops around camera)
    const rainCount = 140;
    const rainGeo = new THREE.BoxGeometry(0.035, 1.15, 0.035);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.56,
    });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
    this.rainMesh.frustumCulled = false;
    this.rainMesh.visible = false;
    this.rainOffsets = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      this.rainOffsets[i * 3] = (Math.random() - 0.5) * 44;
      this.rainOffsets[i * 3 + 1] = Math.random() * 24;
      this.rainOffsets[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    this.scene.add(this.rainMesh);

    // Pre-warm shaders once on hardware GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.updateAtmosphere();
    this.syncBodyState();
    this.emitHud();

    this.lastFrameMs = performance.now();
    this.tick();
  }

  private clockString(): string {
    const totalMin = Math.floor((((this.timeOfDay % 24) + 24) % 24) * 60);
    return `${String(Math.floor(totalMin / 60)).padStart(2, '0')}:${String(totalMin % 60).padStart(2, '0')}`;
  }

  private spawnInitialVehicles(): void {
    const parkedStarter: { type: VehicleType; x: number; z: number; heading: number; color?: number }[] = [
      { type: 'auto', x: 4.3, z: 13.0, heading: Math.PI },
      { type: 'suv', x: -4.6, z: 9.0, heading: Math.PI },
      { type: 'bike', x: 4.4, z: 18.2, heading: Math.PI * 0.92 },
      { type: 'sedan', x: -13.0, z: 24.0, heading: Math.PI * 0.5, color: 0xe2e8f0 },
      { type: 'bus', x: 24.0, z: 3.5, heading: -Math.PI * 0.5 },
      { type: 'truck', x: 102, z: 96, heading: Math.PI * 0.7 },
      { type: 'auto', x: 10, z: -110, heading: 0 },
      { type: 'bike', x: 140, z: 22, heading: Math.PI * 0.4 },
      { type: 'suv', x: -86, z: 94, heading: -Math.PI * 0.3, color: 0x0f766e },
      { type: 'truck', x: -132, z: 14, heading: Math.PI * 0.5 },
      { type: 'sedan', x: -130, z: -126, heading: 0, color: 0x3b82f6 },
      // Hill-climb starter vehicles parked cleanly along Kapilash Barabanka Foothill Approach
      { type: 'bike', x: -78.2, z: -25.4, heading: -Math.PI * 0.45 },
      { type: 'suv', x: -76.0, z: -28.6, heading: -Math.PI * 0.48, color: 0xb91c1c },
    ];

    parkedStarter.forEach((v, i) => {
      this.addVehicleActor(`parked_${i}`, v.type, v.x, v.z, v.heading, false, false, 0, v.color);
    });

    const trafficSpecs: { type: VehicleType; rIdx: number; t: number }[] = [
      { type: 'auto', rIdx: 0, t: 0.18 },
      { type: 'sedan', rIdx: 1, t: 0.78 },
      { type: 'bike', rIdx: 2, t: 0.35 },
      { type: 'suv', rIdx: 4, t: 0.45 },
      { type: 'bus', rIdx: 6, t: 0.55 },
      { type: 'truck', rIdx: 7, t: 0.4 },
      { type: 'auto', rIdx: 9, t: 0.5 },
      { type: 'sedan', rIdx: 10, t: 0.6 },
      { type: 'truck', rIdx: 11, t: 0.42 },
      { type: 'suv', rIdx: 12, t: 0.52 },
    ];
    trafficSpecs.forEach((spec, i) => {
      const road = ODISHA_ROADS[spec.rIdx];
      const vx = road.from.x + (road.to.x - road.from.x) * spec.t;
      const vz = road.from.z + (road.to.z - road.from.z) * spec.t;
      const heading = Math.atan2(road.to.x - road.from.x, road.to.z - road.from.z);
      const actor = this.addVehicleActor(`traffic_${i}`, spec.type, vx, vz, heading, true, false, spec.rIdx);
      actor.roadT = spec.t;
    });

    const policeSpecs: { role: 'pursuer' | 'interceptor' | 'flanker'; rIdx: number; t: number }[] = [
      { role: 'pursuer', rIdx: 4, t: 0.25 },
      { role: 'interceptor', rIdx: 1, t: 0.16 },
      { role: 'flanker', rIdx: 5, t: 0.65 },
    ];
    policeSpecs.forEach((p, idx) => {
      const road = ODISHA_ROADS[p.rIdx];
      const px = road.from.x + (road.to.x - road.from.x) * p.t;
      const pz = road.from.z + (road.to.z - road.from.z) * p.t;
      const actor = this.addVehicleActor(`police_${idx}`, 'police', px, pz, 0, true, true, p.rIdx);
      actor.policeRole = p.role;
      actor.roadT = p.t;
    });
  }

  private addVehicleActor(
    id: string,
    type: VehicleType,
    x: number,
    z: number,
    heading: number,
    isTraffic: boolean,
    isPolice: boolean,
    roadIndex: number,
    overrideColor?: number
  ): VehicleActor {
    const spec = VEHICLE_CATALOG[type];
    const rig = createVehicleModel(type, this.textures, overrideColor);
    const y = Math.max(WATER_LEVEL + 0.15, getTerrainHeight(x, z));
    rig.group.position.set(x, y, z);
    rig.group.rotation.y = heading;
    this.scene.add(rig.group);

    const actor: VehicleActor = {
      id,
      type,
      rig,
      x,
      y,
      z,
      vy: 0,
      heading,
      speed: 0,
      lateralVel: 0,
      pitch: 0,
      roll: 0,
      nitro: 100,
      airborne: false,
      airTime: 0,
      peakAirHeight: 0,
      steer: 0,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      fuel: 86 + Math.floor(Math.random() * 14),
      isTraffic,
      isPolice,
      roadIndex,
      roadDir: 1,
      roadT: 0.5,
      hitFlashTimer: 0,
      telegraphTimer: 0,
    };
    this.vehicles.push(actor);
    return actor;
  }

  /**
   * Spawns all 64 living Odisha citizens across all age groups (children, teenagers, adults, elders)
   * with schedule-driven AI, age-accurate 3D scale/props, and distinct attire.
   */
  private spawnLivingNpcs(): void {
    ODISHA_NPC_PROFESSIONS.forEach((def, idx) => {
      const rig = createCharacterModel('street', this.textures, true, def.ageGroup);
      rig.shirtMat.color.setHex(def.shirtColor);
      rig.pantsMat.color.setHex(def.pantsColor);
      rig.accentMat.color.setHex(def.accentColor);

      const phase = getNpcSchedulePhase(def, this.timeOfDay);
      const startX = phase === 'resting' ? def.homeX : def.workX;
      const startZ = phase === 'resting' ? def.homeZ : def.workZ;
      const sy = Math.max(WATER_LEVEL + 0.12, getTerrainHeight(startX, startZ));
      rig.group.position.set(startX, sy, startZ);
      this.scene.add(rig.group);

      const baseSpeed =
        def.ageGroup === 'child'
          ? 1.95
          : def.ageGroup === 'teen'
            ? 1.9
            : def.ageGroup === 'elder'
              ? 1.05
              : def.behavior === 'patrol' || def.behavior === 'driver'
                ? 2.1
                : 1.45;

      this.livingNpcs.push({
        def,
        rig,
        x: startX,
        z: startZ,
        heading: (idx * 1.37) % (Math.PI * 2),
        speed: baseSpeed,
        walkPhase: idx * 0.8,
        workTimer: 1.5 + (idx % 4),
        reactionTimer: 0,
        startleTimer: 0,
        activityText: def.workActionText,
        interactCooldown: 0,
      });
    });
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
    window.addEventListener('resize', this.handleResize);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    if (this.phase === 'intro' && (code === 'Enter' || code === 'Space' || code === 'Escape')) {
      e.preventDefault();
      this.skipIntroToTitle();
      return;
    }

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      e.preventDefault();
      this.startGame(false, true);
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.cricketState?.active) {
        e.preventDefault();
        this.exitCricket();
        return;
      }
      if (this.modalOpen) {
        e.preventDefault();
        this.modalOpen = false;
        this.onOpenModal(null);
        return;
      }
      if (this.phase === 'playing') {
        e.preventDefault();
        this.pauseGame();
        return;
      } else if (this.phase === 'paused') {
        e.preventDefault();
        this.resumeGame();
        return;
      }
    }

    if (this.phase === 'playing') {
      if (code === 'Tab') {
        e.preventDefault();
        this.onOpenModal('smartphone');
        return;
      }
      if (code === 'KeyM') {
        e.preventDefault();
        this.onOpenModal('map');
        return;
      }
      if (this.modalOpen) return;
      if (this.cricketState?.active && code === 'Space') {
        e.preventDefault();
        this.swingCricketBat();
        return;
      }
      if (code === 'KeyV') {
        this.toggleMute();
        return;
      }
      if (code === 'KeyC') {
        this.cycleCameraMode();
        return;
      }
      if (code === 'KeyB') {
        this.cycleRadioStation();
        return;
      }
      if (code === 'KeyN') {
        this.toggleVoiceCommentary();
        return;
      }
      if (code === 'KeyT') {
        this.togglePortraitCamera();
        return;
      }
      if (code === 'KeyG') {
        this.triggerFriendlyWave();
        return;
      }
      if (code === 'KeyL') {
        this.cycleDocumentaryLanguage();
        return;
      }
      if (code === 'KeyX') {
        this.cycleWeapon();
        return;
      }
      if (code === 'KeyU') {
        this.triggerReloadWeapon();
        return;
      }
      if (code === 'Digit1') {
        this.equipWeapon('unarmed');
        return;
      }
      if (code === 'Digit2') {
        this.equipWeapon('pistol');
        return;
      }
      if (code === 'Digit3') {
        this.equipWeapon('smg');
        return;
      }
      if (code === 'Digit4') {
        this.equipWeapon('shotgun');
        return;
      }
      if (code === 'Digit5') {
        this.equipWeapon('rifle');
        return;
      }
      if (code === 'KeyJ') {
        this.triggerFireWeapon();
      }
      if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
        e.preventDefault();
      }
    }

    if (!this.keysHeld.has(code)) {
      this.keysJustPressed.add(code);
    }
    this.keysHeld.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
    if (e.code === 'Space' && !this.activeVehicle && !this.activeInterior && this.playerVy > 2.2) {
      this.playerVy *= 0.48;
    }
  };

  private handleWindowBlur = (): void => {
    this.keysHeld.clear();
    this.keysJustPressed.clear();
    this.pointerDragging = false;
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.keysHeld.clear();
      this.keysJustPressed.clear();
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.pointerDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerMovedDist = 0;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.pointerDragging || this.phase !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.pointerMovedDist += Math.hypot(dx, dy);
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.0055;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, 0.08, 0.72);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const wasQuickTap =
      this.pointerDragging &&
      this.pointerMovedDist < 6 &&
      e.button === 0 &&
      this.phase === 'playing' &&
      !this.modalOpen &&
      !this.activeVehicle &&
      !this.activeInterior &&
      this.progression.activeWeapon !== 'unarmed';
    this.pointerDragging = false;
    if (wasQuickTap) {
      this.triggerFireWeapon();
    }
  };

  private renderFrame(): void {
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(w, h);
    }
    this.renderFrame();
  };

  // --- PUBLIC IMPERATIVE GAME CONTROLS FOR REACT UI ---

  public skipIntroToTitle(): void {
    this.audio.unlock();
    this.voice.cancelSpeech();
    this.phase = 'title';
    this.syncBodyState();
    this.emitHud();
  }

  public advanceIntroBeat(): void {
    this.audio.unlock();
    if (this.phase !== 'intro') return;
    const beats = OPENING_STORY_BEATS_I18N[this.progression.docLang] ?? OPENING_STORY_BEATS_I18N.en;
    if (this.introBeatIndex + 1 < beats.length) {
      this.introBeatIndex++;
      this.introBeatTimer = 0;
      const beat = beats[this.introBeatIndex];
      this.voice.speak('', beat.line, 'story', beat.durationSec, true);
      this.emitHud();
    } else {
      this.skipIntroToTitle();
    }
  }

  public replayIntro(): void {
    this.audio.unlock();
    if (this.activeInterior) this.exitInterior();
    if (this.cricketState) this.exitCricket();
    this.phase = 'intro';
    this.introBeatIndex = 0;
    this.introBeatTimer = 0;
    const beats = OPENING_STORY_BEATS_I18N[this.progression.docLang] ?? OPENING_STORY_BEATS_I18N.en;
    const beat = beats[0];
    this.voice.speak('', beat.line, 'story', beat.durationSec, true);
    this.syncBodyState();
    this.emitHud();
  }

  public setDocumentaryLanguage(lang: DocumentaryLang): void {
    this.progression = { ...this.progression, docLang: lang };
    this.voice.setLanguage(lang);
    const sample = getDistrictDocumentaryLine(lang, this.lastDistrictName);
    this.voice.speak('', sample.text, 'commentary', 5.2, true, sample.spokenFallback);
    this.saveGameToStorage(true);
    this.emitHud();
  }

  public cycleDocumentaryLanguage(): DocumentaryLang {
    const next = this.voice.cycleLanguage();
    this.progression = { ...this.progression, docLang: next };
    const sample = getDistrictDocumentaryLine(next, this.lastDistrictName);
    this.voice.speak('', sample.text, 'commentary', 5.2, true, sample.spokenFallback);
    this.saveGameToStorage(true);
    this.emitHud();
    return next;
  }

  public cycleCameraMode(): CameraViewMode {
    const order: CameraViewMode[] = ['chase', 'hood', 'cinematic'];
    const next = order[(order.indexOf(this.cameraMode) + 1) % order.length];
    this.cameraMode = next;
    this.emitHud();
    return next;
  }

  public cycleRadioStation(): RadioStationId {
    this.audio.unlock();
    const meta = this.audio.cycleRadioStation();
    const doc = getRadioDocumentaryLine(this.progression.docLang, meta.id);
    this.voice.speak('', doc.text, 'radio', 4.8, true, doc.spokenFallback);
    this.emitHud();
    return meta.id;
  }

  public setRadioStation(station: RadioStationId): void {
    this.audio.unlock();
    const meta = this.audio.setRadioStation(station);
    const doc = getRadioDocumentaryLine(this.progression.docLang, meta.id);
    this.voice.speak('', doc.text, 'radio', 4.6, true, doc.spokenFallback);
    this.emitHud();
  }

  public toggleVoiceCommentary(): boolean {
    const next = !this.voice.isVoiceEnabled();
    this.voice.setVoiceEnabled(next);
    this.emitHud();
    return next;
  }

  public payPoliceFine(): { ok: boolean; message: string } {
    const res = payPoliceBribe(this.progression, this.wantedLevel, this.clockString());
    if (!res.ok) return { ok: false, message: res.reason ?? 'Could not clear wanted level' };
    this.progression = res.next;
    this.wantedLevel = 0;
    this.wantedCooldown = 0;
    this.bustedTimer = 0;
    this.audio.playChime('cash');
    this.voice.speak('', 'The fine has been settled, and calm returns along the boulevards of Bhubaneswar.', 'police', 4.5, true);
    this.showNotification('WANTED CLEARED', `Paid ₹${res.cost.toLocaleString()} police settlement`, 'emerald');
    this.saveGameToStorage(true);
    this.emitHud();
    return { ok: true, message: `Cleared wanted stars for ₹${res.cost.toLocaleString()}!` };
  }

  public startGame(loadExistingSave = false, withOpeningStoryCutscene = false): void {
    this.audio.unlock();
    if (loadExistingSave) {
      this.loadGameFromStorage();
    } else if (this.phase === 'gameover') {
      this.resetAfterGameOver();
    }
    this.phase = 'playing';
    this.gameoverReason = null;
    this.keysHeld.clear();
    this.keysJustPressed.clear();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.camYaw = this.playerHeading;
    this.camPitch = 0.28;
    const backX = this.playerX - Math.sin(this.camYaw) * 8.5;
    const backZ = this.playerZ - Math.cos(this.camYaw) * 8.5;
    this.camPos.set(backX, this.playerY + 4.4, backZ);
    this.camLook.set(this.playerX, this.playerY + 1.6, this.playerZ);

    if (!this.activeMission && this.progression.completedMissionIds.length === 0) {
      this.startMission(ODISHA_MISSIONS[0].id, withOpeningStoryCutscene);
    } else if (!loadExistingSave) {
      const doc = getDistrictDocumentaryLine(this.progression.docLang, this.lastDistrictName);
      this.voice.speak('', doc.text, 'commentary', 5.2, true, doc.spokenFallback);
    }

    this.syncBodyState();
    this.emitHud();
  }

  public setModalOpen(open: boolean, isPhoneModal = false): void {
    this.modalOpen = open;
    this.setPhoneHeld(open && isPhoneModal);
    if (open) {
      this.keysHeld.clear();
      this.keysJustPressed.clear();
    }
  }

  public setPhoneHeld(held: boolean): void {
    this.phoneHeld = held;
    if (held) {
      this.audio.playPhoneBeep();
      this.playerRig.setEquippedItem('phone');
    } else {
      this.playerRig.setEquippedItem(this.progression.activeWeapon);
    }
    this.emitHud();
  }

  // --- WEAPONS, ARMORY, SHOOTING & PHONE SERVICES ---

  public equipWeapon(weaponId: WeaponId): boolean {
    if (!this.progression.ownedWeapons.includes(weaponId)) {
      this.emitHud();
      return false;
    }
    this.progression = { ...this.progression, activeWeapon: weaponId };
    this.reloadTimer = 0;
    if (!this.phoneHeld) {
      this.playerRig.setEquippedItem(weaponId);
    }
    this.audio.playReloadClick();
    this.emitHud();
    return true;
  }

  public cycleWeapon(): WeaponId {
    const owned = WEAPON_ORDER.filter((w) => this.progression.ownedWeapons.includes(w));
    const idx = owned.indexOf(this.progression.activeWeapon);
    const next = owned[(idx + 1) % owned.length] ?? 'unarmed';
    this.equipWeapon(next);
    return next;
  }

  public buyOrEquipWeapon(weaponId: WeaponId): { ok: boolean; message: string } {
    if (this.progression.ownedWeapons.includes(weaponId)) {
      this.equipWeapon(weaponId);
      return { ok: true, message: `Equipped ${WEAPON_CATALOG[weaponId].name}` };
    }
    const res = purchaseWeapon(this.progression, weaponId, this.clockString());
    if (!res.ok) return { ok: false, message: res.reason ?? 'Could not buy weapon' };
    this.progression = res.next;
    if (!this.phoneHeld) {
      this.playerRig.setEquippedItem(weaponId);
    }
    this.audio.playChime('cash');
    this.saveGameToStorage(true);
    this.emitHud();
    return { ok: true, message: `Purchased & equipped ${WEAPON_CATALOG[weaponId].name}!` };
  }

  public buyAmmoForWeapon(weaponId: WeaponId): { ok: boolean; message: string } {
    const res = buyWeaponAmmo(this.progression, weaponId, this.clockString());
    if (!res.ok) return { ok: false, message: res.reason ?? 'Could not buy ammo' };
    this.progression = res.next;
    this.audio.playReloadClick();
    this.saveGameToStorage(true);
    this.emitHud();
    return { ok: true, message: `Restocked ${WEAPON_CATALOG[weaponId].shortLabel} ammo!` };
  }

  public refillB18xsuArmory(): { ok: boolean; message: string } {
    this.progression = refillAllOwnedWeaponsFree(this.progression);
    this.audio.playReloadClick();
    this.saveGameToStorage(true);
    this.emitHud();
    return { ok: true, message: 'All owned weapons refilled at Home of B18XSU!' };
  }

  public triggerReloadWeapon(): void {
    if (this.reloadTimer > 0) return;
    const wid = this.progression.activeWeapon;
    if (wid === 'unarmed') return;
    const def = WEAPON_CATALOG[wid];
    const cur = this.progression.weaponAmmo[wid];
    if (!cur || cur.clip >= def.magSize || cur.reserve <= 0) return;
    this.reloadTimer = 0.85;
    this.audio.playReloadClick();
    this.emitHud();
  }

  public triggerFireWeapon(): void {
    if (this.phase !== 'playing' || this.modalOpen || this.activeVehicle || this.activeInterior || this.cricketState?.active) {
      return;
    }
    if (this.reloadTimer > 0 || this.fireCooldown > 0) return;
    const wid = this.progression.activeWeapon;
    if (wid === 'unarmed') return;

    const shot = fireWeaponShot(this.progression);
    if (!shot.fired) {
      if (shot.needsReload) this.triggerReloadWeapon();
      else this.showNotification('OUT OF AMMO', 'Refill free at Home of B18XSU or buy ammo on Phone', 'crimson');
      this.emitHud();
      return;
    }

    this.progression = shot.next;
    const def = WEAPON_CATALOG[wid];
    this.fireCooldown = def.fireRateSec;
    this.muzzleFlashTimer = 0.085;
    this.recoilKick = Math.min(0.45, this.recoilKick + (wid === 'shotgun' ? 0.34 : 0.18));
    this.shakeTrauma = Math.min(0.65, this.shakeTrauma + (wid === 'shotgun' ? 0.24 : 0.1));
    this.angryExprTimer = 1.4;
    this.portraitMode = false;

    // Face forward along camera yaw smoothly when shooting so crosshair aligns with gun barrel
    this.playerHeading = this.camYaw;
    this.playerRig.group.rotation.y = this.playerHeading;
    this.audio.playGunshot(wid);

    // Muzzle world origin + aim ray direction
    this.playerRig.getMuzzleWorldPos(this.tmpMuzzlePos);
    const aimDirX = Math.sin(this.camYaw);
    const aimDirZ = Math.cos(this.camYaw);
    const aimDirY = THREE.MathUtils.clamp((0.24 - this.camPitch) * 0.55, -0.35, 0.28);
    const inB18xsuCompound =
      Math.hypot(this.playerX - HOME_B18XSU_COORDS.x, this.playerZ - HOME_B18XSU_COORDS.z) < 22;

    let hitRangeTarget = false;
    let hitPublicVehicle = false;

    for (let p = 0; p < def.pellets; p++) {
      const spX = (Math.random() - 0.5) * def.spread;
      const spY = (Math.random() - 0.5) * def.spread;
      const dx = aimDirX + spX;
      const dy = aimDirY + spY;
      const dz = aimDirZ + (Math.random() - 0.5) * def.spread;
      const dLen = Math.max(0.001, Math.hypot(dx, dy, dz));
      const nx = dx / dLen;
      const ny = dy / dLen;
      const nz = dz / dLen;

      let bestDist = def.range;
      let hitTargetIdx = -1;
      let hitVehicle: VehicleActor | null = null;

      // 1. Check Home of B18XSU Reactive Shooting Range Targets
      for (let i = 0; i < this.world.rangeTargets.length; i++) {
        const t = this.world.rangeTargets[i];
        const vx = t.worldX - this.tmpMuzzlePos.x;
        const vy = t.worldY - this.tmpMuzzlePos.y;
        const vz = t.worldZ - this.tmpMuzzlePos.z;
        const proj = vx * nx + vy * ny + vz * nz;
        if (proj > 0.8 && proj < bestDist) {
          const px = vx - nx * proj;
          const py = vy - ny * proj;
          const pz = vz - nz * proj;
          const perpDist = Math.hypot(px, py * 0.7, pz);
          if (perpDist < 1.15) {
            bestDist = proj;
            hitTargetIdx = i;
          }
        }
      }

      // 2. Check Nearby Vehicles (damage + sparks)
      if (hitTargetIdx < 0) {
        for (let i = 0; i < this.vehicles.length; i++) {
          const v = this.vehicles[i];
          const vx = v.x - this.tmpMuzzlePos.x;
          const vy = v.y + 0.9 - this.tmpMuzzlePos.y;
          const vz = v.z - this.tmpMuzzlePos.z;
          const proj = vx * nx + vy * ny + vz * nz;
          if (proj > 1.0 && proj < bestDist) {
            const perp = Math.hypot(vx - nx * proj, (vy - ny * proj) * 0.8, vz - nz * proj);
            if (perp < 1.55) {
              bestDist = proj;
              hitVehicle = v;
            }
          }
        }
      }

      this.tmpTracerEnd.set(
        this.tmpMuzzlePos.x + nx * bestDist,
        this.tmpMuzzlePos.y + ny * bestDist,
        this.tmpMuzzlePos.z + nz * bestDist
      );
      this.spawnBulletTracer(this.tmpMuzzlePos, this.tmpTracerEnd);

      if (hitTargetIdx >= 0) {
        const tgt = this.world.rangeTargets[hitTargetIdx];
        tgt.hitTimer = 1.65;
        hitRangeTarget = true;
        this.spawnParticleBurst(tgt.worldX, tgt.worldY, tgt.worldZ, 7, 0xfacc15, 3.6);
      } else if (hitVehicle) {
        hitPublicVehicle = true;
        hitVehicle.hp = Math.max(15, hitVehicle.hp - def.damage);
        this.spawnParticleBurst(this.tmpTracerEnd.x, this.tmpTracerEnd.y, this.tmpTracerEnd.z, 6, 0xf97316, 4.2);
      } else {
        this.spawnParticleBurst(this.tmpTracerEnd.x, Math.max(0.2, this.tmpTracerEnd.y), this.tmpTracerEnd.z, 3, 0xe2e8f0, 2.2);
      }
    }

    if (hitRangeTarget) {
      this.rangeScore++;
      this.happyExprTimer = 2.0;
      this.audio.playTargetDing();
      this.progression = appendTransaction(
        { ...this.progression, cash: this.progression.cash + 150, xp: this.progression.xp + 35 },
        'B18XSU Shooting Range Bullseye',
        'service',
        150,
        'wallet',
        this.clockString()
      );
      this.showNotification('BULLSEYE HIT!', `Home of B18XSU Range Score: ${this.rangeScore} (+₹150 · +35 XP)`, 'emerald');
      if (this.rangeScore >= 3) {
        this.tryUnlockAchievement('sharpshooter_odisha');
      }
    } else if (!inB18xsuCompound) {
      // Firing on public city streets startles nearby citizens and can draw police attention
      for (let i = 0; i < this.livingNpcs.length; i++) {
        const npc = this.livingNpcs[i];
        if (Math.hypot(npc.x - this.playerX, npc.z - this.playerZ) < 18 && npc.def.behavior !== 'patrol') {
          npc.startleTimer = 3.6;
        }
      }
      if (hitPublicVehicle && this.wantedLevel < 2) {
        this.raiseWantedLevel(Math.min(5, this.wantedLevel + 1), 'Public gunfire alert!');
      }
    }

    if (shot.needsReload) {
      this.triggerReloadWeapon();
    }
    this.emitHud();
  }

  private spawnBulletTracer(start: THREE.Vector3, end: THREE.Vector3): void {
    const slot = this.tracerPool[this.tracerCursor];
    this.tracerCursor = (this.tracerCursor + 1) % this.tracerPool.length;
    const dist = Math.max(0.2, start.distanceTo(end));
    this.tmpTracerMid.addVectors(start, end).multiplyScalar(0.5);
    slot.mesh.position.copy(this.tmpTracerMid);
    slot.mesh.scale.set(1, 1, Math.min(dist, 24));
    slot.mesh.lookAt(end);
    slot.mesh.visible = true;
    slot.life = slot.maxLife;
  }

  public callPhoneService(service: 'valet' | 'medic' | 'mechanic' | 'b18xsu'): { ok: boolean; message: string } {
    this.audio.playPhoneBeep();
    if (service === 'b18xsu') {
      this.teleportToB18xsu();
      return { ok: true, message: 'Arrived at Home of B18XSU in Bhubaneswar!' };
    }
    if (service === 'medic') {
      const cost = 250;
      if (this.progression.cash < cost) return { ok: false, message: `Need ₹${cost} for field ambulance` };
      this.progression = appendTransaction(
        { ...this.progression, cash: this.progression.cash - cost },
        'Field Ambulance Medic',
        'service',
        -cost,
        'wallet',
        this.clockString()
      );
      this.hp = this.maxHp;
      this.stamina = 100;
      this.audio.playChime('discover');
      this.showNotification('MEDIC ARRIVED', 'Health & Stamina restored to 100%', 'emerald');
      this.emitHud();
      return { ok: true, message: 'Field Medic restored 100% HP & Stamina!' };
    }
    if (service === 'mechanic') {
      const targetVeh = this.activeVehicle ?? this.findNearestVehicle(18);
      if (!targetVeh) return { ok: false, message: 'No vehicle within 18m to repair' };
      const cost = 300;
      if (this.progression.cash < cost) return { ok: false, message: `Need ₹${cost} for roadside mechanic` };
      this.progression = appendTransaction(
        { ...this.progression, cash: this.progression.cash - cost },
        'Roadside Mechanic Service',
        'service',
        -cost,
        'wallet',
        this.clockString()
      );
      targetVeh.hp = targetVeh.maxHp;
      targetVeh.fuel = 100;
      this.audio.playChime('cash');
      this.showNotification('MECHANIC SERVICE', 'Vehicle repaired to 100% & refueled', 'emerald');
      this.emitHud();
      return { ok: true, message: 'Vehicle repaired & refueled to 100%!' };
    }
    // Valet car delivery
    const favType = this.progression.ownedVehicles[this.progression.ownedVehicles.length - 1] ?? 'auto';
    const res = this.buyOrSummonVehicle(favType);
    return {
      ok: res.ok,
      message: res.ok ? `B18XSU Valet delivered your ${VEHICLE_CATALOG[favType].name}!` : res.message,
    };
  }

  public teleportToB18xsu(): void {
    this.audio.unlock();
    if (this.activeInterior) this.exitInterior();
    if (this.cricketState) this.exitCricket();
    this.exitVehicleIfInside();
    this.portraitMode = false;
    this.phase = 'playing';
    this.gameoverReason = null;
    this.cutsceneState = null;

    // Position right on the grand entrance driveway of Home of B18XSU with unobstructed view of the arch, 2-story villa, pool & range
    const bx = HOME_B18XSU_COORDS.x - 14.6;
    const bz = HOME_B18XSU_COORDS.z + 0.6;
    const by = Math.max(WATER_LEVEL + 0.15, getTerrainHeight(bx, bz));
    this.playerX = bx;
    this.playerZ = bz;
    this.playerY = by;
    this.playerVy = 0;
    this.playerHeading = Math.PI * 0.49; // Facing East straight through the grand entrance arch toward the mansion
    this.camYaw = Math.PI * 0.49;
    this.camPitch = 0.2;
    this.playerRig.group.position.set(bx, by, bz);
    this.playerRig.group.rotation.y = this.playerHeading;
    this.camPos.set(bx - 7.8, by + 4.8, bz - 1.0);
    this.camLook.set(HOME_B18XSU_COORDS.x - 4.0, by + 4.4, HOME_B18XSU_COORDS.z);

    this.showNotification('HOME OF B18XSU', 'Private Luxury Estate · Armory · Pool & Target Range', 'gold');
    const doc = B18XSU_DOCUMENTARY[this.progression.docLang] ?? B18XSU_DOCUMENTARY.en;
    this.voice.speak('', doc.text, 'commentary', 5.6, true, doc.spokenFallback);
    this.syncBodyState();
    this.emitHud();
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.keysHeld.clear();
    this.audio.updateLoops(false, 0, null, false, true, 0.016);
    this.syncBodyState();
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.keysHeld.clear();
    this.syncBodyState();
    this.emitHud();
  }

  public returnToTitle(): void {
    if (this.activeInterior) this.exitInterior();
    if (this.cricketState) this.exitCricket();
    this.phase = 'title';
    this.keysHeld.clear();
    this.cutsceneState = null;
    this.onOpenModal(null);
    this.syncBodyState();
    this.emitHud();
  }

  public restartAfterGameOver(): void {
    this.resetAfterGameOver();
    this.phase = 'playing';
    this.gameoverReason = null;
    this.syncBodyState();
    this.emitHud();
  }

  private resetAfterGameOver(): void {
    if (this.activeInterior) this.exitInterior();
    if (this.cricketState) this.exitCricket();
    this.exitVehicleIfInside();
    this.hp = this.maxHp;
    this.stamina = 100;
    this.wantedLevel = 0;
    this.wantedCooldown = 0;
    this.bustedTimer = 0;
    this.playerX = -10;
    this.playerZ = 34;
    this.playerY = getTerrainHeight(this.playerX, this.playerZ);
    this.playerHeading = Math.PI * 0.5;
    const fee = Math.min(400, this.progression.cash);
    this.progression = appendTransaction(
      { ...this.progression, cash: Math.max(0, this.progression.cash - fee) },
      'Capital Hospital Recovery / Bail',
      'service',
      -fee,
      'wallet',
      this.clockString()
    );
    this.showNotification('RECOVERED AT SAFE HOUSE', `Hospital / Bail fee: ₹${fee}`, 'crimson');
  }

  public setTouchInput(partial: Partial<TouchInputState>): void {
    this.touchInput = { ...this.touchInput, ...partial };
  }

  public triggerAction(action: 'interact' | 'jump' | 'horn' | 'skipCutscene'): void {
    this.audio.unlock();
    if (action === 'skipCutscene' && this.cutsceneState) {
      this.cutsceneState = null;
      this.emitHud();
      return;
    }
    if (this.phase !== 'playing') return;
    if (this.cricketState?.active) {
      if (action === 'jump' || action === 'interact') this.swingCricketBat();
      return;
    }
    if (action === 'interact') this.handleInteractAction();
    else if (action === 'jump') this.jumpBufferTimer = 0.14;
    else if (action === 'horn') this.triggerHorn();
  }

  public setGpsTarget(x: number, z: number, label: string): void {
    this.gpsTarget = { x, z, label };
    this.showNotification('GPS ROUTE SET', label, 'gold');
    this.emitHud();
  }

  public clearGpsTarget(): void {
    this.gpsTarget = null;
    this.emitHud();
  }

  public fastTravelTo(landmarkId: string): void {
    if (this.activeInterior) this.exitInterior();
    if (this.cricketState) this.exitCricket();
    const lm = ODISHA_LANDMARKS.find((l) => l.id === landmarkId);
    const bldg = ENTERABLE_BUILDINGS.find((b) => b.id === landmarkId);
    const target = lm
      ? lm.id === 'kapilash'
        ? { x: KAPILASH_HILL.foothillGateX + 2.5, z: KAPILASH_HILL.foothillGateZ, name: `${lm.name} (Barabanka Gate)` }
        : { x: lm.x + (lm.category === 'temple' ? 12 : 4), z: lm.z + 8, name: lm.name }
      : bldg
        ? { x: bldg.x + bldg.doorOffsetX, z: bldg.z + bldg.doorOffsetZ, name: bldg.name }
        : null;
    if (!target) return;

    this.exitVehicleIfInside();
    this.playerX = THREE.MathUtils.clamp(target.x, -PLAYABLE_LIMIT, PLAYABLE_LIMIT);
    this.playerZ = THREE.MathUtils.clamp(target.z, -PLAYABLE_LIMIT, PLAYABLE_LIMIT);
    this.playerY = Math.max(WATER_LEVEL + 0.15, getTerrainHeight(this.playerX, this.playerZ));
    if (lm?.id === 'kapilash') {
      this.playerHeading = -Math.PI * 0.5;
      this.camYaw = -Math.PI * 0.5;
    }
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;
    this.camPos.set(
      this.playerX - Math.sin(this.camYaw) * 8,
      this.playerY + 4.8,
      this.playerZ - Math.cos(this.camYaw) * 8
    );
    this.camLook.set(this.playerX, this.playerY + 1.5, this.playerZ);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.checkDiscoveries();
    this.showNotification('ARRIVED IN ODISHA', target.name, 'emerald');
    this.emitHud();
  }

  public teleportToKapilash(summit = false): void {
    if (this.activeInterior) this.exitInterior();
    if (this.cricketState) this.exitCricket();
    this.exitVehicleIfInside();

    if (summit) {
      // Positioned on the West rim of Kapilash Summit courtyard overlooking the entire Shree Chandrasekhar Mandir & Golden Trishul
      this.playerX = KAPILASH_HILL.x - 9.4;
      this.playerZ = KAPILASH_HILL.z + 0.6;
      this.playerY = getTerrainHeight(this.playerX, this.playerZ);
      this.playerHeading = Math.PI * 0.5; // Facing East straight at Torana Gate, Nandi, Shikhara & Trishul
      this.camYaw = Math.PI * 0.5;
      this.camPitch = 0.08;
      this.camPos.set(this.playerX - 5.2, this.playerY + 2.5, this.playerZ + 0.6);
      this.camLook.set(KAPILASH_HILL.x + 2, this.playerY + 5.0, KAPILASH_HILL.z);
    } else {
      // Positioned cleanly on Kapilash Foothill Approach looking West past parked SUV/Bike & Welcome Arch straight up all 12 Barabanka bends!
      this.playerX = KAPILASH_HILL.foothillGateX + 9.2;
      this.playerZ = KAPILASH_HILL.foothillGateZ + 0.3;
      this.playerY = getTerrainHeight(this.playerX, this.playerZ);
      this.playerHeading = -Math.PI * 0.5; // Facing West directly toward Kapilash Hill & Barabanka Arch
      this.camYaw = -Math.PI * 0.5;
      this.camPitch = 0.06;
      this.camPos.set(this.playerX + 5.2, this.playerY + 2.6, this.playerZ + 0.4);
      this.camLook.set(KAPILASH_HILL.x, this.playerY + 7.0, KAPILASH_HILL.z);
    }
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;
    this.portraitMode = false;
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.lastBarabankaBend = summit ? 12 : 0;
    this.checkDiscoveries();
    this.emitHud();
  }

  public togglePortraitCamera(): void {
    if (this.activeVehicle || this.activeInterior || this.cricketState?.active) return;
    this.portraitMode = !this.portraitMode;
    this.emitHud();
  }

  public teleportToPortrait(): void {
    if (this.activeInterior) this.exitInterior();
    if (this.cricketState) this.exitCricket();
    this.exitVehicleIfInside();
    // Place Arjun cleanly in warm golden-afternoon key sunlight on Janpath for crisp AAA portrait inspection
    this.timeOfDay = 15.6;
    this.weather = 'clear';
    this.rainMesh.visible = false;
    this.playerX = -1.2;
    this.playerZ = 14.5;
    this.playerY = getTerrainHeight(this.playerX, this.playerZ);
    this.playerHeading = -0.32; // Facing into golden afternoon 3/4 Rembrandt key light with cool rim edge
    this.portraitMode = true;
    this.isBlinking = false;
    this.blinkProgress = 0;
    this.nextBlinkIn = 4.2;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;
    const sinH = Math.sin(this.playerHeading);
    const cosH = Math.cos(this.playerHeading);
    this.camPos.set(
      this.playerX + sinH * 0.92 + cosH * 0.16,
      this.playerY + 1.66,
      this.playerZ + cosH * 0.92 - sinH * 0.16
    );
    this.camLook.set(this.playerX, this.playerY + 1.56, this.playerZ);
    this.camera.fov = 38;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.updateAtmosphere();
    this.emitHud();
  }

  public triggerFriendlyWave(): void {
    if (this.activeVehicle) {
      this.triggerHorn();
      return;
    }
    this.audio.unlock();
    this.happyExprTimer = 3.4;
    this.emoteWaveTimer = 2.4;
    this.audio.playChime('discover');

    let greetedCount = 0;
    for (let i = 0; i < this.livingNpcs.length; i++) {
      const npc = this.livingNpcs[i];
      const d = Math.hypot(npc.x - this.playerX, npc.z - this.playerZ);
      if (d < 13) {
        npc.heading = Math.atan2(this.playerX - npc.x, this.playerZ - npc.z);
        npc.reactionTimer = 3.4;
        npc.startleTimer = 0;
        greetedCount++;
      }
    }
    this.showNotification(
      'NAMASKAR ODISHA!',
      greetedCount > 0 ? `Arjun waved! ${greetedCount} nearby citizen${greetedCount > 1 ? 's' : ''} greeted back` : 'Arjun shared a friendly Namaskar wave',
      'emerald'
    );
    this.voice.speak('', 'Warm greetings ripple across the avenue as neighbors share smiles along the sunlit pavement.', 'npc', 3.8, true);
    this.emitHud();
  }

  // --- WALKABLE 3D INTERIORS ---

  public enterBuilding(buildingId: string): boolean {
    const def = ENTERABLE_BUILDINGS.find((b) => b.id === buildingId);
    if (!def) return false;
    if (this.activeInterior) this.exitInterior();
    if (this.cricketState) this.exitCricket();
    this.exitVehicleIfInside();

    const interiorScene = buildWalkableInterior(def, this.textures);
    this.scene.add(interiorScene.group);
    this.interiorScene = interiorScene;

    const returnX = def.x + def.doorOffsetX;
    const returnZ = def.z + def.doorOffsetZ;
    this.activeInterior = {
      buildingId: def.id,
      interiorType: def.interiorType,
      name: def.name,
      staffName: def.staffName,
      staffProfession: def.staffProfession,
      returnX,
      returnZ,
    };

    this.playerX = interiorScene.spawnPos.x;
    this.playerZ = interiorScene.spawnPos.z;
    this.playerY = INTERIOR_BASE_Y;
    this.playerVy = 0;
    this.playerHeading = Math.PI; // Facing North toward the counter & staff
    this.camYaw = Math.PI;
    this.camPitch = 0.22;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;
    this.camPos.set(this.playerX, INTERIOR_BASE_Y + 2.8, this.playerZ + 3.4);
    this.camLook.set(0, INTERIOR_BASE_Y + 1.6, -2.5);
    this.rainMesh.visible = false;

    this.audio.playChime('discover');
    if (def.interiorType === 'b18xsu_home') {
      this.tryUnlockAchievement('b18xsu_homeowner');
      const doc = B18XSU_DOCUMENTARY[this.progression.docLang] ?? B18XSU_DOCUMENTARY.en;
      this.voice.speak('', doc.text, 'commentary', 5.2, true, doc.spokenFallback);
      this.showNotification('HOME OF B18XSU', 'Welcome home! Step to the desk for Armory, Rest & Garage', 'gold');
    } else {
      this.showNotification(`ENTERED ${def.name.toUpperCase()}`, `Walk to ${def.staffName} (${def.staffProfession})`, 'gold');
    }
    this.emitHud();
    return true;
  }

  public exitInterior(): void {
    if (!this.activeInterior) return;
    const retX = this.activeInterior.returnX;
    const retZ = this.activeInterior.returnZ;
    if (this.interiorScene) {
      this.scene.remove(this.interiorScene.group);
      this.interiorScene.dispose();
      this.interiorScene = null;
    }
    const def = ENTERABLE_BUILDINGS.find((b) => b.id === this.activeInterior?.buildingId);
    const streetYaw = def && def.doorOffsetX > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    this.activeInterior = null;
    this.onOpenModal(null);

    this.playerX = retX;
    this.playerZ = retZ;
    this.playerY = Math.max(WATER_LEVEL + 0.15, getTerrainHeight(retX, retZ));
    this.playerVy = 0;
    this.playerHeading = streetYaw;
    this.camYaw = streetYaw;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = streetYaw;
    this.camPos.set(this.playerX + Math.sin(streetYaw) * 6.5, this.playerY + 3.8, this.playerZ + Math.cos(streetYaw) * 6.5);
    this.rainMesh.visible = this.weather === 'monsoon';
    this.showNotification('EXITED TO ODISHA', 'Back on the streets', 'emerald');
    this.emitHud();
  }

  // --- ECONOMY, BANK, INVENTORY, BARBER, HOTEL, PUBLIC TRANSPORT, FESTIVALS, CRICKET ---

  public bankDepositFunds(amount: number): { ok: boolean; message: string } {
    const res = bankDeposit(this.progression, amount, this.clockString());
    if (!res.ok) return { ok: false, message: res.reason ?? 'Deposit failed' };
    this.progression = res.next;
    this.audio.playChime('cash');
    this.saveGameToStorage(true);
    this.showNotification('BANK DEPOSIT', `Deposited ₹${Math.round(amount).toLocaleString()} to State Bank`, 'emerald');
    this.emitHud();
    return { ok: true, message: `Deposited ₹${Math.round(amount).toLocaleString()}!` };
  }

  public bankWithdrawFunds(amount: number): { ok: boolean; message: string } {
    const res = bankWithdraw(this.progression, amount, this.clockString());
    if (!res.ok) return { ok: false, message: res.reason ?? 'Withdrawal failed' };
    this.progression = res.next;
    this.audio.playChime('cash');
    this.saveGameToStorage(true);
    this.showNotification('ATM WITHDRAWAL', `Withdrew ₹${Math.round(amount).toLocaleString()} to wallet`, 'gold');
    this.emitHud();
    return { ok: true, message: `Withdrew ₹${Math.round(amount).toLocaleString()}!` };
  }

  public buyStoreItem(itemId: string): { ok: boolean; message: string } {
    const res = buyInventoryItem(this.progression, itemId, this.clockString());
    if (!res.ok) return { ok: false, message: res.reason ?? 'Insufficient ₹ cash' };
    this.progression = res.next;
    const item = INVENTORY_CATALOG[itemId];
    this.audio.playChime('cash');
    this.saveGameToStorage(true);
    this.showNotification('PURCHASED ITEM', `${item?.name ?? itemId} added to Inventory`, 'emerald');
    this.emitHud();
    return { ok: true, message: `Bought ${item?.name ?? itemId}!` };
  }

  public useInventoryItem(itemId: string): { ok: boolean; message: string } {
    const res = consumeInventoryItem(this.progression, itemId);
    if (!res.ok || !res.item) return { ok: false, message: 'Item not in inventory' };
    const item = res.item;
    const veh = this.activeVehicle ?? this.findNearestVehicle(12);

    if (item.fuelRestore || item.vehicleRepair) {
      if (!veh) return { ok: false, message: 'Stand near or sit inside a vehicle first' };
      if (item.fuelRestore) veh.fuel = Math.min(100, veh.fuel + item.fuelRestore);
      if (item.vehicleRepair) veh.hp = Math.min(veh.maxHp, veh.hp + (veh.maxHp * item.vehicleRepair) / 100);
    }
    if (item.hpRestore) this.hp = Math.min(this.maxHp, this.hp + item.hpRestore);
    if (item.staminaRestore) this.stamina = Math.min(100, this.stamina + item.staminaRestore);

    this.progression = res.next;
    this.audio.playChime('discover');
    this.saveGameToStorage(true);
    this.showNotification('ITEM USED', item.name, 'emerald');
    this.emitHud();
    return { ok: true, message: `Used ${item.name}!` };
  }

  public buyGrooming(hair: HairStyleId, beard: BeardStyleId): { ok: boolean; message: string } {
    const hDef = HAIR_STYLES.find((h) => h.id === hair);
    const bDef = BEARD_STYLES.find((b) => b.id === beard);
    const cost = (hair !== this.progression.activeHair ? (hDef?.price ?? 0) : 0) +
      (beard !== this.progression.activeBeard ? (bDef?.price ?? 0) : 0);
    if (this.progression.cash < cost) return { ok: false, message: `Need ₹${cost} for grooming` };

    this.progression = appendTransaction(
      {
        ...this.progression,
        cash: this.progression.cash - cost,
        activeHair: hair,
        activeBeard: beard,
      },
      `Royal Barber: ${hDef?.name ?? hair}`,
      'service',
      -cost,
      'wallet',
      this.clockString()
    );
    this.playerRig.applyGrooming(hair, beard);
    this.audio.playChime('cash');
    this.saveGameToStorage(true);
    this.showNotification('FRESH LOOK!', 'Hairstyle & beard updated at Royal Barber', 'gold');
    this.emitHud();
    return { ok: true, message: cost > 0 ? `Styled for ₹${cost}!` : 'Style applied!' };
  }

  public hospitalTreatment(): { ok: boolean; message: string } {
    const cost = 200;
    if (this.progression.cash < cost) return { ok: false, message: 'Need ₹200 for Capital Hospital care' };
    this.hp = this.maxHp;
    this.stamina = 100;
    this.progression = appendTransaction(
      { ...this.progression, cash: this.progression.cash - cost },
      'Capital Hospital Full Medical Care',
      'service',
      -cost,
      'wallet',
      this.clockString()
    );
    this.audio.playChime('discover');
    this.saveGameToStorage(true);
    this.showNotification('TREATED BY DR. ANANYA', 'Health & stamina restored to 100%', 'emerald');
    this.emitHud();
    return { ok: true, message: '100% Health Restored!' };
  }

  public bookHotelSuite(): { ok: boolean; message: string } {
    const cost = 450;
    if (this.progression.cash < cost) return { ok: false, message: 'Need ₹450 for Swosti Grand Suite' };
    this.hp = this.maxHp;
    this.stamina = 100;
    this.wantedLevel = 0;
    this.wantedCooldown = 0;
    this.timeOfDay = (this.timeOfDay + 8) % 24;
    this.updateAtmosphere();
    this.progression = appendTransaction(
      { ...this.progression, cash: this.progression.cash - cost },
      'Swosti Grand Hotel Luxury Stay',
      'service',
      -cost,
      'wallet',
      this.clockString()
    );
    this.saveGameToStorage(true);
    this.audio.playChime('discover');
    this.showNotification('LUXURY STAY COMPLETE', 'Rested 8h · Wanted cleared · Progress saved', 'gold');
    this.emitHud();
    return { ok: true, message: 'Rested, healed & game saved!' };
  }

  public bookPublicTransport(routeId: string): { ok: boolean; message: string } {
    const route = PUBLIC_TRANSPORT_ROUTES.find((r) => r.id === routeId);
    if (!route) return { ok: false, message: 'Route not found' };
    if (this.progression.cash < route.fare) return { ok: false, message: `Need ₹${route.fare} ticket fare` };
    this.progression = appendTransaction(
      { ...this.progression, cash: this.progression.cash - route.fare },
      `Mo Bus / Rail Ticket: ${route.name}`,
      'service',
      -route.fare,
      'wallet',
      this.clockString()
    );
    this.fastTravelTo(route.landmarkId);
    this.audio.playChime('cash');
    this.saveGameToStorage(true);
    return { ok: true, message: `Arrived via ${route.name}!` };
  }

  public refuelNearbyVehicle(): { ok: boolean; message: string } {
    const veh = this.activeVehicle ?? this.findNearestVehicle(12);
    if (!veh) return { ok: false, message: 'Bring a vehicle to the IndianOil pump' };
    const cost = 220;
    if (this.progression.cash < cost) return { ok: false, message: 'Need ₹220 for full tank' };
    veh.fuel = 100;
    this.progression = appendTransaction(
      { ...this.progression, cash: this.progression.cash - cost },
      `IndianOil Full Tank (${VEHICLE_CATALOG[veh.type].name})`,
      'fuel',
      -cost,
      'wallet',
      this.clockString()
    );
    this.audio.playChime('cash');
    this.saveGameToStorage(true);
    this.showNotification('TANK FULL!', `${VEHICLE_CATALOG[veh.type].name} refueled to 100%`, 'emerald');
    this.emitHud();
    return { ok: true, message: 'Refueled to 100%!' };
  }

  public setFestivalMode(mode: FestivalMode): void {
    this.progression = { ...this.progression, festivalMode: mode };
    this.world.festivalChariot.visible = mode === 'rath_yatra';
    this.world.diwaliLightsGroup.visible = mode === 'diwali';
    if (mode === 'diwali' && this.timeOfDay > 7 && this.timeOfDay < 18.5) {
      this.timeOfDay = 20.5;
    } else if (mode === 'rath_yatra' && (this.timeOfDay < 7 || this.timeOfDay > 18)) {
      this.timeOfDay = 10.5;
    }
    this.updateAtmosphere();
    this.audio.playChime('mission');
    const title =
      mode === 'rath_yatra'
        ? 'RATH YATRA FESTIVAL ACTIVE!'
        : mode === 'diwali'
          ? 'ODISHA DIWALI LIGHTS ACTIVE!'
          : 'FESTIVAL DECOR CLEARED';
    this.showNotification(title, 'Visit Janpath Boulevard to celebrate', 'gold');
    this.saveGameToStorage(true);
    this.emitHud();
  }

  // --- PLAYABLE BARABATI STREET CRICKET ---

  public startCricket(): void {
    if (this.activeInterior) this.exitInterior();
    this.exitVehicleIfInside();
    const cx = this.world.cricketPos.x;
    const cz = this.world.cricketPos.z;
    this.playerX = cx;
    this.playerZ = cz + 6.4;
    this.playerY = getTerrainHeight(this.playerX, this.playerZ);
    this.playerHeading = Math.PI; // Facing North toward bowler
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;

    this.cricketState = {
      active: true,
      ballsLeft: 6,
      runs: 0,
      ballProgress: 0,
      lastShotText: 'GET READY — PRESS [SPACE] OR SWING WHEN BALL ENTERS GREEN ZONE!',
      readyToSwing: true,
    };
    this.cricketSwingCooldown = 0;
    this.cricketBetweenBallsTimer = 0.6;
    this.world.cricketBall.position.set(0, 1.1, -6.5);
    this.audio.playChime('discover');
    this.emitHud();
  }

  public swingCricketBat(): void {
    if (!this.cricketState || !this.cricketState.active || !this.cricketState.readyToSwing) return;
    const result = evaluateCricketSwing(this.cricketState.ballProgress);
    this.cricketState.readyToSwing = false;
    this.cricketState.runs += result.runs;
    this.cricketState.ballsLeft -= 1;
    this.cricketState.lastShotText = result.label;
    this.cricketBetweenBallsTimer = 1.25;

    // Swing animation burst + realistic cricket crack & stadium commentary
    this.playerRig.rightArm.rotation.x = -2.2;
    this.playerRig.leftArm.rotation.x = -1.9;
    this.audio.playCricketCrack(result.runs);
    if (result.runs >= 6) {
      this.spawnParticleBurst(this.playerX, this.playerY + 1.4, this.playerZ - 1.5, 22, 0xfacc15, 8);
      this.voice.speak('Barabati Commentator', 'MASSIVE SIX over mid-wicket! The Barabati crowd erupts!', 'commentary', 3.6, true);
    } else if (result.runs >= 4) {
      this.spawnParticleBurst(this.playerX, this.playerY + 1.4, this.playerZ - 1.5, 16, 0x86efac, 6.5);
      this.voice.speak('Barabati Commentator', 'Crisp boundary FOUR racing across the turf!', 'commentary', 3.2, true);
    } else if (result.runs === 0) {
      this.audio.playImpact(0.25);
    }

    if (this.cricketState.ballsLeft <= 0) {
      const payout = this.cricketState.runs * 50;
      const xpGain = 80 + this.cricketState.runs * 15;
      if (payout > 0) {
        this.progression = appendTransaction(
          { ...this.progression, cash: this.progression.cash + payout, xp: this.progression.xp + xpGain },
          `Barabati Cricket Prize (${this.cricketState.runs} Runs)`,
          'mission',
          payout,
          'wallet',
          this.clockString()
        );
        this.saveGameToStorage(true);
      }
      this.showNotification(
        `OVER COMPLETE: ${this.cricketState.runs} RUNS!`,
        `Earned ₹${payout.toLocaleString()} & +${xpGain} XP`,
        'emerald'
      );
      const finalRuns = this.cricketState.runs;
      this.cricketState.lastShotText = `OVER COMPLETE! ${finalRuns} RUNS (+₹${payout})`;
      window.setTimeout(() => {
        if (this.cricketState && this.cricketState.ballsLeft <= 0) {
          this.exitCricket();
        }
      }, 1500);
    }
    this.emitHud();
  }

  public exitCricket(): void {
    this.cricketState = null;
    this.world.cricketBall.position.set(0, 1.0, -6.5);
    this.emitHud();
  }

  private updateCricket(dt: number): void {
    if (!this.cricketState || !this.cricketState.active) return;
    if (this.cricketState.ballsLeft <= 0) return;

    if (this.cricketBetweenBallsTimer > 0) {
      this.cricketBetweenBallsTimer -= dt;
      if (this.cricketBetweenBallsTimer <= 0) {
        this.cricketState.ballProgress = 0;
        this.cricketState.readyToSwing = true;
      }
      return;
    }

    this.cricketState.ballProgress += dt * 0.85;
    const p = this.cricketState.ballProgress;
    // Animate cricket ball bowling with authentic pitch bounce
    const localZ = -6.5 + p * 13.4;
    const bounceY = p < 0.72 ? 1.5 - (p / 0.72) * 1.25 : 0.25 + Math.sin(((p - 0.72) / 0.45) * Math.PI) * 1.05;
    this.world.cricketBall.position.set(0, Math.max(0.22, bounceY), localZ);

    if (p >= 1.28 && this.cricketState.readyToSwing) {
      // Missed ball passes stumps
      this.cricketState.readyToSwing = false;
      this.cricketState.ballsLeft -= 1;
      this.cricketState.lastShotText = 'DOT BALL — TOO LATE!';
      this.cricketBetweenBallsTimer = 1.0;
      if (this.cricketState.ballsLeft <= 0) {
        const payout = this.cricketState.runs * 50;
        if (payout > 0) {
          this.progression = appendTransaction(
            { ...this.progression, cash: this.progression.cash + payout },
            `Barabati Cricket Prize (${this.cricketState.runs} Runs)`,
            'mission',
            payout,
            'wallet',
            this.clockString()
          );
          this.saveGameToStorage(true);
        }
        this.showNotification(`OVER COMPLETE: ${this.cricketState.runs} RUNS`, `Prize: ₹${payout}`, 'gold');
        window.setTimeout(() => this.exitCricket(), 1400);
      }
      this.emitHud();
    }
  }

  // --- MISSIONS, GARAGE, OUTFITS, HOUSES ---

  public startMission(missionId: string, withCutscene = true): void {
    const m = ODISHA_MISSIONS.find((x) => x.id === missionId);
    if (!m) return;
    if (this.activeInterior) this.exitInterior();
    this.activeMission = m;
    this.missionStepIndex = 0;
    this.missionTimer = m.timeLimitSec ?? null;
    const step = m.steps[0];
    this.gpsTarget = { x: step.targetX, z: step.targetZ, label: m.title };

    if (withCutscene) {
      this.cutsceneTimer = 0;
      this.cutsceneDuration = 5.4;
      this.lastCutsceneLineIdx = 0;
      this.cutsceneState = {
        active: true,
        missionTitle: m.cutsceneTitle,
        speaker: m.giver,
        line: m.cutsceneLines[0],
        progress: 0,
      };
      this.voice.speak(m.giver, m.cutsceneLines[0], 'story', 4.5, true);
    }
    this.showNotification(m.category === 'job' ? 'SHIFT STARTED' : 'MISSION STARTED', m.title, 'gold');
    this.emitHud();
  }

  public cancelMission(): void {
    this.activeMission = null;
    this.missionTimer = null;
    this.cutsceneState = null;
    this.emitHud();
  }

  public buyOrEquipOutfit(outfitId: OutfitId): { ok: boolean; message: string } {
    const wasOwned = this.progression.ownedOutfits.includes(outfitId);
    const res = purchaseOutfit(this.progression, outfitId, this.clockString());
    if (!res.ok) return { ok: false, message: res.reason ?? 'Not enough ₹ cash' };
    this.progression = res.next;
    this.playerRig.applyOutfit(outfitId);
    this.audio.playChime('cash');
    if (!wasOwned) {
      this.tryUnlockAchievement('sambalpuri_style');
      this.showNotification('OUTFIT PURCHASED', 'Equipped at Sambalpuri Bastra', 'gold');
    } else {
      this.showNotification('OUTFIT EQUIPPED', 'Looking sharp on Janpath!', 'emerald');
    }
    this.saveGameToStorage(true);
    this.emitHud();
    return { ok: true, message: wasOwned ? 'Equipped!' : 'Purchased & Equipped!' };
  }

  public buyOrSummonVehicle(type: VehicleType): { ok: boolean; message: string } {
    const wasOwned = this.progression.ownedVehicles.includes(type);
    const res = purchaseVehicle(this.progression, type, this.clockString());
    if (!res.ok) return { ok: false, message: res.reason ?? 'Not enough ₹ cash' };
    this.progression = res.next;

    const baseX = this.activeInterior ? this.activeInterior.returnX : this.playerX;
    const baseZ = this.activeInterior ? this.activeInterior.returnZ : this.playerZ;
    const sx = THREE.MathUtils.clamp(baseX + Math.sin(this.playerHeading) * 5.5, -PLAYABLE_LIMIT, PLAYABLE_LIMIT);
    const sz = THREE.MathUtils.clamp(baseZ + Math.cos(this.playerHeading) * 5.5, -PLAYABLE_LIMIT, PLAYABLE_LIMIT);
    this.addVehicleActor(`owned_${Date.now()}`, type, sx, sz, this.playerHeading, false, false, 0);
    this.audio.playChime('cash');
    this.saveGameToStorage(true);
    this.showNotification(
      wasOwned ? 'VEHICLE DELIVERED' : 'VEHICLE PURCHASED',
      `${VEHICLE_CATALOG[type].name} parked outside!`,
      'emerald'
    );
    this.emitHud();
    return { ok: true, message: `${VEHICLE_CATALOG[type].name} delivered outside!` };
  }

  public buyOrRestHouse(houseId: string): { ok: boolean; message: string } {
    const wasOwned = this.progression.ownedHouses.includes(houseId);
    if (!wasOwned) {
      const res = purchaseHouse(this.progression, houseId, this.clockString());
      if (!res.ok) return { ok: false, message: res.reason ?? 'Insufficient ₹ funds' };
      this.progression = res.next;
      this.audio.playChime('mission');
      this.showNotification('PROPERTY ACQUIRED', 'You now own this Odisha house!', 'gold');
      this.saveGameToStorage(true);
      this.emitHud();
      return { ok: true, message: 'Property Purchased & Saved!' };
    }
    this.hp = this.maxHp;
    this.wantedLevel = 0;
    this.wantedCooldown = 0;
    this.timeOfDay = (this.timeOfDay + 6) % 24;
    this.updateAtmosphere();
    this.saveGameToStorage();
    this.audio.playChime('discover');
    this.showNotification('RESTED & SAVED', 'Health full · Wanted heat cleared', 'emerald');
    this.emitHud();
    return { ok: true, message: 'Rested, healed & saved!' };
  }

  public buyChaiHeal(): { ok: boolean; message: string } {
    const cost = 150;
    if (this.progression.cash < cost) return { ok: false, message: 'Need ₹150 for Chai & Dahibara' };
    this.progression = appendTransaction(
      { ...this.progression, cash: this.progression.cash - cost },
      'Masala Chai & Cuttack Dahibara',
      'shop',
      -cost,
      'wallet',
      this.clockString()
    );
    this.hp = this.maxHp;
    this.stamina = 100;
    this.audio.playChime('cash');
    this.saveGameToStorage(true);
    this.showNotification('REFRESHED!', 'Hot Masala Chai & Dahibara · Full HP', 'emerald');
    this.emitHud();
    return { ok: true, message: 'Full Health Restored!' };
  }

  public repairNearbyVehicle(): { ok: boolean; message: string } {
    const target = this.activeVehicle ?? this.findNearestVehicle(15);
    if (!target) return { ok: false, message: 'Park a vehicle outside Kalinga Motors' };
    if (this.progression.cash < 300) return { ok: false, message: 'Need ₹300 for full repair' };
    this.progression = appendTransaction(
      { ...this.progression, cash: this.progression.cash - 300 },
      `Kalinga Motors Repair (${VEHICLE_CATALOG[target.type].name})`,
      'service',
      -300,
      'wallet',
      this.clockString()
    );
    target.hp = target.maxHp;
    target.fuel = 100;
    this.audio.playChime('cash');
    this.saveGameToStorage(true);
    this.showNotification('VEHICLE REPAIRED', `${VEHICLE_CATALOG[target.type].name} 100% HP & Fuel`, 'emerald');
    this.emitHud();
    return { ok: true, message: 'Repaired & topped up fuel!' };
  }

  public setTimeOfDay(hour: number): void {
    this.timeOfDay = ((hour % 24) + 24) % 24;
    this.updateAtmosphere();
    this.emitHud();
  }

  public setWeather(mode: WeatherMode): void {
    this.weather = mode;
    this.rainMesh.visible = mode === 'monsoon' && !this.activeInterior;
    this.updateAtmosphere();
    this.emitHud();
  }

  public setGraphicsQuality(q: GraphicsQuality): void {
    this.quality = q;
    if (!this.isSoftwareGl) {
      const pr = q === 'high' ? Math.min(window.devicePixelRatio, 2) : q === 'medium' ? 1.25 : 0.9;
      this.renderer.setPixelRatio(pr);
      this.renderer.shadowMap.enabled = q !== 'low';
      this.sunLight.castShadow = q !== 'low';
    }
    this.camera.far = q === 'high' ? 480 : q === 'medium' ? 320 : 210;
    this.camera.updateProjectionMatrix();
    this.emitHud();
  }

  public toggleMute(): boolean {
    const m = this.audio.toggleMute();
    this.voice.setMuted(m);
    this.emitHud();
    return m;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public hasSaveData(): boolean {
    try {
      return parseSaveData(localStorage.getItem(SAVE_STORAGE_KEY)) !== null;
    } catch {
      return false;
    }
  }

  public getSavePayload(): SaveData {
    const sx = this.activeInterior ? this.activeInterior.returnX : this.playerX;
    const sz = this.activeInterior ? this.activeInterior.returnZ : this.playerZ;
    return buildSavePayload(this.progression, sx, sz, this.timeOfDay, this.weather);
  }

  public saveGameToStorage(silent = false): boolean {
    try {
      const payload = this.getSavePayload();
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
      if (this.onCloudSync) {
        this.onCloudSync(payload, getRankFromXp(this.progression.xp));
      }
      if (!silent) {
        this.showNotification('GAME SAVED', 'Odisha progress synced to local & cloud', 'emerald');
        this.emitHud();
      }
      return true;
    } catch {
      return false;
    }
  }

  public applySaveData(parsed: SaveData, sourceLabel = 'SAVE LOADED'): boolean {
    if (this.activeInterior) this.exitInterior();
    this.exitVehicleIfInside();
    this.progression = {
      cash: parsed.cash,
      bankBalance: parsed.bankBalance,
      xp: parsed.xp,
      activeOutfit: parsed.activeOutfit,
      activeHair: parsed.activeHair,
      activeBeard: parsed.activeBeard,
      ownedOutfits: parsed.ownedOutfits,
      ownedVehicles: parsed.ownedVehicles,
      ownedHouses: parsed.ownedHouses,
      ownedWeapons: parsed.ownedWeapons ?? ['unarmed', 'pistol'],
      activeWeapon: parsed.activeWeapon ?? 'unarmed',
      weaponAmmo: parsed.weaponAmmo ?? createDefaultWeaponAmmo(),
      docLang: parsed.docLang ?? 'en',
      discoveredIds: parsed.discoveredIds,
      completedMissionIds: parsed.completedMissionIds,
      unlockedAchievements: parsed.unlockedAchievements,
      inventory: parsed.inventory,
      transactions: parsed.transactions,
      festivalMode: parsed.festivalMode,
      stuntsCompleted: parsed.stuntsCompleted ?? 0,
    };
    this.voice.setLanguage(this.progression.docLang);
    this.playerX = parsed.playerX;
    this.playerZ = parsed.playerZ;
    this.playerY = Math.max(WATER_LEVEL + 0.15, getTerrainHeight(this.playerX, this.playerZ));
    this.playerRig.applyOutfit(this.progression.activeOutfit);
    this.playerRig.applyGrooming(this.progression.activeHair, this.progression.activeBeard);
    this.playerRig.setEquippedItem(this.phoneHeld ? 'phone' : this.progression.activeWeapon);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.timeOfDay = parsed.timeOfDay;
    this.weather = parsed.weather;
    this.world.festivalChariot.visible = parsed.festivalMode === 'rath_yatra';
    this.world.diwaliLightsGroup.visible = parsed.festivalMode === 'diwali';
    this.rainMesh.visible = this.weather === 'monsoon';
    this.updateAtmosphere();
    this.showNotification(
      sourceLabel,
      `Wallet ₹${parsed.cash.toLocaleString()} · Bank ₹${parsed.bankBalance.toLocaleString()}`,
      'gold'
    );
    this.emitHud();
    return true;
  }

  public loadGameFromStorage(): boolean {
    try {
      const parsed: SaveData | null = parseSaveData(localStorage.getItem(SAVE_STORAGE_KEY));
      if (!parsed) return false;
      return this.applySaveData(parsed, 'SAVE LOADED');
    } catch {
      return false;
    }
  }

  // --- SIMULATION TICK ---

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastFrameMs) / 1000);
    this.lastFrameMs = now;
    const dt = Math.min(rawDt, 0.05);

    this.elapsedTime += dt;

    if (this.phase === 'intro') {
      this.updateWorldAmbient(dt);
      this.updateIntroCamera(dt);
    } else if (this.phase === 'title') {
      this.updateWorldAmbient(dt);
      this.updateTitleCamera(dt);
    } else if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        this.updateCamera(dt);
      } else if (this.cutsceneState) {
        this.updateCutscene(dt);
        this.updateWorldAmbient(dt);
      } else {
        this.updateGameplay(dt);
        this.updateWorldAmbient(dt);
        this.updateCamera(dt);
      }
      this.updateParticles(dt);
      this.updateRain(dt);
      this.updateAudioLoops(dt);

      const subtitleCleared = this.voice.tick(dt);
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.11 || subtitleCleared) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }

    this.keysJustPressed.clear();
    this.renderFrame();

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateIntroCamera(dt: number): void {
    const beats = OPENING_STORY_BEATS_I18N[this.progression.docLang] ?? OPENING_STORY_BEATS_I18N.en;
    const beat = beats[this.introBeatIndex] ?? beats[0];
    this.introBeatTimer += dt;
    const p = Math.min(1, this.introBeatTimer / beat.durationSec);
    const [cx, cy, cz] = beat.camPos;
    const [lx, ly, lz] = beat.lookAt;
    const sweep = Math.sin(p * Math.PI * 0.85) * 14;
    this.camera.position.set(cx + sweep, cy + Math.sin(p * Math.PI) * 2.5, cz - p * 8);
    this.camera.lookAt(lx, ly, lz);

    if (this.introBeatTimer >= beat.durationSec) {
      this.introBeatTimer = 0;
      if (this.introBeatIndex + 1 < beats.length) {
        this.introBeatIndex++;
        const nextBeat = beats[this.introBeatIndex];
        this.voice.speak('', nextBeat.line, 'story', nextBeat.durationSec, true);
        this.emitHud();
      } else {
        this.skipIntroToTitle();
      }
    }
  }

  private updateTitleCamera(dt: number): void {
    this.titleAngle += dt * 0.13;
    const r = 42;
    const cx = -12 + Math.cos(this.titleAngle) * r;
    const cz = -6 + Math.sin(this.titleAngle) * r;
    this.camera.position.set(cx, 19 + Math.sin(this.titleAngle * 1.4) * 3, cz);
    this.camera.lookAt(-12, 6, -12);
  }

  private updateCutscene(dt: number): void {
    if (!this.cutsceneState || !this.activeMission) return;
    this.cutsceneTimer += dt;
    const p = Math.min(1, this.cutsceneTimer / this.cutsceneDuration);
    const lineIdx = p < 0.48 ? 0 : Math.min(this.activeMission.cutsceneLines.length - 1, 1);
    if (lineIdx !== this.lastCutsceneLineIdx) {
      this.lastCutsceneLineIdx = lineIdx;
      this.voice.speak(this.activeMission.giver, this.activeMission.cutsceneLines[lineIdx], 'story', 4.5, true);
    }
    this.cutsceneState = {
      ...this.cutsceneState,
      line: this.activeMission.cutsceneLines[lineIdx],
      progress: p,
    };

    const [cx, cy, cz] = this.activeMission.cutsceneCamPos;
    const [lx, ly, lz] = this.activeMission.cutsceneLookAt;
    const pan = Math.sin(p * Math.PI) * 7;
    this.camera.position.set(cx + pan, cy, cz);
    this.camera.lookAt(lx, ly, lz);

    if (this.keysJustPressed.has('Space') || this.keysJustPressed.has('Enter') || p >= 1) {
      this.cutsceneState = null;
      this.emitHud();
    }
  }

  private updateWorldAmbient(dt: number): void {
    this.timeOfDay = (this.timeOfDay + dt * 0.045) % 24;
    this.updateAtmosphere();

    this.trainZ += dt * 16;
    if (this.trainZ > 75) this.trainZ = -95;
    this.world.trainGroup.position.z = this.trainZ;

    for (let i = 0; i < this.world.boats.length; i++) {
      const b = this.world.boats[i];
      b.mesh.position.y = WATER_LEVEL + 0.06 + Math.sin(this.elapsedTime * 1.6 + b.phase) * 0.1;
      b.mesh.rotation.z = Math.sin(this.elapsedTime * 1.3 + b.phase) * 0.04;
    }

    // Live animated water ripples on Bay of Bengal, Chilika Lake & Mahanadi
    this.world.waterMesh.position.y = WATER_LEVEL + Math.sin(this.elapsedTime * 1.1) * 0.045;
    this.world.waterRippleBump.offset.x = (this.elapsedTime * 0.04) % 1;
    this.world.waterRippleBump.offset.y = (this.elapsedTime * 0.028) % 1;

    // Keep atmospheric sky dome & cumulus cloud layer drifting smoothly over Odisha
    this.world.skyDome.position.set(this.camera.position.x, 0, this.camera.position.z);
    this.world.cloudsGroup.rotation.y += dt * 0.0045;
    this.world.cloudsGroup.position.set(this.camera.position.x * 0.25, 0, this.camera.position.z * 0.25);

    // Gentle Rath Yatra Chariot procession sway along Janpath
    if (this.world.festivalChariot.visible) {
      this.world.festivalChariot.position.z = 2 + Math.sin(this.elapsedTime * 0.25) * 14;
      this.world.festivalChariot.rotation.z = Math.sin(this.elapsedTime * 2.1) * 0.02;
    }

    if (this.beaconGroup.visible) {
      this.beaconGroup.rotation.y += dt * 1.4;
    }
  }

  private updateAtmosphere(): void {
    const dayAngle = ((this.timeOfDay - 6) / 24) * Math.PI * 2;
    const sunElev = Math.sin(dayAngle);
    const sunHoriz = Math.cos(dayAngle);

    const refX = this.activeInterior ? this.activeInterior.returnX : this.playerX;
    const refZ = this.activeInterior ? this.activeInterior.returnZ : this.playerZ;
    const sunDx = sunHoriz * 75;
    const sunDy = Math.max(12, sunElev * 90 + 14);
    const sunDz = 42;
    this.sunLight.position.set(refX + sunDx, sunDy, refZ + sunDz);
    this.sunLight.target.position.set(refX, 0, refZ);
    this.sunLight.target.updateMatrixWorld();
    this.rimLight.position.set(refX - sunHoriz * 60, 34, refZ - 48);

    // Sync physical Rayleigh/Mie Sky sun direction & position around camera
    this.sky.position.set(this.camera.position.x, 0, this.camera.position.z);
    _v1.set(sunHoriz * 75, Math.max(-12, sunElev * 90 + 6), 42).normalize();
    this.sky.material.uniforms.sunPosition.value.copy(_v1);

    // Position atmospheric Sun/Moon Disk in sky (used during night/mist fallback)
    this.world.sunDisk.position.set(
      this.camera.position.x + sunHoriz * 260,
      Math.max(-25, sunElev * 240 + 25),
      this.camera.position.z + 110
    );
    const sunMat = this.world.sunDisk.material as THREE.MeshBasicMaterial;
    const skyMat = this.world.skyDome.material as THREE.MeshBasicMaterial;

    const isNight = sunElev < -0.05;
    if (this.activeInterior) {
      this.sky.visible = false;
      this.world.skyDome.visible = false;
      this.world.sunDisk.visible = false;
      this.world.cloudsGroup.visible = false;
      this.fog.density = 0.0002;
      (this.scene.background as THREE.Color).setHex(0x14100d);
      this.hemiLight.intensity = 1.02;
      this.sunLight.intensity = 0.35;
      this.rimLight.intensity = 0.25;
      return;
    }

    const usePhysicalSky = !isNight && this.weather === 'clear';
    this.sky.visible = usePhysicalSky;
    this.world.skyDome.visible = !usePhysicalSky;
    this.world.sunDisk.visible = !usePhysicalSky && this.weather !== 'monsoon';
    this.world.cloudsGroup.visible = true;
    this.rimLight.intensity = isNight ? 0.24 : this.weather === 'monsoon' ? 0.38 : 0.62;

    // Dynamic Monsoon wet-road specular sheen
    if (this.weather === 'monsoon') {
      this.world.roadMaterial.roughness = 0.14;
      this.world.roadMaterial.metalness = 0.44;
      _fogColor.copy(_skyMonsoon).lerp(_skyNight, isNight ? 0.65 : 0.0);
      skyMat.color.setHex(isNight ? 0x263244 : 0x6c7f92);
      this.sunLight.intensity = isNight ? 0.38 : 1.05;
      this.hemiLight.intensity = isNight ? 0.46 : 0.72;
      this.fog.density = 0.0078;
    } else if (this.weather === 'mist') {
      this.world.roadMaterial.roughness = 0.58;
      this.world.roadMaterial.metalness = 0.12;
      _fogColor.copy(_skyDay).lerp(_skyDawn, 0.32);
      if (isNight) _fogColor.lerp(_skyNight, 0.72);
      skyMat.color.setHex(isNight ? 0x2a3550 : 0xd6cfc2);
      sunMat.color.setHex(0xffe0a3);
      this.sunLight.intensity = isNight ? 0.4 : 1.42;
      this.hemiLight.intensity = isNight ? 0.44 : 0.8;
      this.fog.density = 0.0095;
    } else {
      this.world.roadMaterial.roughness = 0.84;
      this.world.roadMaterial.metalness = 0.06;
      if (sunElev > 0.25) {
        const goldenBlend = THREE.MathUtils.clamp((0.68 - sunElev) / 0.43, 0, 1);
        _fogColor.copy(_skyDay).lerp(_skyDawn, goldenBlend * 0.2);
        this.sky.material.uniforms.turbidity.value = 1.6 + goldenBlend * 1.1;
        this.sky.material.uniforms.rayleigh.value = 1.05 + goldenBlend * 0.45;
        this.sunLight.color.setHex(goldenBlend > 0.35 ? 0xffdfb0 : 0xfff0d4);
        this.sunLight.intensity = 2.45 + goldenBlend * 0.2;
        this.hemiLight.intensity = 0.82;
      } else if (sunElev > -0.05) {
        const t = (sunElev + 0.05) / 0.3;
        const warmSky = this.timeOfDay < 12 ? _skyDawn : _skySunset;
        _fogColor.copy(warmSky).lerp(_skyDay, t);
        this.sky.material.uniforms.turbidity.value = 3.6 - t * 1.1;
        this.sky.material.uniforms.rayleigh.value = 1.85 - t * 0.4;
        this.sunLight.color.setHex(0xffab62);
        this.sunLight.intensity = 0.9 + t * 1.4;
        this.hemiLight.intensity = 0.68;
      } else {
        _fogColor.copy(_skyNight);
        skyMat.color.setHex(0x14203e);
        sunMat.color.setHex(0xdbeafe);
        this.sunLight.color.setHex(0x93c5fd);
        this.sunLight.intensity = 0.46;
        this.hemiLight.intensity = 0.46;
      }
      this.fog.density = 0.0026;
    }

    (this.scene.background as THREE.Color).copy(_fogColor);
    this.fog.color.copy(_fogColor);

    const glowNight = isNight || this.progression.festivalMode === 'diwali';
    this.world.streetLampGlows.emissiveIntensity = glowNight ? 2.6 : 0.15;
    for (let i = 0; i < this.vehicles.length; i++) {
      this.vehicles[i].rig.headlights.emissiveIntensity = isNight ? 2.6 : 0.32;
    }
  }

  private updateGameplay(dt: number): void {
    if (this.damageCooldown > 0) this.damageCooldown -= dt;
    if (this.notificationTimer > 0) {
      this.notificationTimer -= dt;
      if (this.notificationTimer <= 0) this.notification = null;
    }

    if (this.keysHeld.has('KeyQ')) this.camYaw += dt * 2.1;
    if (this.keysHeld.has('KeyR')) this.camYaw -= dt * 2.1;
    if (Math.abs(this.touchInput.cameraYawDelta) > 0.001) {
      this.camYaw -= this.touchInput.cameraYawDelta;
      this.touchInput.cameraYawDelta = 0;
    }

    // Playable Cricket Mode
    if (this.cricketState?.active) {
      this.updateCricket(dt);
      this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.x, -0.45, 7, dt);
      this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, -0.45, 7, dt);
      return;
    }

    if (this.keysJustPressed.has('KeyE') || this.keysJustPressed.has('KeyF')) {
      this.handleInteractAction();
    }
    if (this.keysJustPressed.has('KeyH')) {
      this.triggerHorn();
    }
    if (this.keysJustPressed.has('Space') && !this.activeVehicle && !this.activeInterior) {
      this.jumpBufferTimer = 0.14;
    }
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;

    if (this.activeInterior) {
      this.updatePlayerInsideInterior(dt);
      this.updatePlayerReactions(dt, false, false);
      return;
    }

    if (this.activeVehicle) {
      this.portraitMode = false;
      this.updatePlayerDriving(dt);
      this.updatePlayerReactions(dt, true, false);
    } else {
      this.updatePlayerOnFoot(dt);
    }

    this.updateWeaponsAndRange(dt);
    this.updateTrafficAndPolice(dt);
    this.updateLivingNpcs(dt);
    this.updateAmbientCommentary(dt);
    this.checkDiscoveries();
    this.updateActiveMission(dt);
    this.updateBeacon();
  }

  private updateWeaponsAndRange(dt: number): void {
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
      this.playerRig.setMuzzleFlash(this.muzzleFlashTimer / 0.085);
    } else {
      this.playerRig.setMuzzleFlash(0);
    }
    this.recoilKick = THREE.MathUtils.damp(this.recoilKick, 0, 14, dt);

    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloadTimer = 0;
        const res = reloadWeaponClip(this.progression);
        if (res.reloaded) {
          this.progression = res.next;
          this.audio.playReloadClick();
        }
        this.emitHud();
      }
    }

    // Hold [J] for continuous fire on rapid firearms (SMG / Carbine)
    if (
      this.keysHeld.has('KeyJ') &&
      !this.modalOpen &&
      !this.activeVehicle &&
      !this.activeInterior &&
      (this.progression.activeWeapon === 'smg' || this.progression.activeWeapon === 'rifle')
    ) {
      this.triggerFireWeapon();
    }

    // Fade pooled bullet tracers
    for (let i = 0; i < this.tracerPool.length; i++) {
      const tr = this.tracerPool[i];
      if (tr.life > 0) {
        tr.life -= dt;
        if (tr.life <= 0) {
          tr.mesh.visible = false;
        }
      }
    }

    // Animate Home of B18XSU reactive bullseye targets (tilt back when hit, spring smoothly upright!)
    for (let i = 0; i < this.world.rangeTargets.length; i++) {
      const t = this.world.rangeTargets[i];
      if (t.hitTimer > 0) {
        t.hitTimer = Math.max(0, t.hitTimer - dt);
      }
      const targetRot = t.hitTimer > 0 ? Math.PI * 0.44 : 0;
      t.pivot.rotation.x = THREE.MathUtils.damp(t.pivot.rotation.x, targetRot, 11, dt);
    }
  }

  private updateAmbientCommentary(dt: number): void {
    const lang = this.progression.docLang;
    // District entry documentary narration (strictly zero speaker name!)
    const { district } = getDistrictAt(this.playerX, this.playerZ);
    if (district !== this.lastDistrictName) {
      this.lastDistrictName = district;
      const entry = getDistrictDocumentaryLine(lang, district);
      this.voice.speak('', entry.text, 'commentary', 5.4, false, entry.spokenFallback);
    }

    // Documentary pursuit observation during wanted chases
    if (this.wantedLevel > 0) {
      this.policeChatterCooldown -= dt;
      if (this.policeChatterCooldown <= 0) {
        this.policeChatterCooldown = 12 + Math.random() * 6;
        const entry = getPoliceDocumentaryLine(lang);
        this.voice.speak('', entry.text, 'police', 4.8, false, entry.spokenFallback);
      }
      return;
    }

    // Calm documentary life observations across Odisha neighborhoods
    this.streetChatterCooldown -= dt;
    if (this.streetChatterCooldown <= 0 && !this.activeInterior) {
      const nearCitizen = this.findNearestWorkingNpc(18);
      if (nearCitizen) {
        this.streetChatterCooldown = 19 + Math.random() * 10;
        const entry = getAmbientDocumentaryLine(lang);
        this.voice.speak('', entry.text, 'npc', 5.4, false, entry.spokenFallback);
      } else {
        this.streetChatterCooldown = 6;
      }
    }
  }

  private updatePlayerInsideInterior(dt: number): void {
    if (!this.interiorScene) return;

    let inputForward = this.touchInput.moveY;
    let inputRight = this.touchInput.moveX;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) inputForward += 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) inputForward -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) inputRight += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) inputRight -= 1;

    const inputLen = Math.hypot(inputForward, inputRight);
    if (inputLen > 1) {
      inputForward /= inputLen;
      inputRight /= inputLen;
    }

    const moveSpeed = 5.0;
    if (inputLen > 0.08) {
      const sinC = Math.sin(this.camYaw);
      const cosC = Math.cos(this.camYaw);
      const wx = sinC * inputForward - cosC * inputRight;
      const wz = cosC * inputForward + sinC * inputRight;
      const targetAngle = Math.atan2(wx, wz);

      let diff = targetAngle - this.playerHeading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerHeading += diff * (1 - Math.exp(-12 * dt));

      this.playerX = THREE.MathUtils.clamp(this.playerX + wx * moveSpeed * dt, -INTERIOR_HALF_W + 1.1, INTERIOR_HALF_W - 1.1);
      // Keep in front of service counter at z = -3.1 and inside south door wall
      this.playerZ = THREE.MathUtils.clamp(this.playerZ + wz * moveSpeed * dt, -3.1, INTERIOR_HALF_D - 1.1);

      this.walkDist += moveSpeed * dt;
      this.footstepAccum += moveSpeed * dt;
      if (this.footstepAccum > 2.2) {
        this.footstepAccum = 0;
        this.audio.playFootstep(false);
      }
    }

    const swing = inputLen > 0.08 ? Math.sin(this.walkDist * 2.6) * 0.52 : 0;
    this.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.x, swing, 14, dt);
    this.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.x, -swing, 14, dt);
    this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, -swing * 0.7, 14, dt);
    this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.x, swing * 0.7, 14, dt);
    this.playerRig.group.position.set(this.playerX, INTERIOR_BASE_Y, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;

    // Live animated employee greeting & working behind counter
    const staff = this.interiorScene.staffRig;
    const distCounter = Math.hypot(this.playerX - this.interiorScene.counterPos.x, this.playerZ - this.interiorScene.counterPos.z);
    staff.rightArm.rotation.x = distCounter < 4.5 ? -1.4 + Math.sin(this.elapsedTime * 5.5) * 0.35 : Math.sin(this.elapsedTime * 2) * 0.15;
    staff.group.rotation.y = Math.atan2(this.playerX, Math.max(1, this.playerZ + 5.2)) * 0.5;
  }

  private handleInteractAction(): void {
    // Inside 3D Interior: Check Counter or Exit Door
    if (this.activeInterior && this.interiorScene) {
      const dCounter = Math.hypot(this.playerX - this.interiorScene.counterPos.x, this.playerZ - this.interiorScene.counterPos.z);
      if (dCounter <= 4.2) {
        this.onOpenModal('interior_service', this.activeInterior.buildingId);
        return;
      }
      const dExit = Math.hypot(this.playerX - this.interiorScene.exitPos.x, this.playerZ - this.interiorScene.exitPos.z);
      if (dExit <= 2.3) {
        this.exitInterior();
        return;
      }
      return;
    }

    // Driving: Refuel if at Petrol Bunk, otherwise exit vehicle
    if (this.activeVehicle) {
      const dFuel = Math.hypot(this.playerX - this.world.fuelPos.x, this.playerZ - this.world.fuelPos.z);
      if (dFuel <= 8.5 && this.activeVehicle.fuel < 99) {
        this.refuelNearbyVehicle();
        return;
      }
      this.exitVehicleIfInside();
      return;
    }

    // 1. Check nearby Enterable Building (11 walkable 3D interiors!)
    const nearBuilding = this.findNearestEnterableBuilding();
    if (nearBuilding) {
      this.enterBuilding(nearBuilding.id);
      return;
    }

    // 2. Check nearby Safe House
    const nearHouse = this.findNearestSafeHouse();
    if (nearHouse) {
      this.onOpenModal('house', nearHouse.id);
      return;
    }

    // 3. Check Barabati Street Cricket Ground
    const dCricket = Math.hypot(this.playerX - this.world.cricketPos.x, this.playerZ - (this.world.cricketPos.z + 6.8));
    if (dCricket <= 7.5) {
      this.startCricket();
      return;
    }

    // 4. Check IndianOil Petrol Bunk on foot
    const dFuel = Math.hypot(this.playerX - this.world.fuelPos.x, this.playerZ - this.world.fuelPos.z);
    if (dFuel <= 7.5) {
      const r = this.refuelNearbyVehicle();
      if (!r.ok) this.showNotification('INDIANOIL FUEL STATION', r.message, 'gold');
      return;
    }

    // 5. Check nearby Living Working NPC for service/transaction interaction
    const nearNpc = this.findNearestWorkingNpc(4.6);
    if (nearNpc) {
      this.interactWithNpc(nearNpc);
      return;
    }

    // 6. Check nearby vehicle to board
    const nearVeh = this.findNearestVehicle(6.2);
    if (nearVeh) {
      this.activeVehicle = nearVeh;
      nearVeh.isTraffic = false;
      this.playerRig.group.visible = false;
      this.camYaw = nearVeh.heading;
      this.audio.playHorn(nearVeh.type);
      this.tryUnlockAchievement('first_wheels');

      if (nearVeh.isPolice) {
        this.raiseWantedLevel(2, 'Police PCR Hijacked!');
      }
      this.emitHud();
    }
  }

  private interactWithNpc(npc: LivingNpcActor): void {
    const def = npc.def;
    npc.heading = Math.atan2(this.playerX - npc.x, this.playerZ - npc.z);
    npc.reactionTimer = 3.2;

    if (def.serviceCost > 0) {
      if (this.progression.cash < def.serviceCost) {
        this.showNotification(`${def.odiaName} (${def.profession})`, `Need ₹${def.serviceCost} for ${def.serviceLabel}`, 'crimson');
        return;
      }
      let next = appendTransaction(
        { ...this.progression, cash: this.progression.cash - def.serviceCost },
        `${def.profession}: ${def.serviceLabel}`,
        'service',
        -def.serviceCost,
        'wallet',
        this.clockString()
      );
      if (def.serviceRewardItem) {
        next = addInventoryItemFree(next, def.serviceRewardItem);
      }
      this.progression = next;
      if (def.serviceHeal) {
        this.hp = Math.min(this.maxHp, this.hp + def.serviceHeal);
        this.stamina = Math.min(100, this.stamina + 35);
      }
      this.audio.playChime('cash');
      this.showNotification(
        `${def.odiaName} · ${def.profession}`,
        `${def.greeting} (-₹${def.serviceCost})`,
        'emerald'
      );
    } else if (def.serviceCost < 0) {
      // NPC pays Arjun a salary / freelance tip!
      if (npc.interactCooldown > 0) {
        this.showNotification(`${def.odiaName} (${def.profession})`, 'Work already paid! Check back shortly.', 'gold');
        return;
      }
      const reward = Math.abs(def.serviceCost);
      npc.interactCooldown = 45;
      this.progression = appendTransaction(
        { ...this.progression, cash: this.progression.cash + reward, xp: this.progression.xp + 60 },
        `Job Pay: ${def.serviceLabel} (${def.odiaName})`,
        'salary',
        reward,
        'wallet',
        this.clockString()
      );
      this.audio.playChime('mission');
      this.showNotification(
        `${def.odiaName} · ${def.profession}`,
        `${def.greeting} (+₹${reward})`,
        'gold'
      );
    } else {
      // Free service / tip / wanted info
      if (def.serviceHeal) {
        this.hp = Math.min(this.maxHp, this.hp + def.serviceHeal);
      }
      this.audio.playChime('discover');
      this.showNotification(`${def.odiaName} · ${def.profession}`, def.greeting, 'gold');
    }
    this.happyExprTimer = 3.2;
    this.emoteWaveTimer = 1.6;
    this.saveGameToStorage(true);
    this.emitHud();
  }

  private exitVehicleIfInside(): void {
    if (!this.activeVehicle) return;
    const v = this.activeVehicle;
    const sideAngle = v.heading - Math.PI * 0.5;
    this.playerX = THREE.MathUtils.clamp(v.x + Math.sin(sideAngle) * 2.3, -PLAYABLE_LIMIT, PLAYABLE_LIMIT);
    this.playerZ = THREE.MathUtils.clamp(v.z + Math.cos(sideAngle) * 2.3, -PLAYABLE_LIMIT, PLAYABLE_LIMIT);
    this.playerY = Math.max(WATER_LEVEL - 0.5, getTerrainHeight(this.playerX, this.playerZ));
    this.playerVy = 0;
    this.playerHeading = v.heading;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;
    this.playerRig.group.visible = true;
    v.speed *= 0.35;
    this.activeVehicle = null;
    this.emitHud();
  }

  private triggerHorn(): void {
    if (!this.activeVehicle) return;
    this.audio.playHorn(this.activeVehicle.type);
    for (let i = 0; i < this.livingNpcs.length; i++) {
      const p = this.livingNpcs[i];
      const d = Math.hypot(p.x - this.activeVehicle.x, p.z - this.activeVehicle.z);
      if (d < 14.5) {
        p.heading = Math.atan2(p.x - this.activeVehicle.x, p.z - this.activeVehicle.z);
        p.startleTimer = 2.4;
      }
    }
  }

  private updatePlayerOnFoot(dt: number): void {
    let inputForward = this.touchInput.moveY;
    let inputRight = this.touchInput.moveX;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) inputForward += 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) inputForward -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) inputRight += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) inputRight -= 1;

    const inputLen = Math.hypot(inputForward, inputRight);
    if (inputLen > 1) {
      inputForward /= inputLen;
      inputRight /= inputLen;
    }

    const sprinting = (this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight') || this.touchInput.sprint) && this.stamina > 5;
    if (sprinting && inputLen > 0.1) {
      this.stamina = Math.max(0, this.stamina - dt * 22);
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 16);
    }

    const groundH = getTerrainHeight(this.playerX, this.playerZ);
    const inWater = groundH < WATER_LEVEL - 0.45 && this.playerY <= WATER_LEVEL + 0.15;
    this.isSwimming = inWater;
    if (inWater) {
      this.tryUnlockAchievement('chilika_swimmer');
    }

    // Slope-aware realistic foot speed & natural turn banking
    let slopeGrade = 0;
    let headingTurnBank = 0;
    let moveSpeed = inWater ? 4.8 : sprinting ? 10.6 : 6.4;

    if (inputLen > 0.08) {
      if (this.portraitMode) this.portraitMode = false;
      const sinC = Math.sin(this.camYaw);
      const cosC = Math.cos(this.camYaw);
      const wx = sinC * inputForward - cosC * inputRight;
      const wz = cosC * inputForward + sinC * inputRight;
      const targetAngle = Math.atan2(wx, wz);

      let diff = targetAngle - this.playerHeading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      headingTurnBank = THREE.MathUtils.clamp(-diff * 0.16, -0.14, 0.14);
      this.playerHeading += diff * (1 - Math.exp(-12 * dt));

      if (!inWater) {
        const aheadH = getTerrainHeight(this.playerX + wx * 0.85, this.playerZ + wz * 0.85);
        slopeGrade = THREE.MathUtils.clamp((aheadH - groundH) / 0.85, -0.45, 0.45);
        const slopeSpeedMult = THREE.MathUtils.clamp(1 - slopeGrade * 0.42, 0.72, 1.15);
        moveSpeed *= slopeSpeedMult;
      }

      const nx = THREE.MathUtils.clamp(this.playerX + wx * moveSpeed * dt, -PLAYABLE_LIMIT, PLAYABLE_LIMIT);
      const nz = THREE.MathUtils.clamp(this.playerZ + wz * moveSpeed * dt, -PLAYABLE_LIMIT, PLAYABLE_LIMIT);
      const resolved = this.resolveStaticCollisions(nx, nz, 0.55);
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      const stepDist = moveSpeed * dt;
      this.walkDist += stepDist;
      this.footstepAccum += stepDist;
      if (this.footstepAccum > (inWater ? 1.8 : 2.1) && (this.playerGrounded || inWater)) {
        this.footstepAccum = 0;
        this.audio.playFootstep(inWater);
        if (inWater) {
          this.spawnParticleBurst(this.playerX, WATER_LEVEL + 0.08, this.playerZ, 4, 0xe0f2fe, 2.2);
        } else if (sprinting) {
          const onRoad = getRoadProximity(this.playerX, this.playerZ).onRoad;
          const dustHex = onRoad ? 0xd6cfc4 : 0xb88656;
          this.spawnParticleBurst(this.playerX, this.playerY + 0.1, this.playerZ, onRoad ? 2 : 3, dustHex, 1.45);
        }
      }
    }

    if (this.playerGrounded && !inWater) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && (this.coyoteTimer > 0 || inWater)) {
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      this.playerVy = inWater ? 5.2 : 8.4;
      this.playerGrounded = false;
      this.squashX = 0.84;
      this.squashY = 1.2;
      this.audio.playJump(inWater);
      this.spawnParticleBurst(this.playerX, this.playerY + 0.1, this.playerZ, 5, inWater ? 0xe0f2fe : 0xe7c88a, 2.5);
    }

    const newGroundH = getTerrainHeight(this.playerX, this.playerZ);
    if (inWater && this.playerVy <= 0) {
      const targetSwimY = WATER_LEVEL - 0.65 + Math.sin(this.elapsedTime * 3.5) * 0.08;
      this.playerY = THREE.MathUtils.damp(this.playerY, targetSwimY, 8, dt);
      this.playerVy = 0;
      this.playerGrounded = false;
    } else {
      this.playerVy -= 21.5 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= newGroundH) {
        if (!this.playerGrounded && this.playerVy < -3.5) {
          this.squashX = 1.22;
          this.squashY = 0.78;
          this.spawnParticleBurst(this.playerX, newGroundH + 0.1, this.playerZ, 5, 0xd6b58c, 2.0);
          if (this.playerVy < -10.5) {
            this.hurtExprTimer = 1.6;
            this.hitFlinchTimer = 0.4;
          }
        }
        this.playerY = newGroundH;
        this.playerVy = 0;
        this.playerGrounded = true;
      }
    }

    this.squashX = THREE.MathUtils.damp(this.squashX, 1, 14, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);

    const isMoving = inputLen > 0.08;
    const phase = this.walkDist * 2.5;
    const swing = isMoving ? Math.sin(phase) * (sprinting ? 0.78 : 0.52) : 0;
    const cosPhase = isMoving ? Math.cos(phase) : 0;

    // Articulated Hip + Knee Gait
    const leftHipTarget = inWater ? Math.sin(this.elapsedTime * 5.2) * 0.45 : swing;
    const rightHipTarget = inWater ? -Math.sin(this.elapsedTime * 5.2) * 0.45 : -swing;
    const leftKneeTarget = inWater
      ? 0.35
      : !this.playerGrounded
        ? 0.45
        : isMoving
          ? Math.max(0.06, (-cosPhase * 0.55 + 0.32) * (sprinting ? 1.15 : 0.72))
          : 0.04;
    const rightKneeTarget = inWater
      ? 0.35
      : !this.playerGrounded
        ? 0.25
        : isMoving
          ? Math.max(0.06, (cosPhase * 0.55 + 0.32) * (sprinting ? 1.15 : 0.72))
          : 0.04;

    this.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.x, leftHipTarget, 14, dt);
    this.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.x, rightHipTarget, 14, dt);
    this.playerRig.leftShin.rotation.x = THREE.MathUtils.damp(this.playerRig.leftShin.rotation.x, leftKneeTarget, 16, dt);
    this.playerRig.rightShin.rotation.x = THREE.MathUtils.damp(this.playerRig.rightShin.rotation.x, rightKneeTarget, 16, dt);

    // Articulated Shoulder + Elbow Arm Swing
    const idleArmBreath = Math.sin(this.elapsedTime * 2.1) * 0.035;
    const leftArmTarget = inWater
      ? -Math.PI * 0.45 + Math.sin(this.elapsedTime * 6) * 0.5
      : isMoving
        ? -swing * (sprinting ? 0.92 : 0.74)
        : idleArmBreath;
    const holdingGun = !inWater && !this.phoneHeld && this.progression.activeWeapon !== 'unarmed';
    const rightArmTarget = inWater
      ? -Math.PI * 0.45 - Math.sin(this.elapsedTime * 6) * 0.5
      : this.phoneHeld
        ? -0.78
        : holdingGun
          ? -1.32 - this.recoilKick
          : isMoving
            ? swing * (sprinting ? 0.92 : 0.74)
            : -idleArmBreath;
    const leftElbowTarget = inWater
      ? -0.35
      : isMoving
        ? sprinting
          ? -1.12 - Math.max(0, -swing) * 0.35
          : -0.45 - Math.max(0, -swing) * 0.25
        : -0.18;
    const rightElbowTarget = inWater
      ? -0.35
      : this.phoneHeld
        ? -0.95
        : holdingGun
          ? -0.22 - this.recoilKick * 0.5
          : isMoving
            ? sprinting
              ? -1.12 - Math.max(0, swing) * 0.35
              : -0.45 - Math.max(0, swing) * 0.25
            : -0.18;

    this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, leftArmTarget, 14, dt);
    this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.x, rightArmTarget, 16, dt);
    this.playerRig.leftForearm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftForearm.rotation.x, leftElbowTarget, 16, dt);
    this.playerRig.rightForearm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightForearm.rotation.x, rightElbowTarget, 18, dt);

    // Subtle Human Torso Breathing, Slope Forward Lean, Turn Banking & Stride Bounce
    const strideBob = isMoving && this.playerGrounded
      ? Math.abs(Math.sin(phase)) * (sprinting ? 0.055 : 0.03)
      : Math.sin(this.elapsedTime * 2.1) * 0.01;
    const torsoSway =
      (isMoving && this.playerGrounded ? Math.sin(phase) * (sprinting ? 0.045 : 0.025) : 0) +
      headingTurnBank;
    const slopeTorsoLean = isMoving && !inWater ? THREE.MathUtils.clamp(slopeGrade * 0.35, -0.14, 0.2) : 0;
    this.playerRig.bodyPivot.position.y = THREE.MathUtils.damp(this.playerRig.bodyPivot.position.y, strideBob, 14, dt);
    this.playerRig.bodyPivot.rotation.z = THREE.MathUtils.damp(this.playerRig.bodyPivot.rotation.z, torsoSway, 12, dt);
    this.playerRig.bodyPivot.rotation.x = THREE.MathUtils.damp(
      this.playerRig.bodyPivot.rotation.x,
      inWater ? 0.55 : (sprinting && isMoving ? 0.14 : isMoving ? 0.045 : 0) + slopeTorsoLean,
      10,
      dt
    );
    const idleHeadTurn = isMoving ? 0 : Math.sin(this.elapsedTime * 0.85) * 0.14;
    this.playerRig.headGroup.rotation.y = THREE.MathUtils.damp(this.playerRig.headGroup.rotation.y, idleHeadTurn, 6, dt);
    this.playerRig.headGroup.rotation.x = THREE.MathUtils.damp(
      this.playerRig.headGroup.rotation.x,
      sprinting && isMoving ? -0.08 : 0,
      8,
      dt
    );

    this.playerRig.bodyPivot.scale.set(this.squashX, this.squashY, this.squashX);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerHeading;

    this.updatePlayerReactions(dt, isMoving, sprinting);
  }

  private updatePlayerReactions(dt: number, isMoving: boolean, sprinting: boolean): void {
    if (this.hurtExprTimer > 0) this.hurtExprTimer = Math.max(0, this.hurtExprTimer - dt);
    if (this.happyExprTimer > 0) this.happyExprTimer = Math.max(0, this.happyExprTimer - dt);
    if (this.surpriseExprTimer > 0) this.surpriseExprTimer = Math.max(0, this.surpriseExprTimer - dt);
    if (this.angryExprTimer > 0) this.angryExprTimer = Math.max(0, this.angryExprTimer - dt);
    if (this.emoteWaveTimer > 0) this.emoteWaveTimer = Math.max(0, this.emoteWaveTimer - dt);
    if (this.hitFlinchTimer > 0) this.hitFlinchTimer = Math.max(0, this.hitFlinchTimer - dt);

    // Natural human blinking cycle (every 2.8 - 4.8s, smooth 170ms blink bell curve)
    let blinkAmt = 0;
    if (this.isBlinking) {
      this.blinkProgress += dt / 0.17;
      if (this.blinkProgress >= 1) {
        this.isBlinking = false;
        this.blinkProgress = 0;
        this.nextBlinkIn = 2.8 + Math.random() * 2.1;
      } else {
        blinkAmt = Math.sin(this.blinkProgress * Math.PI);
      }
    } else {
      this.nextBlinkIn -= dt;
      if (this.nextBlinkIn <= 0) {
        this.isBlinking = true;
        this.blinkProgress = 0;
      }
    }

    // Subtle saccadic eye gaze (locks warmly toward camera in portrait mode!)
    if (this.portraitMode) {
      this.gazeTargetX = Math.sin(this.elapsedTime * 0.7) * 0.12;
      this.gazeTargetY = 0.04;
    } else {
      this.gazeSwitchTimer -= dt;
      if (this.gazeSwitchTimer <= 0) {
        this.gazeSwitchTimer = 1.6 + Math.random() * 2.4;
        this.gazeTargetX = (Math.random() - 0.5) * 1.1;
        this.gazeTargetY = (Math.random() - 0.5) * 0.45;
      }
    }

    const vehicleSpeed = this.activeVehicle ? Math.abs(this.activeVehicle.speed) : 0;
    const airborne = this.activeVehicle ? this.activeVehicle.airborne : !this.playerGrounded && !this.isSwimming && this.playerVy > 2.2;
    this.currentExpression = computePlayerExpression({
      hurtTimer: this.hurtExprTimer,
      surpriseTimer: this.surpriseExprTimer,
      happyTimer: this.happyExprTimer,
      angryTimer: this.angryExprTimer,
      wantedLevel: this.wantedLevel,
      airborne,
      sprinting: sprinting && isMoving,
      speed: vehicleSpeed,
    });

    this.playerRig.setExpression(
      this.currentExpression,
      blinkAmt,
      this.gazeTargetX,
      this.gazeTargetY,
      dt
    );

    // Physical Emote & Flinch Upper-Body Overlays (when visible on foot)
    if (!this.activeVehicle) {
      if (this.emoteWaveTimer > 0 && !isMoving) {
        const waveOsc = Math.sin(this.elapsedTime * 11.5) * 0.24;
        this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.x, -2.35, 13, dt);
        this.playerRig.rightArm.rotation.z = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.z, 0.32 + waveOsc, 15, dt);
        this.playerRig.rightForearm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightForearm.rotation.x, -0.58, 14, dt);
        this.playerRig.headGroup.rotation.z = THREE.MathUtils.damp(this.playerRig.headGroup.rotation.z, 0.08, 10, dt);
      } else {
        this.playerRig.rightArm.rotation.z = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.z, 0, 12, dt);
        this.playerRig.headGroup.rotation.z = THREE.MathUtils.damp(this.playerRig.headGroup.rotation.z, 0, 10, dt);
      }

      if (this.hitFlinchTimer > 0) {
        const recoil = Math.sin((this.hitFlinchTimer / 0.52) * Math.PI);
        this.playerRig.bodyPivot.rotation.x -= recoil * 0.26;
        this.playerRig.headGroup.rotation.x += recoil * 0.24;
      }
    }
  }

  private updatePlayerDriving(dt: number): void {
    const v = this.activeVehicle;
    if (!v) return;
    const spec = VEHICLE_CATALOG[v.type];

    let throttle = this.touchInput.moveY;
    let steerInput = -this.touchInput.moveX;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) throttle += 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) throttle -= 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) steerInput += 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) steerInput -= 1;
    const handbrake = this.keysHeld.has('Space') || this.touchInput.brake;
    const wantsNitro = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight') || this.touchInput.sprint;

    throttle = THREE.MathUtils.clamp(throttle, -1, 1);
    steerInput = THREE.MathUtils.clamp(steerInput, -1, 1);

    // Nitro Boost Tank (Shift while driving!)
    if (this.nitroSfxCooldown > 0) this.nitroSfxCooldown -= dt;
    const nitroStep = updateNitroGauge(v.nitro, wantsNitro && v.fuel > 0, throttle > 0.15, dt);
    v.nitro = nitroStep.nitro;
    this.isNitroBoosting = nitroStep.isBoosting;
    if (this.isNitroBoosting) {
      if (this.nitroSfxCooldown <= 0) {
        this.nitroSfxCooldown = 0.42;
        this.audio.playNitroBoost();
      }
      // Exhaust nitro flame particles behind vehicle
      const exX = v.x - Math.sin(v.heading) * (spec.length * 0.52);
      const exZ = v.z - Math.cos(v.heading) * (spec.length * 0.52);
      this.spawnParticleBurst(exX, v.y + 0.42, exZ, 2, Math.random() > 0.4 ? 0x38bdf8 : 0xf97316, 2.4);
    }

    // Fuel consumption when accelerating
    if (Math.abs(throttle) > 0.08 && v.fuel > 0) {
      const burnRate = (v.type === 'truck' || v.type === 'bus' ? 0.85 : 0.55) * (this.isNitroBoosting ? 1.55 : 1);
      v.fuel = Math.max(0, v.fuel - burnRate * dt);
      if (v.fuel === 0) {
        this.showNotification('OUT OF FUEL!', 'Use Jerrycan from Smartphone or visit IndianOil Station', 'crimson');
      }
    }

    const sinH = Math.sin(v.heading);
    const cosH = Math.cos(v.heading);
    const rightX = cosH;
    const rightZ = -sinH;

    // Sample surface type (asphalt / monsoon wet asphalt / off-road dirt) & forward mountain grade
    const roadProx = getRoadProximity(v.x, v.z);
    const isWet = this.weather === 'monsoon';
    const surface: SurfaceTractionType = roadProx.onRoad
      ? isWet
        ? 'wet_asphalt'
        : 'asphalt'
      : 'offroad';
    const halfSampleL = spec.length * 0.42;
    const preHF = getTerrainHeight(v.x + sinH * halfSampleL, v.z + cosH * halfSampleL);
    const preHB = getTerrainHeight(v.x - sinH * halfSampleL, v.z - cosH * halfSampleL);
    const forwardGrade = (preHF - preHB) / Math.max(0.8, spec.length * 0.84);
    const slopePhys = computeSlopePhysics(forwardGrade, surface, handbrake);

    const effectiveMaxSpeed =
      (v.fuel <= 0 ? 4.2 : spec.maxSpeed) *
      (this.isNitroBoosting ? 1.38 : 1.0) *
      (surface === 'offroad' ? 0.84 : 1.0);
    const effectiveAccel =
      (v.fuel <= 0 ? spec.accel * 0.28 : spec.accel) *
      (this.isNitroBoosting ? 1.48 : 1.0) *
      slopePhys.accelMultiplier;
    const prevSpeed = v.speed;

    // Live brake light glow when braking or pulling handbrake
    v.rig.taillights.emissiveIntensity = handbrake || throttle < -0.05 ? 2.6 : 0.45;

    // Grounded traction + authentic mountain gravity slope physics vs Airborne inertia
    if (!v.airborne) {
      // Apply downhill acceleration / uphill gravitational pullback along Kapilash Barabanka & hills
      if (Math.abs(forwardGrade) > 0.015 && !handbrake) {
        v.speed += slopePhys.gravityAccel * dt;
      }

      if (throttle > 0.05) {
        v.speed = Math.min(effectiveMaxSpeed, v.speed + effectiveAccel * throttle * dt);
      } else if (throttle < -0.05) {
        if (v.speed > 1.5) {
          v.speed = Math.max(0, v.speed - spec.accel * 2.15 * dt);
        } else {
          v.speed = Math.max(-effectiveMaxSpeed * 0.36, v.speed + effectiveAccel * 0.8 * throttle * dt);
        }
      } else {
        v.speed = THREE.MathUtils.damp(v.speed, 0, slopePhys.rollingDrag, dt);
      }

      if (handbrake) {
        v.speed = THREE.MathUtils.damp(v.speed, 0, 5.2, dt);
      }
    }

    // Realistic lateral tire drift, off-road dirt slip & Monsoon wet-road hydroplaning physics
    const speedFactor = Math.min(1, Math.abs(v.speed) / 6.2);
    const reverseSign = v.speed >= -0.1 ? 1 : -1;
    const gripFactor = slopePhys.gripFactor;
    const turnAuthority = v.airborne ? 0.22 : (handbrake ? 1.42 : 1.0) * (isWet ? 1.12 : 1.0);
    v.heading += steerInput * spec.turnSpeed * speedFactor * turnAuthority * reverseSign * dt;

    // Lateral slip velocity when cornering hard or handbrake drifting
    const targetSlip = !v.airborne && Math.abs(v.speed) > 6.5 ? -steerInput * Math.abs(v.speed) * (1 - gripFactor) * 0.42 : 0;
    v.lateralVel = THREE.MathUtils.damp(v.lateralVel, targetSlip, gripFactor * 9, dt);

    if (!v.airborne && (Math.abs(v.lateralVel) > 1.55 || (handbrake && Math.abs(v.speed) > 8.0))) {
      this.audio.playTireScreech(Math.min(1, Math.abs(v.speed) / 22));
      const smokeHex = surface === 'offroad' ? 0xb47b4e : isWet ? 0xbae6fd : 0xcbd5e1;
      const rearX = v.x - sinH * (spec.length * 0.4);
      const rearZ = v.z - cosH * (spec.length * 0.4);
      this.spawnParticleBurst(rearX, v.y + 0.2, rearZ, 2, smokeHex, 1.85);
    } else if (!v.airborne && surface === 'offroad' && Math.abs(v.speed) > 6.5 && Math.random() < 0.35) {
      // Odisha laterite red-earth dust plume when driving off-road
      const rearX = v.x - sinH * (spec.length * 0.45);
      const rearZ = v.z - cosH * (spec.length * 0.45);
      this.spawnParticleBurst(rearX, v.y + 0.16, rearZ, 1, 0xb87a4a, 1.5);
    }

    const nextSinH = Math.sin(v.heading);
    const nextCosH = Math.cos(v.heading);
    const nextRightX = nextCosH;
    const nextRightZ = -nextSinH;
    const nx = THREE.MathUtils.clamp(v.x + (nextSinH * v.speed + nextRightX * v.lateralVel) * dt, -PLAYABLE_LIMIT, PLAYABLE_LIMIT);
    const nz = THREE.MathUtils.clamp(v.z + (nextCosH * v.speed + nextRightZ * v.lateralVel) * dt, -PLAYABLE_LIMIT, PLAYABLE_LIMIT);

    const nextTerrain = getTerrainHeight(nx, nz);
    if (nextTerrain < WATER_LEVEL - 0.45 && !v.airborne) {
      v.speed *= -0.3;
      this.spawnParticleBurst(nx, WATER_LEVEL + 0.15, nz, 8, 0xe0f2fe, 3.2);
      this.audio.playImpact(0.45);
    } else {
      const colRadius = spec.width * 0.65;
      const res = this.resolveStaticCollisions(nx, nz, colRadius);
      if (res.collided && Math.abs(v.speed) > 9) {
        const impact = Math.min(1, Math.abs(v.speed) / 28);
        this.applyVehicleDamage(v, impact * 22);
        v.speed *= -0.28;
        this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.55 * impact);
        this.hitstopTimer = 0.045;
        this.audio.playImpact(impact);
        this.spawnParticleBurst(v.x, v.y + 0.9, v.z, 12, 0xfbbf24, 5.5);
      }
      v.x = res.x;
      v.z = res.z;
    }

    // Check Odisha Stunt Ramps elevation & airborne launch!
    const baseTerrainY = Math.max(WATER_LEVEL + 0.08, getTerrainHeight(v.x, v.z));
    let rampSurfaceY = baseTerrainY;
    let onRampSlope = 0;

    for (let r = 0; r < this.world.stuntRamps.length; r++) {
      const ramp = this.world.stuntRamps[r];
      const dx = v.x - ramp.x;
      const dz = v.z - ramp.z;
      const rCos = Math.cos(-ramp.heading);
      const rSin = Math.sin(-ramp.heading);
      const localX = dx * rCos + dz * rSin;
      const localZ = -dx * rSin + dz * rCos;
      if (Math.abs(localX) <= ramp.width * 0.54 && Math.abs(localZ) <= ramp.length * 0.54) {
        const t = THREE.MathUtils.clamp((localZ + ramp.length * 0.5) / ramp.length, 0, 1);
        const rBase = Math.max(WATER_LEVEL + 0.15, getTerrainHeight(ramp.x, ramp.z));
        const deckY = rBase + t * ramp.height;
        if (deckY > rampSurfaceY) {
          rampSurfaceY = deckY;
          onRampSlope = Math.atan2(ramp.height, ramp.length);
          // Launch cleanly into the sky near the top lip of the ramp!
          if (t > 0.72 && Math.abs(v.speed) > 10.5 && !v.airborne) {
            v.vy = Math.min(14.5, Math.abs(v.speed) * 0.46 + 3.2);
            v.airborne = true;
            v.airTime = 0;
            v.peakAirHeight = 0;
            this.spawnParticleBurst(v.x, deckY + 0.3, v.z, 10, 0xfacc15, 4.2);
            this.audio.playJump(false);
          }
        }
      }
    }

    // Realistic Vertical Gravity, Suspension & Stunt Jump Landing Evaluation
    if (v.airborne) {
      v.vy -= 21.5 * dt;
      v.y += v.vy * dt;
      v.airTime += dt;
      const heightAbove = Math.max(0, v.y - baseTerrainY);
      if (heightAbove > v.peakAirHeight) v.peakAirHeight = heightAbove;

      if (v.y <= rampSurfaceY) {
        v.y = rampSurfaceY;
        const landingVy = Math.abs(v.vy);
        v.vy = 0;
        v.airborne = false;

        if (landingVy > 5.5) {
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.32);
          this.audio.playImpact(Math.min(0.75, landingVy / 18));
          this.spawnParticleBurst(v.x, v.y + 0.2, v.z, 9, 0xd6b58c, 3.8);
        }

        const stunt = computeStuntJumpReward(v.airTime, v.peakAirHeight);
        if (stunt.qualifies) {
          this.progression = appendTransaction(
            {
              ...this.progression,
              cash: this.progression.cash + stunt.cash,
              xp: this.progression.xp + stunt.xp,
              stuntsCompleted: this.progression.stuntsCompleted + 1,
            },
            `Stunt Bonus: ${stunt.label}`,
            'mission',
            stunt.cash,
            'wallet',
            this.clockString()
          );
          this.audio.playChime('stunt');
          this.showNotification(
            `${stunt.label} (+₹${stunt.cash})`,
            `Air Time ${v.airTime.toFixed(1)}s · Peak ${v.peakAirHeight.toFixed(1)}m · +${stunt.xp} XP`,
            'gold'
          );
          this.voice.speak('Odisha Stunt Watch', `Unbelievable jump! ${stunt.label} Earned ${stunt.cash} rupees!`, 'commentary', 4.2, true);
          this.saveGameToStorage(true);
          this.emitHud();
        }
        v.airTime = 0;
        v.peakAirHeight = 0;
      }
    } else {
      v.y = rampSurfaceY;
      v.vy = 0;
    }

    // Realistic 4-Wheel Terrain Slope Alignment + Dynamic Chassis Squat / Brake Dive / Hairpin Body Roll
    const halfL = spec.length * 0.42;
    const halfW = spec.width * 0.42;
    const hF = getTerrainHeight(v.x + nextSinH * halfL, v.z + nextCosH * halfL);
    const hB = getTerrainHeight(v.x - nextSinH * halfL, v.z - nextCosH * halfL);
    const hL = getTerrainHeight(v.x - nextRightX * halfW, v.z - nextRightZ * halfW);
    const hR = getTerrainHeight(v.x + nextRightX * halfW, v.z + nextRightZ * halfW);
    const slope = computeTerrainTilt(hF, hB, hL, hR, spec.length * 0.84, spec.width * 0.84);

    const accelDelta = (v.speed - prevSpeed) / Math.max(0.01, dt);
    const weightTransfer = computeChassisWeightTransfer(accelDelta, steerInput, v.speed, v.type === 'bike');
    const targetPitch = v.airborne
      ? THREE.MathUtils.clamp(-v.vy * 0.032, -0.35, 0.35)
      : onRampSlope > 0
        ? -onRampSlope
        : slope.pitch + weightTransfer.pitchOffset;
    const targetRoll = v.airborne ? weightTransfer.rollOffset * 0.5 : slope.roll + weightTransfer.rollOffset;

    v.pitch = THREE.MathUtils.damp(v.pitch, targetPitch, 9.5, dt);
    v.roll = THREE.MathUtils.damp(v.roll, targetRoll, 9.5, dt);

    v.rig.group.position.set(v.x, v.y, v.z);
    v.rig.group.rotation.order = 'YXZ';
    v.rig.group.rotation.set(v.pitch, v.heading, v.roll);

    const wheelSpin = v.speed * dt * 2.45;
    for (let i = 0; i < v.rig.wheels.length; i++) {
      v.rig.wheels[i].rotation.x += wheelSpin;
    }

    if (v.hp < v.maxHp * 0.45 && Math.random() < dt * 10) {
      this.spawnParticleBurst(v.x, v.y + 1.1, v.z, 1, 0x475569, 2.2);
    }

    this.playerX = v.x;
    this.playerY = v.y;
    this.playerZ = v.z;
    this.playerHeading = v.heading;
    this.isSwimming = false;

    if (!this.pointerDragging && Math.abs(v.speed) > 2.2) {
      let diff = v.heading - this.camYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.camYaw += diff * (1 - Math.exp(-3.4 * dt));
    }

    // Mass-weighted momentum vehicle-to-vehicle collisions
    const myMass = v.type === 'truck' || v.type === 'bus' ? 3.2 : v.type === 'suv' || v.type === 'police' ? 1.8 : v.type === 'bike' ? 0.55 : 1.0;
    for (let i = 0; i < this.vehicles.length; i++) {
      const other = this.vehicles[i];
      if (other === v) continue;
      const dist = Math.hypot(other.x - v.x, other.z - v.z);
      const minDist = (VEHICLE_CATALOG[v.type].width + VEHICLE_CATALOG[other.type].width) * 0.65;
      if (dist < minDist && dist > 0.01) {
        const otherMass = other.type === 'truck' || other.type === 'bus' ? 3.2 : other.type === 'suv' || other.type === 'police' ? 1.8 : other.type === 'bike' ? 0.55 : 1.0;
        const totalMass = myMass + otherMass;
        const nxPush = (v.x - other.x) / dist;
        const nzPush = (v.z - other.z) / dist;
        const overlap = minDist - dist;
        v.x += nxPush * overlap * (otherMass / totalMass);
        v.z += nzPush * overlap * (otherMass / totalMass);
        other.x -= nxPush * overlap * (myMass / totalMass);
        other.z -= nzPush * overlap * (myMass / totalMass);

        if (Math.abs(v.speed) > 9) {
          const impact = Math.min(1, Math.abs(v.speed) / 26);
          this.applyVehicleDamage(v, impact * 16 * (otherMass / Math.max(0.8, myMass)));
          other.hitFlashTimer = 0.08;
          v.speed *= 0.42 + 0.25 * (myMass / totalMass);
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.5 * impact);
          this.hitstopTimer = 0.04;
          this.audio.playImpact(impact);
          this.spawnParticleBurst((v.x + other.x) * 0.5, v.y + 0.9, (v.z + other.z) * 0.5, 14, 0xf97316, 6.0);
          if (other.isPolice) {
            this.raiseWantedLevel(Math.min(5, Math.max(2, this.wantedLevel + 1)), 'Ramming Odisha Police!');
          } else if (impact > 0.55) {
            this.raiseWantedLevel(Math.min(5, Math.max(1, this.wantedLevel + 1)), 'Reckless Collision on Highway');
          }
        }
      }
    }
  }

  private applyVehicleDamage(v: VehicleActor, amount: number): void {
    v.hp = Math.max(0, v.hp - amount);
    if (v.hp <= 0 && v === this.activeVehicle) {
      this.spawnParticleBurst(v.x, v.y + 1.2, v.z, 26, 0xef4444, 9.5);
      this.shakeTrauma = 1.0;
      this.audio.playImpact(1.0);
      this.exitVehicleIfInside();
      this.damagePlayer(38);
      v.hp = v.maxHp * 0.35;
      this.showNotification('VEHICLE DISABLED', 'Engine smoked! Visit Kalinga Motors to repair', 'crimson');
    }
  }

  private damagePlayer(amount: number): void {
    if (this.damageCooldown > 0) return;
    this.damageCooldown = 0.55;
    this.hp = Math.max(0, this.hp - amount);
    this.hurtExprTimer = 2.2;
    this.hitFlinchTimer = 0.52;
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.45);
    this.audio.playImpact(0.75);
    if (this.hp <= 0) {
      this.triggerGameOver('wasted');
    }
  }

  private triggerGameOver(reason: 'wasted' | 'busted'): void {
    this.phase = 'gameover';
    this.gameoverReason = reason;
    this.keysHeld.clear();
    this.audio.playChime('wanted');
    this.audio.updateLoops(false, 0, null, false, true, 0.016);
    this.syncBodyState();
    this.emitHud();
  }

  private raiseWantedLevel(level: number, reason: string): void {
    const next = Math.min(5, Math.max(this.wantedLevel, level));
    this.angryExprTimer = 3.2;
    if (next > this.wantedLevel) {
      this.wantedLevel = next;
      this.wantedCooldown = 14 + next * 3.5;
      this.audio.playChime('wanted');
      this.showNotification(`WANTED ★ ${next}`, reason, 'crimson');
      this.voice.speak('Odisha Police Dispatch', `Alert! Wanted level ${next} active: ${reason}`, 'police', 4.6, true);
      this.emitHud();
    } else {
      this.wantedCooldown = Math.max(this.wantedCooldown, 12 + next * 3);
    }
  }

  private updateTrafficAndPolice(dt: number): void {
    let policeInSight = false;
    let closestPoliceDist = Infinity;

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v === this.activeVehicle) continue;

      if (v.hitFlashTimer > 0) {
        v.hitFlashTimer -= dt;
        v.rig.bodyMat.emissive.setHex(v.hitFlashTimer > 0 ? 0xffffff : 0x000000);
        v.rig.bodyMat.emissiveIntensity = v.hitFlashTimer > 0 ? 0.6 : 0;
      }

      if (v.isPolice && v.rig.policeRed && v.rig.policeBlue) {
        const flash = this.wantedLevel > 0 ? Math.sin(this.elapsedTime * 16 + i) > 0 : false;
        v.rig.policeRed.emissiveIntensity = flash ? 3.2 : 0.25;
        v.rig.policeBlue.emissiveIntensity = !flash && this.wantedLevel > 0 ? 3.2 : 0.25;
      }

      if (v.isPolice && this.wantedLevel > 0) {
        const distToPlayer = Math.hypot(this.playerX - v.x, this.playerZ - v.z);
        if (distToPlayer < closestPoliceDist) closestPoliceDist = distToPlayer;
        if (distToPlayer < 58) policeInSight = true;

        if (distToPlayer > 115) {
          const spawnAng = this.playerHeading + (i - 1) * 1.4;
          const sx = THREE.MathUtils.clamp(this.playerX + Math.sin(spawnAng) * 58, -PLAYABLE_LIMIT, PLAYABLE_LIMIT);
          const sz = THREE.MathUtils.clamp(this.playerZ + Math.cos(spawnAng) * 58, -PLAYABLE_LIMIT, PLAYABLE_LIMIT);
          if (!isWaterAt(sx, sz)) {
            v.x = sx;
            v.z = sz;
          }
        }

        let aimX = this.playerX;
        let aimZ = this.playerZ;
        if (v.policeRole === 'interceptor' && this.activeVehicle) {
          aimX += Math.sin(this.activeVehicle.heading) * 14;
          aimZ += Math.cos(this.activeVehicle.heading) * 14;
        } else if (v.policeRole === 'flanker') {
          const flankAng = this.playerHeading + Math.PI * 0.5;
          aimX += Math.sin(flankAng) * 9;
          aimZ += Math.cos(flankAng) * 9;
        }

        const desiredHeading = Math.atan2(aimX - v.x, aimZ - v.z);
        let diff = desiredHeading - v.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.heading += THREE.MathUtils.clamp(diff, -2.6 * dt, 2.6 * dt);

        const chaseSpeed = 14 + this.wantedLevel * 2.8;
        v.speed = THREE.MathUtils.damp(v.speed, distToPlayer < 6.5 ? 5.5 : chaseSpeed, 3.2, dt);

        const nx = v.x + Math.sin(v.heading) * v.speed * dt;
        const nz = v.z + Math.cos(v.heading) * v.speed * dt;
        if (!isWaterAt(nx, nz)) {
          const res = this.resolveStaticCollisions(nx, nz, 1.3);
          v.x = res.x;
          v.z = res.z;
        }
        v.y = Math.max(WATER_LEVEL + 0.1, getTerrainHeight(v.x, v.z));
        v.rig.group.position.set(v.x, v.y, v.z);
        v.rig.group.rotation.y = v.heading;
        for (let w = 0; w < v.rig.wheels.length; w++) {
          v.rig.wheels[w].rotation.x += v.speed * dt * 2.2;
        }

        if (distToPlayer < 5.5) {
          v.telegraphTimer += dt;
          if (v.telegraphTimer > 0.45) {
            v.telegraphTimer = 0;
            if (this.activeVehicle) {
              this.applyVehicleDamage(this.activeVehicle, 10);
              this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.35);
            } else {
              this.damagePlayer(14);
            }
          }
        }
      } else if (v.isTraffic) {
        const road = ODISHA_ROADS[v.roadIndex];
        const dx = road.to.x - road.from.x;
        const dz = road.to.z - road.from.z;
        const len = Math.max(1, Math.hypot(dx, dz));
        const cruiseSpeed = v.type === 'bus' || v.type === 'truck' ? 8.5 : 11.5;

        let blockedAhead = Math.hypot(this.playerX - v.x, this.playerZ - v.z) < 9.5;
        if (!blockedAhead) {
          for (let j = 0; j < this.vehicles.length; j++) {
            if (j === i) continue;
            const other = this.vehicles[j];
            if (Math.hypot(other.x - v.x, other.z - v.z) < 7.5) {
              blockedAhead = true;
              break;
            }
          }
        }
        v.speed = blockedAhead
          ? THREE.MathUtils.damp(v.speed, 0, 8, dt)
          : THREE.MathUtils.damp(v.speed, cruiseSpeed, 3, dt);

        v.roadT += (v.speed * dt / len) * v.roadDir;
        if (v.roadT >= 0.96) {
          v.roadT = 0.96;
          v.roadDir = -1;
        } else if (v.roadT <= 0.04) {
          v.roadT = 0.04;
          v.roadDir = 1;
        }

        const roadHeading = Math.atan2(dx * v.roadDir, dz * v.roadDir);
        const laneOffset = 2.6;
        const leftX = -Math.cos(roadHeading) * laneOffset;
        const leftZ = Math.sin(roadHeading) * laneOffset;

        v.x = road.from.x + dx * v.roadT + leftX;
        v.z = road.from.z + dz * v.roadT + leftZ;
        v.y = Math.max(WATER_LEVEL + 0.15, getTerrainHeight(v.x, v.z));
        v.heading = roadHeading;
        v.rig.group.position.set(v.x, v.y, v.z);
        v.rig.group.rotation.y = v.heading;
        for (let w = 0; w < v.rig.wheels.length; w++) {
          v.rig.wheels[w].rotation.x += v.speed * dt * 2.2;
        }
      }
    }

    if (this.wantedLevel > 0) {
      const nextW = updateWantedTimer(this.wantedLevel, this.wantedCooldown, policeInSight, dt);
      this.wantedLevel = nextW.wantedLevel;
      this.wantedCooldown = nextW.cooldown;
      if (nextW.evaded) {
        this.tryUnlockAchievement('heat_escapee');
        this.showNotification('WANTED EVADED!', 'Odisha Police lost your trail', 'emerald');
        this.audio.playChime('discover');
      }

      const playerSpeed = this.activeVehicle ? Math.abs(this.activeVehicle.speed) : 0;
      if (closestPoliceDist < 5.2 && playerSpeed < 2.2) {
        this.bustedTimer += dt;
        if (this.bustedTimer > 3.2) {
          this.bustedTimer = 0;
          this.triggerGameOver('busted');
        }
      } else {
        this.bustedTimer = Math.max(0, this.bustedTimer - dt * 1.5);
      }
    }
  }

  /**
   * Distance-optimized Living NPC AI for all 52 professions:
   * - Follows daily shift schedule (commuting_work -> working -> commuting_home -> resting)
   * - Executes genuine job animations (vending, patrolling, farming, wrenching, coaching)
   * - Reacts to player proximity, vehicle horns, and wanted chases
   */
  private updateLivingNpcs(dt: number): void {
    this.npcTickCounter++;
    const stepDistant = this.npcTickCounter % 6 === 0;

    for (let i = 0; i < this.livingNpcs.length; i++) {
      const npc = this.livingNpcs[i];
      if (npc.interactCooldown > 0) npc.interactCooldown = Math.max(0, npc.interactCooldown - dt);

      const distToPlayer = Math.hypot(npc.x - this.playerX, npc.z - this.playerZ);
      const isClose = distToPlayer < 75;
      npc.rig.group.visible = distToPlayer < 135;

      if (!isClose && !stepDistant) continue;
      const effDt = isClose ? dt : dt * 6;

      const phase = getNpcSchedulePhase(npc.def, this.timeOfDay);
      let targetX = npc.def.workX;
      let targetZ = npc.def.workZ;
      let isMoving = false;

      if (npc.reactionTimer > 0) npc.reactionTimer = Math.max(0, npc.reactionTimer - effDt);
      if (npc.startleTimer > 0) npc.startleTimer = Math.max(0, npc.startleTimer - effDt);

      // Auto-startle citizens if player drives past very fast right beside them
      if (
        this.activeVehicle &&
        Math.abs(this.activeVehicle.speed) > 10.5 &&
        distToPlayer < 7.8 &&
        npc.startleTimer <= 0.2 &&
        npc.def.behavior !== 'patrol'
      ) {
        npc.startleTimer = 2.0;
      }

      const reactionMode = computeNpcReaction({
        wantedLevel: this.wantedLevel,
        distToPlayer,
        isPolice: npc.def.behavior === 'patrol',
        startleTimer: npc.startleTimer,
        greetTimer: npc.reactionTimer,
      });

      if (reactionMode === 'fleeing') {
        const awayAngle = Math.atan2(npc.x - this.playerX, npc.z - this.playerZ);
        npc.heading = awayAngle;
        const fx = npc.x + Math.sin(awayAngle) * 3.6 * effDt;
        const fz = npc.z + Math.cos(awayAngle) * 3.6 * effDt;
        if (!isWaterAt(fx, fz)) {
          npc.x = fx;
          npc.z = fz;
          isMoving = true;
        }
        npc.activityText = 'Taking cover from police chase';
      } else if (reactionMode === 'startled') {
        const awayAngle = Math.atan2(npc.x - this.playerX, npc.z - this.playerZ);
        npc.heading = Math.atan2(this.playerX - npc.x, this.playerZ - npc.z);
        if (distToPlayer < 9.5) {
          const sx = npc.x + Math.sin(awayAngle) * 2.1 * effDt;
          const sz = npc.z + Math.cos(awayAngle) * 2.1 * effDt;
          if (!isWaterAt(sx, sz)) {
            npc.x = sx;
            npc.z = sz;
          }
        }
        npc.activityText = 'Startled! Stepping clear of traffic';
      } else if (reactionMode === 'greeted') {
        npc.heading = Math.atan2(this.playerX - npc.x, this.playerZ - npc.z);
        npc.activityText = 'Greeting Arjun with a smile';
      } else if (phase === 'working') {
        const distWork = Math.hypot(npc.def.workX - npc.x, npc.def.workZ - npc.z);
        if (distWork > 4.5) {
          targetX = npc.def.workX;
          targetZ = npc.def.workZ;
          npc.heading = Math.atan2(targetX - npc.x, targetZ - npc.z);
          const nx = npc.x + Math.sin(npc.heading) * npc.speed * effDt;
          const nz = npc.z + Math.cos(npc.heading) * npc.speed * effDt;
          if (!isWaterAt(nx, nz)) {
            npc.x = nx;
            npc.z = nz;
          }
          isMoving = true;
          npc.activityText = `Heading to ${npc.def.district} shift`;
        } else {
          npc.activityText = npc.def.workActionText;
          npc.workTimer -= effDt;
          if (npc.def.behavior === 'patrol' || npc.def.behavior === 'driver' || npc.def.behavior === 'farmer') {
            const patrolR = npc.def.behavior === 'patrol' ? 5.2 : 3.2;
            const orbitAng = this.elapsedTime * 0.45 + i;
            const px = npc.def.workX + Math.cos(orbitAng) * patrolR;
            const pz = npc.def.workZ + Math.sin(orbitAng) * patrolR;
            npc.heading = Math.atan2(px - npc.x, pz - npc.z);
            const nx = npc.x + Math.sin(npc.heading) * (npc.speed * 0.72) * effDt;
            const nz = npc.z + Math.cos(npc.heading) * (npc.speed * 0.72) * effDt;
            if (!isWaterAt(nx, nz)) {
              npc.x = nx;
              npc.z = nz;
              isMoving = true;
            }
          } else if (distToPlayer < 7.0) {
            npc.heading = Math.atan2(this.playerX - npc.x, this.playerZ - npc.z);
          } else if (npc.workTimer <= 0) {
            npc.workTimer = 2.6 + (i % 3);
            npc.heading += Math.sin(this.elapsedTime + i) * 0.9;
          }
        }
      } else {
        const distHome = Math.hypot(npc.def.homeX - npc.x, npc.def.homeZ - npc.z);
        if (distHome > 3.0) {
          npc.heading = Math.atan2(npc.def.homeX - npc.x, npc.def.homeZ - npc.z);
          const nx = npc.x + Math.sin(npc.heading) * npc.speed * effDt;
          const nz = npc.z + Math.cos(npc.heading) * npc.speed * effDt;
          if (!isWaterAt(nx, nz)) {
            npc.x = nx;
            npc.z = nz;
          }
          isMoving = true;
          npc.activityText = 'Returning home after shift';
        } else {
          npc.activityText = 'Off-duty resting';
        }
      }

      const py = Math.max(WATER_LEVEL + 0.1, getTerrainHeight(npc.x, npc.z));
      npc.rig.group.position.set(npc.x, py, npc.z);
      npc.rig.group.rotation.y = npc.heading;

      if (isClose) {
        if (reactionMode === 'startled') {
          // Physical jump-hop + defensive raised hands
          const hop = Math.abs(Math.sin(npc.startleTimer * 6.5)) * 0.14;
          npc.rig.bodyPivot.position.y = hop;
          npc.rig.leftLeg.rotation.x = 0.08;
          npc.rig.rightLeg.rotation.x = -0.08;
          npc.rig.leftArm.rotation.x = -2.1;
          npc.rig.rightArm.rotation.x = -2.1;
          npc.rig.leftForearm.rotation.x = -0.75;
          npc.rig.rightForearm.rotation.x = -0.75;
          npc.rig.headGroup.rotation.x = -0.15;
          npc.rig.headGroup.rotation.y = Math.sin(this.elapsedTime * 14 + i) * 0.12;
        } else if (isMoving) {
          npc.walkPhase += npc.speed * effDt * (reactionMode === 'fleeing' ? 3.8 : 2.5);
          const sw = Math.sin(npc.walkPhase) * (reactionMode === 'fleeing' ? 0.72 : 0.48);
          const csw = Math.cos(npc.walkPhase);
          npc.rig.leftLeg.rotation.x = sw;
          npc.rig.rightLeg.rotation.x = -sw;
          npc.rig.leftShin.rotation.x = Math.max(0.05, -csw * 0.42 + 0.25);
          npc.rig.rightShin.rotation.x = Math.max(0.05, csw * 0.42 + 0.25);
          if (reactionMode === 'fleeing') {
            npc.rig.leftArm.rotation.x = -2.35 + sw * 0.3;
            npc.rig.rightArm.rotation.x = -2.35 - sw * 0.3;
            npc.rig.leftForearm.rotation.x = -0.5;
            npc.rig.rightForearm.rotation.x = -0.5;
          } else {
            npc.rig.leftArm.rotation.x = -sw * 0.72;
            npc.rig.rightArm.rotation.x = sw * 0.72;
            npc.rig.leftForearm.rotation.x = -0.35 - Math.max(0, -sw) * 0.2;
            npc.rig.rightForearm.rotation.x = -0.35 - Math.max(0, sw) * 0.2;
          }
          npc.rig.bodyPivot.position.y = Math.abs(Math.sin(npc.walkPhase)) * 0.025;
          npc.rig.headGroup.rotation.x = 0;
          npc.rig.headGroup.rotation.y = 0;
        } else {
          npc.rig.leftLeg.rotation.x = 0;
          npc.rig.rightLeg.rotation.x = 0;
          npc.rig.leftShin.rotation.x = 0.03;
          npc.rig.rightShin.rotation.x = 0.03;
          npc.rig.bodyPivot.position.y = Math.sin(this.elapsedTime * 2.0 + i) * 0.008;
          npc.rig.headGroup.rotation.x = 0;
          npc.rig.headGroup.rotation.y =
            reactionMode === 'greeted'
              ? Math.sin(this.elapsedTime * 4 + i) * 0.1
              : Math.sin(this.elapsedTime * 0.9 + i * 1.7) * 0.16;
          if (reactionMode === 'greeted') {
            npc.rig.rightArm.rotation.x = -2.25 + Math.sin(this.elapsedTime * 10 + i) * 0.25;
            npc.rig.rightForearm.rotation.x = -0.55;
            npc.rig.leftArm.rotation.x = -0.2;
            npc.rig.leftForearm.rotation.x = -0.35;
          } else if (npc.def.behavior === 'vendor' || npc.def.behavior === 'coach') {
            npc.rig.rightArm.rotation.x = -1.15 + Math.sin(this.elapsedTime * 5 + i) * 0.36;
            npc.rig.rightForearm.rotation.x = -0.65;
            npc.rig.leftArm.rotation.x = -0.25;
            npc.rig.leftForearm.rotation.x = -0.45;
          } else if (npc.def.behavior === 'worker' || npc.def.behavior === 'artist') {
            npc.rig.rightArm.rotation.x = -0.82 + Math.sin(this.elapsedTime * 7 + i) * 0.32;
            npc.rig.rightForearm.rotation.x = -0.78;
            npc.rig.leftArm.rotation.x = -0.72 - Math.sin(this.elapsedTime * 7 + i) * 0.24;
            npc.rig.leftForearm.rotation.x = -0.72;
          } else {
            npc.rig.rightArm.rotation.x = Math.sin(this.elapsedTime * 2 + i) * 0.14;
            npc.rig.leftArm.rotation.x = -Math.sin(this.elapsedTime * 2 + i) * 0.1;
            npc.rig.rightForearm.rotation.x = -0.22;
            npc.rig.leftForearm.rotation.x = -0.22;
          }
        }
      }
    }
  }

  private checkDiscoveries(): void {
    const res = checkLandmarkDiscovery(this.playerX, this.playerZ, this.progression.discoveredIds);
    if (res.newlyDiscovered) {
      const lm = res.newlyDiscovered;
      this.progression = appendTransaction(
        {
          ...this.progression,
          discoveredIds: [...this.progression.discoveredIds, lm.id],
          cash: this.progression.cash + res.rewardCash,
          xp: this.progression.xp + 180,
        },
        `Discovery Bonus: ${lm.name}`,
        'mission',
        res.rewardCash,
        'wallet',
        this.clockString()
      );
      this.audio.playChime('discover');
      this.showNotification(`DISCOVERED: ${lm.name}`, `${lm.subtitle} · +₹${res.rewardCash}`, 'gold');

      if (lm.id === 'puri') this.tryUnlockAchievement('darshan_puri');
      if (lm.id === 'konark') this.tryUnlockAchievement('sun_chariot');
      if (this.progression.discoveredIds.length >= 6) {
        this.tryUnlockAchievement('odisha_explorer');
      }
      this.saveGameToStorage(true);
      this.emitHud();
    }

    // Track Kapilash Hill Barabanka 12-Bend Hairpin Ghat Road & Summit Darshan
    const bara = getBarabankaRoadInfo(this.playerX, this.playerZ);
    if (bara.onRoad && bara.bendNumber !== this.lastBarabankaBend && bara.bendNumber >= 1) {
      this.lastBarabankaBend = bara.bendNumber;
      this.showNotification(
        `BARABANKA GHAT · TURN ${bara.bendNumber}/12`,
        bara.bendNumber === 12
          ? 'Final Hairpin — Shree Chandrasekhar Shiva Mandir Ahead!'
          : `Kapilash Hill Climb · Elevation ${Math.round(this.playerY)}m`,
        'gold'
      );
    } else if (!bara.nearHill) {
      this.lastBarabankaBend = 0;
    }

    const dKapSummit = Math.hypot(this.playerX - KAPILASH_HILL.x, this.playerZ - KAPILASH_HILL.z);
    if (dKapSummit <= 13.5 && this.playerY >= KAPILASH_HILL.summitHeight - 2.2) {
      this.tryUnlockAchievement('kapilash_darshan');
    }
  }

  private updateActiveMission(dt: number): void {
    if (!this.activeMission) return;
    if (this.missionTimer !== null) {
      this.missionTimer -= dt;
      if (this.missionTimer <= 0) {
        this.showNotification('MISSION TIMED OUT', `${this.activeMission.title} — retry anytime from Map [M]`, 'crimson');
        this.activeMission = null;
        this.missionTimer = null;
        this.emitHud();
        return;
      }
    }

    const step = this.activeMission.steps[this.missionStepIndex];
    if (!step) return;
    const dist = Math.hypot(this.playerX - step.targetX, this.playerZ - step.targetZ);
    if (dist <= step.radius && (!step.requiresVehicle || this.activeVehicle !== null)) {
      if (step.wantedTrigger) {
        this.raiseWantedLevel(step.wantedTrigger, 'Syndicate tipped off Odisha Police!');
      }

      this.missionStepIndex++;
      if (this.missionStepIndex >= this.activeMission.steps.length) {
        const completed = this.activeMission;
        const isJob = completed.category === 'job';
        this.progression = appendTransaction(
          {
            ...this.progression,
            cash: this.progression.cash + completed.rewardCash,
            xp: this.progression.xp + completed.rewardXp,
            completedMissionIds: this.progression.completedMissionIds.includes(completed.id)
              ? this.progression.completedMissionIds
              : [...this.progression.completedMissionIds, completed.id],
          },
          `${isJob ? 'Salary' : 'Mission'}: ${completed.title}`,
          isJob ? 'salary' : 'mission',
          completed.rewardCash,
          'wallet',
          this.clockString()
        );
        this.activeMission = null;
        this.missionTimer = null;
        this.gpsTarget = null;
        this.audio.playChime('mission');
        this.happyExprTimer = 4.0;
        this.emoteWaveTimer = 2.0;
        this.spawnParticleBurst(this.playerX, this.playerY + 2, this.playerZ, 22, 0xfacc15, 7);
        this.showNotification(
          `${isJob ? 'SALARY PAID' : 'MISSION COMPLETE'}: ${completed.title}`,
          `+₹${completed.rewardCash.toLocaleString()} · +${completed.rewardXp} XP`,
          'emerald'
        );
        if (this.progression.completedMissionIds.length >= 2) {
          this.tryUnlockAchievement('mission_hero');
        }
        this.saveGameToStorage(true);
        this.emitHud();
      } else {
        const nextStep = this.activeMission.steps[this.missionStepIndex];
        this.gpsTarget = { x: nextStep.targetX, z: nextStep.targetZ, label: this.activeMission.title };
        this.audio.playChime('cash');
        this.showNotification('CHECKPOINT REACHED', nextStep.instruction, 'gold');
        this.emitHud();
      }
    }
  }

  private updateBeacon(): void {
    if (this.activeInterior) {
      this.beaconGroup.visible = false;
      return;
    }
    const activeTarget = this.activeMission
      ? {
          x: this.activeMission.steps[this.missionStepIndex]?.targetX ?? 0,
          z: this.activeMission.steps[this.missionStepIndex]?.targetZ ?? 0,
          isMission: true,
        }
      : this.gpsTarget
        ? { x: this.gpsTarget.x, z: this.gpsTarget.z, isMission: false }
        : null;

    if (!activeTarget) {
      this.beaconGroup.visible = false;
      return;
    }
    this.beaconGroup.visible = true;
    const by = Math.max(WATER_LEVEL + 0.1, getTerrainHeight(activeTarget.x, activeTarget.z));
    this.beaconGroup.position.set(activeTarget.x, by, activeTarget.z);
    this.beaconBeamMat.color.setHex(activeTarget.isMission ? 0xfacc15 : 0x22d3ee);
  }

  private updateCamera(dt: number): void {
    // Special Cricket Batting Camera behind batter looking down the pitch
    if (this.cricketState?.active) {
      const cx = this.world.cricketPos.x;
      const cz = this.world.cricketPos.z;
      const cy = getTerrainHeight(cx, cz);
      this.camera.position.set(cx + 1.6, cy + 3.2, cz + 11.4);
      this.camera.lookAt(cx, cy + 1.0, cz - 4.5);
      return;
    }

    // Special Interior Third-Person Camera bounded inside room walls
    if (this.activeInterior) {
      const dist = 4.6;
      const desiredX = THREE.MathUtils.clamp(this.playerX - Math.sin(this.camYaw) * dist, -INTERIOR_HALF_W + 0.8, INTERIOR_HALF_W - 0.8);
      const desiredZ = THREE.MathUtils.clamp(this.playerZ - Math.cos(this.camYaw) * dist, -INTERIOR_HALF_D + 0.8, INTERIOR_HALF_D - 0.8);
      const desiredY = INTERIOR_BASE_Y + 2.4 + this.camPitch * 1.8;

      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 9, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 9, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 9, dt);

      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, this.playerX, 12, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, INTERIOR_BASE_Y + 1.55, 12, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, this.playerZ - 1.2, 12, dt);

      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    const inVeh = this.activeVehicle !== null;

    // Portrait Close-Up Camera (Front 3/4 view framing Arjun's sculpted 3D face, eyes & live reactions!)
    if (!inVeh && this.portraitMode) {
      const sinH = Math.sin(this.playerHeading);
      const cosH = Math.cos(this.playerHeading);
      const desiredX = this.playerX + sinH * 0.92 + cosH * 0.16;
      const desiredZ = this.playerZ + cosH * 0.92 - sinH * 0.16;
      const desiredY = this.playerY + 1.66;
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 10, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 10, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 10, dt);
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, this.playerX, 12, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, this.playerY + 1.56, 12, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, this.playerZ, 12, dt);
      if (Math.abs(this.camera.fov - 38) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 38, 8, dt);
        this.camera.updateProjectionMatrix();
      }
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    // Hood / Cockpit Realistic Driving Camera Mode
    if (inVeh && this.cameraMode === 'hood') {
      const v = this.activeVehicle!;
      const sinH = Math.sin(v.heading);
      const cosH = Math.cos(v.heading);
      const hoodX = v.x + sinH * 0.55;
      const hoodZ = v.z + cosH * 0.55;
      const hoodY = v.y + (v.type === 'bus' || v.type === 'truck' ? 2.55 : v.type === 'bike' ? 1.48 : 1.72);
      this.camPos.set(hoodX, hoodY, hoodZ);
      this.camLook.set(v.x + sinH * 24, hoodY - 0.55 + Math.sin(-v.pitch) * 6, v.z + cosH * 24);
      const targetFov = 68 + (this.isNitroBoosting ? 12 : Math.min(10, Math.abs(v.speed) * 0.35));
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
        this.camera.updateProjectionMatrix();
      }
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    const isArmedFoot = !inVeh && this.progression.activeWeapon !== 'unarmed' && !this.phoneHeld;
    const cinematicMult = this.cameraMode === 'cinematic' ? 1.55 : 1.0;
    const baseFootDist = isArmedFoot ? 3.25 : 4.55;
    const dist = (inVeh ? (this.activeVehicle!.type === 'bus' || this.activeVehicle!.type === 'truck' ? 12.2 : 8.2) : baseFootDist) * cinematicMult;
    const height = (inVeh ? 3.55 : isArmedFoot ? 1.88 : 2.18) * (this.cameraMode === 'cinematic' ? 1.38 : 1.0);
    // Subtle over-the-shoulder right offset when aiming a firearm on foot (authentic AAA TPS framing)
    const shoulderOffset = isArmedFoot ? 0.58 : 0.0;
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);

    const desiredX = this.playerX - Math.sin(this.camYaw) * dist + rightX * shoulderOffset;
    const desiredZ = this.playerZ - Math.cos(this.camYaw) * dist + rightZ * shoulderOffset;
    const groundAtCam = getTerrainHeight(desiredX, desiredZ);
    const desiredY = Math.max(groundAtCam + 1.25, this.playerY + height + this.camPitch * 3.6);

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 8.5, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 7.5, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 8.5, dt);

    const lookTargetY = this.playerY + (inVeh ? 1.65 : isArmedFoot ? 1.54 : 1.46);
    const aimLookX = this.playerX + rightX * (isArmedFoot ? 0.46 : 0.0) + (isArmedFoot ? Math.sin(this.camYaw) * 6 : 0);
    const aimLookZ = this.playerZ + rightZ * (isArmedFoot ? 0.46 : 0.0) + (isArmedFoot ? Math.cos(this.camYaw) * 6 : 0);
    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, aimLookX, 12, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, lookTargetY, 12, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, aimLookZ, 12, dt);

    let sx = 0;
    let sy = 0;
    if (this.shakeTrauma > 0.001) {
      const amt = this.shakeTrauma * this.shakeTrauma * 0.55;
      sx = (Math.random() - 0.5) * amt;
      sy = (Math.random() - 0.5) * amt;
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.9);
    }

    const targetFov = inVeh
      ? 58 + Math.min(13, Math.abs(this.activeVehicle!.speed) * 0.36) + (this.isNitroBoosting ? 9 : 0)
      : isArmedFoot
        ? 48
        : 54;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);
  }

  private spawnParticleBurst(x: number, y: number, z: number, count: number, colorHex: number, speed: number): void {
    const cap = this.quality === 'low' ? Math.ceil(count * 0.45) : count;
    for (let i = 0; i < cap; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particles.length;
      slot.active = true;
      slot.x = x + (Math.random() - 0.5) * 0.5;
      slot.y = y + Math.random() * 0.3;
      slot.z = z + (Math.random() - 0.5) * 0.5;
      const a = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      slot.vx = Math.cos(a) * spd;
      slot.vy = 1.6 + Math.random() * speed * 0.7;
      slot.vz = Math.sin(a) * spd;
      slot.maxLife = 0.35 + Math.random() * 0.45;
      slot.life = slot.maxLife;
      slot.scale = 0.55 + Math.random() * 0.75;
      slot.colorHex = colorHex;
    }
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _mat4.makeTranslation(0, -120, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= 9.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.scale * (p.life / p.maxLife);
      _v1.set(p.x, p.y, p.z);
      _scale.set(s, s, s);
      _quat.identity();
      _mat4.compose(_v1, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(p.colorHex));
    }
    if (anyChanged) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateRain(dt: number): void {
    if (this.weather !== 'monsoon' || this.activeInterior) return;
    const count = this.rainOffsets.length / 3;
    _quat.identity();
    _scale.set(1, 1, 1);
    for (let i = 0; i < count; i++) {
      let ry = this.rainOffsets[i * 3 + 1] - 28 * dt;
      if (ry < 0) ry = 24;
      this.rainOffsets[i * 3 + 1] = ry;
      _v1.set(
        this.playerX + this.rainOffsets[i * 3],
        this.playerY + ry - 2,
        this.playerZ + this.rainOffsets[i * 3 + 2]
      );
      _mat4.compose(_v1, _quat, _scale);
      this.rainMesh.setMatrixAt(i, _mat4);
    }
    this.rainMesh.instanceMatrix.needsUpdate = true;
  }

  private updateAudioLoops(dt: number): void {
    const speedRatio = this.activeVehicle
      ? this.activeVehicle.speed / VEHICLE_CATALOG[this.activeVehicle.type].maxSpeed
      : 0;
    this.audio.updateLoops(
      this.activeVehicle !== null,
      speedRatio,
      this.activeVehicle?.type ?? null,
      this.wantedLevel > 0,
      this.phase !== 'playing',
      dt,
      this.weather === 'monsoon' && !this.activeInterior,
      this.isNitroBoosting,
      !this.activeInterior
    );
  }

  private resolveStaticCollisions(x: number, z: number, radius: number): { x: number; z: number; collided: boolean } {
    let rx = x;
    let rz = z;
    let collided = false;
    const cols = this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      const minX = c.x - c.halfW - radius;
      const maxX = c.x + c.halfW + radius;
      const minZ = c.z - c.halfD - radius;
      const maxZ = c.z + c.halfD + radius;
      if (rx > minX && rx < maxX && rz > minZ && rz < maxZ) {
        collided = true;
        const penLeft = rx - minX;
        const penRight = maxX - rx;
        const penTop = rz - minZ;
        const penBottom = maxZ - rz;
        const m = Math.min(penLeft, penRight, penTop, penBottom);
        if (m === penLeft) rx = minX;
        else if (m === penRight) rx = maxX;
        else if (m === penTop) rz = minZ;
        else rz = maxZ;
      }
    }
    return { x: rx, z: rz, collided };
  }

  private findNearestVehicle(maxDist: number): VehicleActor | null {
    let best: VehicleActor | null = null;
    let bestDist = maxDist;
    const refX = this.activeInterior ? this.activeInterior.returnX : this.playerX;
    const refZ = this.activeInterior ? this.activeInterior.returnZ : this.playerZ;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v === this.activeVehicle) continue;
      const d = Math.hypot(v.x - refX, v.z - refZ);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  private findNearestEnterableBuilding() {
    for (let i = 0; i < ENTERABLE_BUILDINGS.length; i++) {
      const b = ENTERABLE_BUILDINGS[i];
      const d = Math.hypot(this.playerX - (b.x + b.doorOffsetX), this.playerZ - (b.z + b.doorOffsetZ));
      if (d <= 6.4) return b;
    }
    return null;
  }

  private findNearestSafeHouse() {
    for (let i = 0; i < ODISHA_LANDMARKS.length; i++) {
      const l = ODISHA_LANDMARKS[i];
      if (l.category !== 'house' || l.id === 'home_b18xsu' || !l.interactRadius) continue;
      const frontOffset = l.x < 0 ? 6.2 : -6.2;
      const d = Math.hypot(this.playerX - (l.x + frontOffset), this.playerZ - l.z);
      if (d <= l.interactRadius) return l;
    }
    return null;
  }

  private findNearestWorkingNpc(maxDist: number): LivingNpcActor | null {
    let best: LivingNpcActor | null = null;
    let bestDist = maxDist;
    for (let i = 0; i < this.livingNpcs.length; i++) {
      const n = this.livingNpcs[i];
      const d = Math.hypot(n.x - this.playerX, n.z - this.playerZ);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  }

  private tryUnlockAchievement(id: string): void {
    const res = unlockAchievement(this.progression, id);
    if (res.unlocked) {
      this.progression = res.next;
      this.audio.playChime('mission');
      this.showNotification(`ACHIEVEMENT: ${res.unlocked.title}`, `+₹${res.unlocked.rewardCash}`, 'gold');
    }
  }

  private showNotification(title: string, subtitle: string, tone: 'gold' | 'crimson' | 'emerald'): void {
    this.notification = { id: this.notifSeq++, title, subtitle, tone };
    this.notificationTimer = 2.4;
  }

  private syncBodyState(): void {
    document.body.dataset.state = this.phase;
  }

  private emitHud(): void {
    const refX = this.activeInterior ? this.activeInterior.returnX : this.playerX;
    const refZ = this.activeInterior ? this.activeInterior.returnZ : this.playerZ;
    const { district, landmark } = getDistrictAt(refX, refZ);

    let interactPrompt: HudSnapshot['interactPrompt'] = null;
    let nearbyNpcInfo: HudSnapshot['nearbyNpcInfo'] = null;

    if (this.activeInterior && this.interiorScene) {
      const dCounter = Math.hypot(this.playerX - this.interiorScene.counterPos.x, this.playerZ - this.interiorScene.counterPos.z);
      const dExit = Math.hypot(this.playerX - this.interiorScene.exitPos.x, this.playerZ - this.interiorScene.exitPos.z);
      if (dCounter <= 4.2) {
        interactPrompt = {
          key: 'E',
          label: `Talk to ${this.activeInterior.staffName} (${this.activeInterior.staffProfession})`,
          kind: 'interior_counter',
          targetId: this.activeInterior.buildingId,
        };
      } else if (dExit <= 2.3) {
        interactPrompt = {
          key: 'E',
          label: 'Exit Building to Odisha Streets',
          kind: 'exit_interior',
          targetId: this.activeInterior.buildingId,
        };
      }
    } else if (this.activeVehicle) {
      const dFuel = Math.hypot(this.playerX - this.world.fuelPos.x, this.playerZ - this.world.fuelPos.z);
      if (dFuel <= 8.5 && this.activeVehicle.fuel < 99) {
        interactPrompt = {
          key: 'E',
          label: 'Refuel Full Tank at IndianOil (₹220)',
          kind: 'fuel',
          targetId: 'petrol_bunk',
        };
      }
    } else if (!this.cricketState?.active) {
      const nearBldg = this.findNearestEnterableBuilding();
      const nearHouse = this.findNearestSafeHouse();
      const nearNpc = this.findNearestWorkingNpc(5.4);
      if (nearNpc) {
        nearbyNpcInfo = {
          id: nearNpc.def.id,
          name: nearNpc.def.odiaName,
          profession: nearNpc.def.profession,
          activity: nearNpc.activityText,
          serviceLabel: nearNpc.def.serviceLabel,
          serviceCost: nearNpc.def.serviceCost,
        };
      }

      if (nearBldg) {
        interactPrompt = {
          key: 'E',
          label: `Enter ${nearBldg.name}`,
          kind: 'interior',
          targetId: nearBldg.id,
        };
      } else if (nearHouse) {
        interactPrompt = {
          key: 'E',
          label: `Enter ${nearHouse.name}`,
          kind: 'house',
          targetId: nearHouse.id,
        };
      } else if (Math.hypot(this.playerX - this.world.cricketPos.x, this.playerZ - (this.world.cricketPos.z + 6.8)) <= 7.5) {
        interactPrompt = {
          key: 'E',
          label: 'Play Barabati Street Cricket (6 Balls)',
          kind: 'cricket',
          targetId: 'cricket_ground',
        };
      } else if (Math.hypot(this.playerX - this.world.fuelPos.x, this.playerZ - this.world.fuelPos.z) <= 7.5) {
        interactPrompt = {
          key: 'E',
          label: 'Refuel Nearby Vehicle (₹220)',
          kind: 'fuel',
          targetId: 'petrol_bunk',
        };
      } else if (nearNpc && Math.hypot(nearNpc.x - this.playerX, nearNpc.z - this.playerZ) <= 4.6) {
        const priceTag =
          nearNpc.def.serviceCost > 0
            ? `₹${nearNpc.def.serviceCost}`
            : nearNpc.def.serviceCost < 0
              ? `+₹${Math.abs(nearNpc.def.serviceCost)}`
              : 'FREE';
        interactPrompt = {
          key: 'E',
          label: `${nearNpc.def.odiaName} · ${nearNpc.def.serviceLabel} (${priceTag})`,
          kind: 'npc',
          targetId: nearNpc.def.id,
        };
      } else {
        const veh = this.findNearestVehicle(6.2);
        if (veh) {
          interactPrompt = {
            key: 'E',
            label: `Drive ${VEHICLE_CATALOG[veh.type].name}`,
            kind: 'vehicle',
            targetId: veh.id,
          };
        }
      }
    }

    const activeStep = this.activeMission?.steps[this.missionStepIndex];
    const effectiveGps = activeStep
      ? { x: activeStep.targetX, z: activeStep.targetZ, label: this.activeMission!.title }
      : this.gpsTarget;
    const gpsInfo = effectiveGps
      ? {
          ...effectiveGps,
          distanceM: Math.round(computeGpsInfo(refX, refZ, effectiveGps.x, effectiveGps.z).distanceM),
        }
      : null;

    const introBeats = OPENING_STORY_BEATS_I18N[this.progression.docLang] ?? OPENING_STORY_BEATS_I18N.en;
    const introBeat = introBeats[this.introBeatIndex] ?? introBeats[0];
    const radioMeta = this.audio.getRadioMeta();
    const curWeaponDef = WEAPON_CATALOG[this.progression.activeWeapon];
    const curAmmo = this.progression.weaponAmmo[this.progression.activeWeapon] ?? { clip: 0, reserve: 0 };

    const snap: HudSnapshot = {
      phase: this.phase,
      introBeatIndex: this.introBeatIndex,
      introTotalBeats: introBeats.length,
      introTitle: introBeat.title,
      introSpeaker: '',
      introLine: introBeat.line,
      cash: Math.round(this.progression.cash),
      bankBalance: Math.round(this.progression.bankBalance),
      xp: Math.round(this.progression.xp),
      rankName: getRankFromXp(this.progression.xp),
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      stamina: Math.round(this.stamina),
      wantedLevel: this.wantedLevel,
      wantedCooldown: Math.round(this.wantedCooldown),
      districtName: this.activeInterior ? this.activeInterior.name : district,
      nearestLandmarkName: landmark.name,
      inVehicle: this.activeVehicle !== null,
      vehicleName: this.activeVehicle ? VEHICLE_CATALOG[this.activeVehicle.type].name : '',
      vehicleType: this.activeVehicle?.type ?? null,
      vehicleSpeedKmh: this.activeVehicle ? Math.round(Math.abs(this.activeVehicle.speed) * 4.2) : 0,
      vehicleHp: this.activeVehicle ? Math.round(this.activeVehicle.hp) : 0,
      vehicleMaxHp: this.activeVehicle ? this.activeVehicle.maxHp : 100,
      vehicleFuel: this.activeVehicle ? Math.round(this.activeVehicle.fuel) : 100,
      vehicleNitro: this.activeVehicle ? Math.round(this.activeVehicle.nitro) : 100,
      vehicleAirborne: this.activeVehicle ? this.activeVehicle.airborne : false,
      cameraMode: this.cameraMode,
      radioStation: radioMeta.id,
      radioTrackLabel: radioMeta.id === 'off' ? 'RADIO OFF' : `${radioMeta.freq} · ${radioMeta.name}`,
      voiceEnabled: this.voice.isVoiceEnabled(),
      docLang: this.progression.docLang,
      subtitle: this.voice.getSubtitle(),
      activeWeapon: this.progression.activeWeapon,
      ownedWeapons: this.progression.ownedWeapons,
      weaponClip: curAmmo.clip,
      weaponReserve: curAmmo.reserve,
      weaponMagSize: curWeaponDef.magSize,
      weaponAmmo: this.progression.weaponAmmo,
      isReloading: this.reloadTimer > 0,
      phoneHeld: this.phoneHeld,
      rangeScore: this.rangeScore,
      stuntsCompleted: this.progression.stuntsCompleted,
      isSwimming: this.isSwimming,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      festivalMode: this.progression.festivalMode,
      playerX: Math.round(refX),
      playerZ: Math.round(refZ),
      playerHeading: this.playerHeading,
      activeInterior: this.activeInterior,
      cricket: this.cricketState ? { ...this.cricketState } : null,
      activeNpcCount: this.livingNpcs.length,
      nearbyNpcInfo,
      gpsTarget: gpsInfo,
      interactPrompt,
      activeMission: this.activeMission
        ? {
            id: this.activeMission.id,
            title: this.activeMission.title,
            instruction: activeStep?.instruction ?? '',
            stepIndex: this.missionStepIndex + 1,
            totalSteps: this.activeMission.steps.length,
            timeRemaining: this.missionTimer !== null ? Math.max(0, Math.ceil(this.missionTimer)) : null,
          }
        : null,
      cutscene: this.cutsceneState,
      notification: this.notification,
      discoveredCount: this.progression.discoveredIds.length,
      totalLandmarks: DISCOVERABLE_LANDMARKS.length,
      completedMissionsCount: this.progression.completedMissionIds.length,
      unlockedAchievementsCount: this.progression.unlockedAchievements.length,
      ownedOutfits: this.progression.ownedOutfits,
      activeOutfit: this.progression.activeOutfit,
      activeHair: this.progression.activeHair,
      activeBeard: this.progression.activeBeard,
      ownedVehicles: this.progression.ownedVehicles,
      ownedHouses: this.progression.ownedHouses,
      discoveredIds: this.progression.discoveredIds,
      completedMissionIds: this.progression.completedMissionIds,
      unlockedAchievements: this.progression.unlockedAchievements,
      inventory: this.progression.inventory,
      transactions: this.progression.transactions,
      policePositions: this.vehicles
        .filter((v) => v.isPolice && v !== this.activeVehicle)
        .map((v) => ({ x: v.x, z: v.z })),
      vehiclePositions: this.vehicles
        .filter((v) => !v.isPolice && v !== this.activeVehicle)
        .map((v) => ({ x: v.x, z: v.z, type: v.type })),
      gameoverReason: this.gameoverReason,
      statsSummary: {
        cash: Math.round(this.progression.cash),
        missionsDone: this.progression.completedMissionIds.length,
        landmarksFound: this.progression.discoveredIds.length,
      },
    };
    this.onHudUpdate(snap);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    if (this.interiorScene) {
      this.interiorScene.dispose();
    }
    this.voice.cancelSpeech();
    this.audio.dispose();
    this.textures.dispose();
    if (this.composer) {
      this.composer.dispose();
    }
    this.sky.geometry.dispose();
    this.sky.material.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
