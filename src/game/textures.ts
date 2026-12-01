import * as THREE from 'three';
import arjunFaceUrl from '../assets/images/arjun_face_albedo_1796013132394.jpg';
import aaaAsphaltUrl from '../assets/images/aaa_asphalt_tile_1796013134845.jpg';

export interface ProceduralTextureSet {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  sandstoneMap: THREE.CanvasTexture;
  sandstoneBump: THREE.CanvasTexture;
  stuccoMap: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  marbleMap: THREE.CanvasTexture;
  terrainMap: THREE.CanvasTexture;
  terrainBump: THREE.CanvasTexture;
  waterRippleBump: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  skinFaceMap: THREE.CanvasTexture;
  heroSkinMap: THREE.CanvasTexture;
  skinBump: THREE.CanvasTexture;
  skinRoughnessMap: THREE.CanvasTexture;
  irisMap: THREE.CanvasTexture;
  sunGlowMap: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  foliageMap: THREE.CanvasTexture;
  foliageBump: THREE.CanvasTexture;
  cloudMap: THREE.CanvasTexture;
  jacketMap: THREE.CanvasTexture;
  denimMap: THREE.CanvasTexture;
  hairBump: THREE.CanvasTexture;
  cliffRockMap: THREE.CanvasTexture;
  cliffRockBump: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

// Deterministic fast PRNG for crisp repeatable textures
function makeSeeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(16, Math.max(1, maxAnisotropy));
  const rnd = makeSeeded(9021077);

  // 1. Photorealistic 512x512 Weathered Indian Highway Asphalt (backed by generated tarmac albedo + weathered markings)
  const [roadCanvas, rCtx] = makeCanvas(512, 512);
  const paintRoadOverlay = () => {
    // Weathered concrete road shoulders
    rCtx.fillStyle = 'rgba(108, 106, 102, 0.78)';
    rCtx.fillRect(0, 0, 14, 512);
    rCtx.fillRect(498, 0, 14, 512);

    // Subtle weathered roadside dust along curb gutters
    const dustL = rCtx.createLinearGradient(14, 0, 52, 0);
    dustL.addColorStop(0, 'rgba(138, 114, 88, 0.36)');
    dustL.addColorStop(1, 'rgba(138, 114, 88, 0)');
    rCtx.fillStyle = dustL;
    rCtx.fillRect(14, 0, 38, 512);

    const dustR = rCtx.createLinearGradient(498, 0, 460, 0);
    dustR.addColorStop(0, 'rgba(138, 114, 88, 0.36)');
    dustR.addColorStop(1, 'rgba(138, 114, 88, 0)');
    rCtx.fillStyle = dustR;
    rCtx.fillRect(460, 0, 38, 512);

    // Muted weathered Indian highway edge stripes & curb marks (realistic desaturated pigment)
    rCtx.fillStyle = 'rgba(196, 178, 128, 0.52)';
    rCtx.fillRect(16, 0, 7, 512);
    rCtx.fillRect(489, 0, 7, 512);
    rCtx.fillStyle = 'rgba(26, 28, 32, 0.56)';
    for (let sy = 0; sy < 512; sy += 64) {
      rCtx.fillRect(16, sy, 7, 30);
      rCtx.fillRect(489, sy, 7, 30);
    }

    // Weathered thermoplastic white center lane dashes
    rCtx.fillStyle = 'rgba(218, 220, 222, 0.76)';
    rCtx.fillRect(252, 22, 8, 176);
    rCtx.fillRect(252, 278, 8, 176);
    for (let i = 0; i < 160; i++) {
      rCtx.fillStyle = 'rgba(32, 34, 38, 0.45)';
      rCtx.fillRect(251 + rnd() * 10, rnd() * 512, 2, 3);
    }
  };

  rCtx.fillStyle = '#27292d';
  rCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const v = 32 + Math.floor(rnd() * 20);
    rCtx.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
    rCtx.fillRect(x, y, 2, 2);
  }
  paintRoadOverlay();

  const asphaltMap = new THREE.CanvasTexture(roadCanvas);
  asphaltMap.colorSpace = THREE.SRGBColorSpace;
  asphaltMap.wrapS = THREE.RepeatWrapping;
  asphaltMap.wrapT = THREE.RepeatWrapping;
  asphaltMap.anisotropy = aniso;

  // Asphalt micro-relief bump + realistic longitudinal tire-track roughness (no circular polka-dots)
  const [roadBumpC, rbCtx] = makeCanvas(256, 256);
  const [roadRoughC, rrCtx] = makeCanvas(256, 256);
  rbCtx.fillStyle = '#808080';
  rbCtx.fillRect(0, 0, 256, 256);
  rrCtx.fillStyle = '#dcdcdc';
  rrCtx.fillRect(0, 0, 256, 256);
  // Slightly smoother polished bitumen along the 4 wheel tracks
  const rTrackL = rrCtx.createLinearGradient(36, 0, 114, 0);
  rTrackL.addColorStop(0, 'rgba(165, 165, 165, 0)');
  rTrackL.addColorStop(0.28, 'rgba(165, 165, 165, 0.55)');
  rTrackL.addColorStop(0.5, 'rgba(165, 165, 165, 0.12)');
  rTrackL.addColorStop(0.75, 'rgba(165, 165, 165, 0.55)');
  rTrackL.addColorStop(1, 'rgba(165, 165, 165, 0)');
  rrCtx.fillStyle = rTrackL;
  rrCtx.fillRect(36, 0, 78, 256);
  const rTrackR = rrCtx.createLinearGradient(142, 0, 220, 0);
  rTrackR.addColorStop(0, 'rgba(165, 165, 165, 0)');
  rTrackR.addColorStop(0.25, 'rgba(165, 165, 165, 0.55)');
  rTrackR.addColorStop(0.5, 'rgba(165, 165, 165, 0.12)');
  rTrackR.addColorStop(0.72, 'rgba(165, 165, 165, 0.55)');
  rTrackR.addColorStop(1, 'rgba(165, 165, 165, 0)');
  rrCtx.fillStyle = rTrackR;
  rrCtx.fillRect(142, 0, 78, 256);

  for (let i = 0; i < 4200; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const v = 112 + Math.floor(rnd() * 34);
    rbCtx.fillStyle = `rgb(${v},${v},${v})`;
    rbCtx.fillRect(x, y, 2, 2);
    const rv = 196 + Math.floor(rnd() * 34);
    rrCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rrCtx.fillRect(x, y, 2, 2);
  }
  const asphaltBump = new THREE.CanvasTexture(roadBumpC);
  asphaltBump.wrapS = THREE.RepeatWrapping;
  asphaltBump.wrapT = THREE.RepeatWrapping;
  const asphaltRoughness = new THREE.CanvasTexture(roadRoughC);
  asphaltRoughness.wrapS = THREE.RepeatWrapping;
  asphaltRoughness.wrapT = THREE.RepeatWrapping;

  // Hydrate asphalt albedo + micro-bump asynchronously from the generated photorealistic tarmac photo
  const asphaltImg = new Image();
  asphaltImg.onload = () => {
    rCtx.drawImage(asphaltImg, 0, 0, 512, 512);
    paintRoadOverlay();
    asphaltMap.needsUpdate = true;

    rbCtx.drawImage(asphaltImg, 0, 0, 256, 256);
    const imgData = rbCtx.getImageData(0, 0, 256, 256);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = Math.min(255, Math.max(0, (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 2.1));
      d[i] = lum;
      d[i + 1] = lum;
      d[i + 2] = lum;
    }
    rbCtx.putImageData(imgData, 0, 0);
    asphaltBump.needsUpdate = true;
  };
  asphaltImg.src = aaaAsphaltUrl;

  // 2. 512x512 Kalinga Carved Temple Sandstone (warm laterite ochre, intricate horizontal courses & rekha niches)
  const [stoneCanvas, sCtx] = makeCanvas(512, 512);
  sCtx.fillStyle = '#b97b4b';
  sCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    const tone = row % 2 === 0 ? '#a96a3c' : '#c78c5a';
    sCtx.fillStyle = tone;
    sCtx.fillRect(0, y, 512, 30);
    sCtx.fillStyle = '#4e2912';
    sCtx.fillRect(0, y + 29, 512, 3);
    for (let col = 0; col < 8; col++) {
      const x = col * 64 + (row % 2) * 32;
      sCtx.fillStyle = 'rgba(52, 24, 10, 0.45)';
      sCtx.fillRect(x, y + 3, 5, 25);
      sCtx.fillStyle = 'rgba(255, 228, 190, 0.28)';
      sCtx.fillRect(x + 8, y + 5, 22, 9);
      sCtx.fillStyle = 'rgba(84, 42, 16, 0.34)';
      sCtx.fillRect(x + 12, y + 16, 16, 10);
    }
  }
  for (let i = 0; i < 4200; i++) {
    sCtx.fillStyle = rnd() > 0.5 ? 'rgba(255,240,210,0.09)' : 'rgba(42,20,8,0.12)';
    sCtx.fillRect(rnd() * 512, rnd() * 512, 3, 3);
  }
  const sandstoneMap = new THREE.CanvasTexture(stoneCanvas);
  sandstoneMap.colorSpace = THREE.SRGBColorSpace;
  sandstoneMap.wrapS = THREE.RepeatWrapping;
  sandstoneMap.wrapT = THREE.RepeatWrapping;
  sandstoneMap.anisotropy = aniso;

  const [stoneBumpC, sbCtx] = makeCanvas(256, 256);
  sbCtx.fillStyle = '#888888';
  sbCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) {
    sbCtx.fillStyle = '#242424';
    sbCtx.fillRect(0, row * 16 + 14, 256, 2);
    for (let col = 0; col < 8; col++) {
      sbCtx.fillStyle = '#e0e0e0';
      sbCtx.fillRect(col * 32 + 4, row * 16 + 3, 20, 9);
    }
  }
  const sandstoneBump = new THREE.CanvasTexture(stoneBumpC);
  sandstoneBump.wrapS = THREE.RepeatWrapping;
  sandstoneBump.wrapT = THREE.RepeatWrapping;

  // 3. 512x512 Photorealistic Indian Urban Building Facade (plaster weathering, balconies, reflections, AC grilles)
  const [stuccoC, stCtx] = makeCanvas(512, 512);
  const [stuccoBumpC, stbCtx] = makeCanvas(256, 256);
  stCtx.fillStyle = '#eadcc8';
  stCtx.fillRect(0, 0, 512, 512);
  stbCtx.fillStyle = '#929292';
  stbCtx.fillRect(0, 0, 256, 256);

  // Fine plaster grain & monsoon rain weathering streaks
  for (let i = 0; i < 3600; i++) {
    stCtx.fillStyle = rnd() > 0.5 ? 'rgba(110,82,54,0.065)' : 'rgba(255,250,242,0.08)';
    stCtx.fillRect(rnd() * 512, rnd() * 512, 4, 4);
  }
  for (let s = 0; s < 24; s++) {
    const sx = rnd() * 512;
    const g = stCtx.createLinearGradient(0, 0, 0, 120);
    g.addColorStop(0, 'rgba(68, 52, 38, 0.16)');
    g.addColorStop(1, 'rgba(68, 52, 38, 0)');
    stCtx.fillStyle = g;
    stCtx.fillRect(sx, 0, 8 + rnd() * 14, 120);
  }

  for (let f = 0; f < 4; f++) {
    const y = f * 128;
    // Molded floor slab cornice + drop shadow
    stCtx.fillStyle = '#c5ae90';
    stCtx.fillRect(0, y + 112, 512, 16);
    stCtx.fillStyle = 'rgba(42, 30, 20, 0.34)';
    stCtx.fillRect(0, y + 124, 512, 5);
    stbCtx.fillStyle = '#e8e8e8';
    stbCtx.fillRect(0, f * 64 + 56, 256, 8);

    for (let w = 0; w < 4; w++) {
      const wx = 26 + w * 124;
      // Concrete chajja overhang + cast shadow below
      stCtx.fillStyle = '#b49876';
      stCtx.fillRect(wx - 10, y + 16, 84, 9);
      stCtx.fillStyle = 'rgba(24, 18, 12, 0.36)';
      stCtx.fillRect(wx - 6, y + 25, 76, 7);

      // Deep realistic tinted window glass with subtle interior warmth & sky sheen
      const winGrad = stCtx.createLinearGradient(wx, y + 28, wx, y + 96);
      winGrad.addColorStop(0, '#1e2f42');
      winGrad.addColorStop(0.55, '#2b445e');
      winGrad.addColorStop(1, '#1a2533');
      stCtx.fillStyle = winGrad;
      stCtx.fillRect(wx, y + 28, 64, 68);

      // Subtle warm apartment room tint on alternating windows
      if ((f + w) % 3 === 0) {
        stCtx.fillStyle = 'rgba(253, 224, 147, 0.16)';
        stCtx.fillRect(wx + 6, y + 40, 52, 48);
      }

      // Sky reflection diagonal
      stCtx.fillStyle = 'rgba(196, 232, 255, 0.25)';
      stCtx.beginPath();
      stCtx.moveTo(wx + 4, y + 32);
      stCtx.lineTo(wx + 40, y + 32);
      stCtx.lineTo(wx + 4, y + 76);
      stCtx.closePath();
      stCtx.fill();

      // Teak/bronze window frame & iron security grille bars (classic Indian architecture!)
      stCtx.strokeStyle = '#5c2610';
      stCtx.lineWidth = 5;
      stCtx.strokeRect(wx, y + 28, 64, 68);
      stCtx.strokeStyle = 'rgba(30, 30, 35, 0.55)';
      stCtx.lineWidth = 2;
      for (let gx = wx + 16; gx < wx + 64; gx += 16) {
        stCtx.beginPath();
        stCtx.moveTo(gx, y + 28);
        stCtx.lineTo(gx, y + 96);
        stCtx.stroke();
      }
      stCtx.beginPath();
      stCtx.moveTo(wx, y + 62);
      stCtx.lineTo(wx + 64, y + 62);
      stCtx.stroke();

      // Window sill ledge
      stCtx.fillStyle = '#c5ae90';
      stCtx.fillRect(wx - 4, y + 96, 72, 6);

      stbCtx.fillStyle = '#2d2d2d';
      stbCtx.fillRect(wx / 2, (y + 28) / 2, 32, 34);
    }
  }
  const stuccoMap = new THREE.CanvasTexture(stuccoC);
  stuccoMap.colorSpace = THREE.SRGBColorSpace;
  stuccoMap.wrapS = THREE.RepeatWrapping;
  stuccoMap.wrapT = THREE.RepeatWrapping;
  stuccoMap.anisotropy = aniso;

  const stuccoBump = new THREE.CanvasTexture(stuccoBumpC);
  stuccoBump.wrapS = THREE.RepeatWrapping;
  stuccoBump.wrapT = THREE.RepeatWrapping;

  // 4. Polished Marble / Granite Interior Floor Tiles
  const [marbleC, mCtx] = makeCanvas(256, 256);
  mCtx.fillStyle = '#e7e5e4';
  mCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      mCtx.fillStyle = (r + c) % 2 === 0 ? '#f5f5f4' : '#e2ded9';
      mCtx.fillRect(c * 64 + 1, r * 64 + 1, 62, 62);
    }
  }
  mCtx.strokeStyle = '#a8a29e';
  mCtx.lineWidth = 2;
  for (let k = 0; k <= 256; k += 64) {
    mCtx.beginPath();
    mCtx.moveTo(k, 0);
    mCtx.lineTo(k, 256);
    mCtx.moveTo(0, k);
    mCtx.lineTo(256, k);
    mCtx.stroke();
  }
  const marbleMap = new THREE.CanvasTexture(marbleC);
  marbleMap.colorSpace = THREE.SRGBColorSpace;
  marbleMap.wrapS = THREE.RepeatWrapping;
  marbleMap.wrapT = THREE.RepeatWrapping;
  marbleMap.repeat.set(6, 6);
  marbleMap.anisotropy = aniso;

  // 5. Lush Organic Odisha Terrain Micro-Detail Texture & Bump Map (grass blades, laterite earth, dappled moss & pebbles)
  const [terrC, tCtx] = makeCanvas(512, 512);
  const [terrBC, tbCtx] = makeCanvas(256, 256);
  tCtx.fillStyle = '#c8d2bc';
  tCtx.fillRect(0, 0, 512, 512);
  tbCtx.fillStyle = '#7e7e7e';
  tbCtx.fillRect(0, 0, 256, 256);
  // Broad soft organic soil & lush grass patches (breaks up uniform vertex color!)
  for (let p = 0; p < 46; p++) {
    const px = rnd() * 512;
    const py = rnd() * 512;
    const pr = 22 + rnd() * 52;
    const pg = tCtx.createRadialGradient(px, py, 3, px, py, pr);
    const kind = rnd();
    if (kind < 0.45) {
      pg.addColorStop(0, 'rgba(92, 128, 70, 0.24)');
      pg.addColorStop(1, 'rgba(92, 128, 70, 0)');
    } else if (kind < 0.78) {
      pg.addColorStop(0, 'rgba(154, 122, 86, 0.22)');
      pg.addColorStop(1, 'rgba(154, 122, 86, 0)');
    } else {
      pg.addColorStop(0, 'rgba(218, 226, 184, 0.2)');
      pg.addColorStop(1, 'rgba(218, 226, 184, 0)');
    }
    tCtx.fillStyle = pg;
    tCtx.beginPath();
    tCtx.arc(px, py, pr, 0, Math.PI * 2);
    tCtx.fill();
  }
  for (let i = 0; i < 11000; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const v = 166 + Math.floor(rnd() * 72);
    tCtx.fillStyle = `rgb(${v},${v + 5},${v - 7})`;
    tCtx.fillRect(x, y, 2.5, 2.5);
  }
  for (let i = 0; i < 6200; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const bv = 64 + Math.floor(rnd() * 124);
    tbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    tbCtx.fillRect(x, y, 2, 2);
  }
  // Fine clustered grass blades & fallen leaf litter
  for (let i = 0; i < 2200; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    tCtx.strokeStyle =
      rnd() > 0.45
        ? 'rgba(72, 108, 56, 0.48)'
        : rnd() > 0.25
          ? 'rgba(194, 214, 148, 0.36)'
          : 'rgba(138, 98, 62, 0.34)';
    tCtx.lineWidth = 1.2 + rnd() * 0.9;
    tCtx.beginPath();
    tCtx.moveTo(x, y);
    tCtx.lineTo(x + (rnd() - 0.5) * 6, y - 5 - rnd() * 7);
    tCtx.stroke();
  }
  const terrainMap = new THREE.CanvasTexture(terrC);
  terrainMap.colorSpace = THREE.SRGBColorSpace;
  terrainMap.wrapS = THREE.RepeatWrapping;
  terrainMap.wrapT = THREE.RepeatWrapping;
  terrainMap.repeat.set(48, 48);
  terrainMap.anisotropy = aniso;

  const terrainBump = new THREE.CanvasTexture(terrBC);
  terrainBump.wrapS = THREE.RepeatWrapping;
  terrainBump.wrapT = THREE.RepeatWrapping;
  terrainBump.repeat.set(48, 48);

  // 6. Bay of Bengal & Chilika Shimmering Water Ripple Bump Map
  const [watC, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#808080';
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    for (let x = 0; x < 256; x += 14) {
      const wave = Math.sin(x * 0.09 + y * 0.15) * 44 + 128;
      const g = wCtx.createRadialGradient(x + 7, y + 3, 1, x + 7, y + 3, 11);
      g.addColorStop(0, `rgb(${Math.round(wave + 38)},${Math.round(wave + 38)},${Math.round(wave + 38)})`);
      g.addColorStop(1, 'rgba(128,128,128,0)');
      wCtx.fillStyle = g;
      wCtx.fillRect(x - 4, y - 4, 22, 14);
    }
  }
  const waterRippleBump = new THREE.CanvasTexture(watC);
  waterRippleBump.wrapS = THREE.RepeatWrapping;
  waterRippleBump.wrapT = THREE.RepeatWrapping;
  waterRippleBump.repeat.set(36, 36);

  // 7. Soft Radial Contact Shadow Disc
  const [shC, shCtx] = makeCanvas(128, 128);
  const grad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.58, 'rgba(0, 0, 0, 0.3)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shC);

  // 8. Realistic Human Head & Face UV Texture (mapped to SphereGeometry rotated so u=0.5 faces +Z!)
  const [faceC, fCtx] = makeCanvas(512, 512);
  // Warm realistic Indian skin base with natural top-to-bottom illumination
  const skinBase = fCtx.createLinearGradient(0, 0, 0, 512);
  skinBase.addColorStop(0, '#c68a5c');
  skinBase.addColorStop(0.35, '#d69b6c');
  skinBase.addColorStop(0.75, '#c88859');
  skinBase.addColorStop(1, '#9d623b');
  fCtx.fillStyle = skinBase;
  fCtx.fillRect(0, 0, 512, 512);

  // Subtle organic skin pores & warm tone micro-variation
  for (let i = 0; i < 2400; i++) {
    fCtx.fillStyle = rnd() > 0.5 ? 'rgba(255, 222, 194, 0.055)' : 'rgba(110, 58, 28, 0.055)';
    fCtx.fillRect(rnd() * 512, rnd() * 512, 3, 3);
  }

  // Face center lies around u = 0.5 (x = 256), v = 0.5 (y = 256)
  // Soft cheek warmth & brow ridge shadow
  const cheekL = fCtx.createRadialGradient(210, 282, 4, 210, 282, 34);
  cheekL.addColorStop(0, 'rgba(182, 96, 68, 0.22)');
  cheekL.addColorStop(1, 'rgba(182, 96, 68, 0)');
  fCtx.fillStyle = cheekL;
  fCtx.fillRect(170, 245, 80, 74);

  const cheekR = fCtx.createRadialGradient(302, 282, 4, 302, 282, 34);
  cheekR.addColorStop(0, 'rgba(182, 96, 68, 0.22)');
  cheekR.addColorStop(1, 'rgba(182, 96, 68, 0)');
  fCtx.fillStyle = cheekR;
  fCtx.fillRect(262, 245, 80, 74);

  // Subtle eye socket shadows
  [222, 290].forEach((ex) => {
    const sock = fCtx.createRadialGradient(ex, 248, 3, ex, 248, 26);
    sock.addColorStop(0, 'rgba(84, 46, 26, 0.34)');
    sock.addColorStop(1, 'rgba(84, 46, 26, 0)');
    fCtx.fillStyle = sock;
    fCtx.fillRect(ex - 28, 222, 56, 52);
  });

  // Sculpted dark eyebrows
  fCtx.strokeStyle = '#1c1512';
  fCtx.lineWidth = 6.5;
  fCtx.lineCap = 'round';
  fCtx.beginPath();
  fCtx.moveTo(202, 229);
  fCtx.quadraticCurveTo(224, 221, 243, 229);
  fCtx.moveTo(269, 229);
  fCtx.quadraticCurveTo(288, 221, 310, 229);
  fCtx.stroke();

  // Detailed Realistic Eyes (almond sclera + dark brown iris + pupil + crisp white catchlight + upper lashline)
  [223, 289].forEach((ex) => {
    // Sclera
    fCtx.fillStyle = '#f8f5f0';
    fCtx.beginPath();
    fCtx.ellipse(ex, 248, 15, 7.5, 0, 0, Math.PI * 2);
    fCtx.fill();

    // Rich dark brown iris
    fCtx.fillStyle = '#2d1a0f';
    fCtx.beginPath();
    fCtx.arc(ex, 248, 6.8, 0, Math.PI * 2);
    fCtx.fill();

    // Pupil
    fCtx.fillStyle = '#090707';
    fCtx.beginPath();
    fCtx.arc(ex, 248, 3.6, 0, Math.PI * 2);
    fCtx.fill();

    // Specular eye catchlight (gives life to character!)
    fCtx.fillStyle = '#ffffff';
    fCtx.beginPath();
    fCtx.arc(ex - 2.2, 245.8, 1.8, 0, Math.PI * 2);
    fCtx.fill();

    // Upper eyelid crease & lashline
    fCtx.strokeStyle = '#18100d';
    fCtx.lineWidth = 3.2;
    fCtx.beginPath();
    fCtx.ellipse(ex, 247, 15.5, 7.8, 0, Math.PI * 1.05, Math.PI * 1.95);
    fCtx.stroke();
  });

  // Nose bridge highlight & subtle nostril shadows
  const noseHighlight = fCtx.createLinearGradient(256, 242, 256, 294);
  noseHighlight.addColorStop(0, 'rgba(255, 228, 198, 0.25)');
  noseHighlight.addColorStop(1, 'rgba(255, 228, 198, 0.08)');
  fCtx.fillStyle = noseHighlight;
  fCtx.fillRect(251, 244, 10, 44);

  fCtx.fillStyle = 'rgba(72, 38, 22, 0.45)';
  fCtx.beginPath();
  fCtx.ellipse(247, 291, 4.5, 2.6, 0.2, 0, Math.PI * 2);
  fCtx.ellipse(265, 291, 4.5, 2.6, -0.2, 0, Math.PI * 2);
  fCtx.fill();

  // Subtle realistic lips (natural warm terracotta-brown upper & fuller lower lip)
  fCtx.fillStyle = '#8b4a3a';
  fCtx.beginPath();
  fCtx.moveTo(234, 320);
  fCtx.quadraticCurveTo(256, 312, 278, 320);
  fCtx.quadraticCurveTo(256, 324, 234, 320);
  fCtx.fill();

  fCtx.fillStyle = '#a8604d';
  fCtx.beginPath();
  fCtx.moveTo(236, 321);
  fCtx.quadraticCurveTo(256, 334, 276, 321);
  fCtx.quadraticCurveTo(256, 323, 236, 321);
  fCtx.fill();

  // Subtle jaw/chin stubble shadow
  const stubble = fCtx.createRadialGradient(256, 340, 12, 256, 336, 62);
  stubble.addColorStop(0, 'rgba(32, 22, 18, 0.2)');
  stubble.addColorStop(1, 'rgba(32, 22, 18, 0)');
  fCtx.fillStyle = stubble;
  fCtx.fillRect(190, 296, 132, 92);

  // Subtle dark hairline along upper forehead & nape of neck
  const hairTopGrad = fCtx.createLinearGradient(0, 0, 0, 175);
  hairTopGrad.addColorStop(0, '#141110');
  hairTopGrad.addColorStop(0.78, '#1b1614');
  hairTopGrad.addColorStop(1, 'rgba(27, 22, 20, 0)');
  fCtx.fillStyle = hairTopGrad;
  fCtx.fillRect(0, 0, 512, 175);

  const skinFaceMap = new THREE.CanvasTexture(faceC);
  skinFaceMap.colorSpace = THREE.SRGBColorSpace;
  skinFaceMap.anisotropy = aniso;

  // 8b. Photorealistic 1024x1024 MetaHuman-Grade Protagonist Face Albedo (hydrated from generated studio face scan)
  const [heroSkinC, hsCtx] = makeCanvas(1024, 1024);
  hsCtx.fillStyle = '#a27050';
  hsCtx.fillRect(0, 0, 1024, 1024);

  const heroSkinMap = new THREE.CanvasTexture(heroSkinC);
  heroSkinMap.colorSpace = THREE.SRGBColorSpace;
  heroSkinMap.anisotropy = aniso;

  // 8c. Fine Organic Human Skin Pore Bump Map + Calibrated Facial Roughness Map
  const [skinBC, skBumpCtx] = makeCanvas(512, 512);
  skBumpCtx.fillStyle = '#808080';
  skBumpCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8500; i++) {
    const px = rnd() * 512;
    const py = rnd() * 512;
    const v = 104 + Math.floor(rnd() * 48);
    skBumpCtx.fillStyle = `rgb(${v},${v},${v})`;
    skBumpCtx.fillRect(px, py, 1.5, 1.5);
  }
  const skinBump = new THREE.CanvasTexture(skinBC);
  skinBump.wrapS = THREE.ClampToEdgeWrapping;
  skinBump.wrapT = THREE.ClampToEdgeWrapping;

  // Realistic facial roughness map: glossy wet eyes/lips, satin nose/forehead/cheekbones, matte stubble jaw
  const [skinRC, skRCtx] = makeCanvas(512, 512);
  skRCtx.fillStyle = '#b0b0b0';
  skRCtx.fillRect(0, 0, 512, 512);
  const tZoneSpots = [
    [256, 118, 96, 'rgba(130, 130, 130, 0.55)'], // forehead satin
    [166, 190, 32, 'rgba(42, 42, 42, 0.85)'],    // left wet eye
    [346, 190, 32, 'rgba(42, 42, 42, 0.85)'],    // right wet eye
    [256, 278, 42, 'rgba(104, 104, 104, 0.65)'], // nose bridge & tip specular
    [192, 286, 56, 'rgba(132, 132, 132, 0.45)'], // left cheekbone
    [320, 286, 56, 'rgba(132, 132, 132, 0.45)'], // right cheekbone
    [256, 368, 48, 'rgba(86, 86, 86, 0.6)'],     // hydrated natural lips
    [256, 446, 132, 'rgba(226, 226, 226, 0.62)'], // matte beard stubble jaw
  ] as const;
  tZoneSpots.forEach(([x, y, r, col]) => {
    const g = skRCtx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(176,176,176,0)');
    skRCtx.fillStyle = g;
    skRCtx.beginPath();
    skRCtx.arc(x, y, r, 0, Math.PI * 2);
    skRCtx.fill();
  });
  const skinRoughnessMap = new THREE.CanvasTexture(skinRC);

  // Hydrate heroSkinMap + derive true high-frequency pore/stubble/brow micro-relief bump from photorealistic scan
  const heroFaceImg = new Image();
  heroFaceImg.onload = () => {
    hsCtx.drawImage(heroFaceImg, 0, 0, 1024, 1024);
    heroSkinMap.needsUpdate = true;

    skBumpCtx.drawImage(heroFaceImg, 0, 0, 512, 512);
    const fd = skBumpCtx.getImageData(0, 0, 512, 512);
    const data = fd.data;
    const gray = new Float32Array(512 * 512);
    for (let i = 0; i < 512 * 512; i++) {
      gray[i] = data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114;
    }
    // Extract crisp high-pass micro-relief (skin pores, stubble follicles, brow hairs, lip creases)
    for (let y = 1; y < 511; y++) {
      for (let x = 1; x < 511; x++) {
        const idx = y * 512 + x;
        const avg = (gray[idx - 1] + gray[idx + 1] + gray[idx - 512] + gray[idx + 512]) * 0.25;
        const hp = 128 + (gray[idx] - avg) * 4.2;
        const v = Math.max(0, Math.min(255, Math.round(hp)));
        const p = idx * 4;
        data[p] = v;
        data[p + 1] = v;
        data[p + 2] = v;
        data[p + 3] = 255;
      }
    }
    skBumpCtx.putImageData(fd, 0, 0);
    skinBump.needsUpdate = true;
  };
  heroFaceImg.src = arjunFaceUrl;

  // 8d. Photorealistic Multi-Ring Human Iris Texture (Limbal Ring + Radial Hazel-Brown Stroma Fibers + Deep Pupil)
  const [irisC, irCtx] = makeCanvas(128, 128);
  irCtx.fillStyle = '#140b06';
  irCtx.fillRect(0, 0, 128, 128);
  const irGrad = irCtx.createRadialGradient(64, 64, 14, 64, 64, 60);
  irGrad.addColorStop(0, '#070505');
  irGrad.addColorStop(0.32, '#090606');
  irGrad.addColorStop(0.42, '#5c3419');
  irGrad.addColorStop(0.68, '#3f2210');
  irGrad.addColorStop(0.88, '#211108');
  irGrad.addColorStop(1, '#120a06');
  irCtx.fillStyle = irGrad;
  irCtx.beginPath();
  irCtx.arc(64, 64, 62, 0, Math.PI * 2);
  irCtx.fill();
  // Radial iris stroma fibers
  for (let i = 0; i < 84; i++) {
    const a = (i / 84) * Math.PI * 2 + (rnd() - 0.5) * 0.04;
    const inner = 22 + rnd() * 6;
    const outer = 48 + rnd() * 10;
    irCtx.strokeStyle = rnd() > 0.45 ? 'rgba(138, 86, 44, 0.38)' : 'rgba(34, 16, 8, 0.45)';
    irCtx.lineWidth = 1.2 + rnd() * 1.1;
    irCtx.beginPath();
    irCtx.moveTo(64 + Math.cos(a) * inner, 64 + Math.sin(a) * inner);
    irCtx.lineTo(64 + Math.cos(a) * outer, 64 + Math.sin(a) * outer);
    irCtx.stroke();
  }
  // Crisp deep pupil core
  irCtx.fillStyle = '#050404';
  irCtx.beginPath();
  irCtx.arc(64, 64, 21, 0, Math.PI * 2);
  irCtx.fill();
  const irisMap = new THREE.CanvasTexture(irisC);
  irisMap.colorSpace = THREE.SRGBColorSpace;

  // 8e. Soft Atmospheric Golden Sun Corona Glow Texture
  const [sunGC, sgCtx] = makeCanvas(256, 256);
  const sg = sgCtx.createRadialGradient(128, 128, 4, 128, 128, 126);
  sg.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
  sg.addColorStop(0.18, 'rgba(255, 232, 178, 0.58)');
  sg.addColorStop(0.45, 'rgba(255, 198, 126, 0.22)');
  sg.addColorStop(0.75, 'rgba(255, 172, 98, 0.06)');
  sg.addColorStop(1, 'rgba(255, 160, 88, 0)');
  sgCtx.fillStyle = sg;
  sgCtx.fillRect(0, 0, 256, 256);
  const sunGlowMap = new THREE.CanvasTexture(sunGC);
  sunGlowMap.colorSpace = THREE.SRGBColorSpace;

  // 9. Woven Cotton / Denim Fabric Bump Texture (eliminates flat plastic clothing look!)
  const [fabC, fabCtx] = makeCanvas(256, 256);
  fabCtx.fillStyle = '#808080';
  fabCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    fabCtx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)';
    fabCtx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 3) {
    fabCtx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';
    fabCtx.fillRect(x, 0, 1, 256);
  }
  // Subtle diagonal cloth folds
  for (let f = 0; f < 10; f++) {
    const fy = rnd() * 256;
    const g = fabCtx.createLinearGradient(0, fy, 0, fy + 26);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    fabCtx.fillStyle = g;
    fabCtx.fillRect(0, fy, 256, 26);
  }
  const fabricBump = new THREE.CanvasTexture(fabC);
  fabricBump.wrapS = THREE.RepeatWrapping;
  fabricBump.wrapT = THREE.RepeatWrapping;
  fabricBump.repeat.set(3, 3);

  // 10. Realistic Tree Bark Albedo & Bump Texture
  const [barkC, bCtx] = makeCanvas(256, 256);
  const [barkBC, bbCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = '#5a3d28';
  bCtx.fillRect(0, 0, 256, 256);
  bbCtx.fillStyle = '#787878';
  bbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) {
    const bx = rnd() * 256;
    const bw = 2 + rnd() * 5;
    bCtx.fillStyle = rnd() > 0.5 ? '#3e2718' : '#735036';
    bCtx.fillRect(bx, 0, bw, 256);
    bbCtx.fillStyle = rnd() > 0.5 ? '#353535' : '#cacaca';
    bbCtx.fillRect(bx, 0, bw, 256);
  }
  // Horizontal palm/banyan bark rings
  for (let y = 0; y < 256; y += 18) {
    bCtx.fillStyle = 'rgba(30, 18, 10, 0.35)';
    bCtx.fillRect(0, y, 256, 3);
    bbCtx.fillStyle = '#282828';
    bbCtx.fillRect(0, y, 256, 3);
  }
  const barkMap = new THREE.CanvasTexture(barkC);
  barkMap.colorSpace = THREE.SRGBColorSpace;
  barkMap.wrapS = THREE.RepeatWrapping;
  barkMap.wrapT = THREE.RepeatWrapping;
  barkMap.anisotropy = aniso;

  const barkBump = new THREE.CanvasTexture(barkBC);
  barkBump.wrapS = THREE.RepeatWrapping;
  barkBump.wrapT = THREE.RepeatWrapping;

  // 11. Organic Layered Leaf Cluster Canopy Texture & Bump (replaces smooth plastic tree spheres!)
  const [folC, foCtx] = makeCanvas(256, 256);
  const [folBC, fobCtx] = makeCanvas(256, 256);
  foCtx.fillStyle = '#1f451c';
  foCtx.fillRect(0, 0, 256, 256);
  fobCtx.fillStyle = '#505050';
  fobCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const lx = rnd() * 256;
    const ly = rnd() * 256;
    const rx = 5 + rnd() * 9;
    const ry = 3 + rnd() * 5;
    const ang = rnd() * Math.PI;
    const shade = rnd();
    foCtx.fillStyle =
      shade < 0.28
        ? '#1c3e18'
        : shade < 0.62
          ? '#346d27'
          : shade < 0.86
            ? '#4d8a32'
            : '#72a842';
    foCtx.save();
    foCtx.translate(lx, ly);
    foCtx.rotate(ang);
    foCtx.beginPath();
    foCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    foCtx.fill();
    foCtx.restore();

    fobCtx.fillStyle = shade > 0.5 ? '#d8d8d8' : '#404040';
    fobCtx.beginPath();
    fobCtx.arc(lx, ly, ry * 0.9, 0, Math.PI * 2);
    fobCtx.fill();
  }
  const foliageMap = new THREE.CanvasTexture(folC);
  foliageMap.colorSpace = THREE.SRGBColorSpace;
  foliageMap.wrapS = THREE.RepeatWrapping;
  foliageMap.wrapT = THREE.RepeatWrapping;
  foliageMap.repeat.set(2, 2);
  foliageMap.anisotropy = aniso;

  const foliageBump = new THREE.CanvasTexture(folBC);
  foliageBump.wrapS = THREE.RepeatWrapping;
  foliageBump.wrapT = THREE.RepeatWrapping;
  foliageBump.repeat.set(2, 2);

  // 12. Soft Fluffy Volumetric Sky Cloud Texture
  const [cldC, clCtx] = makeCanvas(256, 128);
  clCtx.clearRect(0, 0, 256, 128);
  const puffs = [
    [68, 76, 48],
    [114, 58, 56],
    [164, 66, 50],
    [202, 82, 36],
    [42, 86, 32],
  ];
  puffs.forEach(([px, py, pr]) => {
    const cg = clCtx.createRadialGradient(px, py - pr * 0.2, pr * 0.12, px, py, pr);
    cg.addColorStop(0, 'rgba(255, 253, 248, 0.88)');
    cg.addColorStop(0.55, 'rgba(241, 245, 249, 0.56)');
    cg.addColorStop(1, 'rgba(226, 232, 240, 0)');
    clCtx.fillStyle = cg;
    clCtx.beginPath();
    clCtx.arc(px, py, pr, 0, Math.PI * 2);
    clCtx.fill();
  });
  const cloudMap = new THREE.CanvasTexture(cldC);
  cloudMap.colorSpace = THREE.SRGBColorSpace;

  // 13. AAA Tailored Dark Charcoal-Slate Waxed Cotton Field Jacket Texture (clean tactical streetwear, zero cartoon stripes!)
  const [jktC, jCtx] = makeCanvas(512, 512);
  jCtx.fillStyle = '#262b33';
  jCtx.fillRect(0, 0, 512, 512);
  // Dense diagonal waxed cotton twill weave & realistic fabric micro-grain
  for (let y = 0; y < 512; y += 2) {
    jCtx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.055)';
    jCtx.fillRect(0, y, 512, 1);
  }
  for (let i = 0; i < 8200; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    jCtx.fillStyle = rnd() > 0.5 ? 'rgba(220,228,238,0.042)' : 'rgba(10,12,16,0.08)';
    jCtx.fillRect(x, y, 2.5, 2);
  }
  // Subtle natural cloth drape & torso crease shading
  const jShade = jCtx.createLinearGradient(0, 0, 0, 512);
  jShade.addColorStop(0, 'rgba(255,255,255,0.07)');
  jShade.addColorStop(0.35, 'rgba(0,0,0,0.02)');
  jShade.addColorStop(0.75, 'rgba(0,0,0,0.12)');
  jShade.addColorStop(1, 'rgba(0,0,0,0.24)');
  jCtx.fillStyle = jShade;
  jCtx.fillRect(0, 0, 512, 512);
  // Tailored double-needle dark slate yoke & waist hem seams
  jCtx.strokeStyle = 'rgba(14, 17, 22, 0.72)';
  jCtx.lineWidth = 3;
  jCtx.beginPath();
  jCtx.moveTo(0, 118);
  jCtx.lineTo(512, 118);
  jCtx.moveTo(0, 466);
  jCtx.lineTo(512, 466);
  jCtx.stroke();
  jCtx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  jCtx.lineWidth = 1.5;
  jCtx.setLineDash([5, 4]);
  jCtx.beginPath();
  jCtx.moveTo(0, 122);
  jCtx.lineTo(512, 122);
  jCtx.moveTo(0, 462);
  jCtx.lineTo(512, 462);
  jCtx.stroke();
  jCtx.setLineDash([]);
  // Vertical tailored panel seams + subtle matte chest pocket flaps
  jCtx.strokeStyle = 'rgba(12, 15, 20, 0.58)';
  jCtx.lineWidth = 3;
  [128, 384].forEach((sx) => {
    jCtx.beginPath();
    jCtx.moveTo(sx, 118);
    jCtx.lineTo(sx, 480);
    jCtx.stroke();
  });
  [66, 378].forEach((px) => {
    jCtx.fillStyle = 'rgba(18, 22, 28, 0.34)';
    jCtx.fillRect(px, 168, 68, 56);
    jCtx.fillStyle = '#2d333d';
    jCtx.fillRect(px - 2, 162, 72, 18);
    jCtx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    jCtx.lineWidth = 1.5;
    jCtx.strokeRect(px - 2, 162, 72, 18);
  });
  const jacketMap = new THREE.CanvasTexture(jktC);
  jacketMap.colorSpace = THREE.SRGBColorSpace;
  jacketMap.wrapS = THREE.RepeatWrapping;
  jacketMap.wrapT = THREE.ClampToEdgeWrapping;
  jacketMap.anisotropy = aniso;

  // 14. Authentic Indigo Denim Jeans Albedo (512x512 twill grain, thigh fade, orange double-stitching, pockets)
  const [denC, dCtx] = makeCanvas(512, 512);
  dCtx.fillStyle = '#253754';
  dCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) {
    dCtx.fillStyle = y % 6 === 0 ? 'rgba(147, 197, 253, 0.08)' : 'rgba(10, 18, 34, 0.14)';
    dCtx.fillRect(0, y, 512, 1);
  }
  for (let i = 0; i < 6000; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    dCtx.fillStyle = rnd() > 0.5 ? 'rgba(186, 210, 240, 0.06)' : 'rgba(12, 20, 38, 0.1)';
    dCtx.fillRect(x, y, 2, 3);
  }
  // Subtle natural faded highlight down front/back thigh
  const fadeG = dCtx.createLinearGradient(0, 0, 512, 0);
  fadeG.addColorStop(0, 'rgba(0,0,0,0.16)');
  fadeG.addColorStop(0.25, 'rgba(148,184,230,0.12)');
  fadeG.addColorStop(0.5, 'rgba(0,0,0,0.18)');
  fadeG.addColorStop(0.75, 'rgba(148,184,230,0.12)');
  fadeG.addColorStop(1, 'rgba(0,0,0,0.16)');
  dCtx.fillStyle = fadeG;
  dCtx.fillRect(0, 0, 512, 512);
  // Classic golden-amber denim side seam topstitching
  dCtx.strokeStyle = 'rgba(217, 119, 6, 0.65)';
  dCtx.lineWidth = 3;
  dCtx.setLineDash([6, 4]);
  [8, 256, 504].forEach((sx) => {
    dCtx.beginPath();
    dCtx.moveTo(sx, 0);
    dCtx.lineTo(sx, 512);
    dCtx.stroke();
  });
  dCtx.setLineDash([]);
  const denimMap = new THREE.CanvasTexture(denC);
  denimMap.colorSpace = THREE.SRGBColorSpace;
  denimMap.wrapS = THREE.RepeatWrapping;
  denimMap.wrapT = THREE.RepeatWrapping;
  denimMap.anisotropy = aniso;

  // 15. Anisotropic Combed Hair-Strand Bump Map (gives natural sunlit hair sheen instead of plastic!)
  const [hairBC, hbCtx] = makeCanvas(256, 256);
  hbCtx.fillStyle = '#787878';
  hbCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 2) {
    const shade = 45 + Math.floor(rnd() * 145);
    hbCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    hbCtx.fillRect(x, 0, 1 + (rnd() > 0.7 ? 1 : 0), 256);
  }
  const hairBump = new THREE.CanvasTexture(hairBC);
  hairBump.wrapS = THREE.RepeatWrapping;
  hairBump.wrapT = THREE.RepeatWrapping;
  hairBump.repeat.set(3, 2);

  // 16. Eastern Ghats Weathered Mossy Granite & Laterite Cliff Rock Map + Bump (natural non-striped rock for Kapilash Hill!)
  const [rockC, rkCtx] = makeCanvas(512, 512);
  const [rockBC, rkbCtx] = makeCanvas(256, 256);
  rkCtx.fillStyle = '#4c4740';
  rkCtx.fillRect(0, 0, 512, 512);
  rkbCtx.fillStyle = '#7a7a7a';
  rkbCtx.fillRect(0, 0, 256, 256);
  // Broad organic fractured granite facets & moss/laterite mineral stains (eliminates artificial horizontal zebra stripes!)
  for (let i = 0; i < 110; i++) {
    const rx = rnd() * 512;
    const ry = rnd() * 512;
    const rw = 24 + rnd() * 78;
    const rh = 18 + rnd() * 52;
    const kind = rnd();
    rkCtx.fillStyle =
      kind < 0.34
        ? 'rgba(56, 52, 46, 0.42)'
        : kind < 0.62
          ? 'rgba(92, 82, 70, 0.32)'
          : kind < 0.82
            ? 'rgba(54, 72, 44, 0.26)'
            : 'rgba(116, 74, 46, 0.22)';
    rkCtx.save();
    rkCtx.translate(rx, ry);
    rkCtx.rotate((rnd() - 0.5) * 0.7);
    rkCtx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);
    rkCtx.restore();
  }
  // Irregular diagonal granite fissure cracks
  rkCtx.strokeStyle = 'rgba(20, 18, 15, 0.44)';
  rkbCtx.strokeStyle = '#242424';
  for (let c = 0; c < 34; c++) {
    const sx = rnd() * 512;
    const sy = rnd() * 512;
    const ex = sx + (rnd() - 0.5) * 140;
    const ey = sy + (rnd() - 0.5) * 90;
    rkCtx.lineWidth = 1.5 + rnd() * 2.5;
    rkCtx.beginPath();
    rkCtx.moveTo(sx, sy);
    rkCtx.quadraticCurveTo((sx + ex) * 0.5 + (rnd() - 0.5) * 28, (sy + ey) * 0.5 + (rnd() - 0.5) * 24, ex, ey);
    rkCtx.stroke();

    rkbCtx.lineWidth = 2;
    rkbCtx.beginPath();
    rkbCtx.moveTo(sx * 0.5, sy * 0.5);
    rkbCtx.lineTo(ex * 0.5, ey * 0.5);
    rkbCtx.stroke();
  }
  for (let i = 0; i < 6500; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    rkCtx.fillStyle =
      rnd() > 0.65
        ? 'rgba(120, 84, 54, 0.2)'
        : rnd() > 0.3
          ? 'rgba(34, 42, 30, 0.24)'
          : 'rgba(182, 174, 162, 0.14)';
    rkCtx.fillRect(x, y, 3, 2);
  }
  for (let i = 0; i < 3800; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const bv = 52 + Math.floor(rnd() * 146);
    rkbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    rkbCtx.fillRect(x, y, 2.5, 2.5);
  }
  const cliffRockMap = new THREE.CanvasTexture(rockC);
  cliffRockMap.colorSpace = THREE.SRGBColorSpace;
  cliffRockMap.wrapS = THREE.RepeatWrapping;
  cliffRockMap.wrapT = THREE.RepeatWrapping;
  cliffRockMap.anisotropy = aniso;

  const cliffRockBump = new THREE.CanvasTexture(rockBC);
  cliffRockBump.wrapS = THREE.RepeatWrapping;
  cliffRockBump.wrapT = THREE.RepeatWrapping;

  return {
    asphaltMap,
    asphaltBump,
    asphaltRoughness,
    sandstoneMap,
    sandstoneBump,
    stuccoMap,
    stuccoBump,
    marbleMap,
    terrainMap,
    terrainBump,
    waterRippleBump,
    contactShadowMap,
    skinFaceMap,
    heroSkinMap,
    skinBump,
    skinRoughnessMap,
    irisMap,
    sunGlowMap,
    fabricBump,
    barkMap,
    barkBump,
    foliageMap,
    foliageBump,
    cloudMap,
    jacketMap,
    denimMap,
    hairBump,
    cliffRockMap,
    cliffRockBump,
    dispose: () => {
      asphaltMap.dispose();
      asphaltBump.dispose();
      asphaltRoughness.dispose();
      sandstoneMap.dispose();
      sandstoneBump.dispose();
      stuccoMap.dispose();
      stuccoBump.dispose();
      marbleMap.dispose();
      terrainMap.dispose();
      terrainBump.dispose();
      waterRippleBump.dispose();
      contactShadowMap.dispose();
      skinFaceMap.dispose();
      heroSkinMap.dispose();
      skinBump.dispose();
      skinRoughnessMap.dispose();
      irisMap.dispose();
      sunGlowMap.dispose();
      fabricBump.dispose();
      barkMap.dispose();
      barkBump.dispose();
      foliageMap.dispose();
      foliageBump.dispose();
      cloudMap.dispose();
      jacketMap.dispose();
      denimMap.dispose();
      hairBump.dispose();
      cliffRockMap.dispose();
      cliffRockBump.dispose();
    },
  };
}

/**
 * Generates an authentic hand-painted Indian shop/station signboard texture.
 */
export function createSignboardTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);

  // Subtle metallic gradient sheen
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 128);
  bgGrad.addColorStop(0, 'rgba(255,255,255,0.12)');
  bgGrad.addColorStop(0.5, 'rgba(255,255,255,0)');
  bgGrad.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 128);

  // Decorative Odisha double border
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 480, 96);

  ctx.fillStyle = '#fffbeb';
  ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 52, 462);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(subtitle, 256, 94, 462);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an authentic Odisha Vehicle License Plate ("OD 02 AB 2026").
 */
export function createLicensePlateTexture(
  code: string,
  isCommercial = false
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = isCommercial ? '#facc15' : '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 34, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IND', 17, 46);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 144, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an authentic Odisha PWD Hairpin Curve Warning Board ("BARABANKA · TURN 1/12") for Kapilash Hill.
 */
export function createBarabankaSignTexture(bendNumber: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 8;
  ctx.strokeRect(5, 5, 246, 118);

  // Top dark header strip
  ctx.fillStyle = '#18181b';
  ctx.fillRect(9, 9, 238, 34);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BARABANKA GHAT', 128, 27);

  // Hairpin curve arrow chevron + bold bend number
  ctx.fillStyle = '#09090b';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText(`TURN ${bendNumber}/12`, 128, 76);

  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(bendNumber === 12 ? '▲ KAPILASH MANDIR ▲' : 'DRIVE SLOW · HORN OK', 128, 108);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

