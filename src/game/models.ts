import * as THREE from 'three';
import { OUTFITS, VEHICLE_CATALOG } from './odishaData';
import {
  createLicensePlateTexture,
  createSignboardTexture,
  type ProceduralTextureSet,
} from './textures';
import type { PlayerExpression } from './gameLogic';
import type { BeardStyleId, HairStyleId, NpcAgeGroup, OutfitId, VehicleType, WeaponId } from './types';

export interface CharacterRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftForearm: THREE.Object3D;
  rightForearm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftShin: THREE.Object3D;
  rightShin: THREE.Object3D;
  shirtMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  ageGroup: NpcAgeGroup;
  applyOutfit: (outfitId: OutfitId) => void;
  applyGrooming: (hair: HairStyleId, beard: BeardStyleId) => void;
  setEquippedItem: (item: WeaponId | 'phone') => void;
  setMuzzleFlash: (intensity: number) => void;
  getMuzzleWorldPos: (out: THREE.Vector3) => THREE.Vector3;
  setExpression: (
    expr: PlayerExpression,
    blinkAmount: number,
    gazeX: number,
    gazeY: number,
    dt: number
  ) => void;
}

export interface RangeTargetRef {
  id: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  pivot: THREE.Group;
  hitTimer: number;
}

export interface VehicleRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  headlights: THREE.MeshStandardMaterial;
  taillights: THREE.MeshStandardMaterial;
  policeRed?: THREE.MeshStandardMaterial;
  policeBlue?: THREE.MeshStandardMaterial;
  bodyMat: THREE.MeshStandardMaterial;
}

/**
 * Adds a grounded soft radial contact shadow disc at y = 0.035.
 */
export function makeContactShadow(
  radiusX: number,
  radiusZ: number,
  textures: ProceduralTextureSet
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.035;
  return mesh;
}

/**
 * Anatomically Realistic Articulated Male Human Character (Player "Arjun Mohanty" or Living Odisha Citizen).
 * Player features a sculpted photorealistic 3D face rig with animated eyes, catchlights, blinking eyelids,
 * expressive eyebrows, 3-part nose, contoured jawline, animated lips/teeth, woven cloth PBR & tailored jacket.
 * Bottom-center pivot at y = 0; forward direction is +Z.
 */
export function createCharacterModel(
  outfitId: OutfitId,
  textures: ProceduralTextureSet,
  isNpc = false,
  ageGroup: NpcAgeGroup = 'adult'
): CharacterRig {
  const outfit = OUTFITS.find((o) => o.id === outfitId) ?? OUTFITS[0];
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const shadowScale = ageGroup === 'child' ? 0.42 : ageGroup === 'teen' ? 0.5 : 0.56;
  group.add(makeContactShadow(shadowScale, shadowScale, textures));

  const segs = isNpc ? 10 : 18;

  // Photorealistic warm human skin materials (natural T-zone roughness map & subtle subsurface sheen, zero plastic gloss!)
  const skinMat = !isNpc
    ? new THREE.MeshPhysicalMaterial({
        color: outfit.skinColor,
        bumpMap: textures.skinBump,
        bumpScale: 0.0022,
        roughness: 0.68,
        metalness: 0.0,
        sheen: 0.22,
        sheenRoughness: 0.74,
        sheenColor: new THREE.Color(0xe69f78),
      })
    : new THREE.MeshStandardMaterial({
        color: outfit.skinColor,
        roughness: 0.62,
        metalness: 0.01,
      });

  const headFaceMat = !isNpc
    ? new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.heroSkinMap,
        bumpMap: textures.skinBump,
        bumpScale: 0.0024,
        roughnessMap: textures.skinRoughnessMap,
        roughness: 0.72,
        metalness: 0.0,
        sheen: 0.2,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color(0xe89e76),
        clearcoat: 0.05,
        clearcoatRoughness: 0.64,
      })
    : new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.skinFaceMap,
        roughness: 0.58,
        metalness: 0.01,
      });

  // Subtle warm dermal subsurface bounce on protagonist face & neck so shadows look alive, not grey clay
  if (!isNpc) {
    const injectSkinSubsurface = (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
         reflectedLight.indirectDiffuse += vec3(0.065, 0.024, 0.012) * diffuseColor.rgb;`
      );
    };
    headFaceMat.onBeforeCompile = injectSkinSubsurface;
    skinMat.onBeforeCompile = injectSkinSubsurface;
  }

  // Woven cloth PBR materials with textile micro-bump (eliminates flat plastic look!)
  const shirtMat = new THREE.MeshPhysicalMaterial({
    color: outfit.shirtColor,
    bumpMap: textures.fabricBump,
    bumpScale: 0.016,
    roughness: 0.88,
    metalness: 0.02,
    sheen: isNpc ? 0.0 : 0.28,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0xf1efe9),
  });
  const useDenimInit = !isNpc && outfitId === 'street';
  const pantsMat = new THREE.MeshStandardMaterial({
    color: useDenimInit ? 0xffffff : outfit.pantsColor,
    ...(useDenimInit ? { map: textures.denimMap } : {}),
    bumpMap: textures.fabricBump,
    bumpScale: 0.024,
    roughness: 0.88,
    metalness: 0.03,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: outfit.accentColor,
    bumpMap: textures.fabricBump,
    bumpScale: 0.015,
    roughness: 0.56,
    metalness: 0.18,
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: ageGroup === 'elder' ? 0xd6d3d1 : 0x14100e,
    bumpMap: textures.hairBump,
    bumpScale: 0.028,
    roughness: ageGroup === 'elder' ? 0.68 : 0.74,
    metalness: 0.02,
    sheen: isNpc ? 0.0 : 0.24,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0x3a2c24),
    clearcoat: 0.04,
    clearcoatRoughness: 0.72,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x261a12,
    roughness: 0.42,
    metalness: 0.18,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.9,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    roughness: 0.46,
    metalness: 0.1,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.68,
    metalness: 0.02,
  });

  // --- 1. ATHLETIC SCULPTED TORSO & PELVIS ---
  const torsoSegs = isNpc ? segs : 28;
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(isNpc ? 0.196 : 0.184, isNpc ? 0.156 : 0.148, 0.45, torsoSegs),
    shirtMat
  );
  chest.scale.set(isNpc ? 1.06 : 1.02, 1.0, isNpc ? 0.65 : 0.61);
  chest.position.set(0, 1.24, 0);
  chest.castShadow = !isNpc;
  bodyPivot.add(chest);

  const upperChest = new THREE.Mesh(
    new THREE.SphereGeometry(isNpc ? 0.194 : 0.178, torsoSegs, 14),
    shirtMat
  );
  upperChest.scale.set(isNpc ? 1.13 : 1.05, isNpc ? 0.4 : 0.34, isNpc ? 0.65 : 0.59);
  upperChest.position.set(0, isNpc ? 1.442 : 1.432, 0);
  bodyPivot.add(upperChest);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(isNpc ? 0.072 : 0.074, 0.013, 10, 22),
    isNpc ? accentMat : shirtMat
  );
  collar.rotation.x = Math.PI / 2 + 0.14;
  collar.position.set(0, isNpc ? 1.505 : 1.482, 0.008);
  bodyPivot.add(collar);

  if (isNpc) {
    const placket = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.34, 0.014),
      accentMat
    );
    placket.position.set(0, 1.31, 0.124);
    bodyPivot.add(placket);
  } else {
    // Subtle dark henley button placket seated cleanly on inner stone tee
    const henleyPlacket = new THREE.Mesh(
      new THREE.BoxGeometry(0.013, 0.12, 0.008),
      new THREE.MeshStandardMaterial({ color: 0x3b3f47, roughness: 0.78 })
    );
    henleyPlacket.position.set(0, 1.40, 0.112);
    bodyPivot.add(henleyPlacket);
  }

  // Tailored AAA Charcoal-Slate Waxed Field Jacket (generous clearance outside inner tee -> zero Z-fighting!)
  let jacketGroup: THREE.Group | null = null;
  if (!isNpc) {
    jacketGroup = new THREE.Group();
    const jacketMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.jacketMap,
      bumpMap: textures.fabricBump,
      bumpScale: 0.022,
      roughness: 0.8,
      metalness: 0.04,
      sheen: 0.24,
      sheenColor: new THREE.Color(0x94a3b8),
      side: THREE.DoubleSide,
    });
    const zipperMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.32,
      metalness: 0.85,
    });
    const backPanel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.205, 0.165, 0.445, 28, 1, true, Math.PI * 0.56, Math.PI * 0.88),
      jacketMat
    );
    backPanel.scale.set(1.07, 1.0, 0.68);
    backPanel.position.set(0, 1.24, -0.004);
    jacketGroup.add(backPanel);

    // Sculpted upper-shoulder yoke (only rear/sides arc so open front V-neck stays clean with zero Z-fighting!)
    const shoulderYoke = new THREE.Mesh(
      new THREE.SphereGeometry(0.206, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      jacketMat
    );
    shoulderYoke.scale.set(1.13, 0.4, 0.69);
    shoulderYoke.position.set(0, 1.44, -0.002);
    jacketGroup.add(shoulderYoke);

    const frontLeftPanel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.205, 0.165, 0.44, 20, 1, true, Math.PI * 0.11, Math.PI * 0.47),
      jacketMat
    );
    frontLeftPanel.scale.set(1.07, 1.0, 0.68);
    frontLeftPanel.position.set(0, 1.24, 0.004);

    const frontRightPanel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.205, 0.165, 0.44, 20, 1, true, -Math.PI * 0.58, Math.PI * 0.47),
      jacketMat
    );
    frontRightPanel.scale.set(1.07, 1.0, 0.68);
    frontRightPanel.position.set(0, 1.24, 0.004);

    // Subtle dark metallic zipper rails flush along open jacket lapels
    [-0.073, 0.073].forEach((zx) => {
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.42, 0.008), zipperMat);
      zip.position.set(zx, 1.24, 0.132);
      jacketGroup!.add(zip);
    });

    // Structured standing field-jacket collar seated cleanly around neck & trapezius
    const jacketCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.092, 0.064, 24, 1, true, Math.PI * 0.3, Math.PI * 1.4),
      jacketMat
    );
    jacketCollar.position.set(0, 1.504, -0.005);

    jacketGroup.add(frontLeftPanel, frontRightPanel, jacketCollar);
    jacketGroup.visible = outfitId === 'street';
    bodyPivot.add(jacketGroup);
  }

  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.162, 0.176, 0.19, segs),
    pantsMat
  );
  pelvis.scale.set(1.05, 1.0, 0.66);
  pelvis.position.set(0, 0.94, 0);
  bodyPivot.add(pelvis);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.168, 0.168, 0.048, segs),
    beltMat
  );
  belt.scale.set(1.07, 1.0, 0.68);
  belt.position.set(0, 1.015, 0);
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.052, 0.028), metalMat);
  buckle.position.set(0, 1.015, 0.118);
  bodyPivot.add(buckle);

  // --- 2. REALISTIC ANATOMICAL NECK, CONTINUOUS 64x48 SCULPTED HUMAN HEAD & PHOTOGRAMMETRY FACE ---
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(isNpc ? 0.054 : 0.061, isNpc ? 0.072 : 0.076, 0.145, 24),
    skinMat
  );
  neck.position.set(0, 1.535, 0.004);
  bodyPivot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, isNpc ? 1.705 : 1.688, 0.008);
  bodyPivot.add(headGroup);

  let leftBlinkLid: THREE.Mesh | null = null;
  let rightBlinkLid: THREE.Mesh | null = null;

  if (!isNpc) {
    // High-resolution continuous 3D human head mesh (+Z = front face, +Y = up, +X = viewer's right)
    const headGeo = new THREE.SphereGeometry(1.0, 64, 48);
    const posAttr = headGeo.attributes.position;
    const uvAttr = headGeo.attributes.uv;

    for (let i = 0; i < posAttr.count; i++) {
      const nx = posAttr.getX(i);
      const ny = posAttr.getY(i);
      const nz = posAttr.getZ(i);
      const ax = Math.abs(nx);

      // Refined lean adult male cranium & jaw ratios (natural temples, no wide cheek bulge)
      let x = nx * 0.104;
      let y = ny * 0.144;
      let z = nz * 0.128;

      // Natural masculine jaw taper toward chin + subtle temple narrowing above brow
      if (ny < -0.06) {
        const jawT = Math.min(1, (-ny - 0.06) / 0.88);
        x *= 1 - jawT * 0.24;
        y -= jawT * 0.003;
      } else if (ny > 0.22 && nz > 0) {
        x *= 1 - Math.min(1, (ny - 0.22) / 0.65) * 0.06;
      }
      if (ny > 0.18 && nz < 0.25) {
        z -= 0.005 * Math.max(0, ny - 0.18) * Math.max(0, 0.25 - nz);
      }

      // Continuous 3D facial relief sculpted onto front hemisphere (exact match to u = 0.5 + nx * 0.375, v = 0.545 + ny * 0.575!)
      if (nz > 0.05) {
        const frontFade = Math.min(1, (nz - 0.05) / 0.35);

        // 1. Supraorbital masculine brow ridge (ny = +0.295 -> v = 0.715)
        const brow = Math.exp(-Math.pow((ny - 0.295) / 0.11, 2) - Math.pow(ax / 0.52, 2));
        z += 0.0055 * brow * frontFade;

        // 2. Gently recessed orbital sockets (ny = +0.145 -> v = 0.628, |nx| = 0.45 -> u = 0.33/0.67)
        const dEyeY = (ny - 0.145) / 0.125;
        const dEyeX = (ax - 0.45) / 0.18;
        const socket = Math.exp(-(dEyeY * dEyeY + dEyeX * dEyeX) * 1.45);
        z -= 0.0068 * socket * frontFade;

        const dGlobeY = (ny - 0.145) / 0.075;
        const dGlobeX = (ax - 0.45) / 0.105;
        const globe = Math.exp(-(dGlobeY * dGlobeY + dGlobeX * dGlobeX) * 1.5);
        z += 0.0034 * globe * frontFade;

        // 3. Continuous sculpted 3D human nose (bridge + tip at ny = -0.155 -> v = 0.456 + alar wings + underside tuck)
        if (ny < 0.26 && ny > -0.32 && ax < 0.30) {
          const bridgeRamp = THREE.MathUtils.clamp((0.20 - ny) / 0.36, 0, 1);
          const noseRidge =
            Math.exp(-Math.pow(ax / (0.095 + bridgeRamp * 0.055), 2)) *
            Math.exp(-Math.pow((ny + 0.04) / 0.20, 2));
          const noseTip =
            Math.exp(-Math.pow(ax / 0.105, 2)) * Math.exp(-Math.pow((ny + 0.155) / 0.078, 2));
          const alarWing =
            Math.exp(-Math.pow((ax - 0.12) / 0.065, 2)) *
            Math.exp(-Math.pow((ny + 0.19) / 0.058, 2));
          const underNose =
            Math.exp(-Math.pow(ax / 0.13, 2)) * Math.exp(-Math.pow((ny + 0.255) / 0.042, 2));
          z += (0.0105 * noseRidge + 0.0158 * noseTip + 0.0058 * alarWing - 0.005 * underNose) * frontFade;
        }

        // 4. Subtle sculpted zygomatic cheekbones (smooth contour, zero harsh cheek crease)
        const cheek = Math.exp(-Math.pow((ny + 0.04) / 0.16, 2) - Math.pow((ax - 0.56) / 0.22, 2));
        z += 0.0046 * cheek * frontFade;

        // 5. Continuous sculpted 3D upper lip, parting crease (ny = -0.46 -> v = 0.280), lower lip & chin
        const upperLip = Math.exp(-Math.pow((ny + 0.42) / 0.048, 2) - Math.pow(ax / 0.28, 2));
        const lipCrease = Math.exp(-Math.pow((ny + 0.46) / 0.024, 2) - Math.pow(ax / 0.26, 2));
        const lowerLip = Math.exp(-Math.pow((ny + 0.505) / 0.052, 2) - Math.pow(ax / 0.24, 2));
        const chinCleft = Math.exp(-Math.pow((ny + 0.59) / 0.052, 2) - Math.pow(ax / 0.22, 2));
        const chin = Math.exp(-Math.pow((ny + 0.74) / 0.16, 2) - Math.pow(ax / 0.32, 2));
        z += (0.0062 * upperLip - 0.0026 * lipCrease + 0.0074 * lowerLip - 0.0038 * chinCleft + 0.0105 * chin) * frontFade;

        // 6. Clean angular jawline contour
        const jawAngle = Math.exp(-Math.pow((ny + 0.48) / 0.16, 2) - Math.pow((ax - 0.68) / 0.22, 2));
        x += Math.sign(nx) * 0.0028 * jawAngle * frontFade;
      }

      // Edge-to-edge frontal-cylindrical UV projection: face & beard fill full silhouette seamlessly with ZERO side-cheek edge!
      let u = 0.5 + nx * 0.375;
      let v = 0.545 + ny * 0.575;
      if (nz < 0.04) {
        const backT = THREE.MathUtils.clamp((0.04 - nz) / 0.38, 0, 1);
        const edgeU = nx < 0 ? 0.06 : 0.94;
        const edgeV = THREE.MathUtils.clamp(0.72 + ny * 0.16, 0.22, 0.94);
        u = THREE.MathUtils.lerp(u, edgeU, backT);
        v = THREE.MathUtils.lerp(v, edgeV, backT);
      }
      u = THREE.MathUtils.clamp(u, 0.015, 0.985);
      v = THREE.MathUtils.clamp(v, 0.015, 0.985);

      posAttr.setXYZ(i, x, y, z);
      uvAttr.setXY(i, u, v);
    }
    headGeo.computeVertexNormals();

    const head = new THREE.Mesh(headGeo, headFaceMat);
    head.castShadow = true;
    head.receiveShadow = true;
    headGroup.add(head);

    // Ultra-thin natural blink eyelid cover (hidden when open -> crystal-clear dark brown eyes with zero milky glare!)
    const blinkSkinMat = new THREE.MeshStandardMaterial({
      color: 0xa27050,
      roughness: 0.76,
    });
    [-1, 1].forEach((side) => {
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0175, 14, 10), blinkSkinMat);
      lid.scale.set(1.22, 0.72, 0.24);
      lid.position.set(side * 0.042, 0.021, 0.114);
      lid.rotation.y = side * 0.34;
      lid.visible = false;
      headGroup.add(lid);
      if (side === -1) leftBlinkLid = lid;
      else rightBlinkLid = lid;
    });
  } else {
    // Optimized clean NPC head (uses procedural multi-feature skinFaceMap)
    const headGeo = new THREE.SphereGeometry(0.138, 14, 12);
    const head = new THREE.Mesh(headGeo, headFaceMat);
    head.scale.set(1.0, 1.12, 0.9);
    head.rotation.y = -Math.PI / 2;
    headGroup.add(head);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.068, 8), skinMat);
    nose.rotation.x = Math.PI * 0.42;
    nose.position.set(0, -0.006, 0.145);
    headGroup.add(nose);
  }

  // Sculpted human ears framing the cranium cleanly (skin-tone matched to photorealistic scan!)
  const earInnerMat = new THREE.MeshStandardMaterial({ color: 0x7d4e34, roughness: 0.78 });
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.027, 14, 12), skinMat);
    ear.scale.set(0.36, 1.24, 0.78);
    ear.position.set(side * (isNpc ? 0.122 : 0.104), -0.002, -0.008);
    ear.rotation.y = -side * 0.24;
    headGroup.add(ear);
    if (!isNpc) {
      const earHollow = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), earInnerMat);
      earHollow.scale.set(0.3, 1.0, 0.6);
      earHollow.position.set(side * 0.108, -0.004, -0.002);
      headGroup.add(earHollow);
    }
  });

  // Cohesive Modern Indian Tapered Fade & Layered Swept Hair hugging cranium organically
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.136, isNpc ? segs : 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.44),
    hairMat
  );
  hairCap.scale.set(isNpc ? 0.93 : 0.8, 1.04, isNpc ? 1.02 : 0.98);
  hairCap.rotation.x = isNpc ? -0.44 : -0.37;
  hairCap.position.set(0, isNpc ? 0.02 : 0.027, isNpc ? -0.02 : -0.014);
  headGroup.add(hairCap);

  const hairNape = new THREE.Mesh(new THREE.SphereGeometry(0.126, 16, 12), hairMat);
  hairNape.scale.set(isNpc ? 0.87 : 0.78, 0.94, 0.74);
  hairNape.position.set(0, -0.008, -0.052);
  headGroup.add(hairNape);

  const hairQuiff = new THREE.Group();
  if (!isNpc) {
    // Organic textured dark top hair sitting naturally above a balanced forehead hairline
    const crownSweep = new THREE.Mesh(new THREE.SphereGeometry(0.088, 22, 16), hairMat);
    crownSweep.scale.set(1.02, 0.44, 1.06);
    crownSweep.rotation.set(-0.24, 0.14, -0.08);
    crownSweep.position.set(0.004, 0.124, 0.014);
    hairQuiff.add(crownSweep);

    const frontWave = new THREE.Mesh(new THREE.SphereGeometry(0.064, 18, 12), hairMat);
    frontWave.scale.set(1.16, 0.34, 0.74);
    frontWave.rotation.set(-0.28, 0.16, -0.12);
    frontWave.position.set(0.012, 0.118, 0.048);
    hairQuiff.add(frontWave);

    const sideSweep = new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 10), hairMat);
    sideSweep.scale.set(1.1, 0.32, 0.78);
    sideSweep.rotation.set(-0.24, -0.2, 0.14);
    sideSweep.position.set(-0.026, 0.114, 0.044);
    hairQuiff.add(sideSweep);

    // Tapered temple fade hugging both sides seamlessly down to the ears
    [-1, 1].forEach((side) => {
      const templeFade = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 10), hairMat);
      templeFade.scale.set(0.26, 1.06, 0.96);
      templeFade.position.set(side * 0.096, 0.048, -0.006);
      hairQuiff.add(templeFade);
    });
  } else {
    const npcQuiff = new THREE.Mesh(new THREE.SphereGeometry(0.086, 12, 8), hairMat);
    npcQuiff.scale.set(1.14, 0.46, 0.76);
    npcQuiff.position.set(0.004, 0.13, 0.034);
    hairQuiff.add(npcQuiff);
  }
  headGroup.add(hairQuiff);

  [isNpc ? -0.1 : -0.096, isNpc ? 0.1 : 0.096].forEach((sx) => {
    const sideburn = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.044, 4, 8), hairMat);
    sideburn.scale.set(0.68, 1.0, 1.4);
    sideburn.position.set(sx, 0.01, 0.006);
    headGroup.add(sideburn);
  });

  // Barber-customizable Pompadour, Long Hair, and Sculpted Jaw Beard
  const hairTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.12, 6, 10), hairMat);
  hairTop.rotation.x = Math.PI * 0.42;
  hairTop.position.set(0, 0.165, 0.035);
  hairTop.visible = false;

  const hairBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.18, 6, 10), hairMat);
  hairBack.scale.set(1.1, 1.0, 0.55);
  hairBack.position.set(0, -0.075, -0.105);
  hairBack.visible = false;

  const beardMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 14, 10, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
    hairMat
  );
  beardMesh.scale.set(0.94, 0.98, 1.02);
  beardMesh.position.set(0, -0.028, 0.024);
  beardMesh.visible = false;
  headGroup.add(hairTop, hairBack, beardMesh);

  // Optional Beach Outfit Tinted Aviator Sunglasses (never hides eyes on Street / Kurta / Police outfits!)
  let aviatorsGroup: THREE.Group | null = null;
  if (!isNpc) {
    aviatorsGroup = new THREE.Group();
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.06,
      metalness: 0.4,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.62,
    });
    const goldFrameMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.2,
      metalness: 0.92,
    });
    [-0.048, 0.048].forEach((lx) => {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.031, 0.008, 12), lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.scale.set(1.12, 1, 0.85);
      lens.position.set(lx, 0.019, 0.144);
      aviatorsGroup!.add(lens);
      const armSign = lx < 0 ? -1 : 1;
      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.008, 0.138), goldFrameMat);
      temple.position.set(armSign * 0.114, 0.024, 0.074);
      temple.rotation.y = armSign * 0.16;
      aviatorsGroup!.add(temple);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.009, 0.01), goldFrameMat);
    bridge.position.set(0, 0.033, 0.146);
    aviatorsGroup.add(bridge);
    aviatorsGroup.visible = outfitId === 'beach';
    headGroup.add(aviatorsGroup);
  }

  // --- 3. ARTICULATED REALISTIC ARMS (SLEEK BLENDED SHOULDER -> SLEEVE CUFF -> ELBOW -> FOREARM -> HAND) ---
  const sleeveMat = !isNpc
    ? new THREE.MeshPhysicalMaterial({
        color: outfitId === 'street' ? 0xffffff : outfit.shirtColor,
        ...(outfitId === 'street' ? { map: textures.jacketMap } : {}),
        bumpMap: textures.fabricBump,
        bumpScale: 0.022,
        roughness: 0.78,
        metalness: 0.05,
      })
    : shirtMat;
  const shoulderGeo = new THREE.SphereGeometry(0.066, 12, 10);
  const upperArmGeo = new THREE.CylinderGeometry(0.062, 0.052, 0.23, 12);
  const cuffGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.028, 12);
  const forearmGeo = new THREE.CylinderGeometry(0.046, 0.035, 0.24, 12);
  const handGeo = new THREE.SphereGeometry(0.04, 10, 8);
  const thumbGeo = new THREE.CapsuleGeometry(0.011, 0.024, 4, 6);

  const buildArm = (side: -1 | 1): { shoulder: THREE.Group; forearm: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.186, 1.404, 0);

    const deltoid = new THREE.Mesh(shoulderGeo, sleeveMat);
    deltoid.scale.set(1.06, 0.94, 0.96);
    const upper = new THREE.Mesh(upperArmGeo, sleeveMat);
    upper.position.set(side * 0.022, -0.122, 0);
    upper.rotation.z = side * 0.07;
    upper.castShadow = !isNpc;

    const cuff = new THREE.Mesh(cuffGeo, accentMat);
    cuff.position.set(side * 0.03, -0.232, 0);

    const forearm = new THREE.Group();
    forearm.position.set(side * 0.028, -0.255, 0);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), skinMat);
    const lower = new THREE.Mesh(forearmGeo, skinMat);
    lower.position.y = -0.125;
    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.scale.set(0.76, 1.24, 0.62);
    hand.position.set(0, -0.265, 0.008);
    const thumb = new THREE.Mesh(thumbGeo, skinMat);
    thumb.position.set(-side * 0.026, -0.255, 0.024);
    thumb.rotation.z = side * 0.45;
    thumb.rotation.x = 0.35;

    forearm.add(elbow, lower, hand, thumb);

    if (!isNpc && side === -1) {
      const watchStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.022, 12), beltMat);
      watchStrap.position.y = -0.205;
      const watchDial = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 12), metalMat);
      watchDial.rotation.z = Math.PI / 2;
      watchDial.position.set(-0.04, -0.205, 0.01);
      forearm.add(watchStrap, watchDial);
    }

    shoulder.add(deltoid, upper, cuff, forearm);
    bodyPivot.add(shoulder);
    return { shoulder, forearm };
  };

  const { shoulder: leftArm, forearm: leftForearm } = buildArm(-1);
  const { shoulder: rightArm, forearm: rightForearm } = buildArm(1);

  // --- AGE-SPECIFIC PROPORTIONS & AUTHENTIC PROPS (Child Backpack, Elder Walking Cane) ---
  if (ageGroup === 'child') {
    bodyPivot.scale.set(0.64, 0.64, 0.64);
    headGroup.scale.setScalar(1.22);
    const packMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.72 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.14), packMat);
    backpack.position.set(0, 1.25, -0.17);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.04), strapMat);
    pocket.position.set(0, 1.18, -0.25);
    bodyPivot.add(backpack, pocket);
  } else if (ageGroup === 'teen') {
    bodyPivot.scale.set(0.86, 0.89, 0.86);
    headGroup.scale.setScalar(1.04);
  } else if (ageGroup === 'elder') {
    bodyPivot.scale.set(0.95, 0.94, 0.95);
    // Wooden walking cane held in right hand
    const caneMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.55 });
    const caneGroup = new THREE.Group();
    caneGroup.position.set(0.01, -0.27, 0.04);
    const caneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.88, 8), caneMat);
    caneShaft.position.set(0, -0.4, 0);
    const caneHandle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.028, 0.12), caneMat);
    caneHandle.position.set(0, 0.03, -0.02);
    caneGroup.add(caneShaft, caneHandle);
    rightForearm.add(caneGroup);
  }

  // --- 3D HANDHELD FIREARMS & GLOWING SMARTPHONE ON PROTAGONIST RIGHT HAND ---
  const handEquipAnchor = new THREE.Group();
  handEquipAnchor.position.set(0, -0.265, 0.045);
  rightForearm.add(handEquipAnchor);

  const gunMetalMat = new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.34, metalness: 0.82 });
  const gunSteelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.28, metalness: 0.9 });
  const gunWoodMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.65, metalness: 0.08 });
  const muzzleMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95 });

  const itemGroups: Record<WeaponId | 'phone', THREE.Group> = {
    unarmed: new THREE.Group(),
    pistol: new THREE.Group(),
    smg: new THREE.Group(),
    shotgun: new THREE.Group(),
    rifle: new THREE.Group(),
    phone: new THREE.Group(),
  };

  let muzzleFlashMesh: THREE.Mesh | null = null;
  const muzzleLocalTip = new THREE.Object3D();
  muzzleLocalTip.position.set(0, 0.04, 0.34);
  handEquipAnchor.add(muzzleLocalTip);

  if (!isNpc) {
    // 1. Kalinga 9mm Pistol
    const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.052), gunMetalMat);
    pGrip.position.set(0, -0.03, 0.0);
    pGrip.rotation.x = 0.22;
    const pSlide = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.048, 0.21), gunSteelMat);
    pSlide.position.set(0, 0.04, 0.08);
    const pBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 8), gunMetalMat);
    pBarrel.rotation.x = Math.PI / 2;
    pBarrel.position.set(0, 0.042, 0.2);
    itemGroups.pistol.add(pGrip, pSlide, pBarrel);

    // 2. Janpath Micro-SMG
    const sBody = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.085, 0.3), gunMetalMat);
    sBody.position.set(0, 0.04, 0.12);
    const sGrip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.11, 0.05), gunMetalMat);
    sGrip.position.set(0, -0.035, 0.01);
    const sMag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.036), gunSteelMat);
    sMag.position.set(0, -0.06, 0.16);
    sMag.rotation.x = 0.15;
    const sBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8), gunSteelMat);
    sBarrel.rotation.x = Math.PI / 2;
    sBarrel.position.set(0, 0.05, 0.32);
    itemGroups.smg.add(sBody, sGrip, sMag, sBarrel);

    // 3. Barabati Tactical Shotgun
    const shStock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.095, 0.24), gunWoodMat);
    shStock.position.set(0, 0.01, -0.1);
    shStock.rotation.x = 0.14;
    const shRec = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.08, 0.22), gunMetalMat);
    shRec.position.set(0, 0.045, 0.09);
    const shBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 10), gunSteelMat);
    shBarrel.rotation.x = Math.PI / 2;
    shBarrel.position.set(0, 0.065, 0.36);
    const shPump = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 8), gunWoodMat);
    shPump.rotation.x = Math.PI / 2;
    shPump.position.set(0, 0.028, 0.3);
    itemGroups.shotgun.add(shStock, shRec, shBarrel, shPump);

    // 4. Utkal Assault Carbine
    const rStock = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.09, 0.22), gunMetalMat);
    rStock.position.set(0, 0.025, -0.1);
    const rRec = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.085, 0.32), gunMetalMat);
    rRec.position.set(0, 0.045, 0.12);
    const rBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 10), gunSteelMat);
    rBarrel.rotation.x = Math.PI / 2;
    rBarrel.position.set(0, 0.055, 0.4);
    const rMag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.17, 0.052), gunSteelMat);
    rMag.position.set(0, -0.055, 0.17);
    rMag.rotation.x = 0.24;
    const rSight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.036, 0.1), gunSteelMat);
    rSight.position.set(0, 0.1, 0.12);
    itemGroups.rifle.add(rStock, rRec, rBarrel, rMag, rSight);

    // 5. Sleek Odisha 5G Smartphone Prop
    const phBody = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.145, 0.014), gunMetalMat);
    phBody.position.set(0, 0.055, 0.055);
    phBody.rotation.x = -0.35;
    const phScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.062, 0.132),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    phScreen.position.set(0, 0.055, 0.047);
    phScreen.rotation.y = Math.PI;
    phScreen.rotation.x = 0.35;
    itemGroups.phone.add(phBody, phScreen);

    // Emissive Muzzle Flash Star
    muzzleFlashMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), muzzleMat);
    muzzleFlashMesh.scale.set(1.0, 1.0, 2.2);
    muzzleFlashMesh.visible = false;
    muzzleLocalTip.add(muzzleFlashMesh);

    (Object.keys(itemGroups) as (WeaponId | 'phone')[]).forEach((key) => {
      itemGroups[key].visible = false;
      handEquipAnchor.add(itemGroups[key]);
    });
  }

  const setEquippedItem = (item: WeaponId | 'phone') => {
    if (isNpc) return;
    (Object.keys(itemGroups) as (WeaponId | 'phone')[]).forEach((k) => {
      itemGroups[k].visible = k === item;
    });
    const tipZ = item === 'shotgun' ? 0.62 : item === 'rifle' ? 0.58 : item === 'smg' ? 0.42 : 0.25;
    muzzleLocalTip.position.set(0, 0.05, tipZ);
  };

  const setMuzzleFlash = (intensity: number) => {
    if (!muzzleFlashMesh) return;
    muzzleFlashMesh.visible = intensity > 0.05;
    if (intensity > 0.05) {
      const s = 0.75 + intensity * 0.9;
      muzzleFlashMesh.scale.set(s, s, s * 2.1);
      muzzleFlashMesh.rotation.z += 0.7;
    }
  };

  const getMuzzleWorldPos = (out: THREE.Vector3): THREE.Vector3 => {
    muzzleLocalTip.updateWorldMatrix(true, false);
    return muzzleLocalTip.getWorldPosition(out);
  };

  // --- 4. ARTICULATED REALISTIC LEGS (HIP -> THIGH -> KNEE -> CALF -> MULTI-PART ATHLETIC SNEAKER) ---
  const thighGeo = new THREE.CapsuleGeometry(0.084, 0.27, 6, 12);
  const calfGeo = new THREE.CylinderGeometry(0.07, 0.052, 0.34, 12);
  const shoeUpperGeo = new THREE.CapsuleGeometry(0.062, 0.115, 6, 10);
  const shoeSoleGeo = new THREE.BoxGeometry(0.132, 0.038, 0.265);
  const shoeTreadGeo = new THREE.BoxGeometry(0.136, 0.014, 0.27);
  const laceMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });

  const buildLeg = (side: -1 | 1): { hip: THREE.Group; shin: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.106, 0.87, 0);

    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.y = -0.19;
    thigh.castShadow = !isNpc;

    const shin = new THREE.Group();
    shin.position.set(0, -0.4, 0);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), pantsMat);
    const calf = new THREE.Mesh(calfGeo, pantsMat);
    calf.position.y = -0.18;
    calf.castShadow = !isNpc;

    const shoeUpper = new THREE.Mesh(shoeUpperGeo, shoeMat);
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.scale.set(1.0, 1.0, 0.82);
    shoeUpper.position.set(0, -0.39, 0.045);

    const shoeSole = new THREE.Mesh(shoeSoleGeo, soleMat);
    shoeSole.position.set(0, -0.435, 0.045);

    const shoeTread = new THREE.Mesh(shoeTreadGeo, beltMat);
    shoeTread.position.set(0, -0.458, 0.045);

    shin.add(knee, calf, shoeUpper, shoeSole, shoeTread);
    if (!isNpc) {
      const laceStrip = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.025, 0.095), laceMat);
      laceStrip.position.set(0, -0.358, 0.068);
      laceStrip.rotation.x = 0.25;
      shin.add(laceStrip);
    }
    hip.add(thigh, shin);
    bodyPivot.add(hip);
    return { hip, shin };
  };

  const { hip: leftLeg, shin: leftShin } = buildLeg(-1);
  const { hip: rightLeg, shin: rightShin } = buildLeg(1);

  const applyOutfit = (id: OutfitId) => {
    const o = OUTFITS.find((x) => x.id === id) ?? OUTFITS[0];
    shirtMat.color.setHex(o.shirtColor);
    accentMat.color.setHex(o.accentColor);
    if (!isNpc) {
      const isStreet = id === 'street';
      pantsMat.map = isStreet ? textures.denimMap : null;
      pantsMat.color.setHex(isStreet ? 0xffffff : o.pantsColor);
      pantsMat.needsUpdate = true;
      sleeveMat.map = isStreet ? textures.jacketMap : null;
      sleeveMat.color.setHex(isStreet ? 0xffffff : o.shirtColor);
      sleeveMat.needsUpdate = true;
      if (jacketGroup) jacketGroup.visible = isStreet;
      if (aviatorsGroup) aviatorsGroup.visible = id === 'beach';
    } else {
      pantsMat.color.setHex(o.pantsColor);
    }
  };

  const applyGrooming = (hairStyle: HairStyleId, beardStyle: BeardStyleId) => {
    hairCap.scale.y = hairStyle === 'buzz' ? 0.96 : 1.12;
    hairQuiff.visible = hairStyle !== 'buzz';
    hairTop.visible = hairStyle === 'pompadour';
    hairBack.visible = hairStyle === 'long';
    beardMesh.visible = beardStyle !== 'none';
    beardMesh.scale.y = beardStyle === 'full' ? 1.12 : 0.72;
  };

  const setExpression = (
    expr: PlayerExpression,
    blinkAmount: number,
    gazeX: number,
    gazeY: number,
    dt: number
  ) => {
    if (isNpc) return;
    const clampedBlink = Math.max(0, Math.min(1, blinkAmount));

    // Natural human blinking over photorealistic eyes (smoothly covers eye only during blink peak)
    if (leftBlinkLid && rightBlinkLid) {
      const showBlink = clampedBlink > 0.18 || expr === 'hurt';
      leftBlinkLid.visible = showBlink;
      rightBlinkLid.visible = showBlink;
      if (showBlink) {
        const lidScaleY = expr === 'hurt' ? 0.76 : 0.25 + clampedBlink * 0.56;
        leftBlinkLid.scale.y = lidScaleY;
        rightBlinkLid.scale.y = lidScaleY;
      }
    }

    // Subtle alive head micro-gaze & emotional posture response
    const targetYaw = THREE.MathUtils.clamp(gazeX * 0.16, -0.22, 0.22);
    let targetPitch = THREE.MathUtils.clamp(-gazeY * 0.09, -0.12, 0.12);
    let targetRoll = 0;
    if (expr === 'angry' || expr === 'focused') {
      targetPitch += 0.06;
    } else if (expr === 'surprised') {
      targetPitch -= 0.08;
    } else if (expr === 'happy') {
      targetPitch -= 0.03;
      targetRoll = 0.04;
    } else if (expr === 'hurt') {
      targetPitch += 0.12;
      targetRoll = -0.08;
    }
    headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, targetYaw, 8, dt);
    headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, targetPitch, 8, dt);
    headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, targetRoll, 8, dt);
  };

  return {
    group,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    shirtMat,
    pantsMat,
    accentMat,
    ageGroup,
    applyOutfit,
    applyGrooming,
    setEquippedItem,
    setMuzzleFlash,
    getMuzzleWorldPos,
    setExpression,
  };
}

/**
 * Photorealistic Multi-Part Automotive Wheel:
 * Contoured rubber tire + dark brake disc rotor + 5-spoke metallic alloy rim + center lug hub.
 */
function createWheel(radius: number, width: number): THREE.Group {
  const wGroup = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.86, metalness: 0.06 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe4e4e7, roughness: 0.18, metalness: 0.88 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.45, metalness: 0.75 });

  // Main rubber tread cylinder
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
  tire.rotation.z = Math.PI / 2;

  // Rounded tire sidewall shoulders
  const sidewallGeo = new THREE.TorusGeometry(radius * 0.78, radius * 0.22, 8, 18);
  const swL = new THREE.Mesh(sidewallGeo, tireMat);
  swL.rotation.y = Math.PI / 2;
  swL.position.x = width * 0.34;
  const swR = new THREE.Mesh(sidewallGeo, tireMat);
  swR.rotation.y = Math.PI / 2;
  swR.position.x = -width * 0.34;

  // Recessed metallic outer lip & inner brake rotor
  const rimLip = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.56, radius * 0.065, 8, 16),
    rimMat
  );
  rimLip.rotation.y = Math.PI / 2;
  rimLip.position.x = width * 0.48;

  const rimLipIn = rimLip.clone();
  rimLipIn.position.x = -width * 0.48;

  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.5, radius * 0.5, width * 0.86, 14),
    rotorMat
  );
  rotor.rotation.z = Math.PI / 2;

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.17, radius * 0.17, width + 0.03, 10),
    rimMat
  );
  hub.rotation.z = Math.PI / 2;

  // 5-Spoke Alloy Rim Bars
  const spokeGeo = new THREE.BoxGeometry(width + 0.015, radius * 1.04, radius * 0.11);
  for (let s = 0; s < 5; s++) {
    const sp = new THREE.Mesh(spokeGeo, rimMat);
    sp.rotation.x = (s * Math.PI) / 5;
    wGroup.add(sp);
  }

  wGroup.add(tire, swL, swR, rimLip, rimLipIn, rotor, hub);
  return wGroup;
}

/**
 * Helper to create a beveled sculpted vehicle silhouette via ExtrudeGeometry (side profile extruded along X).
 */
function createSculptedProfile(
  pts: [number, number][],
  width: number,
  bevelSize = 0.08
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.2, width - bevelSize * 2),
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
  });
  // ExtrudeGeometry extrudes along +Z from XY profile; rotate so profile X -> vehicle +Z, Y -> +Y, extrusion -> X centered
  geo.translate(0, 0, -(width - bevelSize * 2) / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

let plateCounter = 1024;

/**
 * Photorealistic Clearcoat Curved Indian Vehicles:
 * Auto-Rickshaw, Kalinga Bullet 350 Bike, Classic Sedan, Scorpio SUV, CRUT Mo Bus, Horn OK Truck, Odisha Police PCR.
 * Forward direction is +Z; bottom sits flush at y = 0.
 */
export function createVehicleModel(
  type: VehicleType,
  textures: ProceduralTextureSet,
  overrideColor?: number
): VehicleRig {
  const spec = VEHICLE_CATALOG[type];
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  // Automotive Clearcoat Metallic Paint (MeshPhysicalMaterial)
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: overrideColor ?? spec.primaryColor,
    roughness: type === 'truck' ? 0.42 : 0.22,
    metalness: type === 'bus' ? 0.35 : 0.62,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
  });
  const secondaryMat = new THREE.MeshPhysicalMaterial({
    color: spec.secondaryColor,
    roughness: type === 'auto' ? 0.72 : 0.35,
    metalness: type === 'auto' ? 0.05 : 0.3,
    clearcoat: type === 'auto' ? 0.15 : 0.75,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f1b2d,
    roughness: 0.06,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.14,
    metalness: 0.94,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x181b20,
    roughness: 0.76,
    metalness: 0.18,
  });
  const headlights = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfef08a,
    emissiveIntensity: 0.55,
    roughness: 0.12,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.55,
    roughness: 0.18,
  });
  const indicatorMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });

  const plateNum = `OD 02 ${String.fromCharCode(65 + (plateCounter % 20))}K ${plateCounter++}`;
  const plateMat = new THREE.MeshBasicMaterial({
    map: createLicensePlateTexture(plateNum, type === 'auto' || type === 'truck' || type === 'bus'),
  });

  group.add(makeContactShadow(spec.width * 0.75, spec.length * 0.64, textures));

  let policeRed: THREE.MeshStandardMaterial | undefined;
  let policeBlue: THREE.MeshStandardMaterial | undefined;

  if (type === 'auto') {
    // Sculpted Authentic Indian Green & Yellow 3-Wheeler Auto-Rickshaw
    const lowerGeo = createSculptedProfile(
      [
        [-1.32, 0.36],
        [0.85, 0.36],
        [1.36, 0.52],
        [1.42, 0.98],
        [1.12, 1.18],
        [0.82, 1.02],
        [-1.24, 1.02],
        [-1.34, 0.72],
      ],
      1.38,
      0.06
    );
    const lowerBody = new THREE.Mesh(lowerGeo, bodyMat);
    lowerBody.castShadow = true;
    group.add(lowerBody);

    // Classic yellow waist belt trim
    const yellowBand = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.2, 2.28), secondaryMat);
    yellowBand.position.set(0, 0.96, -0.14);
    group.add(yellowBand);

    // Curved front mudguard over front wheel
    const mudguard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
      bodyMat
    );
    mudguard.rotation.z = Math.PI / 2;
    mudguard.position.set(0, 0.36, 1.15);
    group.add(mudguard);

    // Angled panoramic windshield with rubber gasket & wiper
    const windFrame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.66, 0.08), darkTrimMat);
    windFrame.position.set(0, 1.44, 1.02);
    windFrame.rotation.x = -0.22;
    const windGlass = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.56, 0.09), glassMat);
    windGlass.position.copy(windFrame.position);
    windGlass.rotation.copy(windFrame.rotation);
    group.add(windFrame, windGlass);

    // Full-length curved canvas canopy roof (authentic Odisha green-and-yellow auto-rickshaw arch!)
    const canopyShape = new THREE.Shape();
    canopyShape.moveTo(-0.74, 0);
    canopyShape.quadraticCurveTo(0, 0.34, 0.74, 0);
    canopyShape.lineTo(0.7, -0.05);
    canopyShape.quadraticCurveTo(0, 0.26, -0.7, -0.05);
    canopyShape.closePath();
    const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, {
      depth: 2.24,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    canopyGeo.translate(0, 0, -1.24);
    const canopy = new THREE.Mesh(canopyGeo, secondaryMat);
    canopy.position.set(0, 1.76, 0.04);
    canopy.castShadow = true;
    group.add(canopy);

    // Rear canvas curtain panel & small clear rear window
    const rearCurtain = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.76, 0.06), darkTrimMat);
    rearCurtain.position.set(0, 1.4, -1.2);
    const rearWin = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.34, 0.075), glassMat);
    rearWin.position.set(0, 1.46, -1.2);
    group.add(rearCurtain, rearWin);

    // Interior bench seat & driver seat
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.26, 0.55), darkTrimMat);
    bench.position.set(0, 0.82, -0.78);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.52, 0.14), darkTrimMat);
    seatBack.position.set(0, 1.12, -1.04);
    group.add(bench, seatBack);

    // 4 Tubular roof pillars & side mirrors
    const pillarGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.82, 8);
    [
      [-0.64, 1.4, -1.16],
      [0.64, 1.4, -1.16],
      [-0.6, 1.4, 0.88],
      [0.6, 1.4, 0.88],
    ].forEach(([px, py, pz]) => {
      const p = new THREE.Mesh(pillarGeo, darkTrimMat);
      p.position.set(px, py, pz);
      group.add(p);
    });
    [-0.78, 0.78].forEach((mx) => {
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.05), darkTrimMat);
      mir.position.set(mx, 1.38, 0.94);
      group.add(mir);
    });

    // Chrome bezel headlight + amber side indicators + rear bumper + OD plate
    const hlBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.1, 14), chromeMat);
    hlBezel.rotation.x = Math.PI / 2;
    hlBezel.position.set(0, 0.82, 1.42);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.11, 14), headlights);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.82, 1.43);
    group.add(hlBezel, hl);

    const rearBumper = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.48, 8), chromeMat);
    rearBumper.rotation.z = Math.PI / 2;
    rearBumper.position.set(0, 0.36, -1.38);
    group.add(rearBumper);

    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.16), plateMat);
    plate.rotation.y = Math.PI;
    plate.position.set(0, 0.6, -1.37);
    group.add(plate);

    [-0.52, 0.52].forEach((lx) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.07), tailMat);
      tl.position.set(lx, 0.72, -1.36);
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.07), indicatorMat);
      ind.position.set(lx * 1.15, 0.72, -1.36);
      group.add(tl, ind);
    });

    const fw = createWheel(0.32, 0.22);
    fw.position.set(0, 0.32, 1.14);
    const rl = createWheel(0.32, 0.24);
    rl.position.set(-0.74, 0.32, -0.94);
    const rr = createWheel(0.32, 0.24);
    rr.position.set(0.74, 0.32, -0.94);
    group.add(fw, rl, rr);
    wheels.push(fw, rl, rr);
  } else if (type === 'bike') {
    // Sculpted Kalinga Bullet 350 Royal Indian Cruiser Motorcycle
    const engineBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.36, 12), chromeMat);
    engineBlock.rotation.z = Math.PI / 2;
    engineBlock.position.set(0, 0.52, 0.06);
    group.add(engineBlock);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 1.38), darkTrimMat);
    chassis.position.set(0, 0.62, -0.02);
    group.add(chassis);

    // Sculpted Teardrop Clearcoat Fuel Tank
    const tank = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), bodyMat);
    tank.scale.set(0.85, 0.72, 1.48);
    tank.position.set(0, 0.94, 0.24);
    tank.castShadow = true;
    group.add(tank);

    // Contoured ribbed leather cruiser saddle
    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.56, 6, 10), darkTrimMat);
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(1.15, 1.0, 0.55);
    seat.position.set(0, 0.84, -0.44);
    group.add(seat);

    // Twin front telescopic forks & wide chrome handlebars with mirrors
    [-0.12, 0.12].forEach((fx) => {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 0.88, 10), chromeMat);
      fork.position.set(fx, 0.76, 0.72);
      fork.rotation.x = -0.35;
      group.add(fork);
    });
    const bars = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.86, 10), chromeMat);
    bars.rotation.z = Math.PI / 2;
    bars.position.set(0, 1.14, 0.52);
    group.add(bars);

    // Curved front & rear fenders
    const fFender = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.18, 12, 1, false, -Math.PI * 0.3, Math.PI * 0.6),
      bodyMat
    );
    fFender.rotation.z = Math.PI / 2;
    fFender.position.set(0, 0.4, 0.85);
    const rFender = fFender.clone();
    rFender.position.set(0, 0.42, -0.82);
    group.add(fFender, rFender);

    // Iconic Chrome Peashooter Exhaust Silencer
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 1.12, 10), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.24, 0.42, -0.36);
    group.add(exhaust);

    // Classic Round Chrome Headlamp Bucket
    const hlBucket = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), chromeMat);
    hlBucket.position.set(0, 1.02, 0.8);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.05, 12), headlights);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 1.02, 0.91);
    group.add(hlBucket, hl);

    const fw = createWheel(0.38, 0.16);
    fw.position.set(0, 0.38, 0.85);
    const rw = createWheel(0.38, 0.19);
    rw.position.set(0, 0.38, -0.82);
    group.add(fw, rw);
    wheels.push(fw, rw);
  } else if (type === 'bus') {
    // Sleek Aerodynamic CRUT Mo Bus City Coach
    const busGeo = createSculptedProfile(
      [
        [-3.55, 0.55],
        [3.42, 0.55],
        [3.62, 0.85],
        [3.56, 2.38],
        [3.32, 2.58],
        [-3.42, 2.58],
        [-3.58, 2.35],
      ],
      2.3,
      0.09
    );
    const hull = new THREE.Mesh(busGeo, bodyMat);
    hull.castShadow = true;
    group.add(hull);

    const whiteLower = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.68, 6.96), secondaryMat);
    whiteLower.position.set(0, 0.94, 0);
    group.add(whiteLower);

    // Flush panoramic side windows & sloped front windshield
    const windowBand = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.86, 6.2), glassMat);
    windowBand.position.set(0, 1.88, -0.05);
    group.add(windowBand);

    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.08, 1.12, 0.08), glassMat);
    frontGlass.position.set(0, 1.78, 3.56);
    frontGlass.rotation.x = -0.06;
    group.add(frontGlass);

    // Rooftop AC unit & twin long coach mirrors
    const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 2.9), secondaryMat);
    acPod.position.set(0, 2.7, 0.1);
    group.add(acPod);

    [-1.26, 1.26].forEach((mx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.1), darkTrimMat);
      m.position.set(mx, 1.82, 3.45);
      group.add(m);
    });

    [-0.82, 0.82].forEach((lx) => {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), headlights);
      h.position.set(lx, 0.88, 3.6);
      group.add(h);
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.08), tailMat);
      t.position.set(lx, 0.94, -3.58);
      group.add(t);
    });

    [
      [-1.12, 0.5, 2.15],
      [1.12, 0.5, 2.15],
      [-1.12, 0.5, -2.15],
      [1.12, 0.5, -2.15],
    ].forEach(([wx, wy, wz]) => {
      const w = createWheel(0.5, 0.32);
      w.position.set(wx, wy, wz);
      group.add(w);
      wheels.push(w);
    });
  } else if (type === 'truck') {
    // Classic Indian NH-16 "Horn OK Please" Highway Cargo Truck
    const cabGeo = createSculptedProfile(
      [
        [1.0, 0.62],
        [3.12, 0.62],
        [3.16, 1.48],
        [2.72, 1.62],
        [2.52, 2.38],
        [1.04, 2.42],
      ],
      2.12,
      0.08
    );
    const cab = new THREE.Mesh(cabGeo, bodyMat);
    cab.castShadow = true;
    group.add(cab);

    const cabWind = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.62, 0.08), glassMat);
    cabWind.position.set(0, 1.94, 2.66);
    cabWind.rotation.x = -0.18;
    group.add(cabWind);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.52, 0.1), chromeMat);
    grille.position.set(0, 1.12, 3.16);
    group.add(grille);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.3, 0.26), chromeMat);
    bumper.position.set(0, 0.66, 3.18);
    group.add(bumper);

    const cargoBed = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.88, 4.18), secondaryMat);
    cargoBed.position.set(0, 1.68, -1.16);
    cargoBed.castShadow = true;
    group.add(cargoBed);

    const tarpTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.16, 1.16, 4.22, 12, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
      bodyMat
    );
    tarpTop.rotation.x = Math.PI / 2;
    tarpTop.scale.set(1.0, 0.34, 1.0);
    tarpTop.position.set(0, 2.52, -1.16);
    group.add(tarpTop);

    // Vertical chrome exhaust stack behind cab
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8), chromeMat);
    stack.position.set(1.12, 1.85, 0.96);
    group.add(stack);

    [-0.78, 0.78].forEach((lx) => {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.08), headlights);
      h.position.set(lx, 0.98, 3.17);
      group.add(h);
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), tailMat);
      t.position.set(lx, 0.86, -3.26);
      group.add(t);
    });

    [
      [-1.1, 0.5, 2.0],
      [1.1, 0.5, 2.0],
      [-1.1, 0.5, -0.75],
      [1.1, 0.5, -0.75],
      [-1.1, 0.5, -2.15],
      [1.1, 0.5, -2.15],
    ].forEach(([wx, wy, wz]) => {
      const w = createWheel(0.5, 0.32);
      w.position.set(wx, wy, wz);
      group.add(w);
      wheels.push(w);
    });
  } else {
    // Sculpted Aerodynamic Sedan, Mahindra Scorpio SUV, & Odisha Police PCR
    const isSuv = type === 'suv' || type === 'police';
    const wheelR = isSuv ? 0.44 : 0.36;
    const halfL = spec.length * 0.48;

    // Sculpted contoured vehicle body via beveled ExtrudeGeometry
    const profilePts: [number, number][] = isSuv
      ? [
          [-halfL, wheelR * 0.85],
          [halfL * 0.98, wheelR * 0.85],
          [halfL * 1.02, wheelR + 0.52],
          [halfL * 0.88, wheelR + 0.78],
          [halfL * 0.36, wheelR + 0.84],
          [halfL * 0.14, wheelR + 1.48],
          [-halfL * 0.86, wheelR + 1.46],
          [-halfL * 0.98, wheelR + 0.82],
        ]
      : [
          [-halfL, wheelR * 0.82],
          [halfL * 0.98, wheelR * 0.82],
          [halfL * 1.02, wheelR + 0.38],
          [halfL * 0.84, wheelR + 0.58],
          [halfL * 0.32, wheelR + 0.64],
          [halfL * 0.06, wheelR + 1.18],
          [-halfL * 0.54, wheelR + 1.16],
          [-halfL * 0.82, wheelR + 0.66],
          [-halfL * 0.98, wheelR + 0.54],
        ];

    const bodyGeo = createSculptedProfile(profilePts, spec.width * 0.94, 0.085);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true;
    group.add(bodyMesh);

    // Flush-fitted tinted automotive greenhouse windows (front, rear, sides)
    const cabinW = spec.width * 0.82;
    const glassFront = new THREE.Mesh(
      new THREE.BoxGeometry(cabinW, isSuv ? 0.62 : 0.56, 0.06),
      glassMat
    );
    glassFront.position.set(0, wheelR + (isSuv ? 1.16 : 0.92), halfL * (isSuv ? 0.26 : 0.2));
    glassFront.rotation.x = isSuv ? -0.34 : -0.46;
    group.add(glassFront);

    const glassSide = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width * 0.95, isSuv ? 0.52 : 0.44, spec.length * (isSuv ? 0.46 : 0.34)),
      glassMat
    );
    glassSide.position.set(0, wheelR + (isSuv ? 1.15 : 0.91), -halfL * (isSuv ? 0.36 : 0.24));
    group.add(glassSide);

    // Chrome front radiator grille + lower intake + sculpted bumpers
    const grille = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.52, 0.26, 0.1), chromeMat);
    grille.position.set(0, wheelR + (isSuv ? 0.48 : 0.36), halfL + 0.01);
    group.add(grille);

    const fBumper = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.98, 0.2, 0.22), darkTrimMat);
    fBumper.position.set(0, wheelR + 0.12, halfL - 0.02);
    const rBumper = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.98, 0.2, 0.2), darkTrimMat);
    rBumper.position.set(0, wheelR + 0.12, -halfL + 0.02);
    group.add(fBumper, rBumper);

    // Wing mirrors & dual chrome exhaust tips
    [-spec.width * 0.52, spec.width * 0.52].forEach((mx) => {
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.12), bodyMat);
      mir.position.set(mx, wheelR + (isSuv ? 0.94 : 0.72), halfL * 0.28);
      group.add(mir);
    });
    const exTip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8), chromeMat);
    exTip.rotation.x = Math.PI / 2;
    exTip.position.set(spec.width * 0.3, wheelR + 0.08, -halfL - 0.04);
    group.add(exTip);

    // Authentic OD-02 front & rear number plates
    const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.15), plateMat);
    rPlate.rotation.y = Math.PI;
    rPlate.position.set(0, wheelR + 0.34, -halfL - 0.04);
    const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.14), plateMat);
    fPlate.position.set(0, wheelR + 0.14, halfL + 0.1);
    group.add(rPlate, fPlate);

    if (isSuv) {
      // Rear tailgate spare wheel + roof luggage rails + side cladding stripe
      const spare = createWheel(0.36, 0.22);
      spare.rotation.y = Math.PI / 2;
      spare.position.set(0, wheelR + 0.72, -halfL - 0.08);
      group.add(spare);

      [-spec.width * 0.34, spec.width * 0.34].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, spec.length * 0.44, 8), chromeMat);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(rx, wheelR + 1.54, -halfL * 0.32);
        group.add(rail);
      });

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(spec.width * 0.97, 0.18, spec.length * 0.88),
        secondaryMat
      );
      stripe.position.set(0, wheelR + 0.32, 0);
      group.add(stripe);
    }

    if (type === 'police') {
      // Odisha Police PCR flashing red/blue rooftop lightbar
      const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.09, 0.28), darkTrimMat);
      barBase.position.set(0, wheelR + 1.54, 0.05);
      group.add(barBase);

      policeRed = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 2.2,
        roughness: 0.12,
      });
      policeBlue = new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x3b82f6,
        emissiveIntensity: 0.5,
        roughness: 0.12,
      });

      const redBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.24), policeRed);
      redBeacon.position.set(-0.33, wheelR + 1.64, 0.05);
      const blueBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.24), policeBlue);
      blueBeacon.position.set(0.33, wheelR + 1.64, 0.05);
      group.add(redBeacon, blueBeacon);
    }

    // Sleek Projector Headlights & LED Taillight Clusters
    const lightX = spec.width * 0.34;
    [-lightX, lightX].forEach((lx) => {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.09), headlights);
      h.position.set(lx, wheelR + (isSuv ? 0.5 : 0.38), halfL + 0.01);
      group.add(h);
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.09), tailMat);
      t.position.set(lx, wheelR + (isSuv ? 0.56 : 0.42), -halfL - 0.01);
      group.add(t);
    });

    const wheelX = spec.width * 0.48;
    const wheelZ = spec.length * 0.31;
    [
      [-wheelX, wheelR, wheelZ],
      [wheelX, wheelR, wheelZ],
      [-wheelX, wheelR, -wheelZ],
      [wheelX, wheelR, -wheelZ],
    ].forEach(([wx, wy, wz]) => {
      const w = createWheel(wheelR, 0.28);
      w.position.set(wx, wy, wz);
      group.add(w);
      wheels.push(w);
    });
  }

  return { group, wheels, headlights, taillights: tailMat, policeRed, policeBlue, bodyMat };
}

/**
 * Iconic Kalinga Rekha Deula Temple (Jagannath Temple in Puri or Lingaraj Temple in Bhubaneswar).
 */
export function createKalingaTemple(
  scale: number,
  isJagannath: boolean,
  textures: ProceduralTextureSet
): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: isJagannath ? 0xf5e8d0 : 0xffffff,
    map: textures.sandstoneMap,
    bumpMap: textures.sandstoneBump,
    bumpScale: 0.22,
    roughness: 0.84,
    metalness: 0.05,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.2,
    metalness: 0.9,
  });

  const flagMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(14 * scale, 2.2 * scale, 18 * scale), stoneMat);
  plinth.position.y = 1.1 * scale;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const radius = (4.6 * (1 - t * t * 0.72) + Math.sin(t * 28) * 0.14) * scale;
    pts.push(new THREE.Vector2(Math.max(0.55 * scale, radius), t * 18 * scale));
  }
  const shikharaGeo = new THREE.LatheGeometry(pts, 16);
  const shikhara = new THREE.Mesh(shikharaGeo, stoneMat);
  shikhara.position.set(0, 2.1 * scale, -2.5 * scale);
  shikhara.castShadow = true;
  group.add(shikhara);

  const amalaka = new THREE.Mesh(
    new THREE.TorusGeometry(1.7 * scale, 0.55 * scale, 10, 18),
    stoneMat
  );
  amalaka.rotation.x = Math.PI / 2;
  amalaka.position.set(0, 20.3 * scale, -2.5 * scale);
  group.add(amalaka);

  const chakra = new THREE.Mesh(
    new THREE.TorusGeometry(1.15 * scale, 0.14 * scale, 10, 18),
    goldMat
  );
  chakra.position.set(0, 22.4 * scale, -2.5 * scale);
  group.add(chakra);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.08 * scale, 4.5 * scale, 8), goldMat);
  pole.position.set(0.3 * scale, 23.6 * scale, -2.5 * scale);
  group.add(pole);

  const flag = new THREE.Mesh(new THREE.PlaneGeometry(3.4 * scale, 1.1 * scale), flagMat);
  flag.position.set(2.0 * scale, 25.0 * scale, -2.5 * scale);
  group.add(flag);

  for (let tier = 0; tier < 4; tier++) {
    const w = (8.8 - tier * 1.45) * scale;
    const h = 1.6 * scale;
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), stoneMat);
    box.position.set(0, (3.0 + tier * 1.55) * scale, 4.8 * scale);
    box.castShadow = true;
    group.add(box);
  }

  const pillarGeo = new THREE.BoxGeometry(1.2 * scale, 5.2 * scale, 1.2 * scale);
  const pL = new THREE.Mesh(pillarGeo, stoneMat);
  pL.position.set(-2.6 * scale, 4.6 * scale, 9.2 * scale);
  const pR = new THREE.Mesh(pillarGeo, stoneMat);
  pR.position.set(2.6 * scale, 4.6 * scale, 9.2 * scale);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.2 * scale, 1.3 * scale, 1.6 * scale), stoneMat);
  lintel.position.set(0, 7.5 * scale, 9.2 * scale);
  group.add(pL, pR, lintel);

  return group;
}

/**
 * Konark Sun Temple — Monumental Stone Chariot with Giant Carved Wheels.
 */
export function createKonarkSunTemple(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.sandstoneMap,
    bumpMap: textures.sandstoneBump,
    bumpScale: 0.24,
    roughness: 0.88,
    metalness: 0.04,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(15, 3.6, 17), stoneMat);
  plinth.position.y = 1.8;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  for (let i = 0; i < 6; i++) {
    const w = 13 - i * 1.6;
    const tier = new THREE.Mesh(new THREE.BoxGeometry(w, 1.65, w), stoneMat);
    tier.position.set(0, 4.4 + i * 1.55, 0);
    tier.castShadow = true;
    group.add(tier);
  }

  const crown = new THREE.Mesh(new THREE.SphereGeometry(2.3, 16, 12), stoneMat);
  crown.scale.set(1, 0.65, 1);
  crown.position.set(0, 14.2, 0);
  group.add(crown);

  const wheelRimGeo = new THREE.TorusGeometry(1.75, 0.26, 8, 20);
  const hubGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.55, 12);
  const spokeGeo = new THREE.CylinderGeometry(0.1, 0.1, 3.3, 6);

  [-7.75, 7.75].forEach((sideX) => {
    [-5.2, 0, 5.2].forEach((wz) => {
      const wheelGrp = new THREE.Group();
      wheelGrp.position.set(sideX, 1.9, wz);
      wheelGrp.rotation.y = Math.PI / 2;

      const rim = new THREE.Mesh(wheelRimGeo, stoneMat);
      const hub = new THREE.Mesh(hubGeo, stoneMat);
      hub.rotation.x = Math.PI / 2;
      wheelGrp.add(rim, hub);

      for (let s = 0; s < 4; s++) {
        const sp = new THREE.Mesh(spokeGeo, stoneMat);
        sp.rotation.z = (s * Math.PI) / 4;
        wheelGrp.add(sp);
      }
      group.add(wheelGrp);
    });
  });

  const stairs = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.2, 4.2), stoneMat);
  stairs.position.set(0, 1.1, 10.4);
  group.add(stairs);

  return group;
}

/**
 * Dhauli Shanti Stupa — Gleaming White Peace Pagoda on Hilltop.
 */
export function createDhauliStupa(): THREE.Group {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.38,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.88,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.8, 2.8, 22), whiteMat);
  base.position.y = 1.4;
  base.castShadow = true;
  group.add(base);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    whiteMat
  );
  dome.position.y = 2.6;
  dome.castShadow = true;
  group.add(dome);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 12), goldMat);
  spire.position.y = 11.4;
  group.add(spire);

  for (let a = 0; a < 4; a++) {
    const ang = (a * Math.PI) / 2;
    const niche = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.0, 1.4), whiteMat);
    niche.position.set(Math.sin(ang) * 7.2, 3.8, Math.cos(ang) * 7.2);
    niche.rotation.y = ang;
    group.add(niche);
  }

  return group;
}

/**
 * Hirakud Dam — Concrete Dam Wall, Sluice Gates, Foaming Chute & Watchtower.
 */
export function createHirakudDam(): THREE.Group {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.85,
    metalness: 0.08,
  });
  const darkGateMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.45,
  });
  const foamMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.35,
    transparent: true,
    opacity: 0.85,
  });

  const wall = new THREE.Mesh(new THREE.BoxGeometry(6.5, 11.5, 72), concreteMat);
  wall.position.set(0, 5.2, 0);
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.1, 72), concreteMat);
  parapet.position.set(0, 11.2, 0);
  group.add(parapet);

  for (let i = -3; i <= 3; i++) {
    const z = i * 8.5;
    const gate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.8, 4.2), darkGateMat);
    gate.position.set(3.2, 3.2, z);
    group.add(gate);

    const chute = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.7, 3.6), foamMat);
    chute.position.set(5.4, 0.8, z);
    chute.rotation.z = -0.35;
    group.add(chute);
  }

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 16, 16), concreteMat);
  tower.position.set(0, 8, -36);
  tower.castShadow = true;
  group.add(tower);

  const topDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 2.8, 1.8, 16), darkGateMat);
  topDeck.position.set(0, 16.5, -36);
  group.add(topDeck);

  return group;
}

/**
 * Rourkela Steel Plant — Cooling Towers, Smokestacks & Industrial Hall.
 */
export function createRourkelaSteelPlant(): THREE.Group {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.65 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 });

  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const r = 5.4 - Math.sin(t * Math.PI * 0.85) * 1.9;
    pts.push(new THREE.Vector2(r, t * 18));
  }
  const towerGeo = new THREE.LatheGeometry(pts, 18);
  const t1 = new THREE.Mesh(towerGeo, concreteMat);
  t1.position.set(-10, 0, -6);
  t1.castShadow = true;
  const t2 = new THREE.Mesh(towerGeo, concreteMat);
  t2.position.set(6, 0, -8);
  t2.castShadow = true;
  group.add(t1, t2);

  const hall = new THREE.Mesh(new THREE.BoxGeometry(22, 8.5, 13), steelMat);
  hall.position.set(-2, 4.25, 10);
  hall.castShadow = true;
  group.add(hall);

  [-12, 10].forEach((sx) => {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 25, 12), concreteMat);
    stack.position.set(sx, 12.5, 11);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.18, 3.2, 12), orangeMat);
    band.position.set(sx, 20, 11);
    group.add(stack, band);
  });

  return group;
}

/**
 * Bhubaneswar Master Canteen Railway Station + Animated Express Train.
 */
export function createRailwayStation(textures: ProceduralTextureSet): {
  station: THREE.Group;
  train: THREE.Group;
} {
  const station = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    map: textures.stuccoMap,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.08,
    roughness: 0.78,
  });
  const redRoofMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.52, metalness: 0.15 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.7 });

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(16, 6.2, 22), wallMat);
  mainHall.position.set(0, 3.1, 0);
  mainHall.castShadow = true;
  station.add(mainHall);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.1, 23.5), redRoofMat);
  roof.position.set(0, 6.6, 0);
  station.add(roof);

  const signTex = createSignboardTexture('BHUBANESWAR JN', 'EAST COAST RAILWAY · PLATFORM 1', '#991b1b', '#facc15');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 2.5),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(-8.1, 5.2, 0);
  sign.rotation.y = -Math.PI / 2;
  station.add(sign);

  const platform = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.9, 32), steelMat);
  platform.position.set(10.5, 0.45, 0);
  station.add(platform);

  const train = new THREE.Group();
  const locoMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.55, clearcoat: 0.8 });
  const coachMat = new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, roughness: 0.3, metalness: 0.45, clearcoat: 0.75 });
  const winMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.7, clearcoat: 1.0 });

  const loco = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.1, 9.5), locoMat);
  loco.position.set(0, 2.0, 11);
  train.add(loco);

  [0, -11].forEach((cz) => {
    const coach = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.0, 9.8), coachMat);
    coach.position.set(0, 1.95, cz);
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.95, 8.8), winMat);
    band.position.set(0, 2.2, cz);
    train.add(coach, band);
  });

  return { station, train };
}

/**
 * Photorealistic Interactive Odisha Shop / Bank / Safe House Building:
 * Raised plinth step, storefront glass windows with interior glow, framed double glass doors,
 * steel awning brackets, rooftop Syntax water tank & AC units, and illuminated signboard.
 */
export function createInteractiveBuilding(
  title: string,
  subtitle: string,
  wallHex: number,
  awningHex: string,
  signBg: string,
  textures: ProceduralTextureSet
): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(wallHex).lerp(new THREE.Color(0xd2c8ba), 0.32),
    map: textures.stuccoMap,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.11,
    roughness: 0.84,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(awningHex).lerp(new THREE.Color(0x2a2f36), 0.36),
    roughness: 0.52,
    metalness: 0.24,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x7c828a,
    roughness: 0.9,
  });
  const storefrontGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x16293d,
    emissive: 0xffdf99,
    emissiveIntensity: 0.18,
    roughness: 0.06,
    metalness: 0.38,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.44, metalness: 0.52 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x1e5c82, roughness: 0.52, metalness: 0.1 });

  // Ground concrete plinth & entry step
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.34, 8.8), concreteMat);
  plinth.position.y = 0.17;
  plinth.receiveShadow = true;
  group.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(9.5, 5.8, 8.2), wallMat);
  body.position.y = 3.05;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Decorative cornice & rooftop parapet
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.72, 8.7), trimMat);
  parapet.position.y = 6.2;
  group.add(parapet);

  // Authentic Indian Rooftop Details (Syntax blue water tank + AC outdoor condenser box)
  const waterTank = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.25, 14), tankMat);
  waterTank.position.set(-2.8, 7.1, -1.8);
  const acBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.55), concreteMat);
  acBox.position.set(2.9, 6.85, -2.0);
  group.add(waterTank, acBox);

  // Angled storefront canopy awning with twin steel support struts
  const awning = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.24, 2.5), trimMat);
  awning.position.set(0, 3.45, 5.15);
  awning.rotation.x = 0.2;
  awning.castShadow = true;
  group.add(awning);

  [-3.6, 3.6].forEach((sx) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.1, 8), frameMat);
    strut.position.set(sx, 1.7, 6.0);
    group.add(strut);
  });

  // Framed glass double entrance doors + flanking shop display windows
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.0, 0.22), frameMat);
  doorFrame.position.set(0, 1.65, 4.1);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.75, 0.24), storefrontGlassMat);
  doorGlass.position.set(0, 1.65, 4.12);
  group.add(doorFrame, doorGlass);

  [-2.95, 2.95].forEach((wx) => {
    const wFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.1, 0.2), frameMat);
    wFrame.position.set(wx, 1.85, 4.1);
    const wGlass = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.86, 0.22), storefrontGlassMat);
    wGlass.position.set(wx, 1.85, 4.12);
    group.add(wFrame, wGlass);
  });

  const signTex = createSignboardTexture(title, subtitle, signBg, '#fde047');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 1.85),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(0, 4.9, 4.2);
  group.add(sign);

  return group;
}

/**
 * Wooden Chilika / Puri Coastal Fishing Boat.
 */
export function createFishingBoat(): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 });
  const paintMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.45, metalness: 0.15 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.65, 5.2), woodMat);
  hull.position.y = 0.28;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.2, 5.35), paintMat);
  trim.position.y = 0.56;
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.3, 10, 1, true, 0, Math.PI), roofMat);
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(0, 0.95, -0.4);
  group.add(hull, trim, canopy);
  return group;
}

/**
 * IndianOil Odisha Fuel Pump & Canopy Station.
 */
export function createPetrolBunk(): THREE.Group {
  const group = new THREE.Group();
  const orangeMat = new THREE.MeshPhysicalMaterial({ color: 0xea580c, roughness: 0.3, metalness: 0.35, clearcoat: 0.7 });
  const blueMat = new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, roughness: 0.3, metalness: 0.4, clearcoat: 0.7 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.9, 6.5), orangeMat);
  canopy.position.set(0, 4.8, 0);
  canopy.castShadow = true;
  const blueBand = new THREE.Mesh(new THREE.BoxGeometry(10.65, 0.35, 6.65), blueMat);
  blueBand.position.set(0, 4.5, 0);
  group.add(canopy, blueBand);

  [
    [-4.2, -2.2],
    [4.2, -2.2],
    [-4.2, 2.2],
    [4.2, 2.2],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.6, 0.45), whiteMat);
    col.position.set(px, 2.3, pz);
    group.add(col);
  });

  const island = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.26, 1.5), darkMat);
  island.position.set(0, 0.13, 0);
  group.add(island);
  [-1.6, 1.6].forEach((dx) => {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.65, 0.65), orangeMat);
    pump.position.set(dx, 1.05, 0);
    const meter = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 0.68), darkMat);
    meter.position.set(dx, 1.45, 0);
    group.add(pump, meter);
  });

  const signTex = createSignboardTexture('INDIANOIL ODISHA', 'PETROL · DIESEL · REFUEL [E]', '#1e3a8a', '#f97316');
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 1.5), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(0, 4.85, 3.35);
  group.add(sign);
  return group;
}

/**
 * Barabati Street Cricket Pitch with turf mat, wooden stumps & glowing cricket ball.
 */
export function createCricketPitch(): { group: THREE.Group; ball: THREE.Mesh } {
  const group = new THREE.Group();
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 });
  const pitchMat = new THREE.MeshStandardMaterial({ color: 0xd6b58c, roughness: 0.88 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 });
  const creaseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const outfield = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.12, 28), grassMat);
  outfield.position.y = 0.06;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 16), pitchMat);
  strip.position.y = 0.09;
  group.add(outfield, strip);

  [-6.8, 6.8].forEach((sz) => {
    const crease = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.03, 0.12), creaseMat);
    crease.position.set(0, 0.18, sz);
    group.add(crease);
    [-0.22, 0, 0.22].forEach((sx) => {
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.92, 6), woodMat);
      stump.position.set(sx, 0.56, sz + (sz > 0 ? 0.35 : -0.35));
      group.add(stump);
    });
  });

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    new THREE.MeshPhysicalMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.45, roughness: 0.25, clearcoat: 0.8 })
  );
  ball.position.set(0, 1.0, -6.5);
  group.add(ball);

  return { group, ball };
}

/**
 * Iconic Puri Rath Yatra Nandighosa Festival Chariot.
 */
export function createFestivalChariot(): THREE.Group {
  const group = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 5.4), woodMat);
  base.position.y = 1.6;
  group.add(base);

  const wheelGeo = new THREE.TorusGeometry(0.95, 0.14, 8, 18);
  [-2.45, 2.45].forEach((wx) => {
    [-1.6, 0, 1.6].forEach((wz) => {
      const w = new THREE.Mesh(wheelGeo, woodMat);
      w.rotation.y = Math.PI / 2;
      w.position.set(wx, 0.95, wz);
      group.add(w);
    });
  });

  for (let tier = 0; tier < 5; tier++) {
    const s = 4.4 - tier * 0.72;
    const tMesh = new THREE.Mesh(new THREE.BoxGeometry(s, 0.95, s), tier % 2 === 0 ? redMat : yellowMat);
    tMesh.position.y = 2.8 + tier * 0.92;
    group.add(tMesh);
  }
  const kalash = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.2, metalness: 0.9 })
  );
  kalash.position.y = 7.6;
  group.add(kalash);
  return group;
}

/**
 * Iconic Shree Chandrasekhar Jew (Kapilash Shiva) Mandir atop Kapilash Hill, Dhenkanal:
 * Raised stone courtyard plaza, ornate Torana arch gateway with brass bells, white-and-ochre Kalinga
 * Rekha Deula shikhara spire with Golden Kalasa & tall gleaming Trishul, fluttering saffron flag,
 * pillared Jagamohana porch, sacred Nandi bull statue, glowing brass diyas, and Papanashini Kund spring pool.
 */
export function createKapilashMandir(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  const whiteStoneMat = new THREE.MeshStandardMaterial({
    color: 0xf8f3e8,
    map: textures.marbleMap,
    bumpMap: textures.sandstoneBump,
    bumpScale: 0.08,
    roughness: 0.56,
    metalness: 0.04,
  });
  const sandstoneMat = new THREE.MeshStandardMaterial({
    color: 0xd9965b,
    map: textures.sandstoneMap,
    bumpMap: textures.sandstoneBump,
    bumpScale: 0.14,
    roughness: 0.78,
    metalness: 0.05,
  });
  const saffronMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.55,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.32,
    roughness: 0.2,
    metalness: 0.92,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x292524,
    roughness: 0.45,
    metalness: 0.28,
  });
  const kundWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5a8,
    roughness: 0.06,
    metalness: 0.25,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  const diyaGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf97316,
    emissiveIntensity: 3.2,
    roughness: 0.15,
  });

  // 1. Circular Mountain Summit Stone Courtyard & Kalinga Red-White Parapet Wall
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 11.4, 0.45, 32), sandstoneMat);
  plaza.position.y = 0.22;
  plaza.receiveShadow = true;
  group.add(plaza);

  // Decorative perimeter parapet posts (leave entrance gap at +X / +Z where Barabanka road meets summit)
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2;
    // Leave wide front gate opening near angle = Math.PI (west/road arrival) and angle = 0 (east overlook)
    if (Math.abs(Math.sin(ang)) < 0.22 && Math.cos(ang) > 0.7) continue;
    const px = Math.cos(ang) * 10.4;
    const pz = Math.sin(ang) * 10.4;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.42), i % 2 === 0 ? whiteStoneMat : saffronMat);
    post.position.set(px, 0.9, pz);
    group.add(post);
  }

  // 2. Stepped Temple Plinth & Sanctum (Vimana) Base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.35, 9.6), sandstoneMat);
  plinth.position.set(-1.2, 1.1, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Wide marble front steps leading up to Jagamohana
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.34, 4.2), whiteStoneMat);
    step.position.set(2.65 + s * 0.48, 0.56 + (3 - s) * 0.32, 0);
    group.add(step);
  }

  // 3. Towering White-and-Ochre Kalinga Rekha Deula Shikhara Spire
  const spireBaseX = -2.2;
  const sanctum = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.2, 5.2), whiteStoneMat);
  sanctum.position.set(spireBaseX, 3.8, 0);
  sanctum.castShadow = true;
  group.add(sanctum);

  // Ochre carved corner pilasters
  [-2.55, 2.55].forEach((ox) => {
    [-2.55, 2.55].forEach((oz) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.4, 0.55), sandstoneMat);
      pil.position.set(spireBaseX + ox, 3.85, oz);
      group.add(pil);
    });
  });

  // Curvilinear tapering Shikhara tiers (10 sculpted courses!)
  for (let tier = 0; tier < 10; tier++) {
    const t = tier / 9;
    const w = 5.1 * Math.pow(1 - t * 0.64, 0.85);
    const tierMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.92, w),
      tier % 3 === 0 ? sandstoneMat : whiteStoneMat
    );
    tierMesh.position.set(spireBaseX, 6.2 + tier * 0.88, 0);
    tierMesh.castShadow = true;
    group.add(tierMesh);
  }

  // Fluted Amalaka Stone Disc + Golden Kalasa + Sacred Towering Golden Trishul
  const amalaka = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 0.65, 16), sandstoneMat);
  amalaka.position.set(spireBaseX, 15.25, 0);
  const kalasa = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), goldMat);
  kalasa.scale.set(1, 1.35, 1);
  kalasa.position.set(spireBaseX, 16.2, 0);
  group.add(amalaka, kalasa);

  // Gleaming Golden Trishul (Shiva's Trident) crowning Kapilash Mandir
  const trishulShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 10), goldMat);
  trishulShaft.position.set(spireBaseX, 18.6, 0);
  const trishulCross = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.065, 8, 16, Math.PI), goldMat);
  trishulCross.rotation.z = Math.PI;
  trishulCross.position.set(spireBaseX, 19.65, 0);
  const trishulTipC = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.65, 8), goldMat);
  trishulTipC.position.set(spireBaseX, 20.75, 0);
  [-0.62, 0.62].forEach((tx) => {
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.85, 8), goldMat);
    prong.position.set(spireBaseX + tx, 20.05, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 8), goldMat);
    tip.position.set(spireBaseX + tx, 20.6, 0);
    group.add(prong, tip);
  });
  group.add(trishulShaft, trishulCross, trishulTipC);

  // Fluttering Saffron Dhwaja (Temple Flag)
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.95), new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide }));
  flag.position.set(spireBaseX + 1.35, 18.8, 0);
  group.add(flag);

  // 4. Pillared Jagamohana Assembly Hall + Stepped Pidha Roof
  const jaga = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.2, 4.4), whiteStoneMat);
  jaga.position.set(1.5, 3.35, 0);
  group.add(jaga);
  for (let p = 0; p < 5; p++) {
    const pw = 4.5 - p * 0.72;
    const pidha = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.85, 0.48, pw), p % 2 === 0 ? saffronMat : whiteStoneMat);
    pidha.position.set(1.5, 5.15 + p * 0.46, 0);
    group.add(pidha);
  }

  // Glowing Sanctum Doorway & Brass Temple Bells
  const doorway = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.35, 1.65), diyaGlowMat);
  doorway.position.set(3.22, 2.95, 0);
  group.add(doorway);

  // 5. Sacred Black-Granite Nandi Bull Statue on Sandstone Pedestal facing the Mandir
  const nandiBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.9, 1.35), sandstoneMat);
  nandiBase.position.set(5.6, 0.9, 0);
  const nandiBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.75, 6, 12), darkStoneMat);
  nandiBody.rotation.z = Math.PI / 2;
  nandiBody.position.set(5.6, 1.62, 0);
  const nandiHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), darkStoneMat);
  nandiHead.scale.set(1.25, 0.95, 0.85);
  nandiHead.position.set(5.0, 1.92, 0);
  const nandiHump = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), darkStoneMat);
  nandiHump.position.set(5.32, 1.95, 0);
  [-0.14, 0.14].forEach((hz) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.34, 6), goldMat);
    horn.position.set(4.92, 2.18, hz);
    horn.rotation.z = 0.35;
    group.add(horn);
  });
  group.add(nandiBase, nandiBody, nandiHead, nandiHump);

  // 6. Ornate Torana Entrance Archway + Hanging Brass Bells + Illuminated Signboard
  const archX = 8.4;
  [-2.2, 2.2].forEach((az) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.6, 12), sandstoneMat);
    col.position.set(archX, 2.7, az);
    group.add(col);
    const diya = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), diyaGlowMat);
    diya.position.set(archX + 0.35, 3.2, az);
    group.add(diya);
  });
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 5.6), saffronMat);
  archBeam.position.set(archX, 5.2, 0);
  const signTex = createSignboardTexture('CHANDRASEKHAR MANDIR', 'KAPILASH HILL · BARABANKA SUMMIT', '#7c2d12', '#facc15');
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.15), new THREE.MeshBasicMaterial({ map: signTex }));
  signFront.rotation.y = Math.PI / 2;
  signFront.position.set(archX + 0.58, 5.2, 0);
  group.add(archBeam, signFront);

  // 3 Hanging Golden Temple Bells under the Torana
  [-0.95, 0, 0.95].forEach((bz) => {
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 10), goldMat);
    bell.position.set(archX, 4.42, bz);
    group.add(bell);
  });

  // 7. Papanashini Kund (Sacred Mountain Spring Pool beside the Mandir)
  const kundRim = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 3.6), sandstoneMat);
  kundRim.position.set(1.5, 0.55, -6.2);
  const kundWater = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.8), kundWaterMat);
  kundWater.rotation.x = -Math.PI / 2;
  kundWater.position.set(1.5, 0.85, -6.2);
  group.add(kundRim, kundWater);

  // Warm sacred temple glow light
  const templeLight = new THREE.PointLight(0xffb454, 18, 28, 1.6);
  templeLight.position.set(4.0, 4.2, 0);
  group.add(templeLight);

  return group;
}

/**
 * Flagship Player Estate: "HOME OF B18XSU" — Modern Kalinga Luxury 2-Story Mansion.
 * Features illuminated gold-on-obsidian HOME OF B18XSU signboards, travertine facade,
 * cantilevered glass balcony, courtyard plunge pool, golden entrance gate, and a 3-target
 * private shooting range along the south garden wall!
 * Oriented with front entrance facing -X (toward Kalpana Ring Road & Janpath).
 */
export function createB18xsuMansion(
  textures: ProceduralTextureSet,
  worldX: number,
  worldY: number,
  worldZ: number
): { group: THREE.Group; rangeTargets: RangeTargetRef[] } {
  const group = new THREE.Group();
  const rangeTargets: RangeTargetRef[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xf4ede1,
    map: textures.marbleMap,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.04,
    roughness: 0.58,
    metalness: 0.06,
  });
  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    roughness: 0.42,
    metalness: 0.35,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e1f,
    roughness: 0.52,
    metalness: 0.1,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.38,
    roughness: 0.25,
    metalness: 0.85,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.55,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });
  const poolWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    emissive: 0x0e7490,
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0,
  });
  const courtyardMat = new THREE.MeshStandardMaterial({
    color: 0xdad3c6,
    map: textures.marbleMap,
    roughness: 0.52,
    metalness: 0.06,
  });

  // 1. Wide Travertine Estate Courtyard Deck
  const courtyard = new THREE.Mesh(new THREE.BoxGeometry(24, 0.26, 22), courtyardMat);
  courtyard.position.set(-1.5, 0.13, 0);
  courtyard.receiveShadow = true;
  group.add(courtyard);

  // Low perimeter architectural garden walls (open along West entrance driveway)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.45, 22), darkSlateMat);
  backWall.position.set(10.3, 0.78, 0);
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(24, 1.35, 0.45), darkSlateMat);
  northWall.position.set(-1.5, 0.75, -10.8);
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(24, 1.35, 0.45), darkSlateMat);
  southWall.position.set(-1.5, 0.75, 10.8);
  group.add(backWall, northWall, southWall);

  // 2. Ground Floor Villa Core + Double-Height Glass Lobby
  const groundBody = new THREE.Mesh(new THREE.BoxGeometry(10.8, 4.2, 13.6), stoneMat);
  groundBody.position.set(2.2, 2.35, 0);
  groundBody.castShadow = true;
  groundBody.receiveShadow = true;
  group.add(groundBody);

  // Dark obsidian architectural accent fin framing the main door
  const portalFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.35, 5.2), darkSlateMat);
  portalFrame.position.set(-3.1, 2.4, 0);
  const entryDoor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 2.8), walnutMat);
  entryDoor.position.set(-3.58, 1.85, 0);
  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 3.3), goldMat);
  goldTrim.position.set(-3.58, 3.55, 0);
  group.add(portalFrame, entryDoor, goldTrim);

  // Large sunlit panoramic ground-floor windows with dark slate frames
  [-4.6, 4.6].forEach((wz) => {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.7, 3.25), darkSlateMat);
    winFrame.position.set(-3.24, 2.2, wz);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.42, 2.96), glassMat);
    win.position.set(-3.32, 2.2, wz);
    group.add(winFrame, win);
  });

  // 3. Cantilevered 2nd Floor Penthouse Suite & Glass Terrace Balcony
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.7, 11.4), darkSlateMat);
  upperBody.position.set(1.5, 6.25, -0.4);
  upperBody.castShadow = true;
  group.add(upperBody);

  const upperCanopy = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.42, 12.6), stoneMat);
  upperCanopy.position.set(1.0, 8.22, -0.4);
  group.add(upperCanopy);

  // Upper floor panoramic balcony glass & walnut pergola beams
  const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.75, 8.8), glassMat);
  upperGlass.position.set(-4.35, 6.2, -0.4);
  const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 11.8), glassMat);
  balconyRail.position.set(-4.85, 4.88, -0.2);
  group.add(upperGlass, balconyRail);

  for (let b = -4; b <= 4; b++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.22), walnutMat);
    beam.position.set(-4.4, 8.05, b * 1.15);
    group.add(beam);
  }

  // 4. Illuminated "HOME OF B18XSU" Crown Facade Signboard + Grand Entrance Archway Signboard
  const mainSignTex = createSignboardTexture('HOME OF B18XSU', 'PRIVATE LUXURY ESTATE · BHUBANESWAR', '#0f172a', '#fbbf24');
  const mainSignMat = new THREE.MeshBasicMaterial({ map: mainSignTex });
  const roofSignBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.65, 8.8), darkSlateMat);
  roofSignBack.position.set(-4.4, 9.15, -0.2);
  const roofSignFace = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.45), mainSignMat);
  roofSignFace.rotation.y = -Math.PI / 2;
  roofSignFace.position.set(-4.66, 9.15, -0.2);
  group.add(roofSignBack, roofSignFace);

  // Grand Estate Entrance Gate Pillars facing West (-11.4)
  [-4.4, 4.4].forEach((gz) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.8, 0.95), darkSlateMat);
    pil.position.set(-11.4, 2.5, gz);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 1.15), goldMat);
    cap.position.set(-11.4, 5.0, gz);
    group.add(pil, cap);
  });
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.15, 10.2), darkSlateMat);
  gateBeam.position.set(-11.4, 5.45, 0);
  const gateSignTex = createSignboardTexture('HOME OF B18XSU', 'PRIVATE ESTATE · ARMORY · RANGE', '#0f172a', '#facc15');
  const gateSignFace = new THREE.Mesh(
    new THREE.PlaneGeometry(9.4, 1.02),
    new THREE.MeshBasicMaterial({ map: gateSignTex })
  );
  gateSignFace.rotation.y = -Math.PI / 2;
  gateSignFace.position.set(-11.96, 5.45, 0);
  const gateSignBack = new THREE.Mesh(
    new THREE.PlaneGeometry(9.4, 1.02),
    new THREE.MeshBasicMaterial({ map: gateSignTex })
  );
  gateSignBack.rotation.y = Math.PI / 2;
  gateSignBack.position.set(-10.84, 5.45, 0);
  group.add(gateBeam, gateSignFace, gateSignBack);

  // 5. Sparkling Courtyard Plunge Pool (North Courtyard side)
  const poolRim = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.42, 4.2), stoneMat);
  poolRim.position.set(-7.2, 0.35, -7.2);
  const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 3.4), poolWaterMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(-7.2, 0.58, -7.2);
  group.add(poolRim, poolWater);

  // 6. Private Shooting Range (3 Reactive Bullseye Targets along South Courtyard Wall)
  const rangeSignTex = createSignboardTexture('B18XSU TARGET RANGE', 'EQUIP GUN [2] & SHOOT [J] · +₹150 / HIT', '#7f1d1d', '#fef08a');
  const rangeBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 1.0),
    new THREE.MeshBasicMaterial({ map: rangeSignTex })
  );
  rangeBoard.position.set(-5.8, 2.35, 10.48);
  rangeBoard.rotation.y = Math.PI;
  group.add(rangeBoard);

  const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 });
  const redRingMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });
  const whiteRingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const goldBullMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });

  [-8.2, -5.8, -3.4].forEach((tx, idx) => {
    const tz = 9.2;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.7), standMat);
    base.position.set(tx, 0.32, tz);
    group.add(base);

    const pivot = new THREE.Group();
    pivot.position.set(tx, 0.38, tz);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.35, 8), standMat);
    post.position.set(0, 0.68, 0);
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.08, 18), redRingMat);
    outer.rotation.x = Math.PI / 2;
    outer.position.set(0, 1.35, 0);
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 16), whiteRingMat);
    mid.rotation.x = Math.PI / 2;
    mid.position.set(0, 1.35, 0);
    const bull = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14), goldBullMat);
    bull.rotation.x = Math.PI / 2;
    bull.position.set(0, 1.35, 0);

    pivot.add(post, outer, mid, bull);
    group.add(pivot);

    rangeTargets.push({
      id: `b18xsu_target_${idx + 1}`,
      worldX: worldX + tx,
      worldY: worldY + 1.73,
      worldZ: worldZ + tz,
      pivot,
      hitTimer: 0,
    });
  });

  // Warm luxury courtyard glow light
  const villaLight = new THREE.PointLight(0xffcf82, 16, 26, 1.5);
  villaLight.position.set(-5.8, 4.6, 0);
  group.add(villaLight);

  return { group, rangeTargets };
}


