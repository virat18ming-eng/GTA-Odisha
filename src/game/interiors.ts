import * as THREE from 'three';
import type { EnterableBuildingDef } from './economyData';
import { createCharacterModel, createVehicleModel, type CharacterRig } from './models';
import { createSignboardTexture, type ProceduralTextureSet } from './textures';

export const INTERIOR_BASE_Y = -60;
export const INTERIOR_HALF_W = 8.8;
export const INTERIOR_HALF_D = 7.4;

export interface ActiveInteriorScene {
  group: THREE.Group;
  staffRig: CharacterRig;
  counterPos: { x: number; z: number };
  exitPos: { x: number; z: number };
  spawnPos: { x: number; z: number };
  dispose: () => void;
}

/**
 * Builds a richly furnished, physically walkable 3D interior room at y = -60
 * tailored to each of the 11 Enterable Building types (Clothing, Bank, Restaurant,
 * Grocery, Market, Hospital, Garage, Barber, Hotel, Electronics, Shopping Mall).
 */
export function buildWalkableInterior(
  def: EnterableBuildingDef,
  textures: ProceduralTextureSet
): ActiveInteriorScene {
  const group = new THREE.Group();
  group.position.set(0, INTERIOR_BASE_Y, 0);

  const w = INTERIOR_HALF_W * 2;
  const d = INTERIOR_HALF_D * 2;
  const h = 5.2;

  const floorMat = new THREE.MeshStandardMaterial({
    color: def.interiorFloorColor,
    map: textures.marbleMap,
    roughness: def.interiorType === 'garage' || def.interiorType === 'market' ? 0.65 : 0.22,
    metalness: 0.12,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: def.interiorWallColor,
    roughness: 0.78,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(def.accentColor),
    roughness: 0.45,
    metalness: 0.25,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.62,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.8,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.08,
    metalness: 0.6,
    transparent: true,
    opacity: 0.45,
  });

  // Floor & Ceiling
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), floorMat);
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
  );
  ceiling.position.y = h;
  group.add(ceiling);

  // 4 Solid Interior Walls (North back wall, South door wall, East & West side walls)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.35), wallMat);
  backWall.position.set(0, h / 2, -INTERIOR_HALF_D);
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.35), wallMat);
  frontWall.position.set(0, h / 2, INTERIOR_HALF_D);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, h, d), wallMat);
  leftWall.position.set(-INTERIOR_HALF_W, h / 2, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, h, d), wallMat);
  rightWall.position.set(INTERIOR_HALF_W, h / 2, 0);
  group.add(backWall, frontWall, leftWall, rightWall);

  // Interior Accent Wall Trim & Signboard behind main counter
  const dado = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.22, 0.42), trimMat);
  dado.position.set(0, 1.3, -INTERIOR_HALF_D + 0.08);
  group.add(dado);

  const signTex = createSignboardTexture(def.signTitle, `${def.staffName} · ${def.staffProfession}`, def.signBg, '#fde047');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.7),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(0, 3.45, -INTERIOR_HALF_D + 0.24);
  group.add(sign);

  // Warm Interior Overhead Lights (2 PointLights + glowing fixtures)
  const light1 = new THREE.PointLight(0xfff4dc, 18, 22, 1.6);
  light1.position.set(-3.5, 4.4, -1.5);
  const light2 = new THREE.PointLight(0xfff4dc, 18, 22, 1.6);
  light2.position.set(3.5, 4.4, 2.2);
  group.add(light1, light2);

  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  [-3.5, 3.5].forEach((lx) => {
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.5), lampMat);
    fixture.position.set(lx, h - 0.12, 0);
    group.add(fixture);
  });

  // Main Service Counter
  const counter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 1.05), woodMat);
  counter.position.set(0, 0.575, -4.2);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.1, 1.2), trimMat);
  counterTop.position.set(0, 1.18, -4.2);
  group.add(counter, counterTop);

  // Type-Specific 3D Furniture, Product Shelves & Props
  if (def.interiorType === 'bank') {
    // Bank teller glass partition + giant steel Vault Door on right wall
    const glass = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.1, 0.08), glassMat);
    glass.position.set(0, 1.75, -4.15);
    const vaultFrame = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.2, 3.2), metalMat);
    vaultFrame.position.set(INTERIOR_HALF_W - 0.35, 1.6, -2.5);
    const vaultWheel = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.1, 8, 16), trimMat);
    vaultWheel.rotation.y = Math.PI / 2;
    vaultWheel.position.set(INTERIOR_HALF_W - 0.62, 1.65, -2.5);
    group.add(glass, vaultFrame, vaultWheel);
  } else if (def.interiorType === 'clothing' || def.interiorType === 'mall') {
    // Colorful Sambalpuri clothing racks + Mall centerpiece fountain
    const clothColors = [0xdc2626, 0xd97706, 0x0d9488, 0x7c3aed, 0xeab308];
    [-5.8, 5.8].forEach((rx) => {
      const rackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.2, 8).rotateX(Math.PI / 2), metalMat);
      rackBar.position.set(rx, 1.85, 0.5);
      group.add(rackBar);
      for (let i = 0; i < 5; i++) {
        const garment = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 1.1, 0.45),
          new THREE.MeshStandardMaterial({ color: clothColors[i % clothColors.length], roughness: 0.8 })
        );
        garment.position.set(rx, 1.22, -1.5 + i * 0.95);
        group.add(garment);
      }
    });
    if (def.interiorType === 'mall') {
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.0, 0.65, 18), metalMat);
      basin.position.set(0, 0.32, 0.8);
      const water = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.1, 16), glassMat);
      water.position.set(0, 0.64, 0.8);
      group.add(basin, water);
    }
  } else if (def.interiorType === 'restaurant' || def.interiorType === 'hotel') {
    // Warm dining tables & chairs (or hotel lobby lounge sofas)
    [
      [-5.2, 0.8],
      [-5.2, 3.8],
      [5.2, 0.8],
      [5.2, 3.8],
    ].forEach(([tx, tz]) => {
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 1.4), woodMat);
      table.position.set(tx, 0.425, tz);
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 1.46), trimMat);
      cloth.position.set(tx, 0.88, tz);
      group.add(table, cloth);
    });
  } else if (def.interiorType === 'grocery' || def.interiorType === 'market') {
    // Stocked grocery aisles or colorful vegetable/fruit produce crates
    const crateColors = [0x16a34a, 0xea580c, 0xeab308, 0xdc2626, 0x84cc16];
    [-5.6, 5.6].forEach((ax) => {
      for (let i = 0; i < 4; i++) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.2), woodMat);
        shelf.position.set(ax, 0.75, -1.6 + i * 1.75);
        const goods = new THREE.Mesh(
          new THREE.BoxGeometry(1.3, 0.42, 1.0),
          new THREE.MeshStandardMaterial({ color: crateColors[i % crateColors.length], roughness: 0.75 })
        );
        goods.position.set(ax, 1.65, -1.6 + i * 1.75);
        group.add(shelf, goods);
      }
    });
  } else if (def.interiorType === 'hospital') {
    // Clinical patient beds & red-cross emblem
    const sheetMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.7 });
    [-5.6, 5.6].forEach((bx) => {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 1.2), metalMat);
      bed.position.set(bx, 0.35, 1.0);
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.25, 1.1), sheetMat);
      mattress.position.set(bx, 0.82, 1.0);
      group.add(bed, mattress);
    });
  } else if (def.interiorType === 'garage') {
    // Showroom Scorpio 4x4 on rotating-style display plinth + tool cabinet
    const demoCar = createVehicleModel('suv', textures, 0xea580c);
    demoCar.group.position.set(4.5, 0.05, 1.4);
    demoCar.group.rotation.y = -Math.PI * 0.35;
    group.add(demoCar.group);

    const toolChest = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.4, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.5 })
    );
    toolChest.position.set(-6.2, 0.7, -1.2);
    group.add(toolChest);
  } else if (def.interiorType === 'barber') {
    // Illuminated barber mirrors & leather styling chairs
    [-5.5, 5.5].forEach((mx) => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 1.6), glassMat);
      mirror.position.set(mx > 0 ? INTERIOR_HALF_W - 0.25 : -INTERIOR_HALF_W + 0.25, 2.0, 0.6);
      const chair = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.45, 0.9, 10),
        new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45 })
      );
      chair.position.set(mx, 0.45, 0.6);
      group.add(mirror, chair);
    });
  } else if (def.interiorType === 'electronics') {
    // Sleek glowing gadget display tables
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    [-4.8, 4.8].forEach((gx) => {
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.95, 3.6), metalMat);
      table.position.set(gx, 0.475, 1.0);
      const disp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 2.8), screenMat);
      disp.position.set(gx, 0.98, 1.0);
      group.add(table, disp);
    });
  } else if (def.interiorType === 'b18xsu_home') {
    // Luxury Home of B18XSU Suite: King Bed, Home Cinema Lounge, Persian Rug & Illuminated Gun Armory Wall
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.45 });
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 });
    const linenMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.82 });

    // Central woven luxury carpet
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 5.2).rotateX(-Math.PI / 2), velvetMat);
    rug.position.set(0, 0.025, 1.2);
    group.add(rug);

    // Master King Bed on Left Wing
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 2.6), woodMat);
    bedFrame.position.set(-5.8, 0.275, -0.5);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.35, 2.4), linenMat);
    mattress.position.set(-5.8, 0.72, -0.5);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.38, 2.44), trimMat);
    blanket.position.set(-5.3, 0.73, -0.5);
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.65, 2.7), darkMat);
    headboard.position.set(-7.35, 0.95, -0.5);
    group.add(bedFrame, mattress, blanket, headboard);

    // Home Cinema Wall & Lounge Sofa on South-Left
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 1.2), darkMat);
    sofaBase.position.set(-5.2, 0.325, 3.6);
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 0.28), darkMat);
    sofaBack.position.set(-5.2, 0.85, 4.1);
    const tvScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.75, 3.2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    tvScreen.position.set(-INTERIOR_HALF_W + 0.26, 2.35, 2.8);
    group.add(sofaBase, sofaBack, tvScreen);

    // Illuminated Private Gun Armory Display Rack on Right Wall
    const rackPanel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.9, 5.6), darkMat);
    rackPanel.position.set(INTERIOR_HALF_W - 0.32, 2.0, 0.4);
    const rackBorder = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 5.7), goldMat);
    rackBorder.position.set(INTERIOR_HALF_W - 0.34, 3.45, 0.4);
    group.add(rackPanel, rackBorder);

    const gunRackMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.9 });
    [-1.4, -0.4, 0.6, 1.7].forEach((gz, idx) => {
      const gunBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.16, idx === 0 ? 0.42 : idx === 1 ? 0.65 : 0.95),
        gunRackMat
      );
      gunBar.position.set(INTERIOR_HALF_W - 0.52, 2.2 - (idx % 2) * 0.55, gz + 0.3);
      group.add(gunBar);
    });

    const ammoCrate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 2.6), woodMat);
    ammoCrate.position.set(INTERIOR_HALF_W - 1.15, 0.36, 0.4);
    const crateTop = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.08, 2.66), goldMat);
    crateTop.position.set(INTERIOR_HALF_W - 1.15, 0.74, 0.4);
    group.add(ammoCrate, crateTop);

    // Front-facing Illuminated Armory Showcase on Back-Right Wall (visible immediately upon entering)
    const backRack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 0.26), darkMat);
    backRack.position.set(5.4, 1.95, -INTERIOR_HALF_D + 0.3);
    const backRackTrim = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.14, 0.3), goldMat);
    backRackTrim.position.set(5.4, 3.28, -INTERIOR_HALF_D + 0.3);
    group.add(backRack, backRackTrim);
    [2.65, 2.05, 1.45].forEach((gy, i) => {
      const displayWeapon = new THREE.Mesh(
        new THREE.BoxGeometry(i === 0 ? 0.95 : i === 1 ? 1.55 : 1.9, 0.16, 0.14),
        gunRackMat
      );
      displayWeapon.position.set(5.4, gy, -INTERIOR_HALF_D + 0.52);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.12), goldMat);
      grip.position.set(5.0, gy - 0.16, -INTERIOR_HALF_D + 0.52);
      group.add(displayWeapon, grip);
    });
  }

  // Exit Door Frame & Glowing Emerald Exit Pad (South wall)
  const exitDoor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 0.25), woodMat);
  exitDoor.position.set(0, 1.6, INTERIOR_HALF_D - 0.22);
  group.add(exitDoor);

  const exitRing = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.35, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
  );
  exitRing.position.set(0, 0.04, INTERIOR_HALF_D - 1.5);
  group.add(exitRing);

  // Glowing Gold Service Counter Pad
  const counterRing = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.35, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  counterRing.position.set(0, 0.04, -2.2);
  group.add(counterRing);

  // Live Animated Employee Staff NPC standing behind the counter
  const staffRig = createCharacterModel('street', textures, true);
  staffRig.shirtMat.color.set(def.accentColor);
  staffRig.pantsMat.color.setHex(0x1e293b);
  staffRig.group.position.set(0, 0, -5.2);
  staffRig.group.rotation.y = 0; // Facing player
  group.add(staffRig.group);

  return {
    group,
    staffRig,
    counterPos: { x: 0, z: -2.2 },
    exitPos: { x: 0, z: INTERIOR_HALF_D - 1.2 },
    spawnPos: { x: 0, z: 1.6 },
    dispose: () => {
      signTex.dispose();
    },
  };
}
