import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  AIRPORT_BOUNDS,
  BRIDGE_CROSSINGS,
  DESERT_CENTER,
  FOREST_ZONES,
  GAS_STATIONS_CONFIG,
  getAirportPadFactor,
  getDesertFactor,
  getForestFactor,
  getGasStationPadFactor,
  getInlandWaterInfo,
  getMilitaryPadFactor,
  getRoadFactor,
  getSmallAirstripPadFactor,
  getTerrainHeight,
  getTerrainSlopeY,
  MILITARY_BOUNDS,
  POIS,
  ROAD_POLYLINES,
  ROAD_SEGMENTS,
  ROUNDABOUTS,
  SMALL_AIRSTRIPS,
  WATER_LEVEL,
} from './terrain';
import type {
  AirplaneVariant,
  BoatVariant,
  BoxCollider,
  CarVariant,
  ChestEntity,
  CylinderCollider,
  FloorSlab,
  GameMode,
  GasStationEntity,
  HelicopterVariant,
  LootPickup,
  LootType,
  Rarity,
  VehicleEntity,
  WeaponId,
} from './types';
import {
  createAirplaneEntity,
  createBoatEntity,
  createCarEntity,
  createHelicopterEntity,
} from './vehicles';
import { RARITY_HEX, WEAPON_IDS, WEAPON_SPECS } from './weapons';

export interface WorldData {
  worldGroup: THREE.Group;
  boxColliders: BoxCollider[];
  cylinderColliders: CylinderCollider[];
  floorSlabs: FloorSlab[];
  chests: ChestEntity[];
  lootPickups: LootPickup[];
  vehicles: VehicleEntity[];
  gasStations: GasStationEntity[];
  houseCenters: { x: number; z: number; radius: number }[];
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

type BuildingStyle =
  | 'villa'
  | 'chalet'
  | 'desert_adobe'
  | 'warehouse'
  | 'military_bunker'
  | 'hangar'
  | 'terminal'
  | 'modern_house'
  | 'office_tower'
  | 'barn'
  | 'lake_lodge';

interface HouseBlueprint {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rotSteps: 0 | 1 | 2 | 3;
  style: BuildingStyle;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function normalizeForMerge(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.getAttribute('uv')) {
    const count = g.getAttribute('position').count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  return g;
}

function applyWorldBoxUVs(g: THREE.BufferGeometry, repeatPerMeter: number) {
  const pos = g.getAttribute('position');
  const norm = g.getAttribute('normal');
  const uv = g.getAttribute('uv');
  if (!pos || !norm || !uv) return;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    if (ny >= nx && ny >= nz) {
      uv.setXY(i, x * repeatPerMeter, z * repeatPerMeter);
    } else if (nx >= nz) {
      uv.setXY(i, z * repeatPerMeter, y * repeatPerMeter);
    } else {
      uv.setXY(i, x * repeatPerMeter, y * repeatPerMeter);
    }
  }
  uv.needsUpdate = true;
}

function pushGeo(
  bucket: THREE.BufferGeometry[],
  geo: THREE.BufferGeometry,
  tx: number,
  ty: number,
  tz: number,
  rx = 0,
  ry = 0,
  rz = 0,
  worldUvScale = 0.45,
) {
  const g = normalizeForMerge(geo);
  if (rx !== 0) g.rotateX(rx);
  if (ry !== 0) g.rotateY(ry);
  if (rz !== 0) g.rotateZ(rz);
  g.translate(tx, ty, tz);
  g.computeVertexNormals();
  if (worldUvScale > 0) {
    applyWorldBoxUVs(g, worldUvScale);
  }
  bucket.push(g);
}

function createBrickOrTileTexture(
  kind: 'stone' | 'stucco' | 'wood' | 'adobe' | 'concrete' | 'terracotta' | 'metal_roof' | 'window',
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (kind === 'window') {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#1e3a5f');
    grad.addColorStop(0.45, '#3b82a6');
    grad.addColorStop(0.55, '#1d3557');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    // Warm interior curtain / room glow behind glass panes
    ctx.fillStyle = 'rgba(253, 224, 155, 0.16)';
    ctx.fillRect(16, 136, 98, 102);
    ctx.fillRect(142, 136, 98, 102);
    // Specular diagonal reflection streak
    ctx.fillStyle = 'rgba(224, 242, 254, 0.28)';
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(106, 0);
    ctx.lineTo(24, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();
    // Crisp window muntin grid
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 246);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 256);
    ctx.moveTo(0, 128);
    ctx.lineTo(256, 128);
    ctx.stroke();
  } else if (kind === 'stone') {
    ctx.fillStyle = '#525f70';
    ctx.fillRect(0, 0, 256, 256);
    const rows = 6;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const cw = 256 / cols;
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const shade = 96 + ((r * 37 + col * 53) % 36);
        ctx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 18})`;
        ctx.fillRect(col * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.fillRect(col * cw + off + 3, r * rh + 3, cw - 6, 3);
      }
    }
  } else if (kind === 'wood') {
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(0, 0, 256, 256);
    const planks = 8;
    const ph = 256 / planks;
    for (let p = 0; p < planks; p++) {
      const tone = ((p * 29) % 24) - 12;
      ctx.fillStyle = `rgb(${138 + tone}, ${88 + Math.round(tone * 0.7)}, ${45 + Math.round(tone * 0.4)})`;
      ctx.fillRect(0, p * ph + 2, 256, ph - 3);
      ctx.fillStyle = 'rgba(42, 24, 10, 0.26)';
      ctx.fillRect(0, p * ph + ph - 2, 256, 2);
      ctx.fillStyle = 'rgba(255, 226, 184, 0.12)';
      ctx.fillRect(0, p * ph + 2, 256, 2);
      // Subtle grain streaks & wood knot
      ctx.fillStyle = 'rgba(65, 36, 14, 0.16)';
      ctx.fillRect((p * 67) % 180, p * ph + 9, 76, 3);
      ctx.beginPath();
      ctx.ellipse((p * 91 + 40) % 220, p * ph + ph * 0.5, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'terracotta') {
    ctx.fillStyle = '#b44c33';
    ctx.fillRect(0, 0, 256, 256);
    const cols = 8;
    const cw = 256 / cols;
    const rows = 6;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const v = ((r * 19 + col * 41) % 22) - 11;
        const grad = ctx.createLinearGradient(col * cw, 0, (col + 1) * cw, 0);
        grad.addColorStop(0, `rgb(${155 + v}, ${62 + v}, ${42})`);
        grad.addColorStop(0.5, `rgb(${198 + v}, ${86 + v}, ${58})`);
        grad.addColorStop(1, `rgb(${135 + v}, ${50 + v}, ${34})`);
        ctx.fillStyle = grad;
        ctx.fillRect(col * cw + 1, r * rh + 1, cw - 2, rh - 3);
        ctx.fillStyle = 'rgba(45, 12, 6, 0.25)';
        ctx.fillRect(col * cw + 1, r * rh + rh - 3, cw - 2, 2);
      }
    }
  } else if (kind === 'metal_roof') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(x, 0, 7, 256);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 13, 0, 3, 256);
    }
  } else if (kind === 'concrete') {
    ctx.fillStyle = '#717984';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 124, 124);
    ctx.strokeRect(130, 2, 124, 124);
    ctx.strokeRect(2, 130, 124, 124);
    ctx.strokeRect(130, 130, 124, 124);
    for (let i = 0; i < 220; i++) {
      const gx = (i * 73) % 254;
      const gy = (i * 137) % 254;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
      ctx.fillRect(gx, gy, 3, 3);
    }
  } else if (kind === 'adobe') {
    ctx.fillStyle = '#dca972';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) {
      const gx = (i * 89) % 250;
      const gy = (i * 53) % 250;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 240, 210, 0.14)' : 'rgba(146, 94, 48, 0.12)';
      ctx.fillRect(gx, gy, 8, 5);
    }
  } else {
    // Stucco plaster with subtle warm variation
    ctx.fillStyle = '#efe7d8';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 260; i++) {
      const gx = (i * 97) % 252;
      const gy = (i * 61) % 252;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(180, 165, 140, 0.1)';
      ctx.fillRect(gx, gy, 6, 6);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (kind === 'window') {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function localBoxToWorldAABB(
  cx: number,
  cz: number,
  rotSteps: 0 | 1 | 2 | 3,
  lx: number,
  lz: number,
  lw: number,
  ld: number,
  minY: number,
  maxY: number,
  blocksBullets = true,
): BoxCollider {
  let wx = cx;
  let wz = cz;
  let ww = lw;
  let wd = ld;

  if (rotSteps === 0) {
    wx = cx + lx;
    wz = cz + lz;
  } else if (rotSteps === 1) {
    wx = cx + lz;
    wz = cz - lx;
    ww = ld;
    wd = lw;
  } else if (rotSteps === 2) {
    wx = cx - lx;
    wz = cz - lz;
  } else {
    wx = cx - lz;
    wz = cz + lx;
    ww = ld;
    wd = lw;
  }

  return {
    minX: wx - ww * 0.5,
    maxX: wx + ww * 0.5,
    minZ: wz - wd * 0.5,
    maxZ: wz + wd * 0.5,
    minY,
    maxY,
    blocksBullets,
  };
}

export function createLootMesh(
  type: LootType,
  weaponId?: WeaponId,
  rarity?: Rarity,
): THREE.Group {
  const group = new THREE.Group();

  if (type === 'medkit') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.36, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.08 }),
    );
    body.position.y = 0.25;
    const crossH = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.06, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.45 }),
    );
    crossH.position.y = 0.44;
    const crossV = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.06, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.45 }),
    );
    crossV.position.y = 0.44;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.5, 22),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(body, crossH, crossV, ring);
    return group;
  }

  if (type === 'shield') {
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.25, 0.44, 14),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.5,
        roughness: 0.16,
        metalness: 0.15,
      }),
    );
    bottle.position.y = 0.28;
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.25 }),
    );
    neck.position.y = 0.55;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.48, 22),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(bottle, neck, ring);
    return group;
  }

  if (type === 'ammo') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.3, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.65, metalness: 0.25 }),
    );
    box.position.y = 0.2;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.07, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
    );
    stripe.position.y = 0.22;
    group.add(box, stripe);
    return group;
  }

  if (type === 'fuel_can') {
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.38,
      metalness: 0.16,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.45,
      metalness: 0.15,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.4,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.54, 0.26), redMat);
    body.position.y = 0.29;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.09), redMat);
    handle.position.set(-0.04, 0.6, 0);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.2, 8), trimMat);
    spout.position.set(0.16, 0.61, 0);
    spout.rotation.z = -0.52;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8), darkMat);
    cap.position.set(0.12, 0.56, 0);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.28), trimMat);
    band.position.y = 0.31;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.5, 22),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(body, handle, spout, cap, band, ring);
    return group;
  }

  const rHex = RARITY_HEX[rarity ?? 'common'];
  const wSpec = WEAPON_SPECS[weaponId ?? 'cyclone_ar'];
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.78 });
  const accentMat = new THREE.MeshStandardMaterial({ color: wSpec.accentHex, roughness: 0.25, metalness: 0.72 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.24, metalness: 0.85 });

  const isShotgun = weaponId === 'thunder_shotgun' || weaponId === 'tactical_shotgun';
  const isSniper = weaponId === 'bolt_carbine';
  const isPistol = weaponId === 'pulse_pistol';

  const weaponPivot = new THREE.Group();
  weaponPivot.position.y = 0.42;

  const receiver = new THREE.Mesh(
    new THREE.BoxGeometry(isShotgun ? 0.56 : 0.48, 0.14, 0.11),
    darkMat,
  );
  weaponPivot.add(receiver);

  if (!isPistol) {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.08), darkMat);
    stock.position.set(-0.36, -0.02, 0);
    weaponPivot.add(stock);
  }

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.07), darkMat);
  grip.position.set(-0.12, -0.11, 0);
  grip.rotation.z = -0.25;
  weaponPivot.add(grip);

  const barrelLen = isSniper ? 0.82 : isPistol ? 0.26 : isShotgun ? 0.54 : 0.48;
  const barrelRad = isShotgun ? 0.052 : isSniper ? 0.028 : 0.036;
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRad, barrelRad * 1.15, barrelLen, 10),
    accentMat,
  );
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(0.24 + barrelLen * 0.5, 0.02, 0);
  weaponPivot.add(barrel);

  if (isShotgun) {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.09), darkMat);
    pump.position.set(0.42, -0.045, 0);
    weaponPivot.add(pump);
  } else if (isSniper) {
    const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.34, 10), metalMat);
    optic.rotation.z = Math.PI / 2;
    optic.position.set(0.06, 0.125, 0);
    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.07), metalMat);
    brake.position.set(0.24 + barrelLen, 0.02, 0);
    weaponPivot.add(optic, brake);
  } else if (!isPistol) {
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.07), metalMat);
    mag.position.set(0.08, -0.12, 0);
    mag.rotation.z = 0.22;
    weaponPivot.add(mag);
  }

  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.64, 22),
    new THREE.MeshBasicMaterial({ color: rHex, side: THREE.DoubleSide, transparent: true, opacity: 0.86 }),
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.04;

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.25, 1.55, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: rHex,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 0.8;

  group.add(weaponPivot, glowRing, beam);
  return group;
}

function buildAirCombatSkyWorld(
  rng: () => number,
  worldGroup: THREE.Group,
  boxColliders: BoxCollider[],
  cylinderColliders: CylinderCollider[],
  disposables: WorldData['disposables'],
  mapScale = 1,
): WorldData {
  // --- 1. MULTI-ALTITUDE 3D PUFFY CLOUDS (lower cloud deck + flight corridor + high altitude) ---
  const puffA = normalizeForMerge(new THREE.SphereGeometry(13, 10, 8));
  puffA.scale(1.65, 0.68, 1.15);
  const puffB = normalizeForMerge(new THREE.SphereGeometry(10.5, 10, 8));
  puffB.scale(1.35, 0.65, 1.0);
  puffB.translate(13.5, -1.8, 2.5);
  const puffC = normalizeForMerge(new THREE.SphereGeometry(9.5, 10, 8));
  puffC.scale(1.25, 0.64, 1.05);
  puffC.translate(-12.5, -2.0, -2.2);
  const puffD = normalizeForMerge(new THREE.SphereGeometry(8.8, 10, 8));
  puffD.scale(1.2, 0.62, 1.1);
  puffD.translate(1.5, 4.2, -2.8);

  const cloudGeo = mergeGeometries([puffA, puffB, puffC, puffD], false)!;
  puffA.dispose();
  puffB.dispose();
  puffC.dispose();
  puffD.dispose();

  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.0,
    transparent: true,
    opacity: 0.9,
  });

  const cloudCount = mapScale > 1 ? 210 : 96;
  const lowerDeckCutoff = Math.floor(cloudCount * 0.5);
  const midCorridorCutoff = Math.floor(cloudCount * 0.83);
  const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
  cloudInst.castShadow = false;
  cloudInst.receiveShadow = false;
  const dummy = new THREE.Object3D();

  for (let i = 0; i < cloudCount; i++) {
    const ang = rng() * Math.PI * 2;
    let rad: number;
    let cy: number;
    let sx: number;
    let sy: number;
    let sz: number;
    const sizeMul = mapScale > 1 ? 1.25 : 1.0;

    if (i < lowerDeckCutoff) {
      // Lower cloud sea beneath flight altitude so looking down shows bright sunlit clouds
      rad = (55 + Math.sqrt(rng()) * 880) * mapScale;
      cy = -18 + rng() * 40;
      const base = (1.25 + rng() * 1.45) * sizeMul;
      sx = base * (1.05 + rng() * 0.45);
      sy = base * (0.48 + rng() * 0.25);
      sz = base * (1.0 + rng() * 0.4);
    } else if (i < midCorridorCutoff) {
      // Mid-altitude dogfighting clouds to weave around & through
      rad = (80 + Math.sqrt(rng()) * 630) * mapScale;
      cy = 44 + rng() * 88;
      const base = (0.72 + rng() * 0.68) * sizeMul;
      sx = base * (0.95 + rng() * 0.35);
      sy = base * (0.62 + rng() * 0.22);
      sz = base * (0.95 + rng() * 0.35);
    } else {
      // High sky wisps
      rad = (110 + Math.sqrt(rng()) * 740) * mapScale;
      cy = 142 + rng() * 48;
      const base = (0.95 + rng() * 0.8) * sizeMul;
      sx = base * 1.15;
      sy = base * 0.6;
      sz = base;
    }

    dummy.position.set(Math.cos(ang) * rad, cy, Math.sin(ang) * rad);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    cloudInst.setMatrixAt(i, dummy.matrix);
  }
  cloudInst.instanceMatrix.needsUpdate = true;
  cloudInst.computeBoundingSphere();
  worldGroup.add(cloudInst);
  disposables.geometries.push(cloudGeo);
  disposables.materials.push(cloudMat);

  // --- 2. FLOATING SKY-ISLAND CHUNKS ("MORCEAUX DE TERRE QUI VOLENT") ---
  const grassGeos: THREE.BufferGeometry[] = [];
  const soilGeos: THREE.BufferGeometry[] = [];
  const rockGeos: THREE.BufferGeometry[] = [];
  const trunkGeos: THREE.BufferGeometry[] = [];
  const foliageGeos: THREE.BufferGeometry[] = [];

  const placedChunks: { x: number; y: number; z: number; r: number }[] = [];
  const targetChunks = 24 * mapScale;

  for (let i = 0; i < targetChunks; i++) {
    let cx = 0;
    let cz = 0;
    let cy = 72;
    const radius = 10.5 + rng() * 15.5;
    let placed = false;

    for (let attempt = 0; attempt < 45; attempt++) {
      const ang = (i / targetChunks) * Math.PI * 2 + (rng() - 0.5) * 0.65;
      const radialDist = (90 + rng() * 540) * mapScale;
      cx = Math.cos(ang) * radialDist;
      cz = Math.sin(ang) * radialDist;
      cy =
        i < targetChunks * 0.2
          ? 36 + rng() * 24
          : i < targetChunks * 0.75
            ? 58 + rng() * 62
            : 118 + rng() * 28;

      let overlaps = false;
      for (let p = 0; p < placedChunks.length; p++) {
        const other = placedChunks[p];
        const minSep = radius + other.r + 34;
        if (Math.hypot(cx - other.x, cz - other.z) < minSep && Math.abs(cy - other.y) < 30) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) {
        placed = true;
        break;
      }
    }
    if (!placed) continue;
    placedChunks.push({ x: cx, y: cy, z: cz, r: radius });

    const yaw = rng() * Math.PI * 2;
    const sides = 7 + Math.floor(rng() * 3);
    const stretchX = 0.85 + rng() * 0.32;
    const stretchZ = 0.85 + rng() * 0.32;
    const topThick = 2.2 + rng() * 1.6;
    const rockDepth = radius * (0.72 + rng() * 0.45);

    // Grassy top plateau
    const gCap = new THREE.CylinderGeometry(radius * 0.92, radius, 1.35, sides);
    gCap.scale(stretchX, 1, stretchZ);
    pushGeo(grassGeos, gCap, cx, cy + 0.65, cz, 0, yaw, 0, 0);
    gCap.dispose();

    // Rich brown earth rim underneath grass
    const sBody = new THREE.CylinderGeometry(radius * 0.97, radius * 0.81, topThick, sides);
    sBody.scale(stretchX, 1, stretchZ);
    pushGeo(soilGeos, sBody, cx, cy - topThick * 0.5, cz, 0, yaw, 0, 0);
    sBody.dispose();

    // Central faceted rocky spire tapering down into the sky
    const rCore = new THREE.ConeGeometry(radius * 0.82, rockDepth, sides);
    rCore.scale(stretchX, 1, stretchZ);
    pushGeo(rockGeos, rCore, cx, cy - topThick - rockDepth * 0.5 + 0.25, cz, Math.PI, yaw, 0, 0);
    rCore.dispose();

    // Off-center hanging rock stalactites for organic torn-earth silhouette
    const subCount = 2 + Math.floor(rng() * 3);
    for (let s = 0; s < subCount; s++) {
      const sa = yaw + (s / subCount) * Math.PI * 2 + rng() * 0.5;
      const sr = radius * (0.34 + rng() * 0.28);
      const subRad = radius * (0.26 + rng() * 0.16);
      const subLen = rockDepth * (0.45 + rng() * 0.38);
      const subCone = new THREE.ConeGeometry(subRad, subLen, 6);
      pushGeo(
        rockGeos,
        subCone,
        cx + Math.cos(sa) * sr * stretchX,
        cy - topThick - subLen * 0.45,
        cz + Math.sin(sa) * sr * stretchZ,
        Math.PI,
        sa,
        (rng() - 0.5) * 0.14,
        0,
      );
      subCone.dispose();
    }

    // Surface trees & boulders perched on ~75% of floating earth chunks
    if (rng() < 0.78) {
      const treeCount = radius > 16 ? 2 + Math.floor(rng() * 2) : 1 + Math.floor(rng() * 2);
      for (let t = 0; t < treeCount; t++) {
        const ta = yaw + t * 2.1 + rng() * 0.8;
        const tr = radius * (0.16 + rng() * 0.42);
        const tx = cx + Math.cos(ta) * tr * stretchX;
        const tz = cz + Math.sin(ta) * tr * stretchZ;
        const baseTy = cy + 1.28;
        const tScale = 0.8 + rng() * 0.55;

        const trunk = new THREE.CylinderGeometry(0.24 * tScale, 0.38 * tScale, 3.2 * tScale, 6);
        pushGeo(trunkGeos, trunk, tx, baseTy + 1.6 * tScale, tz, 0, 0, 0, 0);
        trunk.dispose();

        const cone1 = new THREE.ConeGeometry(2.1 * tScale, 3.8 * tScale, 7);
        pushGeo(foliageGeos, cone1, tx, baseTy + 3.8 * tScale, tz, 0, ta, 0, 0);
        cone1.dispose();

        const cone2 = new THREE.ConeGeometry(1.55 * tScale, 3.1 * tScale, 7);
        pushGeo(foliageGeos, cone2, tx, baseTy + 5.7 * tScale, tz, 0, ta + 0.5, 0, 0);
        cone2.dispose();

        cylinderColliders.push({
          x: tx,
          z: tz,
          radius: 0.42 * tScale,
          minY: baseTy,
          maxY: baseTy + 6.5 * tScale,
          blocksBullets: true,
        });
      }
    }

    if (rng() < 0.65) {
      const ba = rng() * Math.PI * 2;
      const br = radius * (0.2 + rng() * 0.45);
      const bSize = 1.1 + rng() * 1.3;
      const boulder = new THREE.DodecahedronGeometry(bSize, 0);
      boulder.scale(1.2, 0.78, 1.0);
      pushGeo(
        rockGeos,
        boulder,
        cx + Math.cos(ba) * br * stretchX,
        cy + 1.32 + bSize * 0.35,
        cz + Math.sin(ba) * br * stretchZ,
        rng() * 0.4,
        ba,
        0,
        0,
      );
      boulder.dispose();
    }

    // Physical colliders for main earth crust & tapered rocky underside
    const halfX = radius * stretchX * 0.86;
    const halfZ = radius * stretchZ * 0.86;
    boxColliders.push({
      minX: cx - halfX,
      maxX: cx + halfX,
      minZ: cz - halfZ,
      maxZ: cz + halfZ,
      minY: cy - topThick - 0.8,
      maxY: cy + 1.45,
      blocksBullets: true,
    });
    boxColliders.push({
      minX: cx - halfX * 0.58,
      maxX: cx + halfX * 0.58,
      minZ: cz - halfZ * 0.58,
      maxZ: cz + halfZ * 0.58,
      minY: cy - topThick - rockDepth * 0.72,
      maxY: cy - topThick - 0.7,
      blocksBullets: true,
    });
  }

  const addMergedPart = (
    geos: THREE.BufferGeometry[],
    color: number,
    roughness: number,
    castShadow = true,
  ) => {
    if (geos.length === 0) return;
    const merged = mergeGeometries(geos, false);
    for (let i = 0; i < geos.length; i++) geos[i].dispose();
    if (!merged) return;
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0.04,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
    disposables.geometries.push(merged);
    disposables.materials.push(mat);
  };

  addMergedPart(grassGeos, 0x4d8b3b, 0.9, true);
  addMergedPart(soilGeos, 0x6b4f35, 0.94, true);
  addMergedPart(rockGeos, 0x57534e, 0.95, true);
  addMergedPart(trunkGeos, 0x5c3d2e, 0.92, true);
  addMergedPart(foliageGeos, 0x2d6a36, 0.88, true);

  return {
    worldGroup,
    boxColliders,
    cylinderColliders,
    floorSlabs: [],
    chests: [],
    lootPickups: [],
    vehicles: [],
    gasStations: [],
    houseCenters: [],
    disposables,
  };
}

export function buildWorld(
  seed: number,
  gameMode: GameMode = 'battle_royale',
  mapScale = 1,
): WorldData {
  const airOnly = gameMode === 'air_combat';
  const noVehicles = gameMode === 'no_vehicles';
  const rng = seededRandom(seed);
  const worldGroup = new THREE.Group();
  const boxColliders: BoxCollider[] = [];
  const cylinderColliders: CylinderCollider[] = [];
  const floorSlabs: FloorSlab[] = [];
  const chests: ChestEntity[] = [];
  const lootPickups: LootPickup[] = [];
  const vehicles: VehicleEntity[] = [];
  const gasStations: GasStationEntity[] = [];
  const houseCenters: { x: number; z: number; radius: number }[] = [];

  const disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  } = {
    geometries: [],
    materials: [],
    textures: [],
  };

  if (airOnly) {
    return buildAirCombatSkyWorld(
      rng,
      worldGroup,
      boxColliders,
      cylinderColliders,
      disposables,
      mapScale,
    );
  }

  // Curated architecture across all 12 POIs (scaled 1.8x world with new urban, farm & lakeside buildings)
  const houseBlueprints: HouseBlueprint[] = [
    // Carrefour Central (0, 0)
    { x: -24, z: -24, w: 10, d: 8.5, h: 4.4, rotSteps: 0, style: 'villa' },
    { x: 26, z: 22, w: 10, d: 8.5, h: 4.4, rotSteps: 2, style: 'chalet' },
    { x: -26, z: 24, w: 11, d: 9, h: 5.2, rotSteps: 2, style: 'modern_house' },

    // Quartier Central (82, -62) - Modern Urban District with Office Towers & Modern Villas
    { x: 64, z: -80, w: 13, d: 11, h: 11.4, rotSteps: 0, style: 'office_tower' },
    { x: 98, z: -78, w: 12, d: 11, h: 12.2, rotSteps: 0, style: 'office_tower' },
    { x: 64, z: -42, w: 11, d: 9.5, h: 5.4, rotSteps: 2, style: 'modern_house' },
    { x: 100, z: -44, w: 11, d: 9, h: 5.2, rotSteps: 2, style: 'modern_house' },
    { x: 82, z: -102, w: 12, d: 9, h: 4.8, rotSteps: 0, style: 'warehouse' },

    // Bourg-Soleil (-198, -32) - Expanded Vibrant Town
    { x: -222, z: -56, w: 10.5, d: 9, h: 4.4, rotSteps: 0, style: 'villa' },
    { x: -176, z: -58, w: 10, d: 8.5, h: 4.3, rotSteps: 0, style: 'villa' },
    { x: -224, z: -6, w: 10, d: 9, h: 4.4, rotSteps: 2, style: 'villa' },
    { x: -174, z: -4, w: 11.5, d: 8.5, h: 4.6, rotSteps: 2, style: 'warehouse' },
    { x: -242, z: -32, w: 9, d: 8.5, h: 4.8, rotSteps: 1, style: 'chalet' },
    { x: -154, z: -32, w: 11, d: 9, h: 5.2, rotSteps: 3, style: 'modern_house' },
    { x: -198, z: -74, w: 11, d: 10, h: 9.6, rotSteps: 0, style: 'office_tower' },

    // Base Militaire Bastion (-342, -278)
    { x: -368, z: -304, w: 13, d: 9, h: 4.5, rotSteps: 0, style: 'military_bunker' },
    { x: -316, z: -304, w: 13, d: 9, h: 4.5, rotSteps: 0, style: 'military_bunker' },
    { x: -368, z: -252, w: 11, d: 9, h: 4.2, rotSteps: 2, style: 'military_bunker' },
    { x: -312, z: -250, w: 14, d: 10, h: 5.2, rotSteps: 2, style: 'hangar' },

    // Aéroport Horizon (392, 32) - Revamped Open-Front Hangars + Modern Passenger Terminal facing East apron
    { x: 348, z: -44, w: 17, d: 15, h: 6.4, rotSteps: 1, style: 'hangar' },
    { x: 348, z: 68, w: 17, d: 15, h: 6.4, rotSteps: 1, style: 'hangar' },
    { x: 344, z: 14, w: 22, d: 12, h: 5.4, rotSteps: 1, style: 'terminal' },
    { x: 346, z: -84, w: 13, d: 10, h: 5.0, rotSteps: 1, style: 'warehouse' },

    // Petites Pistes (Hangar unique par piste)
    { x: -214, z: -206, w: 15, d: 13, h: 6.0, rotSteps: 1, style: 'hangar' },
    { x: 189, z: 460, w: 15, d: 13, h: 6.0, rotSteps: 3, style: 'hangar' },

    // Oasis du Désert (-350, 315)
    { x: -372, z: 294, w: 10.5, d: 8.5, h: 4.2, rotSteps: 0, style: 'desert_adobe' },
    { x: -328, z: 292, w: 9.5, d: 9, h: 4.1, rotSteps: 0, style: 'desert_adobe' },
    { x: -370, z: 336, w: 10, d: 9, h: 4.4, rotSteps: 2, style: 'desert_adobe' },
    { x: -326, z: 338, w: 9, d: 8, h: 4.0, rotSteps: 2, style: 'desert_adobe' },
    { x: -392, z: 315, w: 10, d: 8.5, h: 4.3, rotSteps: 1, style: 'desert_adobe' },

    // Port-Écume (-22, 454)
    { x: -46, z: 434, w: 12, d: 9, h: 4.6, rotSteps: 0, style: 'warehouse' },
    { x: 2, z: 436, w: 10, d: 8.5, h: 4.3, rotSteps: 0, style: 'villa' },
    { x: -42, z: 474, w: 10.5, d: 8.5, h: 5.2, rotSteps: 2, style: 'modern_house' },
    { x: 6, z: 472, w: 9.5, d: 8, h: 4.3, rotSteps: 2, style: 'villa' },

    // Val-Bois (225, -242)
    { x: 206, z: -262, w: 9.5, d: 9, h: 4.5, rotSteps: 0, style: 'chalet' },
    { x: 244, z: -256, w: 10.5, d: 8.5, h: 4.6, rotSteps: 3, style: 'chalet' },
    { x: 208, z: -220, w: 9.5, d: 8.5, h: 4.4, rotSteps: 2, style: 'chalet' },
    { x: 246, z: -222, w: 10.5, d: 9, h: 5.2, rotSteps: 2, style: 'modern_house' },

    // Pics Boréaux Outpost (32, -424)
    { x: 20, z: -436, w: 9.5, d: 8.5, h: 4.5, rotSteps: 0, style: 'chalet' },
    { x: 48, z: -414, w: 9, d: 8.5, h: 4.4, rotSteps: 3, style: 'lake_lodge' },

    // Rives d'Émeraude (-30, 132) - Scenic Lakeside Resort
    { x: -42, z: 122, w: 11, d: 9, h: 4.5, rotSteps: 0, style: 'lake_lodge' },
    { x: -16, z: 126, w: 10.5, d: 8.5, h: 4.4, rotSteps: 0, style: 'lake_lodge' },
    { x: -18, z: 152, w: 11, d: 9, h: 5.2, rotSteps: 3, style: 'modern_house' },

    // Refuge du Lac Boréal (92, -330)
    { x: 82, z: -342, w: 10, d: 8.5, h: 4.5, rotSteps: 1, style: 'lake_lodge' },
    { x: 96, z: -314, w: 9.5, d: 8.5, h: 4.4, rotSteps: 0, style: 'lake_lodge' },

    // Ferme du Val (230, 295) - Red Barns, Silos & Country Farmhouse
    { x: 214, z: 278, w: 14, d: 11, h: 5.6, rotSteps: 0, style: 'barn' },
    { x: 248, z: 282, w: 13, d: 10.5, h: 5.4, rotSteps: 3, style: 'barn' },
    { x: 222, z: 316, w: 10, d: 8.5, h: 4.4, rotSteps: 2, style: 'chalet' },

    // Expansion Carrefour Central & Midtown
    { x: 26, z: -42, w: 11, d: 9, h: 5.2, rotSteps: 0, style: 'modern_house' },
    { x: 34, z: -6, w: 10.5, d: 8.5, h: 4.5, rotSteps: 3, style: 'villa' },
    { x: 24, z: 54, w: 11, d: 9, h: 4.8, rotSteps: 2, style: 'warehouse' },

    // Expansion Centre-Ville Quartier Central (Gratte-ciel, résidences & commerces)
    { x: 62, z: -116, w: 13, d: 11, h: 12.6, rotSteps: 0, style: 'office_tower' },
    { x: 104, z: -114, w: 12, d: 10.5, h: 10.8, rotSteps: 0, style: 'office_tower' },
    { x: 126, z: -78, w: 12, d: 10, h: 11.4, rotSteps: 3, style: 'office_tower' },
    { x: 134, z: -12, w: 11, d: 9, h: 5.2, rotSteps: 3, style: 'modern_house' },
    { x: 40, z: -64, w: 11, d: 9, h: 9.2, rotSteps: 1, style: 'office_tower' },
    { x: 82, z: -14, w: 11, d: 9, h: 5.4, rotSteps: 2, style: 'modern_house' },
    { x: 118, z: -146, w: 11, d: 9, h: 5.0, rotSteps: 0, style: 'warehouse' },
    { x: 164, z: -124, w: 10, d: 8.5, h: 4.4, rotSteps: 0, style: 'villa' },

    // Faubourgs de Bourg-Soleil & Vallée Ouest
    { x: -252, z: -62, w: 10.5, d: 9, h: 4.5, rotSteps: 1, style: 'villa' },
    { x: -252, z: 2, w: 11, d: 9, h: 5.2, rotSteps: 1, style: 'modern_house' },
    { x: -198, z: 26, w: 11, d: 9, h: 4.8, rotSteps: 2, style: 'warehouse' },
    { x: -146, z: -66, w: 10, d: 8.5, h: 4.4, rotSteps: 3, style: 'chalet' },
    { x: -150, z: 22, w: 10, d: 8.5, h: 4.4, rotSteps: 2, style: 'villa' },
    { x: -116, z: -56, w: 10, d: 8.5, h: 4.5, rotSteps: 2, style: 'villa' },
    { x: -86, z: -52, w: 10.5, d: 8.5, h: 4.4, rotSteps: 2, style: 'chalet' },
    { x: -128, z: 16, w: 11.5, d: 9, h: 4.8, rotSteps: 0, style: 'warehouse' },

    // Corridor Est & Zone Industrielle / Résidentielle
    { x: 186, z: -62, w: 12, d: 9, h: 4.8, rotSteps: 0, style: 'warehouse' },
    { x: 222, z: -54, w: 11, d: 9, h: 5.2, rotSteps: 0, style: 'modern_house' },
    { x: 258, z: -48, w: 10, d: 8.5, h: 4.4, rotSteps: 0, style: 'villa' },
    { x: 188, z: 28, w: 11, d: 9, h: 5.2, rotSteps: 2, style: 'modern_house' },
    { x: 224, z: 24, w: 12, d: 9, h: 4.8, rotSteps: 2, style: 'warehouse' },
    { x: 268, z: 26, w: 10.5, d: 8.5, h: 4.4, rotSteps: 2, style: 'villa' },
    { x: 294, z: -36, w: 12, d: 10, h: 9.6, rotSteps: 3, style: 'office_tower' },
    { x: 274, z: 76, w: 11, d: 9, h: 4.8, rotSteps: 2, style: 'warehouse' },

    // Plaines Centrales Est & Rives du Levant
    { x: 96, z: 76, w: 11, d: 9, h: 5.2, rotSteps: 0, style: 'modern_house' },
    { x: 134, z: 86, w: 10.5, d: 8.5, h: 4.4, rotSteps: 2, style: 'villa' },
    { x: 168, z: 118, w: 12, d: 9.5, h: 5.4, rotSteps: 3, style: 'barn' },
    { x: 112, z: 148, w: 10, d: 8.5, h: 4.5, rotSteps: 2, style: 'lake_lodge' },
    { x: 64, z: 158, w: 10, d: 8.5, h: 4.4, rotSteps: 1, style: 'lake_lodge' },

    // Axe Sud & Quartier Portuaire de Port-Écume
    { x: 52, z: 298, w: 11, d: 9, h: 4.8, rotSteps: 3, style: 'warehouse' },
    { x: 84, z: 326, w: 10.5, d: 8.5, h: 4.5, rotSteps: 2, style: 'villa' },
    { x: 56, z: 368, w: 11, d: 9, h: 5.2, rotSteps: 3, style: 'modern_house' },
    { x: -64, z: 404, w: 11, d: 9, h: 4.8, rotSteps: 1, style: 'warehouse' },
    { x: -84, z: 452, w: 10, d: 8.5, h: 4.5, rotSteps: 1, style: 'lake_lodge' },
    { x: 38, z: 392, w: 11, d: 9, h: 5.2, rotSteps: 3, style: 'modern_house' },
    { x: 46, z: 454, w: 11, d: 10, h: 9.4, rotSteps: 3, style: 'office_tower' },
    { x: -68, z: 492, w: 10, d: 8.5, h: 4.4, rotSteps: 2, style: 'villa' },

    // Campagne Sud-Est & Ferme du Val élargie
    { x: 282, z: 266, w: 12.5, d: 10, h: 5.2, rotSteps: 1, style: 'barn' },
    { x: 234, z: 354, w: 12, d: 9, h: 4.8, rotSteps: 2, style: 'warehouse' },
    { x: 184, z: 274, w: 10, d: 8.5, h: 4.4, rotSteps: 1, style: 'chalet' },
    { x: 342, z: 298, w: 11, d: 9, h: 4.6, rotSteps: 2, style: 'chalet' },
    { x: 388, z: 316, w: 12.5, d: 9.5, h: 5.2, rotSteps: 2, style: 'barn' },
    { x: 132, z: 416, w: 10.5, d: 8.5, h: 4.5, rotSteps: 0, style: 'chalet' },

    // Avant-postes & Villages du Désert Sud-Ouest
    { x: -272, z: 222, w: 10, d: 8.5, h: 4.2, rotSteps: 0, style: 'desert_adobe' },
    { x: -242, z: 256, w: 10.5, d: 9, h: 4.3, rotSteps: 3, style: 'desert_adobe' },
    { x: -222, z: 368, w: 10.5, d: 8.5, h: 4.3, rotSteps: 0, style: 'desert_adobe' },
    { x: -186, z: 392, w: 11, d: 9, h: 4.6, rotSteps: 2, style: 'warehouse' },
    { x: -424, z: 282, w: 10.5, d: 9, h: 4.3, rotSteps: 1, style: 'desert_adobe' },
    { x: -446, z: 332, w: 10, d: 8.5, h: 4.2, rotSteps: 1, style: 'desert_adobe' },
    { x: -346, z: 372, w: 10.5, d: 8.5, h: 4.3, rotSteps: 2, style: 'desert_adobe' },
    { x: -286, z: 382, w: 10, d: 8.5, h: 4.2, rotSteps: 2, style: 'desert_adobe' },
    { x: -396, z: 368, w: 10.5, d: 8.5, h: 4.2, rotSteps: 0, style: 'desert_adobe' },

    // Hameau Ouest & Lagune des Roseaux
    { x: -322, z: 38, w: 10, d: 8.5, h: 4.4, rotSteps: 1, style: 'lake_lodge' },
    { x: -332, z: -2, w: 10.5, d: 8.5, h: 4.5, rotSteps: 2, style: 'villa' },
    { x: -444, z: -24, w: 11, d: 9, h: 4.8, rotSteps: 1, style: 'warehouse' },
    { x: -468, z: 18, w: 10, d: 8.5, h: 4.4, rotSteps: 1, style: 'chalet' },

    // Vallée Nord, Val-Bois, Pics Boréaux & Avant-postes Nord-Ouest
    { x: -48, z: -178, w: 10, d: 8.5, h: 4.5, rotSteps: 1, style: 'chalet' },
    { x: 34, z: -196, w: 10.5, d: 9, h: 4.6, rotSteps: 3, style: 'villa' },
    { x: -38, z: -292, w: 10, d: 8.5, h: 4.5, rotSteps: 1, style: 'chalet' },
    { x: 42, z: -302, w: 10.5, d: 8.5, h: 4.5, rotSteps: 3, style: 'chalet' },
    { x: 186, z: -214, w: 10, d: 8.5, h: 4.5, rotSteps: 1, style: 'chalet' },
    { x: 274, z: -242, w: 11, d: 9, h: 5.2, rotSteps: 3, style: 'modern_house' },
    { x: 238, z: -288, w: 10, d: 8.5, h: 4.5, rotSteps: 0, style: 'chalet' },
    { x: -210, z: -242, w: 12, d: 9, h: 4.6, rotSteps: 0, style: 'military_bunker' },
    { x: -222, z: -316, w: 10.5, d: 8.5, h: 4.5, rotSteps: 2, style: 'chalet' },
    { x: -6, z: -382, w: 10.5, d: 8.5, h: 4.5, rotSteps: 1, style: 'chalet' },
    { x: 64, z: -446, w: 10, d: 8.5, h: 4.5, rotSteps: 2, style: 'lake_lodge' },

    // Côte Est & Nord-Est (au-delà de l'Aéroport et vers Cap Granit)
    { x: 320, z: -196, w: 11, d: 9, h: 4.8, rotSteps: 2, style: 'warehouse' },
    { x: 368, z: -206, w: 10.5, d: 8.5, h: 4.5, rotSteps: 2, style: 'modern_house' },
    { x: 424, z: -194, w: 10, d: 8.5, h: 4.4, rotSteps: 3, style: 'chalet' },
    { x: 504, z: -42, w: 10.5, d: 8.5, h: 4.5, rotSteps: 3, style: 'villa' },
    { x: 512, z: 36, w: 11, d: 9, h: 5.2, rotSteps: 3, style: 'modern_house' },
    { x: 502, z: 118, w: 10, d: 8.5, h: 4.5, rotSteps: 3, style: 'lake_lodge' },
    { x: 484, z: 210, w: 10, d: 8.5, h: 4.4, rotSteps: 2, style: 'lake_lodge' },
  ];

  // Merged material buckets for fast iMac Core i5 rendering
  const stoneGeos: THREE.BufferGeometry[] = [];
  const stuccoGeos: THREE.BufferGeometry[] = [];
  const woodGeos: THREE.BufferGeometry[] = [];
  const adobeGeos: THREE.BufferGeometry[] = [];
  const concreteGeos: THREE.BufferGeometry[] = [];
  const terracottaRoofGeos: THREE.BufferGeometry[] = [];
  const metalRoofGeos: THREE.BufferGeometry[] = [];
  const trimGeos: THREE.BufferGeometry[] = [];
  const windowGeos: THREE.BufferGeometry[] = [];
  const accentBlueGeos: THREE.BufferGeometry[] = [];
  const accentRedGeos: THREE.BufferGeometry[] = [];
  const whiteMetalGeos: THREE.BufferGeometry[] = [];

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const chestCandidates: { x: number; y: number; z: number; yaw: number }[] = [];

  for (const hb of houseBlueprints) {
    const baseY = getTerrainHeight(hb.x, hb.z);
    const floorTopY = baseY + 0.35;
    const rotY = hb.rotSteps * (Math.PI / 2);
    const wallThick = 0.44;
    const doorWidth =
      hb.style === 'hangar'
        ? 11.5
        : hb.style === 'terminal'
          ? 4.4
          : hb.style === 'barn'
            ? 4.0
            : hb.style === 'office_tower'
              ? 3.6
              : 2.6;
    const doorHeight =
      hb.style === 'hangar'
        ? 5.2
        : hb.style === 'terminal'
          ? 3.2
          : hb.style === 'barn'
            ? 3.6
            : hb.style === 'office_tower'
              ? 3.15
              : 2.75;
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);

    houseCenters.push({ x: hb.x, z: hb.z, radius: Math.max(hb.w, hb.d) * 0.74 + 3.0 });

    // Deep Stone Foundation Plinth so gentle terrain undulations never leave gaps
    const foundGeo = new THREE.BoxGeometry(hb.w + 0.7, 2.4, hb.d + 0.7);
    pushGeo(stoneGeos, foundGeo, hb.x, floorTopY - 1.21, hb.z, 0, rotY, 0, 0.42);
    foundGeo.dispose();

    // Warm Interior Floor Finish
    const interiorFloorGeo = new THREE.BoxGeometry(hb.w - 0.5, 0.08, hb.d - 0.5);
    pushGeo(
      hb.style === 'military_bunker' ||
        hb.style === 'hangar' ||
        hb.style === 'terminal' ||
        hb.style === 'office_tower'
        ? concreteGeos
        : woodGeos,
      interiorFloorGeo,
      hb.x,
      floorTopY - 0.02,
      hb.z,
      0,
      rotY,
      0,
      0.5,
    );
    interiorFloorGeo.dispose();

    const slabAABB = localBoxToWorldAABB(
      hb.x,
      hb.z,
      hb.rotSteps,
      0,
      0,
      hb.w + 0.6,
      hb.d + 0.6,
      baseY - 1,
      floorTopY,
      false,
    );
    floorSlabs.push({
      minX: slabAABB.minX,
      maxX: slabAABB.maxX,
      minZ: slabAABB.minZ,
      maxZ: slabAABB.maxZ,
      topY: floorTopY,
    });

    const wallBucket =
      hb.style === 'chalet' || hb.style === 'lake_lodge'
        ? woodGeos
        : hb.style === 'desert_adobe'
          ? adobeGeos
          : hb.style === 'military_bunker' || hb.style === 'hangar' || hb.style === 'office_tower'
            ? concreteGeos
            : hb.style === 'terminal'
              ? whiteMetalGeos
              : hb.style === 'barn'
                ? accentRedGeos
                : stuccoGeos;

    const addLocalWall = (
      lx: number,
      lz: number,
      lw: number,
      ld: number,
      minLocalY: number,
      maxLocalY: number,
      overrideBucket?: THREE.BufferGeometry[],
      solid = true,
      uvScale = 0.42,
    ) => {
      const wallH = maxLocalY - minLocalY;
      const g = normalizeForMerge(unitBox);
      g.scale(lw, wallH, ld);
      const wx = hb.x + lx * cos + lz * sin;
      const wz = hb.z - lx * sin + lz * cos;
      g.rotateY(rotY);
      g.translate(wx, floorTopY + minLocalY + wallH * 0.5, wz);
      g.computeVertexNormals();
      if (uvScale > 0) applyWorldBoxUVs(g, uvScale);
      (overrideBucket ?? wallBucket).push(g);

      if (solid) {
        boxColliders.push(
          localBoxToWorldAABB(
            hb.x,
            hb.z,
            hb.rotSteps,
            lx,
            lz,
            lw,
            ld,
            floorTopY + minLocalY,
            floorTopY + maxLocalY,
            true,
          ),
        );
      }
    };

    const sideSpan = (hb.w - doorWidth) * 0.5;
    // Back, Left, Right walls (terminal has a second rear concourse door toward the drop-off road)
    if (hb.style === 'terminal') {
      if (sideSpan > 0.4) {
        addLocalWall(-hb.w * 0.5 + sideSpan * 0.5, -hb.d * 0.5 + wallThick * 0.5, sideSpan, wallThick, 0, hb.h);
        addLocalWall(hb.w * 0.5 - sideSpan * 0.5, -hb.d * 0.5 + wallThick * 0.5, sideSpan, wallThick, 0, hb.h);
      }
      addLocalWall(0, -hb.d * 0.5 + wallThick * 0.5, doorWidth, wallThick, doorHeight, hb.h);
    } else {
      addLocalWall(0, -hb.d * 0.5 + wallThick * 0.5, hb.w, wallThick, 0, hb.h);
    }
    addLocalWall(-hb.w * 0.5 + wallThick * 0.5, 0, wallThick, hb.d - wallThick * 2, 0, hb.h);
    addLocalWall(hb.w * 0.5 - wallThick * 0.5, 0, wallThick, hb.d - wallThick * 2, 0, hb.h);

    // Front wall with open doorway
    if (sideSpan > 0.4) {
      addLocalWall(-hb.w * 0.5 + sideSpan * 0.5, hb.d * 0.5 - wallThick * 0.5, sideSpan, wallThick, 0, hb.h);
      addLocalWall(hb.w * 0.5 - sideSpan * 0.5, hb.d * 0.5 - wallThick * 0.5, sideSpan, wallThick, 0, hb.h);
    }
    if (hb.h > doorHeight + 0.25) {
      addLocalWall(0, hb.d * 0.5 - wallThick * 0.5, doorWidth, wallThick, doorHeight, hb.h);
    }

    // Exterior stone skirting trim along wall base
    if (
      hb.style === 'villa' ||
      hb.style === 'chalet' ||
      hb.style === 'warehouse' ||
      hb.style === 'lake_lodge' ||
      hb.style === 'modern_house'
    ) {
      addLocalWall(0, -hb.d * 0.5 - 0.04, hb.w + 0.14, 0.12, 0, 0.65, stoneGeos, false);
      addLocalWall(-hb.w * 0.5 - 0.04, 0, 0.12, hb.d + 0.14, 0, 0.65, stoneGeos, false);
      addLocalWall(hb.w * 0.5 + 0.04, 0, 0.12, hb.d + 0.14, 0, 0.65, stoneGeos, false);
    }

    // Architectural corner pilasters
    const corners = [
      [-hb.w * 0.5, -hb.d * 0.5],
      [hb.w * 0.5, -hb.d * 0.5],
      [-hb.w * 0.5, hb.d * 0.5],
      [hb.w * 0.5, hb.d * 0.5],
    ];
    for (const [cxOff, czOff] of corners) {
      addLocalWall(
        cxOff * 0.96,
        czOff * 0.96,
        0.44,
        0.44,
        0,
        hb.h + 0.1,
        hb.style === 'desert_adobe'
          ? adobeGeos
          : hb.style === 'barn' || hb.style === 'modern_house'
            ? whiteMetalGeos
            : trimGeos,
        false,
      );
    }

    // Door Frame + Open Interior Door Leaf
    if (hb.style !== 'hangar' && hb.style !== 'terminal') {
      const frameBucket = hb.style === 'barn' || hb.style === 'office_tower' ? whiteMetalGeos : trimGeos;
      addLocalWall(-doorWidth * 0.5 + 0.07, hb.d * 0.5 - 0.18, 0.16, 0.52, 0, doorHeight + 0.06, frameBucket, false);
      addLocalWall(doorWidth * 0.5 - 0.07, hb.d * 0.5 - 0.18, 0.16, 0.52, 0, doorHeight + 0.06, frameBucket, false);
      addLocalWall(0, hb.d * 0.5 - 0.18, doorWidth + 0.24, 0.54, doorHeight, doorHeight + 0.16, frameBucket, false);

      if (hb.style !== 'barn' && hb.style !== 'office_tower') {
        const doorLeaf = new THREE.BoxGeometry(1.15, doorHeight - 0.12, 0.08);
        const dLx = -doorWidth * 0.5 + 0.25;
        const dLz = hb.d * 0.5 - 0.85;
        const dwx = hb.x + dLx * cos + dLz * sin;
        const dwz = hb.z - dLx * sin + dLz * cos;
        pushGeo(woodGeos, doorLeaf, dwx, floorTopY + (doorHeight - 0.12) * 0.5, dwz, 0, rotY + 1.35, 0, 0.6);
        doorLeaf.dispose();
      }
    }

    // Front Porch Deck, Steps & Canopy (Villas, Chalets, Adobe, Lake Lodge, Modern House, Office Tower)
    if (
      hb.style === 'villa' ||
      hb.style === 'chalet' ||
      hb.style === 'desert_adobe' ||
      hb.style === 'lake_lodge' ||
      hb.style === 'modern_house' ||
      hb.style === 'office_tower'
    ) {
      const porchW = hb.style === 'lake_lodge' ? hb.w * 0.88 : Math.min(hb.w * 0.7, 5.8);
      const porchD = hb.style === 'lake_lodge' ? 2.6 : 2.1;
      const porchZ = hb.d * 0.5 + porchD * 0.5;
      const porchMatBucket =
        hb.style === 'chalet' || hb.style === 'lake_lodge' ? woodGeos : stoneGeos;
      addLocalWall(0, porchZ, porchW, porchD, -1.4, 0, porchMatBucket, false);
      addLocalWall(0, hb.d * 0.5 + porchD + 0.42, 3.2, 0.84, -1.4, -0.18, porchMatBucket, false);

      const porchSlab = localBoxToWorldAABB(
        hb.x,
        hb.z,
        hb.rotSteps,
        0,
        porchZ + 0.35,
        porchW,
        porchD + 0.8,
        baseY - 1,
        floorTopY,
        false,
      );
      floorSlabs.push({
        minX: porchSlab.minX,
        maxX: porchSlab.maxX,
        minZ: porchSlab.minZ,
        maxZ: porchSlab.maxZ,
        topY: floorTopY,
      });

      const postX = porchW * 0.44;
      const postZ = hb.d * 0.5 + porchD - 0.22;
      const colBucket = hb.style === 'modern_house' || hb.style === 'office_tower' ? whiteMetalGeos : trimGeos;
      addLocalWall(-postX, postZ, 0.22, 0.22, 0, 2.95, colBucket, false);
      addLocalWall(postX, postZ, 0.22, 0.22, 0, 2.95, colBucket, false);
      if (hb.style === 'desert_adobe') {
        addLocalWall(0, porchZ, porchW + 0.4, porchD + 0.2, 2.85, 3.02, accentBlueGeos, false);
      } else if (hb.style === 'modern_house' || hb.style === 'office_tower') {
        addLocalWall(
          0,
          porchZ,
          porchW + 0.8,
          porchD + 0.4,
          2.95,
          3.25,
          hb.style === 'office_tower' ? accentBlueGeos : metalRoofGeos,
          false,
        );
      } else {
        const canopyBucket = hb.style === 'villa' ? terracottaRoofGeos : metalRoofGeos;
        const cGeo = new THREE.BoxGeometry(porchW + 0.5, 0.22, porchD + 0.45);
        const cWx = hb.x + (porchZ + 0.08) * sin;
        const cWz = hb.z + (porchZ + 0.08) * cos;
        pushGeo(canopyBucket, cGeo, cWx, floorTopY + 3.02, cWz, 0.16, rotY, 0, 0.5);
        cGeo.dispose();
      }
    }

    // Framed Recessed Windows with Sills & Mullions
    const addDetailedWindow = (
      lx: number,
      lz: number,
      faceRotY: number,
      winW: number,
      winH = 1.25,
      localCenterY = 2.05,
    ) => {
      const winY = floorTopY + localCenterY;
      const wx = hb.x + lx * cos + lz * sin;
      const wz = hb.z - lx * sin + lz * cos;
      const wRot = rotY + faceRotY;

      const pane = normalizeForMerge(new THREE.BoxGeometry(winW, winH, 0.08));
      pane.rotateY(wRot);
      pane.translate(wx, winY, wz);
      pane.computeVertexNormals();
      windowGeos.push(pane);

      const frameTop = new THREE.BoxGeometry(winW + 0.26, 0.12, 0.16);
      pushGeo(trimGeos, frameTop, wx, winY + winH * 0.5 + 0.05, wz, 0, wRot, 0, 0.5);
      frameTop.dispose();

      const sill = new THREE.BoxGeometry(winW + 0.34, 0.12, 0.24);
      pushGeo(stoneGeos, sill, wx, winY - winH * 0.5 - 0.05, wz, 0, wRot, 0, 0.5);
      sill.dispose();

      const jamb = new THREE.BoxGeometry(0.11, winH + 0.1, 0.14);
      const jCos = Math.cos(wRot);
      const jSin = Math.sin(wRot);
      pushGeo(trimGeos, jamb, wx - (winW * 0.5 + 0.04) * jCos, winY, wz + (winW * 0.5 + 0.04) * jSin, 0, wRot, 0, 0.5);
      pushGeo(trimGeos, jamb, wx + (winW * 0.5 + 0.04) * jCos, winY, wz - (winW * 0.5 + 0.04) * jSin, 0, wRot, 0, 0.5);
      jamb.dispose();

      if (hb.style === 'villa' || hb.style === 'chalet' || hb.style === 'lake_lodge') {
        const shutterBucket = hb.style === 'villa' ? accentBlueGeos : trimGeos;
        const shGeo = new THREE.BoxGeometry(0.42, winH + 0.04, 0.07);
        const sOff = winW * 0.5 + 0.32;
        pushGeo(shutterBucket, shGeo, wx - sOff * jCos, winY, wz + sOff * jSin, 0, wRot, 0, 0.5);
        pushGeo(shutterBucket, shGeo, wx + sOff * jCos, winY, wz - sOff * jSin, 0, wRot, 0, 0.5);
        shGeo.dispose();
      }
    };

    if (hb.style === 'terminal') {
      addDetailedWindow(-hb.w * 0.5 + sideSpan * 0.5, hb.d * 0.5 + 0.02, 0, Math.min(4.8, sideSpan - 1.2));
      addDetailedWindow(hb.w * 0.5 - sideSpan * 0.5, hb.d * 0.5 + 0.02, 0, Math.min(4.8, sideSpan - 1.2));
      addDetailedWindow(-hb.w * 0.5 + sideSpan * 0.5, -hb.d * 0.5 - 0.02, Math.PI, Math.min(4.8, sideSpan - 1.2));
      addDetailedWindow(hb.w * 0.5 - sideSpan * 0.5, -hb.d * 0.5 - 0.02, Math.PI, Math.min(4.8, sideSpan - 1.2));
      addDetailedWindow(-hb.w * 0.5 - 0.02, 0, -Math.PI / 2, 4.2);
      addDetailedWindow(hb.w * 0.5 + 0.02, 0, Math.PI / 2, 4.2);
      addLocalWall(-5.2, -1.6, 4.2, 1.0, 0, 1.05, accentBlueGeos, true);
      addLocalWall(5.2, -1.6, 4.2, 1.0, 0, 1.05, accentBlueGeos, true);
      addLocalWall(0, 0, hb.w + 3.2, hb.d + 5.6, hb.h, hb.h + 0.42, metalRoofGeos, false);
      addLocalWall(0, 0, hb.w + 3.4, hb.d + 5.8, hb.h + 0.42, hb.h + 0.72, accentBlueGeos, false);
      for (const px of [-hb.w * 0.42, 0, hb.w * 0.42]) {
        addLocalWall(px, hb.d * 0.5 + 2.3, 0.28, 0.28, 0, hb.h, whiteMetalGeos, false);
        addLocalWall(px, -hb.d * 0.5 - 2.3, 0.28, 0.28, 0, hb.h, whiteMetalGeos, false);
      }
    } else if (hb.style === 'office_tower') {
      // Multi-story panoramic glass bands + concrete spandrel trim + reception counter
      const stories = Math.max(2, Math.floor((hb.h - 0.5) / 3.5));
      for (let fl = 0; fl < stories; fl++) {
        const cy = 2.0 + fl * 3.55;
        addDetailedWindow(-hb.w * 0.5 - 0.03, 0, -Math.PI / 2, hb.d - 2.8, 1.75, cy);
        addDetailedWindow(hb.w * 0.5 + 0.03, 0, Math.PI / 2, hb.d - 2.8, 1.75, cy);
        addDetailedWindow(0, -hb.d * 0.5 - 0.03, Math.PI, hb.w - 2.8, 1.75, cy);
        if (fl > 0) {
          addDetailedWindow(0, hb.d * 0.5 + 0.03, 0, hb.w - 2.8, 1.75, cy);
          // Exterior floor slab spandrel ledge
          addLocalWall(0, 0, hb.w + 0.36, hb.d + 0.36, fl * 3.55 - 0.22, fl * 3.55 + 0.08, trimGeos, false);
        } else {
          addDetailedWindow(-hb.w * 0.5 + sideSpan * 0.5, hb.d * 0.5 + 0.03, 0, Math.max(1.2, sideSpan - 1.1), 1.75, cy);
          addDetailedWindow(hb.w * 0.5 - sideSpan * 0.5, hb.d * 0.5 + 0.03, 0, Math.max(1.2, sideSpan - 1.1), 1.75, cy);
        }
      }
      // Lobby reception desk
      addLocalWall(0, -hb.d * 0.22, 4.0, 0.9, 0, 1.05, woodGeos, true);
    } else if (hb.style === 'modern_house') {
      // Expansive contemporary glass + warm wood slat accent panel
      addDetailedWindow(-hb.w * 0.5 - 0.03, 0, -Math.PI / 2, 3.2, 2.0, 2.25);
      addDetailedWindow(hb.w * 0.5 + 0.03, 0, Math.PI / 2, 3.2, 2.0, 2.25);
      addDetailedWindow(0, -hb.d * 0.5 - 0.03, Math.PI, 4.2, 2.0, 2.25);
      addDetailedWindow(-hb.w * 0.5 + sideSpan * 0.5, hb.d * 0.5 + 0.03, 0, Math.max(1.4, sideSpan - 1.0), 1.9, 2.2);
      addDetailedWindow(hb.w * 0.5 - sideSpan * 0.5, hb.d * 0.5 + 0.03, 0, Math.max(1.4, sideSpan - 1.0), 1.9, 2.2);
      addLocalWall(hb.w * 0.25, hb.d * 0.5 + 0.04, 1.6, 0.14, 0.6, hb.h - 0.2, woodGeos, false);
    } else if (hb.style !== 'hangar') {
      addDetailedWindow(-hb.w * 0.5 - 0.02, 0, -Math.PI / 2, 1.55);
      addDetailedWindow(hb.w * 0.5 + 0.02, 0, Math.PI / 2, 1.55);
      addDetailedWindow(0, -hb.d * 0.5 - 0.02, Math.PI, 1.7);
      if (hb.w >= 9.5 && sideSpan >= 2.6) {
        addDetailedWindow(-hb.w * 0.5 + sideSpan * 0.5, hb.d * 0.5 + 0.02, 0, 1.25);
        addDetailedWindow(hb.w * 0.5 - sideSpan * 0.5, hb.d * 0.5 + 0.02, 0, 1.25);
      }
    }

    // Interior cover props (table & crates) inside buildings
    if (hb.w >= 9 && hb.style !== 'terminal' && hb.style !== 'office_tower') {
      addLocalWall(hb.w * 0.22, -hb.d * 0.12, 1.5, 0.9, 0, 0.78, trimGeos, false);
      if (hb.style === 'warehouse' || hb.style === 'hangar' || hb.style === 'military_bunker' || hb.style === 'barn') {
        addLocalWall(-hb.w * 0.25, -hb.d * 0.2, 1.25, 1.25, 0, 1.15, woodGeos, true);
      }
    }

    // Style-specific Roofs + Extras (Grain Silos on Barns, HVAC/Antennas on Towers, Glass Balustrades on Modern Houses)
    if (hb.style === 'terminal') {
      addLocalWall(0, 0, hb.w * 0.55, hb.d * 0.45, hb.h + 0.72, hb.h + 1.25, windowGeos, false);
    } else if (hb.style === 'office_tower') {
      // Concrete roof slab + perimeter parapet + HVAC chiller + rooftop spire
      addLocalWall(0, 0, hb.w + 0.6, hb.d + 0.6, hb.h, hb.h + 0.4, concreteGeos, false);
      addLocalWall(0, -hb.d * 0.5, hb.w + 0.5, 0.35, hb.h + 0.4, hb.h + 1.05, concreteGeos, false);
      addLocalWall(0, hb.d * 0.5, hb.w + 0.5, 0.35, hb.h + 0.4, hb.h + 1.05, concreteGeos, false);
      addLocalWall(-hb.w * 0.5, 0, 0.35, hb.d + 0.5, hb.h + 0.4, hb.h + 1.05, concreteGeos, false);
      addLocalWall(hb.w * 0.5, 0, 0.35, hb.d + 0.5, hb.h + 0.4, hb.h + 1.05, concreteGeos, false);
      addLocalWall(-hb.w * 0.2, -hb.d * 0.15, 2.4, 2.0, hb.h + 0.4, hb.h + 1.65, whiteMetalGeos, false);
      addLocalWall(hb.w * 0.24, hb.d * 0.15, 0.28, 0.28, hb.h + 0.4, hb.h + 4.4, whiteMetalGeos, false);
    } else if (hb.style === 'modern_house') {
      // Cantilevered flat architectural roof + skylight + rooftop pergola overhang
      addLocalWall(0, 0.45, hb.w + 1.8, hb.d + 2.2, hb.h, hb.h + 0.38, metalRoofGeos, false);
      addLocalWall(0, 0.45, hb.w + 1.9, hb.d + 2.3, hb.h + 0.38, hb.h + 0.58, whiteMetalGeos, false);
      addLocalWall(0, -0.3, hb.w * 0.42, hb.d * 0.38, hb.h + 0.58, hb.h + 0.92, windowGeos, false);
    } else if (hb.style === 'desert_adobe') {
      addLocalWall(0, 0, hb.w + 0.3, hb.d + 0.3, hb.h, hb.h + 0.25, adobeGeos, false);
      addLocalWall(0, -hb.d * 0.5, hb.w + 0.3, 0.35, hb.h + 0.25, hb.h + 0.78, adobeGeos, false);
      addLocalWall(-hb.w * 0.5, 0, 0.35, hb.d + 0.3, hb.h + 0.25, hb.h + 0.78, adobeGeos, false);
      addLocalWall(hb.w * 0.5, 0, 0.35, hb.d + 0.3, hb.h + 0.25, hb.h + 0.78, adobeGeos, false);
      for (const vz of [-hb.d * 0.3, 0, hb.d * 0.3]) {
        addLocalWall(0, vz, hb.w + 0.85, 0.22, hb.h - 0.15, hb.h + 0.05, trimGeos, false);
      }
    } else if (hb.style === 'military_bunker') {
      addLocalWall(0, 0, hb.w + 0.6, hb.d + 0.6, hb.h, hb.h + 0.45, concreteGeos, false);
      addLocalWall(0, -hb.d * 0.5, hb.w + 0.5, 0.45, hb.h + 0.45, hb.h + 1.0, concreteGeos, false);
      addLocalWall(0, hb.d * 0.5, hb.w + 0.5, 0.45, hb.h + 0.45, hb.h + 1.0, concreteGeos, false);
    } else if (hb.style === 'hangar') {
      const archGeo = new THREE.CylinderGeometry(
        hb.w * 0.52,
        hb.w * 0.52,
        hb.d + 0.8,
        16,
        1,
        false,
        0,
        Math.PI,
      );
      archGeo.rotateZ(-Math.PI / 2);
      archGeo.rotateY(Math.PI / 2);
      pushGeo(metalRoofGeos, archGeo, hb.x, floorTopY + hb.h - 0.1, hb.z, 0, rotY, 0, 0.35);
      archGeo.dispose();
    } else {
      // Pitched Gable Roof + Closed Triangular Gable Walls + Ridge Cap
      const roofBucket =
        hb.style === 'villa' ? terracottaRoofGeos : metalRoofGeos;
      const roofOverhang = 0.75;
      const roofSpan = hb.w + roofOverhang * 2;
      const roofDepth = hb.d + roofOverhang * 2;
      const roofAngle = hb.style === 'chalet' || hb.style === 'lake_lodge' ? 0.58 : hb.style === 'barn' ? 0.64 : 0.44;
      const slopeWidth = (roofSpan * 0.5) / Math.cos(roofAngle);
      const halfRise = Math.tan(roofAngle) * (roofSpan * 0.25);
      const peakHeight = Math.tan(roofAngle) * (hb.w * 0.5);

      const gableShape = new THREE.Shape();
      gableShape.moveTo(-hb.w * 0.5, 0);
      gableShape.lineTo(hb.w * 0.5, 0);
      gableShape.lineTo(0, peakHeight + 0.05);
      gableShape.closePath();
      const rawGable = new THREE.ExtrudeGeometry(gableShape, {
        depth: wallThick,
        bevelEnabled: false,
      });
      rawGable.translate(0, 0, -wallThick * 0.5);
      for (const gz of [-hb.d * 0.5 + wallThick * 0.5, hb.d * 0.5 - wallThick * 0.5]) {
        const gwx = hb.x + gz * sin;
        const gwz = hb.z + gz * cos;
        pushGeo(wallBucket, rawGable, gwx, floorTopY + hb.h - 0.04, gwz, 0, rotY, 0, 0.42);
      }
      rawGable.dispose();

      const rawSlope = new THREE.BoxGeometry(slopeWidth, 0.26, roofDepth);
      const sL = normalizeForMerge(rawSlope);
      sL.rotateZ(roofAngle);
      sL.translate(-roofSpan * 0.25, hb.h + halfRise, 0);
      sL.rotateY(rotY);
      sL.translate(hb.x, floorTopY, hb.z);
      sL.computeVertexNormals();
      applyWorldBoxUVs(sL, 0.5);
      roofBucket.push(sL);

      const sR = normalizeForMerge(rawSlope);
      sR.rotateZ(-roofAngle);
      sR.translate(roofSpan * 0.25, hb.h + halfRise, 0);
      sR.rotateY(rotY);
      sR.translate(hb.x, floorTopY, hb.z);
      sR.computeVertexNormals();
      applyWorldBoxUVs(sR, 0.5);
      roofBucket.push(sR);
      rawSlope.dispose();

      const ridge = new THREE.BoxGeometry(0.42, 0.34, roofDepth + 0.14);
      pushGeo(
        hb.style === 'barn' ? whiteMetalGeos : trimGeos,
        ridge,
        hb.x,
        floorTopY + hb.h + peakHeight + 0.14,
        hb.z,
        0,
        rotY,
        0,
        0.4,
      );
      ridge.dispose();

      if (hb.style === 'villa' || hb.style === 'chalet' || hb.style === 'lake_lodge') {
        addLocalWall(hb.w * 0.25, -hb.d * 0.2, 0.9, 0.9, hb.h, hb.h + peakHeight + 1.35, stoneGeos, false);
        addLocalWall(hb.w * 0.25, -hb.d * 0.2, 1.1, 1.1, hb.h + peakHeight + 1.32, hb.h + peakHeight + 1.5, trimGeos, false);
      }

      // Attached Grain Silo beside Red Barns
      if (hb.style === 'barn') {
        const sLx = -hb.w * 0.5 - 2.6;
        const sLz = -hb.d * 0.15;
        const swx = hb.x + sLx * cos + sLz * sin;
        const swz = hb.z - sLx * sin + sLz * cos;
        const siloBody = new THREE.CylinderGeometry(2.05, 2.05, 8.2, 14);
        pushGeo(whiteMetalGeos, siloBody, swx, floorTopY + 3.8, swz, 0, 0, 0, 0.35);
        siloBody.dispose();
        const siloDome = new THREE.SphereGeometry(2.1, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
        pushGeo(metalRoofGeos, siloDome, swx, floorTopY + 7.9, swz, 0, 0, 0, 0.35);
        siloDome.dispose();
        cylinderColliders.push({
          x: swx,
          z: swz,
          radius: 2.1,
          minY: baseY - 1,
          maxY: floorTopY + 9.5,
          blocksBullets: true,
        });
      }
    }

    // Chest inside every building
    const chestLx = (rng() - 0.5) * (hb.w * 0.36);
    const chestLz = -hb.d * 0.26;
    chestCandidates.push({
      x: hb.x + chestLx * cos + chestLz * sin,
      y: floorTopY,
      z: hb.z - chestLx * sin + chestLz * cos,
      yaw: rotY,
    });
  }

  // --- 6 SOLID 3D BRIDGES OVER WIDE RIVERS (WITH PIERS, GUARDRAILS & WALKABLE FLOOR SLABS) ---
  {
    for (const br of BRIDGE_CROSSINGS) {
      const yaw = Math.atan2(br.bx - br.ax, br.bz - br.az);
      const bCos = Math.cos(yaw);
      const bSin = Math.sin(yaw);

      // Main road deck spanning across the river channel
      const deckGeo = new THREE.BoxGeometry(br.width, 0.58, br.length);
      pushGeo(stoneGeos, deckGeo, br.x, br.deckY - 0.29, br.z, 0, yaw, 0, 0.4);
      deckGeo.dispose();

      // Asphalt surface strip on bridge
      const rdStrip = new THREE.BoxGeometry(br.width - 1.4, 0.08, br.length + 0.4);
      pushGeo(concreteGeos, rdStrip, br.x, br.deckY + 0.01, br.z, 0, yaw, 0, 0.45);
      rdStrip.dispose();

      // Side curb beams & guardrails
      for (const side of [-1, 1]) {
        const latOff = side * (br.width * 0.47);
        const rx = br.x + latOff * bCos;
        const rz = br.z - latOff * bSin;
        const railBeam = new THREE.BoxGeometry(0.32, 0.24, br.length);
        pushGeo(trimGeos, railBeam, rx, br.deckY + 0.96, rz, 0, yaw, 0, 0.4);
        railBeam.dispose();
        const curb = new THREE.BoxGeometry(0.5, 0.32, br.length);
        pushGeo(stoneGeos, curb, rx, br.deckY + 0.16, rz, 0, yaw, 0, 0.45);
        curb.dispose();

        // Rail posts along span
        const postGeo = new THREE.BoxGeometry(0.26, 1.05, 0.26);
        for (let t = -br.length * 0.46; t <= br.length * 0.47; t += 5.2) {
          const px = rx + t * bSin;
          const pz = rz + t * bCos;
          pushGeo(whiteMetalGeos, postGeo, px, br.deckY + 0.52, pz, 0, yaw, 0, 0.4);
          boxColliders.push({
            minX: px - 0.35,
            maxX: px + 0.35,
            minZ: pz - 0.35,
            maxZ: pz + 0.35,
            minY: br.deckY - 0.5,
            maxY: br.deckY + 1.25,
            blocksBullets: false,
          });
        }
        postGeo.dispose();
      }

      // Stone masonry piers submerged into riverbed
      const pierGeo = new THREE.BoxGeometry(br.width - 1.2, 6.8, 2.2);
      for (const pt of [-br.length * 0.24, br.length * 0.24]) {
        const px = br.x + pt * bSin;
        const pz = br.z + pt * bCos;
        pushGeo(stoneGeos, pierGeo, px, br.deckY - 3.6, pz, 0, yaw, 0, 0.35);
      }
      pierGeo.dispose();

      // Gentle approach ramps on both banks + walkable segmented FloorSlabs
      const segLen = 3.2;
      const steps = Math.ceil((br.length + 6) / segLen);
      const halfSpan = (br.length + 6) * 0.5;
      for (let i = 0; i < steps; i++) {
        const t = -halfSpan + (i + 0.5) * segLen;
        const sx = br.x + t * bSin;
        const sz = br.z + t * bCos;
        const distFromMid = Math.abs(t);
        const edgeRatio = Math.max(0, (distFromMid - br.length * 0.44) / 5.5);
        const tileY = br.deckY - edgeRatio * 0.65;
        const tileHalf = Math.max(2.4, br.width * 0.48);
        floorSlabs.push({
          minX: sx - tileHalf,
          maxX: sx + tileHalf,
          minZ: sz - tileHalf,
          maxZ: sz + tileHalf,
          topY: tileY,
        });
      }
      houseCenters.push({ x: br.x, z: br.z, radius: br.length * 0.55 });
    }
  }

  // --- AIRPORT HORIZON: ATC TOWER, AVGAS DEPOT, RUNWAY LIGHTS, WINDSOCK & AIRCRAFT ---
  let nextVehicleId = 1;
  {
    const atcX = 345;
    const atcZ = -14;
    const atcY = 3.6;
    const shaftGeo = new THREE.CylinderGeometry(2.5, 3.2, 16.5, 10);
    pushGeo(concreteGeos, shaftGeo, atcX, atcY + 8.25, atcZ);
    shaftGeo.dispose();

    const balconyGeo = new THREE.CylinderGeometry(5.6, 3.4, 1.8, 12);
    pushGeo(concreteGeos, balconyGeo, atcX, atcY + 16.8, atcZ);
    balconyGeo.dispose();

    const cabGlassGeo = new THREE.CylinderGeometry(5.3, 4.6, 2.8, 12);
    pushGeo(windowGeos, cabGlassGeo, atcX, atcY + 19.1, atcZ, 0, 0, 0, 0);
    cabGlassGeo.dispose();

    const cabRoofGeo = new THREE.CylinderGeometry(5.9, 5.9, 0.65, 12);
    pushGeo(metalRoofGeos, cabRoofGeo, atcX, atcY + 20.8, atcZ);
    cabRoofGeo.dispose();

    const radarPed = new THREE.CylinderGeometry(0.65, 0.85, 2.1, 8);
    pushGeo(whiteMetalGeos, radarPed, atcX - 1.4, atcY + 22.1, atcZ);
    radarPed.dispose();
    const atcDish = new THREE.BoxGeometry(2.8, 0.95, 0.32);
    pushGeo(accentBlueGeos, atcDish, atcX - 1.4, atcY + 23.3, atcZ, 0, 0.55, 0);
    atcDish.dispose();

    const spireGeo = new THREE.CylinderGeometry(0.14, 0.28, 6.2, 8);
    pushGeo(whiteMetalGeos, spireGeo, atcX + 1.5, atcY + 24.0, atcZ);
    spireGeo.dispose();

    cylinderColliders.push({
      x: atcX,
      z: atcZ,
      radius: 3.3,
      minY: atcY - 1,
      maxY: atcY + 21,
      blocksBullets: true,
    });
    chestCandidates.push({ x: atcX + 4.4, y: atcY, z: atcZ, yaw: 0 });

    // Airport Avgas Kerosene Storage Depot Tanks near North Fuel Station (356, -110)
    for (const tzOff of [-3.1, 3.1]) {
      const tankX = 358;
      const tankZ = -108 + tzOff;
      const tank = new THREE.CylinderGeometry(1.45, 1.45, 6.8, 12);
      tank.rotateZ(Math.PI / 2);
      pushGeo(whiteMetalGeos, tank, tankX, atcY + 1.85, tankZ, 0, 0, 0, 0.4);
      tank.dispose();
      const band = new THREE.CylinderGeometry(1.49, 1.49, 0.65, 12);
      band.rotateZ(Math.PI / 2);
      pushGeo(accentRedGeos, band, tankX, atcY + 1.85, tankZ, 0, 0, 0, 0.4);
      band.dispose();
      for (const sx of [-2.1, 2.1]) {
        const cradle = new THREE.BoxGeometry(0.55, 1.1, 2.3);
        pushGeo(concreteGeos, cradle, tankX + sx, atcY + 0.55, tankZ, 0, 0, 0, 0.4);
        cradle.dispose();
      }
      boxColliders.push({
        minX: tankX - 3.6,
        maxX: tankX + 3.6,
        minZ: tankZ - 1.55,
        maxZ: tankZ + 1.55,
        minY: atcY,
        maxY: atcY + 3.4,
        blocksBullets: true,
      });
    }

    // Windsock Mast near Runway 18 threshold
    const wsPole = new THREE.CylinderGeometry(0.11, 0.16, 6.5, 8);
    pushGeo(whiteMetalGeos, wsPole, 398, atcY + 3.25, -80);
    wsPole.dispose();
    const wsCone = new THREE.ConeGeometry(0.48, 2.2, 8);
    pushGeo(accentRedGeos, wsCone, 399.2, atcY + 6.1, -80, 0, 0, -Math.PI * 0.42);
    wsCone.dispose();

    // Baggage & Cargo Carts on apron near Terminal
    for (const [bx, bz] of [
      [364, 30],
      [367, 32],
    ]) {
      const cart = new THREE.BoxGeometry(2.2, 1.15, 1.45);
      pushGeo(accentBlueGeos, cart, bx, atcY + 0.72, bz, 0, 0.2, 0);
      cart.dispose();
    }

    // Runway Edge Lights, Threshold Lights & Blue Taxiway Edge Lights
    const rwLightPos: { x: number; z: number; color: number }[] = [];
    for (let lz = AIRPORT_BOUNDS.runwayZ + 2; lz <= AIRPORT_BOUNDS.runwayZ + AIRPORT_BOUNDS.runwayL - 2; lz += 18) {
      rwLightPos.push({ x: AIRPORT_BOUNDS.runwayX - 0.6, z: lz, color: 0xfef3c7 });
      rwLightPos.push({ x: AIRPORT_BOUNDS.runwayX + AIRPORT_BOUNDS.runwayW + 0.6, z: lz, color: 0xfef3c7 });
    }
    for (let lx = AIRPORT_BOUNDS.runwayX + 2; lx <= AIRPORT_BOUNDS.runwayX + AIRPORT_BOUNDS.runwayW - 2; lx += 6) {
      rwLightPos.push({ x: lx, z: AIRPORT_BOUNDS.runwayZ - 0.6, color: 0x22c55e });
      rwLightPos.push({ x: lx, z: AIRPORT_BOUNDS.runwayZ + AIRPORT_BOUNDS.runwayL + 0.6, color: 0xef4444 });
    }
    for (let lz = -84; lz <= 142; lz += 22) {
      rwLightPos.push({ x: 375.5, z: lz, color: 0x38bdf8 });
    }
    const rwBulbGeo = new THREE.SphereGeometry(0.24, 6, 5);
    const rwBulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const rwInst = new THREE.InstancedMesh(rwBulbGeo, rwBulbMat, rwLightPos.length);
    const rwDummy = new THREE.Object3D();
    const rwCol = new THREE.Color();
    rwLightPos.forEach((pt, idx) => {
      rwDummy.position.set(pt.x, atcY + 0.14, pt.z);
      rwDummy.scale.setScalar(1);
      rwDummy.updateMatrix();
      rwInst.setMatrixAt(idx, rwDummy.matrix);
      rwCol.setHex(pt.color);
      rwInst.setColorAt(idx, rwCol);
    });
    rwInst.instanceMatrix.needsUpdate = true;
    if (rwInst.instanceColor) rwInst.instanceColor.needsUpdate = true;
    rwInst.computeBoundingSphere();
    worldGroup.add(rwInst);
    disposables.geometries.push(rwBulbGeo);
    disposables.materials.push(rwBulbMat);

    // 3 Armed Flyable Airplanes neatly parked on revamped Airport bays & runway
    if (!noVehicles) {
      const planeSpawns: { x: number; z: number; yaw: number; variant: AirplaneVariant }[] = [
        { x: 382, z: -43, yaw: Math.PI * 0.5, variant: 'jet_blue' },
        { x: 382, z: 15, yaw: 0.45, variant: 'bush_gold' },
        { x: 422, z: 126, yaw: Math.PI, variant: 'jet_red' },
      ];
      planeSpawns.forEach((ps) => {
        const py = 3.6;
        const plane = createAirplaneEntity(
          nextVehicleId++,
          ps.x,
          py,
          ps.z,
          ps.yaw,
          ps.variant,
          disposables.materials,
        );
        worldGroup.add(plane.group);
        vehicles.push(plane);

        const cos = Math.cos(ps.yaw);
        const sin = Math.sin(ps.yaw);
        chestCandidates.push({
          x: ps.x + 5.0 * cos,
          y: py,
          z: ps.z - 5.0 * sin,
          yaw: ps.yaw,
        });
      });
    }

    // Extra parked spare planes across airport apron when in Air Combat mode
    if (airOnly) {
      const extraPlaneSpawns: { x: number; z: number; yaw: number; variant: AirplaneVariant }[] = [
        { x: 382, z: -12, yaw: Math.PI * 0.5, variant: 'jet_red' },
        { x: 382, z: 46, yaw: Math.PI * 0.5, variant: 'jet_blue' },
        { x: 422, z: -55, yaw: 0, variant: 'bush_gold' },
        { x: -196, z: -145, yaw: Math.PI, variant: 'jet_blue' },
        { x: 171, z: 392, yaw: 0, variant: 'jet_red' },
      ];
      extraPlaneSpawns.forEach((ps) => {
        const py = Math.max(1.2, getTerrainHeight(ps.x, ps.z));
        const plane = createAirplaneEntity(
          nextVehicleId++,
          ps.x,
          py,
          ps.z,
          ps.yaw,
          ps.variant,
          disposables.materials,
        );
        worldGroup.add(plane.group);
        vehicles.push(plane);
      });
    }

    // 4 Armed Flyable Helicopters across Airport, Military Base, Port-Écume & Grand Lac Émeraude
    if (!airOnly && !noVehicles) {
      const heliSpawns: { x: number; z: number; yaw: number; variant: HelicopterVariant }[] = [
        { x: AIRPORT_BOUNDS.helipadX, z: AIRPORT_BOUNDS.helipadZ, yaw: Math.PI * 0.5, variant: 'rescue_red' },
        { x: MILITARY_BOUNDS.cx, z: MILITARY_BOUNDS.cz, yaw: 0.4, variant: 'tactical_green' },
        { x: 18, z: 460, yaw: 0.1, variant: 'stealth_black' },
        { x: -16, z: 138, yaw: -0.5, variant: 'rescue_red' },
      ];
      heliSpawns.forEach((hs) => {
        const hy = getTerrainHeight(hs.x, hs.z);
        const heli = createHelicopterEntity(
          nextVehicleId++,
          hs.x,
          hy,
          hs.z,
          hs.yaw,
          hs.variant,
          disposables.materials,
        );
        worldGroup.add(heli.group);
        vehicles.push(heli);
      });
    }
  }

  // --- 2 SMALL SINGLE-RUNWAY AIRSTRIPS (HANGAR + TREMPLIN RAMP + PARKED AIRPLANE) ---
  {
    const saLightPos: { x: number; y: number; z: number; color: number }[] = [];
    for (const sa of SMALL_AIRSTRIPS) {
      const sy = sa.targetY;
      const halfW = sa.runwayW * 0.5;
      const halfL = sa.runwayL * 0.5;

      // Edge runway lights
      for (let dz = -halfL + 4; dz <= halfL - 4; dz += 16) {
        saLightPos.push({ x: sa.cx - halfW - 0.5, y: sy + 0.14, z: sa.cz + dz, color: 0xfef3c7 });
        saLightPos.push({ x: sa.cx + halfW + 0.5, y: sy + 0.14, z: sa.cz + dz, color: 0xfef3c7 });
      }
      // Windsock near runway midfield
      const wsX = sa.cx - sa.hangarSide * (halfW + 3.2);
      const wsZ = sa.cz + 16;
      const wsPole = new THREE.CylinderGeometry(0.09, 0.13, 5.2, 8);
      pushGeo(whiteMetalGeos, wsPole, wsX, sy + 2.6, wsZ);
      wsPole.dispose();
      const wsCone = new THREE.ConeGeometry(0.42, 1.8, 8);
      pushGeo(accentRedGeos, wsCone, wsX + 0.9, sy + 4.9, wsZ, 0, 0, -Math.PI * 0.42);
      wsCone.dispose();

      // 3D Takeoff Ramp ("Tremplin") at runway end
      const rampW = 14.0;
      const rampLen = 18.0;
      const rampHeight = 4.6;
      const entryZ = sa.cz + sa.rampDir * (halfL - 6);
      const lipZ = entryZ + sa.rampDir * rampLen;
      const minRZ = Math.min(entryZ, lipZ);
      const maxRZ = Math.max(entryZ, lipZ);

      // Sloped walkable/drivable FloorSlab so planes, F1 cars & players roll up seamlessly
      floorSlabs.push({
        minX: sa.cx - rampW * 0.5,
        maxX: sa.cx + rampW * 0.5,
        minZ: minRZ,
        maxZ: maxRZ,
        topY: sy + rampHeight,
        slopeAxis: 'z',
        topYStart: sa.rampDir < 0 ? sy + rampHeight : sy,
        topYEnd: sa.rampDir < 0 ? sy : sy + rampHeight,
      });

      // Extruded wedge mesh for the 3D tremplin deck
      const wedgeShape = new THREE.Shape();
      wedgeShape.moveTo(0, 0);
      wedgeShape.lineTo(rampLen, 0);
      wedgeShape.lineTo(rampLen, rampHeight);
      wedgeShape.closePath();
      const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
        depth: rampW,
        bevelEnabled: false,
      });
      // Rotate Y by +PI/2 for rampDir=-1 (-Z lip) or -PI/2 for rampDir=+1 (+Z lip)
      // Easier: build wedge in Z directly: translate(-rampLen/2) after rotateY
      wedgeGeo.translate(0, 0, -rampW * 0.5);
      if (sa.rampDir > 0) {
        wedgeGeo.rotateY(-Math.PI / 2);
        pushGeo(concreteGeos, wedgeGeo, sa.cx, sy, entryZ, 0, 0, 0, 0.35);
      } else {
        wedgeGeo.rotateY(Math.PI / 2);
        pushGeo(concreteGeos, wedgeGeo, sa.cx, sy, entryZ, 0, 0, 0, 0.35);
      }
      wedgeGeo.dispose();

      // Amber & red safety side beams + lip lights on the tremplin
      const deckAngle = Math.atan2(rampHeight, rampLen);
      const slopeLen = Math.hypot(rampLen, rampHeight);
      const midRZ = (entryZ + lipZ) * 0.5;
      for (const sx of [-rampW * 0.5 + 0.35, rampW * 0.5 - 0.35]) {
        const stripe = new THREE.BoxGeometry(0.55, 0.22, slopeLen);
        pushGeo(
          trimGeos,
          stripe,
          sa.cx + sx,
          sy + rampHeight * 0.5 + 0.08,
          midRZ,
          sa.rampDir > 0 ? -deckAngle : deckAngle,
          0,
          0,
          0.4,
        );
        stripe.dispose();
      }
      const lipBar = new THREE.BoxGeometry(rampW, 0.28, 0.6);
      pushGeo(accentRedGeos, lipBar, sa.cx, sy + rampHeight - 0.1, lipZ - sa.rampDir * 0.3, 0, 0, 0, 0.4);
      lipBar.dispose();

      // Tremplin lip amber guide beacons
      for (let lx = -rampW * 0.42; lx <= rampW * 0.42; lx += 3.5) {
        saLightPos.push({ x: sa.cx + lx, y: sy + rampHeight + 0.12, z: lipZ - sa.rampDir * 0.3, color: 0xfacc15 });
      }

      // Small Avgas refueling barrel / pump beside hangar
      const pumpX = sa.cx + sa.hangarSide * 13.5;
      const pumpZ = sa.cz - sa.rampDir * 18;
      const pumpTank = new THREE.CylinderGeometry(0.65, 0.65, 2.2, 10);
      pushGeo(accentRedGeos, pumpTank, pumpX, sy + 1.1, pumpZ, 0, 0, 0, 0.5);
      pumpTank.dispose();

      // Parked flyable airplane aligned straight toward the tremplin
      if (!noVehicles) {
        const planeZ = sa.cz - sa.rampDir * 28;
        const planeYaw = sa.rampDir < 0 ? Math.PI : 0;
        const plane = createAirplaneEntity(
          nextVehicleId++,
          sa.cx,
          sy,
          planeZ,
          planeYaw,
          sa.planeVariant,
          disposables.materials,
        );
        worldGroup.add(plane.group);
        vehicles.push(plane);
      }

      // Loot chest inside / outside apron
      chestCandidates.push({
        x: sa.cx + sa.hangarSide * 11,
        y: sy,
        z: sa.cz + 6,
        yaw: sa.hangarSide < 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
      });
    }

    if (saLightPos.length > 0) {
      const saBulbGeo = new THREE.SphereGeometry(0.22, 6, 5);
      const saBulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const saInst = new THREE.InstancedMesh(saBulbGeo, saBulbMat, saLightPos.length);
      const saDummy = new THREE.Object3D();
      const saCol = new THREE.Color();
      saLightPos.forEach((pt, idx) => {
        saDummy.position.set(pt.x, pt.y, pt.z);
        saDummy.scale.setScalar(1);
        saDummy.updateMatrix();
        saInst.setMatrixAt(idx, saDummy.matrix);
        saCol.setHex(pt.color);
        saInst.setColorAt(idx, saCol);
      });
      saInst.instanceMatrix.needsUpdate = true;
      if (saInst.instanceColor) saInst.instanceColor.needsUpdate = true;
      saInst.computeBoundingSphere();
      worldGroup.add(saInst);
      disposables.geometries.push(saBulbGeo);
      disposables.materials.push(saBulbMat);
    }
  }

  // --- 6 COMPOSITE 3D STATIONS-SERVICE (GAS STATIONS) ---
  {
    GAS_STATIONS_CONFIG.forEach((gs, idx) => {
      const gsY = getTerrainHeight(gs.x, gs.z);
      const rotY = gs.yaw;
      const cos = Math.cos(rotY);
      const sin = Math.sin(rotY);

      const toWorld = (lx: number, lz: number) => ({
        wx: gs.x + lx * cos + lz * sin,
        wz: gs.z - lx * sin + lz * cos,
      });

      const island = new THREE.BoxGeometry(2.2, 0.24, 7.6);
      pushGeo(stoneGeos, island, gs.x, gsY + 0.12, gs.z, 0, rotY, 0, 0.5);
      island.dispose();
      boxColliders.push(
        localBoxToWorldAABB(gs.x, gs.z, 0, 0, 0, 2.2, 7.2, gsY, gsY + 2.2, true),
      );

      for (const pz of [-2.8, 2.8]) {
        const colPos = toWorld(0, pz);
        const col = new THREE.BoxGeometry(0.46, 4.3, 0.46);
        pushGeo(whiteMetalGeos, col, colPos.wx, gsY + 2.15, colPos.wz, 0, rotY, 0, 0.4);
        col.dispose();
      }
      const canopyDeck = new THREE.BoxGeometry(8.8, 0.45, 11.4);
      pushGeo(whiteMetalGeos, canopyDeck, gs.x, gsY + 4.5, gs.z, 0, rotY, 0, 0.35);
      canopyDeck.dispose();
      const canopyFascia = new THREE.BoxGeometry(9.05, 0.58, 11.65);
      pushGeo(accentRedGeos, canopyFascia, gs.x, gsY + 4.92, gs.z, 0, rotY, 0, 0.35);
      canopyFascia.dispose();

      for (const pz of [-1.45, 1.45]) {
        const pPos = toWorld(0, pz);
        const pumpBody = new THREE.BoxGeometry(0.86, 1.65, 0.72);
        pushGeo(whiteMetalGeos, pumpBody, pPos.wx, gsY + 1.06, pPos.wz, 0, rotY, 0, 0.5);
        pumpBody.dispose();
        const pumpTop = new THREE.BoxGeometry(0.92, 0.34, 0.78);
        pushGeo(accentRedGeos, pumpTop, pPos.wx, gsY + 2.02, pPos.wz, 0, rotY, 0, 0.5);
        pumpTop.dispose();
        const pumpScreen = new THREE.BoxGeometry(0.9, 0.42, 0.42);
        pushGeo(windowGeos, pumpScreen, pPos.wx, gsY + 1.48, pPos.wz, 0, rotY, 0, 0);
        pumpScreen.dispose();
      }
      for (const bz of [-3.55, 3.55]) {
        const bPos = toWorld(0, bz);
        const bollard = new THREE.CylinderGeometry(0.14, 0.16, 0.95, 8);
        pushGeo(accentRedGeos, bollard, bPos.wx, gsY + 0.68, bPos.wz, 0, 0, 0, 0.5);
        bollard.dispose();
      }

      const kioskPos = toWorld(-6.8, 0);
      const kioskFloor = new THREE.BoxGeometry(3.8, 0.3, 5.8);
      pushGeo(stoneGeos, kioskFloor, kioskPos.wx, gsY + 0.15, kioskPos.wz, 0, rotY, 0, 0.5);
      kioskFloor.dispose();
      const kioskBody = new THREE.BoxGeometry(3.4, 3.0, 5.2);
      pushGeo(concreteGeos, kioskBody, kioskPos.wx, gsY + 1.8, kioskPos.wz, 0, rotY, 0, 0.42);
      kioskBody.dispose();
      const kioskRoof = new THREE.BoxGeometry(3.9, 0.42, 5.7);
      pushGeo(accentRedGeos, kioskRoof, kioskPos.wx, gsY + 3.45, kioskPos.wz, 0, rotY, 0, 0.4);
      kioskRoof.dispose();
      const kioskWin = new THREE.BoxGeometry(0.12, 1.35, 3.6);
      const kWinPos = toWorld(-5.08, 0);
      pushGeo(windowGeos, kioskWin, kWinPos.wx, gsY + 1.75, kWinPos.wz, 0, rotY, 0, 0);
      kioskWin.dispose();

      const kw = Math.abs(cos) * 3.5 + Math.abs(sin) * 5.3;
      const kd = Math.abs(sin) * 3.5 + Math.abs(cos) * 5.3;
      boxColliders.push({
        minX: kioskPos.wx - kw * 0.5,
        maxX: kioskPos.wx + kw * 0.5,
        minZ: kioskPos.wz - kd * 0.5,
        maxZ: kioskPos.wz + kd * 0.5,
        minY: gsY,
        maxY: gsY + 3.6,
        blocksBullets: true,
      });

      houseCenters.push({ x: gs.x, z: gs.z, radius: 13.5 });
      if (!noVehicles) {
        gasStations.push({
          uid: idx + 1,
          name: gs.name,
          x: gs.x,
          y: gsY,
          z: gs.z,
          radius: 10.5,
        });

        for (const lzOff of [-2.4, 2.4]) {
          const fcPos = toWorld(2.3, lzOff);
          const fy = getTerrainHeight(fcPos.wx, fcPos.wz);
          const fcMesh = createLootMesh('fuel_can');
          fcMesh.position.set(fcPos.wx, fy, fcPos.wz);
          worldGroup.add(fcMesh);
          lootPickups.push({
            uid: 9000 + idx * 10 + (lzOff > 0 ? 1 : 0),
            type: 'fuel_can',
            amount: 1,
            x: fcPos.wx,
            y: fy,
            z: fcPos.wz,
            mesh: fcMesh,
            collected: false,
            spawnTime: 0,
          });
        }
      }
    });
  }

  // --- MILITARY BASE WATCHTOWERS, RADAR, CONTAINERS & PERIMETER WALLS (-342, -278) ---
  {
    const milCx = MILITARY_BOUNDS.cx;
    const milCz = MILITARY_BOUNDS.cz;
    const milH = MILITARY_BOUNDS.halfSize;
    const milY = 8.2;

    const walls: [number, number, number, number][] = [
      [milCx - milH + 2, milCz - 29, 1.2, 38],
      [milCx - milH + 2, milCz + 29, 1.2, 38],
      [milCx + milH - 2, milCz - 29, 1.2, 38],
      [milCx + milH - 2, milCz + 29, 1.2, 38],
      [milCx - 29, milCz - milH + 2, 40, 1.2],
      [milCx + 29, milCz - milH + 2, 40, 1.2],
      [milCx - 29, milCz + milH - 2, 40, 1.2],
      [milCx + 29, milCz + milH - 2, 40, 1.2],
    ];
    for (const [wx, wz, ww, wd] of walls) {
      const wg = new THREE.BoxGeometry(ww, 3.2, wd);
      pushGeo(concreteGeos, wg, wx, milY + 1.6, wz);
      wg.dispose();
      boxColliders.push({
        minX: wx - ww * 0.5,
        maxX: wx + ww * 0.5,
        minZ: wz - wd * 0.5,
        maxZ: wz + wd * 0.5,
        minY: milY - 1,
        maxY: milY + 3.2,
        blocksBullets: true,
      });
    }

    const towerCoords = [
      [milCx - 45, milCz - 45],
      [milCx + 45, milCz - 45],
      [milCx - 45, milCz + 45],
      [milCx + 45, milCz + 45],
    ];
    for (const [tx, tz] of towerCoords) {
      const legOffsets = [
        [-1.3, -1.3],
        [1.3, -1.3],
        [-1.3, 1.3],
        [1.3, 1.3],
      ];
      for (const [lx, lz] of legOffsets) {
        const post = new THREE.CylinderGeometry(0.18, 0.22, 6.5, 6);
        pushGeo(trimGeos, post, tx + lx, milY + 3.25, tz + lz);
        post.dispose();
      }
      const deck = new THREE.BoxGeometry(3.8, 0.35, 3.8);
      pushGeo(woodGeos, deck, tx, milY + 6.5, tz);
      deck.dispose();
      const roof = new THREE.ConeGeometry(3.1, 1.8, 4);
      pushGeo(metalRoofGeos, roof, tx, milY + 9.4, tz, 0, Math.PI / 4, 0);
      roof.dispose();
      cylinderColliders.push({
        x: tx,
        z: tz,
        radius: 1.8,
        minY: milY,
        maxY: milY + 9,
        blocksBullets: true,
      });
    }

    const containers: { x: number; z: number; rot: number; red: boolean }[] = [
      { x: milCx, z: milCz - 29, rot: 0, red: true },
      { x: milCx + 2, z: milCz + 26, rot: 0.2, red: false },
      { x: milCx - 17, z: milCz, rot: Math.PI / 2, red: false },
      { x: milCx + 18, z: milCz, rot: Math.PI / 2, red: true },
    ];
    for (const c of containers) {
      const cg = new THREE.BoxGeometry(6.2, 2.7, 2.6);
      pushGeo(c.red ? accentRedGeos : accentBlueGeos, cg, c.x, milY + 1.35, c.z, 0, c.rot, 0);
      cg.dispose();
      const cw = Math.abs(Math.cos(c.rot)) > 0.7 ? 6.2 : 2.6;
      const cd = Math.abs(Math.cos(c.rot)) > 0.7 ? 2.6 : 6.2;
      boxColliders.push({
        minX: c.x - cw * 0.5,
        maxX: c.x + cw * 0.5,
        minZ: c.z - cd * 0.5,
        maxZ: c.z + cd * 0.5,
        minY: milY - 0.5,
        maxY: milY + 2.8,
        blocksBullets: true,
      });
    }

    const radBase = new THREE.CylinderGeometry(1.6, 2.2, 5.5, 10);
    pushGeo(concreteGeos, radBase, milCx, milY + 2.75, milCz - 42);
    radBase.dispose();
    const dish = new THREE.SphereGeometry(2.6, 12, 8, 0, Math.PI * 2, 0, 1.0);
    pushGeo(whiteMetalGeos, dish, milCx, milY + 6.4, milCz - 42, -0.7, 0.4, 0);
    dish.dispose();
    chestCandidates.push({ x: milCx + 11, y: milY, z: milCz, yaw: 0 });
  }

  // --- PORT-ÉCUME OCEAN PIER & LAKESIDE DOCKS + MOORED BOATS ---
  {
    const addBoat = (bx: number, bz: number, yaw: number, redTrim: boolean) => {
      const hull = new THREE.BoxGeometry(2.6, 1.0, 6.4);
      pushGeo(whiteMetalGeos, hull, bx, 0.35, bz, 0, yaw, 0, 0.4);
      hull.dispose();
      const gunwale = new THREE.BoxGeometry(2.8, 0.22, 6.6);
      pushGeo(redTrim ? accentRedGeos : accentBlueGeos, gunwale, bx, 0.88, bz, 0, yaw, 0, 0.4);
      gunwale.dispose();
      const cabin = new THREE.BoxGeometry(1.7, 1.3, 2.1);
      pushGeo(woodGeos, cabin, bx, 1.35, bz, 0, yaw, 0, 0.5);
      cabin.dispose();
    };

    // Port-Écume Ocean Pier (-22, 515)
    const pierX = -22;
    const pierZ = 515;
    const pierDeck = new THREE.BoxGeometry(6.5, 0.48, 42);
    pushGeo(woodGeos, pierDeck, pierX, 1.2, pierZ, 0, 0, 0, 0.5);
    pierDeck.dispose();

    const pilingGeo = new THREE.CylinderGeometry(0.24, 0.28, 4.6, 8);
    const bollardGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.85, 8);
    for (let pz = pierZ - 18; pz <= pierZ + 19; pz += 6.5) {
      for (const pxOff of [-2.85, 2.85]) {
        pushGeo(trimGeos, pilingGeo, pierX + pxOff, -0.7, pz, 0, 0, 0, 0.4);
        pushGeo(trimGeos, bollardGeo, pierX + pxOff * 0.95, 1.75, pz, 0, 0, 0, 0.4);
      }
    }
    floorSlabs.push({
      minX: pierX - 3.25,
      maxX: pierX + 3.25,
      minZ: pierZ - 21,
      maxZ: pierZ + 21,
      topY: 1.44,
    });
    addBoat(pierX - 6.8, pierZ + 8, 0.14, true);
    addBoat(pierX + 6.9, pierZ + 14, -0.18, false);

    // Grand Lac Émeraude Wooden Pier (-54, 166) extending SW onto the lake
    const lakePierX = -54;
    const lakePierZ = 166;
    const lDeck = new THREE.BoxGeometry(4.8, 0.42, 24);
    pushGeo(woodGeos, lDeck, lakePierX, 1.05, lakePierZ, 0, 0.48, 0, 0.5);
    lDeck.dispose();
    for (let t = -9; t <= 9; t += 4.5) {
      for (const side of [-2.0, 2.0]) {
        const px = lakePierX + side * Math.cos(0.48) + t * Math.sin(0.48);
        const pz = lakePierZ - side * Math.sin(0.48) + t * Math.cos(0.48);
        pushGeo(trimGeos, pilingGeo, px, -0.6, pz, 0, 0, 0, 0.4);
        floorSlabs.push({ minX: px - 2.2, maxX: px + 2.2, minZ: pz - 2.2, maxZ: pz + 2.2, topY: 1.26 });
      }
    }

    // Lac Boréal Timber Dock (116, -345)
    const borPierX = 116;
    const borPierZ = -345;
    const bDeck = new THREE.BoxGeometry(4.4, 0.4, 18);
    pushGeo(woodGeos, bDeck, borPierX, 1.05, borPierZ, 0, -0.65, 0, 0.5);
    bDeck.dispose();
    for (let t = -7; t <= 7; t += 4.5) {
      const px = borPierX + t * Math.sin(-0.65);
      const pz = borPierZ + t * Math.cos(-0.65);
      pushGeo(trimGeos, pilingGeo, px, -0.6, pz, 0, 0, 0, 0.4);
      floorSlabs.push({ minX: px - 2.4, maxX: px + 2.4, minZ: pz - 2.4, maxZ: pz + 2.4, topY: 1.25 });
    }

    // South Coast Beach Pier (-22, 676) extending into southern ocean bay
    const southPierX = -22;
    const southPierZ = 676;
    const sDeck = new THREE.BoxGeometry(5.2, 0.44, 24);
    pushGeo(woodGeos, sDeck, southPierX, 1.05, southPierZ, 0, 0, 0, 0.5);
    sDeck.dispose();
    for (let pz = southPierZ - 9; pz <= southPierZ + 9; pz += 4.5) {
      for (const side of [-2.2, 2.2]) {
        pushGeo(trimGeos, pilingGeo, southPierX + side, -0.6, pz, 0, 0, 0, 0.4);
      }
    }
    floorSlabs.push({
      minX: southPierX - 2.6,
      maxX: southPierX + 2.6,
      minZ: southPierZ - 12,
      maxZ: southPierZ + 12,
      topY: 1.27,
    });

    pilingGeo.dispose();
    bollardGeo.dispose();

    // 9 Drivable Armed 20mm Patrol Boats moored across lakes, rivers & coastal bays
    if (!airOnly) {
      const boatSpawns: { x: number; z: number; yaw: number; variant: BoatVariant }[] = [
        { x: -58, z: 174, yaw: -2.4, variant: 'patrol_navy' },       // Grand Lac Émeraude (ponton)
        { x: -102, z: 253, yaw: -0.25, variant: 'coastguard_red' },   // Grand Lac Émeraude (rive sud)
        { x: 134, z: -363, yaw: 0.9, variant: 'stealth_teal' },       // Lac Boréal
        { x: -344, z: 82, yaw: -1.45, variant: 'patrol_navy' },       // Lagune des Roseaux
        { x: -57, z: 20, yaw: -2.85, variant: 'coastguard_red' },     // Rivière Émeraude (Bourg-Soleil)
        { x: 307, z: 209, yaw: 1.65, variant: 'stealth_teal' },       // Rivière du Levant (Ferme du Val)
        { x: -152, z: 657, yaw: 2.75, variant: 'patrol_navy' },       // Embouchure Rivière Émeraude
        { x: -28, z: 684, yaw: Math.PI, variant: 'coastguard_red' },  // Plage Sud Port-Écume
        { x: 698, z: 265, yaw: -1.6, variant: 'stealth_teal' },       // Baie Est
      ];
      if (!noVehicles) {
        boatSpawns.forEach((bs) => {
          const boat = createBoatEntity(
            nextVehicleId++,
            bs.x,
            WATER_LEVEL,
            bs.z,
            bs.yaw,
            bs.variant,
            disposables.materials,
          );
          worldGroup.add(boat.group);
          vehicles.push(boat);
        });
      }
    }

    // Port-Écume Lighthouse on coastal cape (36, 488)
    const lhX = 36;
    const lhZ = 488;
    const lhY = getTerrainHeight(lhX, lhZ);
    const lhBot = new THREE.CylinderGeometry(1.9, 2.7, 7.0, 12);
    pushGeo(whiteMetalGeos, lhBot, lhX, lhY + 3.5, lhZ, 0, 0, 0, 0.4);
    lhBot.dispose();
    const lhMid = new THREE.CylinderGeometry(1.6, 1.9, 4.5, 12);
    pushGeo(accentRedGeos, lhMid, lhX, lhY + 9.25, lhZ, 0, 0, 0, 0.4);
    lhMid.dispose();
    const lhLamp = new THREE.CylinderGeometry(1.4, 1.4, 2.2, 12);
    pushGeo(windowGeos, lhLamp, lhX, lhY + 12.6, lhZ, 0, 0, 0, 0);
    lhLamp.dispose();
    const lhCap = new THREE.ConeGeometry(1.9, 1.8, 12);
    pushGeo(accentRedGeos, lhCap, lhX, lhY + 14.6, lhZ, 0, 0, 0, 0.4);
    lhCap.dispose();
    cylinderColliders.push({
      x: lhX,
      z: lhZ,
      radius: 2.6,
      minY: lhY - 1,
      maxY: lhY + 15,
      blocksBullets: true,
    });
    chestCandidates.push({ x: lhX - 3.6, y: lhY, z: lhZ, yaw: 0 });
    chestCandidates.push({ x: pierX, y: 1.44, z: pierZ + 16, yaw: Math.PI });
    chestCandidates.push({ x: lakePierX, y: 1.26, z: lakePierZ, yaw: 0.48 });
  }

  // --- VILLAGE & FARM FENCES + 14 INTERACTIVE DRIVABLE CARS ---
  {
    const addFenceRun = (fx: number, fz: number, len: number, rotY: number) => {
      const fy = getTerrainHeight(fx, fz);
      const rail = new THREE.BoxGeometry(len, 0.16, 0.14);
      pushGeo(woodGeos, rail, fx, fy + 0.92, fz, 0, rotY, 0, 0.5);
      pushGeo(woodGeos, rail, fx, fy + 0.48, fz, 0, rotY, 0, 0.5);
      rail.dispose();
      const post = new THREE.BoxGeometry(0.18, 1.15, 0.18);
      const steps = Math.max(2, Math.round(len / 2.2));
      const c = Math.cos(rotY);
      const s = Math.sin(rotY);
      for (let i = 0; i <= steps; i++) {
        const off = -len * 0.5 + (i / steps) * len;
        pushGeo(trimGeos, post, fx + off * c, fy + 0.55, fz - off * s, 0, rotY, 0, 0.5);
      }
      post.dispose();
    };
    addFenceRun(-222, -44, 9.5, 0);
    addFenceRun(-176, -46, 9.0, 0);
    addFenceRun(-22, -32, 8.0, Math.PI / 2);
    addFenceRun(228, -254, 9.0, 0);
    addFenceRun(214, 294, 14.0, 0);
    addFenceRun(248, 304, 12.0, 0.35);

    if (!airOnly && !noVehicles) {
      const carSpawns: { x: number; z: number; yaw: number; variant: CarVariant }[] = [
        { x: -196, z: -36, yaw: 0.35, variant: 'civil' },
        { x: -190, z: -16, yaw: -1.4, variant: 'civil' },
        { x: -8, z: 14, yaw: 0.8, variant: 'civil' },
        { x: 18, z: -8, yaw: -1.1, variant: 'civil' },
        { x: 82, z: -62, yaw: 0.4, variant: 'civil' },
        { x: 94, z: -56, yaw: -1.5, variant: 'service' },
        { x: -348, z: 314, yaw: 0.45, variant: 'civil' },
        { x: -332, z: -262, yaw: 0.4, variant: 'military' },
        { x: -342, z: -292, yaw: 0.2, variant: 'military' },
        { x: 334, z: -4, yaw: 0.05, variant: 'service' },
        { x: 334, z: 32, yaw: Math.PI, variant: 'service' },
        { x: 230, z: 298, yaw: -0.6, variant: 'civil' },
        { x: -24, z: 136, yaw: 0.3, variant: 'civil' },
        { x: -18, z: 452, yaw: 1.2, variant: 'service' },
        // Formule 1 (Grand Prix cars across central roads, airport & small airstrips)
        { x: 10, z: -12, yaw: 0.42, variant: 'formula1' },
        { x: 96, z: -64, yaw: -1.1, variant: 'formula1' },
        { x: 338, z: 16, yaw: 0.25, variant: 'formula1' },
        { x: -196, z: -172, yaw: Math.PI, variant: 'formula1' },
        { x: 171, z: 424, yaw: 0, variant: 'formula1' },
      ];
      let nextCarId = 100;
      for (const cs of carSpawns) {
        const cy = getTerrainHeight(cs.x, cs.z);
        const car = createCarEntity(
          nextCarId++,
          cs.x,
          cy,
          cs.z,
          cs.yaw,
          cs.variant,
          disposables.materials,
        );
        worldGroup.add(car.group);
        vehicles.push(car);
      }
    }
  }

  // --- STREET LAMPS ALONG PAVED HIGHWAYS ---
  {
    const lampCoords: { x: number; y: number; z: number; rot: number }[] = [
      { x: -20, y: getTerrainHeight(-20, -8), z: -8, rot: 0.16 },
      { x: -95, y: getTerrainHeight(-95, -20), z: -20, rot: 0.16 },
      { x: -158, y: getTerrainHeight(-158, -30), z: -30, rot: 0.16 },
      { x: 46, y: getTerrainHeight(46, -34), z: -34, rot: -0.65 },
      { x: 145, y: getTerrainHeight(145, -48), z: -48, rot: -0.25 },
      { x: 268, y: getTerrainHeight(268, -12), z: -12, rot: -0.28 },
      { x: 16, y: getTerrainHeight(16, 110), z: 110, rot: Math.PI / 2 },
      { x: 38, y: getTerrainHeight(38, 310), z: 310, rot: Math.PI / 2 },
      { x: -268, y: getTerrainHeight(-268, -158), z: -158, rot: 1.0 },
      { x: 256, y: getTerrainHeight(256, 265), z: 265, rot: 0.9 },
      { x: 155, y: getTerrainHeight(155, -148), z: -148, rot: 0.85 },
    ].filter((lc) => lc.y > 1.2);

    const poleGeo = normalizeForMerge(new THREE.CylinderGeometry(0.1, 0.14, 5.2, 7));
    poleGeo.translate(0, 2.6, 0);
    const armGeo = normalizeForMerge(new THREE.BoxGeometry(1.1, 0.1, 0.12));
    armGeo.translate(0.45, 5.1, 0);
    const lampPostGeo = mergeGeometries([poleGeo, armGeo], false)!;
    poleGeo.dispose();
    armGeo.dispose();
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 });
    const lampInst = new THREE.InstancedMesh(lampPostGeo, lampMat, lampCoords.length);
    lampInst.castShadow = true;

    const bulbGeo = new THREE.BoxGeometry(0.45, 0.14, 0.28);
    bulbGeo.translate(0.9, 5.0, 0);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, lampCoords.length);

    const dummy = new THREE.Object3D();
    lampCoords.forEach((lc, idx) => {
      dummy.position.set(lc.x, lc.y - 0.1, lc.z);
      dummy.rotation.set(0, lc.rot, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      lampInst.setMatrixAt(idx, dummy.matrix);
      bulbInst.setMatrixAt(idx, dummy.matrix);
      cylinderColliders.push({
        x: lc.x,
        z: lc.z,
        radius: 0.25,
        minY: lc.y - 0.5,
        maxY: lc.y + 5.2,
        blocksBullets: false,
      });
    });
    lampInst.instanceMatrix.needsUpdate = true;
    bulbInst.instanceMatrix.needsUpdate = true;
    lampInst.computeBoundingSphere();
    bulbInst.computeBoundingSphere();
    worldGroup.add(lampInst, bulbInst);
    disposables.geometries.push(lampPostGeo, bulbGeo);
    disposables.materials.push(lampMat, bulbMat);
  }

  // Build cached procedural architectural textures
  const stoneTex = createBrickOrTileTexture('stone');
  const stuccoTex = createBrickOrTileTexture('stucco');
  const woodTex = createBrickOrTileTexture('wood');
  const adobeTex = createBrickOrTileTexture('adobe');
  const concreteTex = createBrickOrTileTexture('concrete');
  const terracottaTex = createBrickOrTileTexture('terracotta');
  const metalRoofTex = createBrickOrTileTexture('metal_roof');
  const windowTex = createBrickOrTileTexture('window');
  disposables.textures.push(
    stoneTex,
    stuccoTex,
    woodTex,
    adobeTex,
    concreteTex,
    terracottaTex,
    metalRoofTex,
    windowTex,
  );

  // Helper to merge buckets cleanly
  const addMergedBucket = (
    geos: THREE.BufferGeometry[],
    mat: THREE.Material,
    castShadow = true,
  ) => {
    if (geos.length === 0) return;
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) return;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
    disposables.geometries.push(merged);
    disposables.materials.push(mat);
  };

  addMergedBucket(
    stoneGeos,
    new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xe2e8f0, roughness: 0.9, metalness: 0.04 }),
    false,
  );
  addMergedBucket(
    stuccoGeos,
    new THREE.MeshStandardMaterial({ map: stuccoTex, color: 0xfefaf3, roughness: 0.86, metalness: 0.02 }),
  );
  addMergedBucket(
    woodGeos,
    new THREE.MeshStandardMaterial({ map: woodTex, color: 0xe7d3ba, roughness: 0.84, metalness: 0.04 }),
  );
  addMergedBucket(
    adobeGeos,
    new THREE.MeshStandardMaterial({ map: adobeTex, color: 0xf7e1c6, roughness: 0.9, metalness: 0.02 }),
  );
  addMergedBucket(
    concreteGeos,
    new THREE.MeshStandardMaterial({ map: concreteTex, color: 0xcbd5e1, roughness: 0.86, metalness: 0.08 }),
  );
  addMergedBucket(
    terracottaRoofGeos,
    new THREE.MeshStandardMaterial({ map: terracottaTex, color: 0xf5d6cc, roughness: 0.72, metalness: 0.06 }),
  );
  addMergedBucket(
    metalRoofGeos,
    new THREE.MeshStandardMaterial({ map: metalRoofTex, color: 0xcbd5e1, roughness: 0.45, metalness: 0.45 }),
  );
  addMergedBucket(
    trimGeos,
    new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.8, metalness: 0.06 }),
  );
  addMergedBucket(
    accentBlueGeos,
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55, metalness: 0.22 }),
  );
  addMergedBucket(
    accentRedGeos,
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55, metalness: 0.22 }),
  );
  addMergedBucket(
    whiteMetalGeos,
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.34, metalness: 0.42 }),
  );
  addMergedBucket(
    windowGeos,
    new THREE.MeshStandardMaterial({
      map: windowTex,
      color: 0xdbeafe,
      emissive: 0x1e3a5f,
      emissiveIntensity: 0.14,
      roughness: 0.12,
      metalness: 0.72,
    }),
    false,
  );
  unitBox.dispose();

  // Extra scenic outdoor chests across 1.8x POIs, mountains, desert, lakes & bridges
  const extraChestCoords = [
    { x: 0, z: 0 },
    { x: 82, z: -62 },     // Quartier Central
    { x: -198, z: -32 },   // Bourg-Soleil
    { x: -350, z: 315 },   // Oasis du Désert
    { x: -22, z: 454 },    // Port-Écume
    { x: 225, z: -242 },   // Val-Bois
    { x: 32, z: -424 },    // Pics Boréaux
    { x: 230, z: 295 },    // Ferme du Val
    { x: -30, z: 132 },    // Rives d'Émeraude
    { x: 92, z: -330 },    // Refuge Lac Boréal
    { x: -115, z: -465 },  // Pic de l'Aigle
    { x: 265, z: -455 },   // Massif Boréal
    { x: 455, z: -325 },   // Cap Granit
    { x: 355, z: 405 },    // Crête Sud-Est
    { x: -535, z: 225 },   // Mesa Rouge
    { x: -520, z: -58 },   // Colline Ouest
    { x: -290, z: 505 },   // Cap des Dunes Sud
    { x: -420, z: 380 },
    { x: -255, z: 440 },
    { x: 150, z: 165 },
    { x: -175, z: 135 },
    { x: 140, z: -140 },
    { x: -145, z: -180 },
    { x: 465, z: 185 },
    { x: -470, z: -175 },
    { x: 270, z: 265 },
    { x: -280, z: -395 },
    { x: 80, z: 335 },
    { x: -85, z: -325 },
    { x: 30, z: 215 },
    { x: -30, z: -205 },
    { x: 280, z: -350 },
    { x: -400, z: -115 },
  ];
  for (const pt of extraChestCoords) {
    const h = getTerrainHeight(pt.x, pt.z);
    if (h > 1.2) {
      chestCandidates.push({ x: pt.x, y: h, z: pt.z, yaw: rng() * Math.PI * 2 });
    }
  }

  // Build composite Chest meshes (skipped in Air Combat mode)
  if (!airOnly) {
    const chestWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72, metalness: 0.08 });
    const chestGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.86,
    });
    const chestBaseGeo = new THREE.BoxGeometry(1.12, 0.56, 0.76);
    const chestLidGeo = new THREE.CylinderGeometry(0.38, 0.38, 1.14, 10, 1, false, 0, Math.PI);
    chestLidGeo.rotateZ(Math.PI / 2);
    const chestBandGeo = new THREE.BoxGeometry(0.14, 0.58, 0.8);
    const chestGlowGeo = new THREE.RingGeometry(0.68, 0.98, 22);
    disposables.geometries.push(chestBaseGeo, chestLidGeo, chestBandGeo, chestGlowGeo);
    disposables.materials.push(chestWoodMat, chestGoldMat);

    chestCandidates.forEach((cc, idx) => {
      const group = new THREE.Group();
      group.position.set(cc.x, cc.y, cc.z);
      group.rotation.y = cc.yaw;

      const base = new THREE.Mesh(chestBaseGeo, chestWoodMat);
      base.position.y = 0.28;
      base.castShadow = true;
      base.receiveShadow = true;

      const bandL = new THREE.Mesh(chestBandGeo, chestGoldMat);
      bandL.position.set(-0.36, 0.29, 0);
      const bandR = new THREE.Mesh(chestBandGeo, chestGoldMat);
      bandR.position.set(0.36, 0.29, 0);

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.55, -0.36);
      const lid = new THREE.Mesh(chestLidGeo, chestGoldMat);
      lid.position.set(0, 0, 0.36);
      lid.castShadow = true;
      lidPivot.add(lid);

      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const glowMesh = new THREE.Mesh(chestGlowGeo, glowMat);
      glowMesh.rotation.x = -Math.PI / 2;
      glowMesh.position.y = 0.04;
      disposables.materials.push(glowMat);

      group.add(base, bandL, bandR, lidPivot, glowMesh);
      worldGroup.add(group);

      chests.push({
        uid: idx + 1,
        x: cc.x,
        y: cc.y,
        z: cc.z,
        yaw: cc.yaw,
        opened: false,
        openProgress: 0,
        group,
        lidPivot,
        glowMesh,
      });
    });
  }

  const isClearForProp = (x: number, z: number, minHouseDist = 3.0): boolean => {
    if (getRoadFactor(x, z) > 0.14) return false;
    if (getAirportPadFactor(x, z) > 0.14) return false;
    if (getSmallAirstripPadFactor(x, z) > 0.14) return false;
    if (getMilitaryPadFactor(x, z) > 0.14) return false;
    if (getGasStationPadFactor(x, z) > 0.14) return false;
    if (getInlandWaterInfo(x, z).waterDepthFactor > 0.08) return false;
    for (const hc of houseCenters) {
      if (Math.hypot(x - hc.x, z - hc.z) < hc.radius + minHouseDist) return false;
    }
    for (const p of POIS) {
      if (Math.hypot(x - p.x, z - p.z) < 10.5) return false;
    }
    return true;
  };

  // --- BIOME VEGETATION: 2x+ TREES & DENSE FOREST GROVES ---
  const pinePlacements: { x: number; y: number; z: number; scale: number; rot: number }[] = [];
  const oakPlacements: { x: number; y: number; z: number; scale: number; rot: number }[] = [];
  const palmPlacements: { x: number; y: number; z: number; scale: number; rot: number }[] = [];
  const cactusPlacements: { x: number; y: number; z: number; scale: number; rot: number }[] = [];

  const isSpacedFromTrees = (x: number, z: number, minDistSq: number): boolean => {
    for (let i = 0; i < pinePlacements.length; i++) {
      const dx = x - pinePlacements[i].x;
      const dz = z - pinePlacements[i].z;
      if (dx * dx + dz * dz < minDistSq) return false;
    }
    for (let i = 0; i < oakPlacements.length; i++) {
      const dx = x - oakPlacements[i].x;
      const dz = z - oakPlacements[i].z;
      if (dx * dx + dz * dz < minDistSq) return false;
    }
    return true;
  };

  const pineZones = FOREST_ZONES.filter((fz) => fz.style === 'pine' || fz.style === 'mixed');
  const oakZones = FOREST_ZONES.filter((fz) => fz.style === 'oak' || fz.style === 'mixed');

  // 1a. Dense Pine Forest Groves (460 clustered pines)
  let attempts = 0;
  while (pinePlacements.length < 460 && attempts < 7200) {
    attempts++;
    const fz = pineZones[attempts % pineZones.length];
    const ang = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * 1.02;
    const lx = Math.cos(ang) * rad * fz.rx;
    const lz = Math.sin(ang) * rad * fz.rz;
    const cosR = Math.cos(-fz.rot);
    const sinR = Math.sin(-fz.rot);
    const x = fz.cx + lx * cosR - lz * sinR;
    const z = fz.cz + lx * sinR + lz * cosR;
    if (getDesertFactor(x, z) > 0.25) continue;
    const h = getTerrainHeight(x, z);
    const slope = getTerrainSlopeY(x, z);
    if (h < 2.4 || h > 27 || slope < 0.76) continue;
    if (!isClearForProp(x, z, 3.0)) continue;
    if (!isSpacedFromTrees(x, z, 20)) continue;
    pinePlacements.push({ x, y: h, z, scale: 0.85 + rng() * 0.58, rot: rng() * Math.PI * 2 });
  }

  // 1b. Scattered Island & Mountain Pines (up to 720 total pines)
  attempts = 0;
  while (pinePlacements.length < 720 && attempts < 5600) {
    attempts++;
    const angle = rng() * Math.PI * 2;
    const rad = 38 + Math.sqrt(rng()) * 585;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    if (getDesertFactor(x, z) > 0.3) continue;
    const h = getTerrainHeight(x, z);
    const slope = getTerrainSlopeY(x, z);
    if (h < 2.6 || h > 26 || slope < 0.78) continue;
    if (!isClearForProp(x, z, 3.0)) continue;
    if (!isSpacedFromTrees(x, z, 22)) continue;
    pinePlacements.push({ x, y: h, z, scale: 0.85 + rng() * 0.55, rot: rng() * Math.PI * 2 });
  }

  // 2a. Dense Oak Woodlands (270 clustered oaks)
  attempts = 0;
  while (oakPlacements.length < 270 && attempts < 5200) {
    attempts++;
    const fz = oakZones[attempts % oakZones.length];
    const ang = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * 1.02;
    const lx = Math.cos(ang) * rad * fz.rx;
    const lz = Math.sin(ang) * rad * fz.rz;
    const cosR = Math.cos(-fz.rot);
    const sinR = Math.sin(-fz.rot);
    const x = fz.cx + lx * cosR - lz * sinR;
    const z = fz.cz + lx * sinR + lz * cosR;
    if (getDesertFactor(x, z) > 0.25) continue;
    const h = getTerrainHeight(x, z);
    const slope = getTerrainSlopeY(x, z);
    if (h < 2.1 || h > 15 || slope < 0.83) continue;
    if (!isClearForProp(x, z, 3.2)) continue;
    if (!isSpacedFromTrees(x, z, 23)) continue;
    oakPlacements.push({ x, y: h, z, scale: 0.88 + rng() * 0.48, rot: rng() * Math.PI * 2 });
  }

  // 2b. Scattered Plains & Lakeshore Oaks (up to 420 total oaks)
  attempts = 0;
  while (oakPlacements.length < 420 && attempts < 4400) {
    attempts++;
    const angle = rng() * Math.PI * 2;
    const rad = 32 + Math.sqrt(rng()) * 555;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    if (getDesertFactor(x, z) > 0.25) continue;
    const h = getTerrainHeight(x, z);
    const slope = getTerrainSlopeY(x, z);
    if (h < 2.2 || h > 13.5 || slope < 0.85) continue;
    if (!isClearForProp(x, z, 3.2)) continue;
    if (!isSpacedFromTrees(x, z, 24)) continue;
    oakPlacements.push({ x, y: h, z, scale: 0.88 + rng() * 0.44, rot: rng() * Math.PI * 2 });
  }

  // Coastal, Lakeshore & Oasis Palm Trees (200 total)
  attempts = 0;
  while (palmPlacements.length < 200 && attempts < 4200) {
    attempts++;
    const angle = rng() * Math.PI * 2;
    const roll = rng();
    let x = 0;
    let z = 0;
    if (roll < 0.28) {
      const rad = 16 + rng() * 68;
      x = DESERT_CENTER.x + Math.cos(angle) * rad;
      z = DESERT_CENTER.z + Math.sin(angle) * rad;
    } else if (roll < 0.48) {
      const rad = 75 + rng() * 30;
      x = -102 + Math.cos(angle) * rad;
      z = 202 + Math.sin(angle) * rad;
    } else {
      const rad = 576 + rng() * 98;
      x = Math.cos(angle) * rad;
      z = Math.sin(angle) * rad;
    }
    const h = getTerrainHeight(x, z);
    if (h < 0.9 || h > 6.5) continue;
    if (!isClearForProp(x, z, 2.5)) continue;
    palmPlacements.push({ x, y: h, z, scale: 0.9 + rng() * 0.36, rot: rng() * Math.PI * 2 });
  }

  // Desert Saguaro Cacti (140 total)
  attempts = 0;
  while (cactusPlacements.length < 140 && attempts < 2800) {
    attempts++;
    const angle = rng() * Math.PI * 2;
    const rad = 22 + Math.sqrt(rng()) * 235;
    const x = DESERT_CENTER.x + Math.cos(angle) * rad;
    const z = DESERT_CENTER.z + Math.sin(angle) * rad;
    if (getDesertFactor(x, z) < 0.45) continue;
    const h = getTerrainHeight(x, z);
    const slope = getTerrainSlopeY(x, z);
    if (h < 2.0 || h > 15 || slope < 0.82) continue;
    if (!isClearForProp(x, z, 2.2)) continue;
    cactusPlacements.push({ x, y: h, z, scale: 0.85 + rng() * 0.45, rot: rng() * Math.PI * 2 });
  }

  // Trunks for Pine + Oak (with flared roots & side branch stub)
  const totalForestTrees = pinePlacements.length + oakPlacements.length;
  if (totalForestTrees > 0) {
    const mainTrunk = normalizeForMerge(new THREE.CylinderGeometry(0.27, 0.44, 3.5, 8));
    mainTrunk.translate(0, 1.75, 0);
    const rootFlare = normalizeForMerge(new THREE.CylinderGeometry(0.42, 0.68, 0.85, 7));
    rootFlare.translate(0, 0.42, 0);
    const branch = normalizeForMerge(new THREE.CylinderGeometry(0.11, 0.17, 1.25, 6));
    branch.rotateZ(-0.72);
    branch.translate(0.45, 2.65, 0.1);
    const trunkGeo = mergeGeometries([mainTrunk, rootFlare, branch], false)!;
    mainTrunk.dispose();
    rootFlare.dispose();
    branch.dispose();

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, totalForestTrees);
    trunkInst.castShadow = true;
    trunkInst.receiveShadow = true;
    disposables.geometries.push(trunkGeo);
    disposables.materials.push(trunkMat);

    const dummy = new THREE.Object3D();
    let tIdx = 0;
    for (const p of pinePlacements) {
      dummy.position.set(p.x, p.y - 0.15, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(tIdx++, dummy.matrix);
      cylinderColliders.push({
        x: p.x,
        z: p.z,
        radius: 0.46 * p.scale,
        minY: p.y - 1,
        maxY: p.y + 4.8 * p.scale,
        blocksBullets: true,
      });
    }
    for (const o of oakPlacements) {
      dummy.position.set(o.x, o.y - 0.15, o.z);
      dummy.rotation.set(0, o.rot, 0);
      dummy.scale.set(o.scale * 1.1, o.scale * 0.9, o.scale * 1.1);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(tIdx++, dummy.matrix);
      cylinderColliders.push({
        x: o.x,
        z: o.z,
        radius: 0.5 * o.scale,
        minY: o.y - 1,
        maxY: o.y + 4.2 * o.scale,
        blocksBullets: true,
      });
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    worldGroup.add(trunkInst);
  }

  // Pine 4-tier layered foliage (with alpine frosted snow-pine tint at high altitude)
  if (pinePlacements.length > 0) {
    const c1 = normalizeForMerge(new THREE.ConeGeometry(2.3, 3.4, 8));
    c1.translate(0, 3.6, 0);
    const c2 = normalizeForMerge(new THREE.ConeGeometry(1.85, 3.0, 8));
    c2.translate(0, 5.15, 0);
    const c3 = normalizeForMerge(new THREE.ConeGeometry(1.35, 2.5, 8));
    c3.translate(0, 6.55, 0);
    const c4 = normalizeForMerge(new THREE.ConeGeometry(0.85, 2.0, 8));
    c4.translate(0, 7.75, 0);
    const pineCanopyGeo = mergeGeometries([c1, c2, c3, c4], false)!;
    c1.dispose();
    c2.dispose();
    c3.dispose();
    c4.dispose();

    const pineCanopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.02 });
    const pineInst = new THREE.InstancedMesh(pineCanopyGeo, pineCanopyMat, pinePlacements.length);
    pineInst.castShadow = true;
    pineInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    pinePlacements.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.15, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      pineInst.setMatrixAt(idx, dummy.matrix);
      if (p.y > 12.5) {
        // Frosted alpine pine tint in northern mountains
        color.setHSL(0.45 + (rng() - 0.5) * 0.04, 0.25, 0.44 + rng() * 0.14);
      } else {
        color.setHSL(0.36 + (rng() - 0.5) * 0.05, 0.48, 0.24 + rng() * 0.09);
      }
      pineInst.setColorAt(idx, color);
    });
    pineInst.instanceMatrix.needsUpdate = true;
    if (pineInst.instanceColor) pineInst.instanceColor.needsUpdate = true;
    pineInst.computeBoundingSphere();
    worldGroup.add(pineInst);
    disposables.geometries.push(pineCanopyGeo);
    disposables.materials.push(pineCanopyMat);
  }

  // Oak fuller 5-cluster rounded canopies
  if (oakPlacements.length > 0) {
    const mLobe = normalizeForMerge(new THREE.IcosahedronGeometry(2.15, 1));
    mLobe.translate(0, 4.7, 0);
    const sA = normalizeForMerge(new THREE.IcosahedronGeometry(1.55, 1));
    sA.translate(1.25, 4.0, 0.6);
    const sB = normalizeForMerge(new THREE.IcosahedronGeometry(1.5, 1));
    sB.translate(-1.15, 4.05, -0.65);
    const sC = normalizeForMerge(new THREE.IcosahedronGeometry(1.35, 1));
    sC.translate(-0.7, 4.2, 1.05);
    const sD = normalizeForMerge(new THREE.IcosahedronGeometry(1.35, 1));
    sD.translate(0.65, 4.35, -1.0);
    const oakCanopyGeo = mergeGeometries([mLobe, sA, sB, sC, sD], false)!;
    mLobe.dispose();
    sA.dispose();
    sB.dispose();
    sC.dispose();
    sD.dispose();

    const oakMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.02 });
    const oakInst = new THREE.InstancedMesh(oakCanopyGeo, oakMat, oakPlacements.length);
    oakInst.castShadow = true;
    oakInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    oakPlacements.forEach((o, idx) => {
      dummy.position.set(o.x, o.y - 0.15, o.z);
      dummy.rotation.set(0, o.rot, 0);
      dummy.scale.setScalar(o.scale);
      dummy.updateMatrix();
      oakInst.setMatrixAt(idx, dummy.matrix);
      color.setHSL(0.27 + (rng() - 0.5) * 0.08, 0.54, 0.3 + rng() * 0.11);
      oakInst.setColorAt(idx, color);
    });
    oakInst.instanceMatrix.needsUpdate = true;
    if (oakInst.instanceColor) oakInst.instanceColor.needsUpdate = true;
    oakInst.computeBoundingSphere();
    worldGroup.add(oakInst);
    disposables.geometries.push(oakCanopyGeo);
    disposables.materials.push(oakMat);
  }

  // Palm Trees (Curved trunk + radiating fronds)
  if (palmPlacements.length > 0) {
    const p1 = normalizeForMerge(new THREE.CylinderGeometry(0.18, 0.32, 3.2, 7));
    p1.rotateZ(0.08);
    p1.translate(-0.1, 1.5, 0);
    const p2 = normalizeForMerge(new THREE.CylinderGeometry(0.14, 0.19, 2.8, 7));
    p2.rotateZ(0.18);
    p2.translate(-0.45, 4.2, 0);
    const palmTrunkGeo = mergeGeometries([p1, p2], false)!;
    p1.dispose();
    p2.dispose();

    const frondParts: THREE.BufferGeometry[] = [];
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2;
      const fg = normalizeForMerge(new THREE.ConeGeometry(0.45, 2.8, 5));
      fg.rotateZ(-Math.PI * 0.38);
      fg.rotateY(ang);
      fg.translate(-0.7 + Math.cos(ang) * 1.1, 5.3, Math.sin(ang) * 1.1);
      frondParts.push(fg);
    }
    const palmCrownGeo = mergeGeometries(frondParts, false)!;
    frondParts.forEach((g) => g.dispose());

    const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5836, roughness: 0.9 });
    const palmCrownMat = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.78 });
    const palmTrunkInst = new THREE.InstancedMesh(palmTrunkGeo, palmTrunkMat, palmPlacements.length);
    const palmCrownInst = new THREE.InstancedMesh(palmCrownGeo, palmCrownMat, palmPlacements.length);
    palmTrunkInst.castShadow = true;
    palmCrownInst.castShadow = true;

    const dummy = new THREE.Object3D();
    palmPlacements.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.15, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      palmTrunkInst.setMatrixAt(idx, dummy.matrix);
      palmCrownInst.setMatrixAt(idx, dummy.matrix);
      cylinderColliders.push({
        x: p.x,
        z: p.z,
        radius: 0.36 * p.scale,
        minY: p.y - 1,
        maxY: p.y + 5.5 * p.scale,
        blocksBullets: true,
      });
    });
    palmTrunkInst.instanceMatrix.needsUpdate = true;
    palmCrownInst.instanceMatrix.needsUpdate = true;
    palmTrunkInst.computeBoundingSphere();
    palmCrownInst.computeBoundingSphere();
    worldGroup.add(palmTrunkInst, palmCrownInst);
    disposables.geometries.push(palmTrunkGeo, palmCrownGeo);
    disposables.materials.push(palmTrunkMat, palmCrownMat);
  }

  // Desert Saguaro Cacti
  if (cactusPlacements.length > 0) {
    const stem = normalizeForMerge(new THREE.CapsuleGeometry(0.24, 2.4, 4, 8));
    stem.translate(0, 1.4, 0);
    const armL = normalizeForMerge(new THREE.CapsuleGeometry(0.16, 0.95, 4, 8));
    armL.translate(-0.55, 1.8, 0);
    const armLBase = normalizeForMerge(new THREE.CylinderGeometry(0.15, 0.15, 0.5, 6));
    armLBase.rotateZ(Math.PI / 2);
    armLBase.translate(-0.32, 1.35, 0);
    const armR = normalizeForMerge(new THREE.CapsuleGeometry(0.15, 0.8, 4, 8));
    armR.translate(0.52, 2.0, 0);
    const armRBase = normalizeForMerge(new THREE.CylinderGeometry(0.14, 0.14, 0.48, 6));
    armRBase.rotateZ(Math.PI / 2);
    armRBase.translate(0.3, 1.6, 0);
    const cactusGeo = mergeGeometries([stem, armL, armLBase, armR, armRBase], false)!;
    stem.dispose();
    armL.dispose();
    armLBase.dispose();
    armR.dispose();
    armRBase.dispose();

    const cactusMat = new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.85 });
    const cactusInst = new THREE.InstancedMesh(cactusGeo, cactusMat, cactusPlacements.length);
    cactusInst.castShadow = true;

    const dummy = new THREE.Object3D();
    cactusPlacements.forEach((c, idx) => {
      dummy.position.set(c.x, c.y - 0.1, c.z);
      dummy.rotation.set(0, c.rot, 0);
      dummy.scale.setScalar(c.scale);
      dummy.updateMatrix();
      cactusInst.setMatrixAt(idx, dummy.matrix);
      cylinderColliders.push({
        x: c.x,
        z: c.z,
        radius: 0.42 * c.scale,
        minY: c.y - 1,
        maxY: c.y + 3 * c.scale,
        blocksBullets: true,
      });
    });
    cactusInst.instanceMatrix.needsUpdate = true;
    cactusInst.computeBoundingSphere();
    worldGroup.add(cactusInst);
    disposables.geometries.push(cactusGeo);
    disposables.materials.push(cactusMat);
  }

  // --- BIOME ROCKS & BOULDERS ---
  const rockPlacements: { x: number; y: number; z: number; sx: number; sy: number; sz: number; rot: number; desert: boolean }[] = [];
  attempts = 0;
  while (rockPlacements.length < 175 && attempts < 3000) {
    attempts++;
    const angle = rng() * Math.PI * 2;
    const rad = 36 + Math.sqrt(rng()) * 600;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    const h = getTerrainHeight(x, z);
    if (h < 0.8) continue;
    if (!isClearForProp(x, z, 3.2)) continue;
    const baseScale = 1.1 + rng() * 1.65;
    rockPlacements.push({
      x,
      y: h,
      z,
      sx: baseScale * (0.9 + rng() * 0.4),
      sy: baseScale * (0.75 + rng() * 0.4),
      sz: baseScale * (0.9 + rng() * 0.4),
      rot: rng() * Math.PI * 2,
      desert: getDesertFactor(x, z) > 0.45,
    });
  }

  if (rockPlacements.length > 0) {
    const rMain = normalizeForMerge(new THREE.DodecahedronGeometry(1.15, 0));
    const rSideA = normalizeForMerge(new THREE.DodecahedronGeometry(0.75, 0));
    rSideA.translate(0.78, -0.28, 0.35);
    const rSideB = normalizeForMerge(new THREE.DodecahedronGeometry(0.65, 0));
    rSideB.translate(-0.68, -0.35, -0.3);
    const rockGeo = mergeGeometries([rMain, rSideA, rSideB], false)!;
    rMain.dispose();
    rSideA.dispose();
    rSideB.dispose();

    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.05,
      flatShading: true,
    });
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockPlacements.length);
    rockInst.castShadow = true;
    rockInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    rockPlacements.forEach((r, idx) => {
      dummy.position.set(r.x, r.y + r.sy * 0.32, r.z);
      dummy.rotation.set(rng() * 0.3, r.rot, rng() * 0.3);
      dummy.scale.set(r.sx, r.sy, r.sz);
      dummy.updateMatrix();
      rockInst.setMatrixAt(idx, dummy.matrix);
      if (r.desert) {
        const s = 0.56 + rng() * 0.14;
        color.setRGB(s * 1.15, s * 0.78, s * 0.52);
      } else {
        const s = 0.42 + rng() * 0.15;
        color.setRGB(s, s + 0.02, s + 0.06);
      }
      rockInst.setColorAt(idx, color);

      const rad = Math.max(r.sx, r.sz) * 0.95;
      cylinderColliders.push({
        x: r.x,
        z: r.z,
        radius: rad,
        minY: r.y - 1,
        maxY: r.y + r.sy * 1.3,
        blocksBullets: true,
      });
    });
    rockInst.instanceMatrix.needsUpdate = true;
    if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
    rockInst.computeBoundingSphere();
    worldGroup.add(rockInst);
    disposables.geometries.push(rockGeo);
    disposables.materials.push(rockMat);
  }

  // --- INSTANCED FOREST SHRUBS / UNDERGROWTH BUSHES ---
  {
    const shrubPlacements: { x: number; y: number; z: number; scale: number; rot: number }[] = [];
    attempts = 0;
    while (shrubPlacements.length < 360 && attempts < 4500) {
      attempts++;
      let x = 0;
      let z = 0;
      if (attempts <= 2800) {
        const fz = FOREST_ZONES[attempts % FOREST_ZONES.length];
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * 1.05;
        const lx = Math.cos(ang) * rad * fz.rx;
        const lz = Math.sin(ang) * rad * fz.rz;
        const cosR = Math.cos(-fz.rot);
        const sinR = Math.sin(-fz.rot);
        x = fz.cx + lx * cosR - lz * sinR;
        z = fz.cz + lx * sinR + lz * cosR;
      } else {
        const ang = rng() * Math.PI * 2;
        const rad = 32 + Math.sqrt(rng()) * 560;
        x = Math.cos(ang) * rad;
        z = Math.sin(ang) * rad;
      }
      if (getDesertFactor(x, z) > 0.25) continue;
      const h = getTerrainHeight(x, z);
      const slope = getTerrainSlopeY(x, z);
      if (h < 2.0 || h > 20 || slope < 0.8) continue;
      if (!isClearForProp(x, z, 2.4)) continue;
      shrubPlacements.push({ x, y: h, z, scale: 0.72 + rng() * 0.78, rot: rng() * Math.PI * 2 });
    }

    if (shrubPlacements.length > 0) {
      const sMain = normalizeForMerge(new THREE.IcosahedronGeometry(0.95, 1));
      sMain.translate(0, 0.55, 0);
      const sA = normalizeForMerge(new THREE.IcosahedronGeometry(0.68, 1));
      sA.translate(0.55, 0.42, 0.25);
      const sB = normalizeForMerge(new THREE.IcosahedronGeometry(0.62, 1));
      sB.translate(-0.5, 0.38, -0.25);
      const shrubGeo = mergeGeometries([sMain, sA, sB], false)!;
      sMain.dispose();
      sA.dispose();
      sB.dispose();

      const shrubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.0 });
      const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubPlacements.length);
      shrubInst.castShadow = true;
      shrubInst.receiveShadow = true;

      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      shrubPlacements.forEach((s, idx) => {
        dummy.position.set(s.x, s.y - 0.08, s.z);
        dummy.rotation.set(0, s.rot, 0);
        dummy.scale.set(s.scale, s.scale * 0.82, s.scale);
        dummy.updateMatrix();
        shrubInst.setMatrixAt(idx, dummy.matrix);
        const fInfo = getForestFactor(s.x, s.z);
        if (fInfo.style === 'pine') {
          color.setHSL(0.35 + rng() * 0.05, 0.48, 0.21 + rng() * 0.09);
        } else {
          color.setHSL(0.28 + rng() * 0.07, 0.54, 0.26 + rng() * 0.11);
        }
        shrubInst.setColorAt(idx, color);
      });
      shrubInst.instanceMatrix.needsUpdate = true;
      if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
      shrubInst.computeBoundingSphere();
      worldGroup.add(shrubInst);
      disposables.geometries.push(shrubGeo);
      disposables.materials.push(shrubMat);
    }
  }

  // --- INSTANCED ROADSIDE BOLLARDS & ROUNDABOUT LANDSCAPING ---
  {
    const postSpots: { x: number; y: number; z: number; yaw: number }[] = [];
    for (let i = 0; i < ROAD_SEGMENTS.length; i += 2) {
      const seg = ROAD_SEGMENTS[i];
      if (!seg.paved) continue;
      const mx = (seg.ax + seg.bx) * 0.5;
      const mz = (seg.az + seg.bz) * 0.5;
      if (getInlandWaterInfo(mx, mz).waterDepthFactor > 0.08) continue;
      if (
        getAirportPadFactor(mx, mz) > 0.15 ||
        getSmallAirstripPadFactor(mx, mz) > 0.15 ||
        getMilitaryPadFactor(mx, mz) > 0.15
      )
        continue;
      const dx = seg.bx - seg.ax;
      const dz = seg.bz - seg.az;
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len;
      const nz = dx / len;
      const sideOffset = seg.width * 0.5 + 1.35;
      const yaw = Math.atan2(dx, dz);
      for (const sgn of [-1, 1]) {
        const px = mx + nx * sideOffset * sgn;
        const pz = mz + nz * sideOffset * sgn;
        if (getRoadFactor(px, pz) > 0.65) continue;
        if (getInlandWaterInfo(px, pz).waterDepthFactor > 0.05) continue;
        let nearHouse = false;
        for (const hc of houseCenters) {
          if (Math.hypot(px - hc.x, pz - hc.z) < hc.radius + 1.8) {
            nearHouse = true;
            break;
          }
        }
        if (nearHouse) continue;
        const py = getTerrainHeight(px, pz);
        if (py > 1.2) {
          postSpots.push({ x: px, y: py, z: pz, yaw });
        }
      }
    }

    if (postSpots.length > 0) {
      const postBody = normalizeForMerge(new THREE.BoxGeometry(0.18, 0.92, 0.14));
      postBody.translate(0, 0.46, 0);
      const postCap = normalizeForMerge(new THREE.BoxGeometry(0.2, 0.14, 0.16));
      postCap.translate(0, 0.84, 0);
      const postGeo = mergeGeometries([postBody, postCap], false)!;
      postBody.dispose();
      postCap.dispose();

      const postMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.25 });
      const postInst = new THREE.InstancedMesh(postGeo, postMat, postSpots.length);
      postInst.castShadow = true;
      const dummy = new THREE.Object3D();
      postSpots.forEach((p, idx) => {
        dummy.position.set(p.x, p.y - 0.04, p.z);
        dummy.rotation.set(0, p.yaw, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        postInst.setMatrixAt(idx, dummy.matrix);
      });
      postInst.instanceMatrix.needsUpdate = true;
      postInst.computeBoundingSphere();
      worldGroup.add(postInst);
      disposables.geometries.push(postGeo);
      disposables.materials.push(postMat);
    }

    // --- CRISP 3D PROFILED ROAD RIBBONS & ROUNDABOUT CARRIAGEWAYS ---
    const createRoadSurfaceTexture = (kind: 'paved' | 'dirt'): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      if (kind === 'paved') {
        // Gravel/concrete outer shoulder bands U=[0..0.08] and [0.92..1.0]
        ctx.fillStyle = '#5c6470';
        ctx.fillRect(0, 0, 512, 512);
        // Inner asphalt carriageway U=[0.08..0.92]
        ctx.fillStyle = '#262f3b';
        ctx.fillRect(41, 0, 430, 512);

        // Tire-wear lane shading
        const leftWear = ctx.createLinearGradient(85, 0, 215, 0);
        leftWear.addColorStop(0, 'rgba(15, 23, 42, 0)');
        leftWear.addColorStop(0.5, 'rgba(15, 23, 42, 0.28)');
        leftWear.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = leftWear;
        ctx.fillRect(85, 0, 130, 512);

        const rightWear = ctx.createLinearGradient(297, 0, 427, 0);
        rightWear.addColorStop(0, 'rgba(15, 23, 42, 0)');
        rightWear.addColorStop(0.5, 'rgba(15, 23, 42, 0.28)');
        rightWear.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = rightWear;
        ctx.fillRect(297, 0, 130, 512);

        // Fine asphalt mineral aggregate noise
        for (let i = 0; i < 4200; i++) {
          const px = (i * 197 + (i % 13) * 7) % 512;
          const py = (i * 313 + (i % 11) * 9) % 512;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(226, 232, 240, 0.08)' : 'rgba(15, 23, 42, 0.18)';
          ctx.fillRect(px, py, 2, 2);
        }

        // Raised concrete curb bevel border
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(38, 0, 6, 512);
        ctx.fillRect(468, 0, 6, 512);

        // Crisp continuous white edge fog lines
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(50, 0, 9, 512);
        ctx.fillRect(453, 0, 9, 512);

        // Crisp dashed amber highway centerline (2 dashes per 12m tile)
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(251, 24, 10, 196);
        ctx.fillRect(251, 280, 10, 196);
      } else {
        // Earth verge shoulders U=[0..0.11] & [0.89..1.0]
        ctx.fillStyle = '#735c42';
        ctx.fillRect(0, 0, 512, 512);
        // Compacted sandy-ochre rural trail U=[0.11..0.89]
        ctx.fillStyle = '#9c8260';
        ctx.fillRect(56, 0, 400, 512);

        // Dual compacted tire ruts
        const rutL = ctx.createLinearGradient(115, 0, 210, 0);
        rutL.addColorStop(0, 'rgba(84, 62, 38, 0)');
        rutL.addColorStop(0.5, 'rgba(84, 62, 38, 0.42)');
        rutL.addColorStop(1, 'rgba(84, 62, 38, 0)');
        ctx.fillStyle = rutL;
        ctx.fillRect(115, 0, 95, 512);

        const rutR = ctx.createLinearGradient(302, 0, 397, 0);
        rutR.addColorStop(0, 'rgba(84, 62, 38, 0)');
        rutR.addColorStop(0.5, 'rgba(84, 62, 38, 0.42)');
        rutR.addColorStop(1, 'rgba(84, 62, 38, 0)');
        ctx.fillStyle = rutR;
        ctx.fillRect(302, 0, 95, 512);

        // Natural pebble & soil grain
        for (let i = 0; i < 3600; i++) {
          const px = (i * 223 + (i % 7) * 5) % 512;
          const py = (i * 281 + (i % 9) * 11) % 512;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(226, 206, 174, 0.14)' : 'rgba(72, 52, 30, 0.16)';
          ctx.fillRect(px, py, 2.5, 2.5);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      disposables.textures.push(tex);
      return tex;
    };

    const pavedRoadTex = createRoadSurfaceTexture('paved');
    const dirtRoadTex = createRoadSurfaceTexture('dirt');
    const pavedRoadMat = new THREE.MeshStandardMaterial({
      map: pavedRoadTex,
      roughness: 0.84,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const dirtRoadMat = new THREE.MeshStandardMaterial({
      map: dirtRoadTex,
      roughness: 0.94,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    disposables.materials.push(pavedRoadMat, dirtRoadMat);

    const buildRoadRibbonsGeometry = (targetPaved: boolean): THREE.BufferGeometry | null => {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      let vertBase = 0;

      const isBridgeInterior = (px: number, pz: number): boolean => {
        for (let b = 0; b < BRIDGE_CROSSINGS.length; b++) {
          const br = BRIDGE_CROSSINGS[b];
          const yaw = Math.atan2(br.bx - br.ax, br.bz - br.az);
          const bSin = Math.sin(yaw);
          const bCos = Math.cos(yaw);
          const dx = px - br.x;
          const dz = pz - br.z;
          const along = dx * bSin + dz * bCos;
          const across = Math.abs(dx * bCos - dz * bSin);
          if (Math.abs(along) < br.length * 0.45 && across < br.width * 0.72) {
            return true;
          }
        }
        return false;
      };

      const isInsideRoundabout = (px: number, pz: number): boolean => {
        for (let r = 0; r < ROUNDABOUTS.length; r++) {
          const rb = ROUNDABOUTS[r];
          if (Math.hypot(px - rb.cx, pz - rb.cz) < rb.outerRadius - 1.1) {
            return true;
          }
        }
        return false;
      };

      const computeBridgeApproachY = (px: number, pz: number, baseCrownY: number): number => {
        for (let b = 0; b < BRIDGE_CROSSINGS.length; b++) {
          const br = BRIDGE_CROSSINGS[b];
          const yaw = Math.atan2(br.bx - br.ax, br.bz - br.az);
          const bSin = Math.sin(yaw);
          const bCos = Math.cos(yaw);
          const dx = px - br.x;
          const dz = pz - br.z;
          const along = Math.abs(dx * bSin + dz * bCos);
          const across = Math.abs(dx * bCos - dz * bSin);
          const halfSpan = br.length * 0.5;
          if (along >= halfSpan * 0.86 && along < halfSpan + 6.5 && across < br.width * 0.72) {
            const blend = 1 - Math.max(0, Math.min(1, (along - halfSpan * 0.92) / 6.2));
            return baseCrownY * (1 - blend) + (br.deckY - 0.02) * blend;
          }
        }
        return baseCrownY;
      };

      for (const poly of ROAD_POLYLINES) {
        if (poly.paved !== targetPaved) continue;
        // Split polyline into contiguous dry, non-bridge, non-roundabout runs
        const runs: [number, number][][] = [];
        let curRun: [number, number][] = [];
        for (let pIdx = 0; pIdx < poly.points.length; pIdx++) {
          const [px, pz] = poly.points[pIdx];
          const blocked =
            getInlandWaterInfo(px, pz).waterDepthFactor >= 0.16 ||
            isBridgeInterior(px, pz) ||
            isInsideRoundabout(px, pz);
          if (!blocked) {
            curRun.push([px, pz]);
          } else if (curRun.length >= 2) {
            runs.push(curRun);
            curRun = [];
          } else {
            curRun = [];
          }
        }
        if (curRun.length >= 2) runs.push(curRun);

        const halfW = poly.width * 0.5;
        const shoulderW = poly.paved ? 1.4 : 1.05;

        for (const run of runs) {
          const nPts = run.length;
          const tangentsX = new Float32Array(nPts);
          const tangentsZ = new Float32Array(nPts);
          const crownYs = new Float32Array(nPts);
          const distV = new Float32Array(nPts);

          let accumDist = 0;
          for (let i = 0; i < nPts; i++) {
            const prev = run[Math.max(0, i - 1)];
            const next = run[Math.min(nPts - 1, i + 1)];
            const tx = next[0] - prev[0];
            const tz = next[1] - prev[1];
            const tLen = Math.hypot(tx, tz) || 1;
            tangentsX[i] = tx / tLen;
            tangentsZ[i] = tz / tLen;
            if (i > 0) {
              accumDist += Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]);
            }
            distV[i] = accumDist / 12.0;

            const px = run[i][0];
            const pz = run[i][1];
            const nx = -tangentsZ[i];
            const nz = tangentsX[i];
            const hC = getTerrainHeight(px, pz);
            const hL = getTerrainHeight(px - nx * halfW, pz - nz * halfW);
            const hR = getTerrainHeight(px + nx * halfW, pz + nz * halfW);
            const baseCrown = Math.max(hC, (hL + hR) * 0.5 + 0.04) + 0.11;
            crownYs[i] = computeBridgeApproachY(px, pz, baseCrown);
          }

          // Smooth crown heights longitudinally so road deck rides cleanly over terrain triangles
          if (nPts > 3) {
            const smoothed = new Float32Array(crownYs);
            for (let i = 1; i < nPts - 1; i++) {
              const hC = getTerrainHeight(run[i][0], run[i][1]);
              const avg = crownYs[i - 1] * 0.25 + crownYs[i] * 0.5 + crownYs[i + 1] * 0.25;
              smoothed[i] = Math.max(avg, hC + 0.08);
            }
            crownYs.set(smoothed);
          }

          // 5-column profiled cross-section: [leftApron, leftEdge, centerCrown, rightEdge, rightApron]
          const cols = 5;
          for (let i = 0; i < nPts; i++) {
            const px = run[i][0];
            const pz = run[i][1];
            const nx = -tangentsZ[i];
            const nz = tangentsX[i];
            const cy = crownYs[i];
            const hOuterL = getTerrainHeight(px - nx * (halfW + shoulderW), pz - nz * (halfW + shoulderW));
            const hOuterR = getTerrainHeight(px + nx * (halfW + shoulderW), pz + nz * (halfW + shoulderW));

            const offsets = [-(halfW + shoulderW), -halfW, 0, halfW, halfW + shoulderW];
            const ys = [
              Math.min(cy - 0.16, hOuterL - 0.24),
              cy - 0.015,
              cy + 0.03,
              cy - 0.015,
              Math.min(cy - 0.16, hOuterR - 0.24),
            ];
            const us = [0.0, 0.08, 0.5, 0.92, 1.0];

            for (let c = 0; c < cols; c++) {
              positions.push(px + nx * offsets[c], ys[c], pz + nz * offsets[c]);
              uvs.push(us[c], distV[i]);
            }
          }

          for (let i = 0; i < nPts - 1; i++) {
            const r0 = vertBase + i * cols;
            const r1 = vertBase + (i + 1) * cols;
            for (let c = 0; c < cols - 1; c++) {
              const a = r0 + c;
              const b = r0 + c + 1;
              const cNext = r1 + c + 1;
              const d = r1 + c;
              indices.push(a, b, cNext, a, cNext, d);
            }
          }
          vertBase += nPts * cols;
        }
      }

      if (indices.length === 0) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      return geo;
    };

    const pavedRoadGeo = buildRoadRibbonsGeometry(true);
    if (pavedRoadGeo) {
      const pavedMesh = new THREE.Mesh(pavedRoadGeo, pavedRoadMat);
      pavedMesh.receiveShadow = true;
      pavedMesh.castShadow = false;
      worldGroup.add(pavedMesh);
      disposables.geometries.push(pavedRoadGeo);
    }

    const dirtRoadGeo = buildRoadRibbonsGeometry(false);
    if (dirtRoadGeo) {
      const dirtMesh = new THREE.Mesh(dirtRoadGeo, dirtRoadMat);
      dirtMesh.receiveShadow = true;
      dirtMesh.castShadow = false;
      worldGroup.add(dirtMesh);
      disposables.geometries.push(dirtRoadGeo);
    }

    // 3D Profiled Roundabout Carriageway Rings, Crosswalks & Central Monuments
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85, metalness: 0.08 });
    const lawnMat = new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.9 });
    const planterMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.2 });
    const crosswalkMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    disposables.materials.push(curbMat, lawnMat, planterMat, crosswalkMat);

    const crosswalkParts: THREE.BufferGeometry[] = [];
    for (const rb of ROUNDABOUTS) {
      const ry = getTerrainHeight(rb.cx, rb.cz);

      // Build continuous radial ring road mesh
      const segs = 40;
      const rInApron = Math.max(0.5, rb.innerRadius + 0.15);
      const rInEdge = rb.innerRadius + 0.45;
      const rMid = (rb.innerRadius + rb.outerRadius) * 0.5;
      const rOutEdge = rb.outerRadius;
      const rOutApron = rb.outerRadius + 1.25;
      const radii = [rInApron, rInEdge, rMid, rOutEdge, rOutApron];
      const us = [0.0, 0.08, 0.5, 0.92, 1.0];
      const ringPos: number[] = [];
      const ringUv: number[] = [];
      const ringIdx: number[] = [];

      for (let s = 0; s <= segs; s++) {
        const theta = (s / segs) * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const vCoord = ((rMid * theta) / 12.0);
        const hMid = getTerrainHeight(rb.cx + cosT * rMid, rb.cz + sinT * rMid);
        const hOut = getTerrainHeight(rb.cx + cosT * rOutApron, rb.cz + sinT * rOutApron);
        const baseY = Math.max(ry, hMid) + 0.13;
        const ys = [baseY - 0.14, baseY, baseY + 0.03, baseY, Math.min(baseY - 0.16, hOut - 0.22)];
        for (let c = 0; c < 5; c++) {
          ringPos.push(rb.cx + cosT * radii[c], ys[c], rb.cz + sinT * radii[c]);
          ringUv.push(us[c], vCoord);
        }
      }
      for (let s = 0; s < segs; s++) {
        const row0 = s * 5;
        const row1 = (s + 1) * 5;
        for (let c = 0; c < 4; c++) {
          const a = row0 + c;
          const b = row0 + c + 1;
          const cNext = row1 + c + 1;
          const d = row1 + c;
          ringIdx.push(a, d, cNext, a, cNext, b);
        }
      }
      const ringGeo = new THREE.BufferGeometry();
      ringGeo.setAttribute('position', new THREE.Float32BufferAttribute(ringPos, 3));
      ringGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ringUv, 2));
      ringGeo.setIndex(ringIdx);
      ringGeo.computeVertexNormals();
      ringGeo.computeBoundingSphere();
      const ringMesh = new THREE.Mesh(ringGeo, rb.paved ? pavedRoadMat : dirtRoadMat);
      ringMesh.receiveShadow = true;
      ringMesh.castShadow = false;
      worldGroup.add(ringMesh);
      disposables.geometries.push(ringGeo);

      if (rb.paved) {
        const stripeGeo = new THREE.BoxGeometry(2.3, 0.04, 0.65);
        for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
          for (let st = -2.4; st <= 2.4; st += 1.2) {
            const cosA = Math.cos(ang);
            const sinA = Math.sin(ang);
            const radD = rb.outerRadius - 0.8;
            const wx = rb.cx + cosA * radD - sinA * st;
            const wz = rb.cz + sinA * radD + cosA * st;
            const wy = Math.max(ry, getTerrainHeight(wx, wz)) + 0.145;
            const g = normalizeForMerge(stripeGeo);
            g.rotateY(-ang);
            g.translate(wx, wy, wz);
            crosswalkParts.push(g);
          }
        }
        stripeGeo.dispose();
      }

      const curbGeo = new THREE.CylinderGeometry(rb.innerRadius + 0.45, rb.innerRadius + 0.65, 0.38, 24);
      const lawnGeo = new THREE.CylinderGeometry(rb.innerRadius - 0.1, rb.innerRadius - 0.1, 0.42, 24);
      const monumentGeo = new THREE.CylinderGeometry(0.45, 0.85, 1.35, 8);
      disposables.geometries.push(curbGeo, lawnGeo, monumentGeo);
      const curbMesh = new THREE.Mesh(curbGeo, curbMat);
      curbMesh.position.set(rb.cx, ry + 0.18, rb.cz);
      curbMesh.receiveShadow = true;
      const lawnMesh = new THREE.Mesh(lawnGeo, lawnMat);
      lawnMesh.position.set(rb.cx, ry + 0.21, rb.cz);
      lawnMesh.receiveShadow = true;
      const monMesh = new THREE.Mesh(monumentGeo, planterMat);
      monMesh.position.set(rb.cx, ry + 0.9, rb.cz);
      monMesh.castShadow = true;
      worldGroup.add(curbMesh, lawnMesh, monMesh);
      cylinderColliders.push({
        x: rb.cx,
        z: rb.cz,
        radius: 0.88,
        minY: ry - 0.5,
        maxY: ry + 2.2,
        blocksBullets: true,
      });
    }

    if (crosswalkParts.length > 0) {
      const mergedCrosswalks = mergeGeometries(crosswalkParts, false)!;
      for (const p of crosswalkParts) p.dispose();
      const cwMesh = new THREE.Mesh(mergedCrosswalks, crosswalkMat);
      cwMesh.receiveShadow = true;
      worldGroup.add(cwMesh);
      disposables.geometries.push(mergedCrosswalks);
    }
  }

  // --- INSTANCED MEADOW GRASS, FOREST FERNS & DESERT SCRUB TUFTS (doubled!) ---
  {
    const tuftPlacements: { x: number; y: number; z: number; scale: number; rot: number; desert: boolean; forest: boolean }[] = [];
    attempts = 0;
    while (tuftPlacements.length < 1280 && attempts < 7500) {
      attempts++;
      let x = 0;
      let z = 0;
      if (attempts <= 3200) {
        const fz = FOREST_ZONES[attempts % FOREST_ZONES.length];
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * 1.08;
        const lx = Math.cos(ang) * rad * fz.rx;
        const lz = Math.sin(ang) * rad * fz.rz;
        const cosR = Math.cos(-fz.rot);
        const sinR = Math.sin(-fz.rot);
        x = fz.cx + lx * cosR - lz * sinR;
        z = fz.cz + lx * sinR + lz * cosR;
      } else {
        const angle = rng() * Math.PI * 2;
        const rad = 22 + Math.sqrt(rng()) * 610;
        x = Math.cos(angle) * rad;
        z = Math.sin(angle) * rad;
      }
      const h = getTerrainHeight(x, z);
      const slope = getTerrainSlopeY(x, z);
      if (h < 1.9 || h > 18 || slope < 0.84) continue;
      if (
        getRoadFactor(x, z) > 0.16 ||
        getAirportPadFactor(x, z) > 0.1 ||
        getSmallAirstripPadFactor(x, z) > 0.1 ||
        getMilitaryPadFactor(x, z) > 0.1 ||
        getGasStationPadFactor(x, z) > 0.1 ||
        getInlandWaterInfo(x, z).waterDepthFactor > 0.05
      ) {
        continue;
      }
      tuftPlacements.push({
        x,
        y: h,
        z,
        scale: 0.78 + rng() * 0.75,
        rot: rng() * Math.PI * 2,
        desert: getDesertFactor(x, z) > 0.45,
        forest: getForestFactor(x, z).factor > 0.25,
      });
    }

    if (tuftPlacements.length > 0) {
      const b1 = normalizeForMerge(new THREE.ConeGeometry(0.18, 0.72, 4));
      b1.rotateZ(0.24);
      b1.translate(0.14, 0.34, 0);
      const b2 = normalizeForMerge(new THREE.ConeGeometry(0.16, 0.65, 4));
      b2.rotateZ(-0.26);
      b2.translate(-0.12, 0.3, 0.08);
      const b3 = normalizeForMerge(new THREE.ConeGeometry(0.15, 0.58, 4));
      b3.rotateX(0.22);
      b3.translate(0, 0.28, -0.14);
      const tuftGeo = mergeGeometries([b1, b2, b3], false)!;
      b1.dispose();
      b2.dispose();
      b3.dispose();

      const tuftMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.0 });
      const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftPlacements.length);
      tuftInst.castShadow = false;
      tuftInst.receiveShadow = true;

      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      tuftPlacements.forEach((t, idx) => {
        dummy.position.set(t.x, t.y - 0.05, t.z);
        dummy.rotation.set(0, t.rot, 0);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        tuftInst.setMatrixAt(idx, dummy.matrix);
        if (t.desert) {
          color.setHSL(0.11 + rng() * 0.05, 0.42, 0.44 + rng() * 0.1);
        } else if (t.forest) {
          color.setHSL(0.32 + rng() * 0.06, 0.54, 0.22 + rng() * 0.1);
        } else {
          color.setHSL(0.26 + rng() * 0.07, 0.52, 0.32 + rng() * 0.12);
        }
        tuftInst.setColorAt(idx, color);
      });
      tuftInst.instanceMatrix.needsUpdate = true;
      if (tuftInst.instanceColor) tuftInst.instanceColor.needsUpdate = true;
      tuftInst.computeBoundingSphere();
      worldGroup.add(tuftInst);
      disposables.geometries.push(tuftGeo);
      disposables.materials.push(tuftMat);
    }
  }

  // --- INITIAL GROUND LOOT (scaled for 1.8x map + guaranteed Shotguns & Snipers) ---
  let nextLootId = 1;
  const rarities: Rarity[] = ['common', 'common', 'uncommon', 'uncommon', 'rare', 'epic', 'legendary'];

  const curatedWeapons: { x: number; z: number; id: WeaponId; rarity: Rarity }[] = [
    { x: 6, z: 10, id: 'bolt_carbine', rarity: 'rare' },
    { x: -8, z: 12, id: 'thunder_shotgun', rarity: 'rare' },
    { x: 10, z: -12, id: 'tactical_shotgun', rarity: 'uncommon' },
    { x: 82, z: -60, id: 'bolt_carbine', rarity: 'epic' },
    { x: -198, z: -26, id: 'thunder_shotgun', rarity: 'epic' },
    { x: -336, z: -272, id: 'bolt_carbine', rarity: 'legendary' },
    { x: 358, z: 12, id: 'bolt_carbine', rarity: 'epic' },
    { x: 225, z: -236, id: 'tactical_shotgun', rarity: 'rare' },
    { x: 230, z: 292, id: 'thunder_shotgun', rarity: 'rare' },
    { x: -30, z: 130, id: 'bolt_carbine', rarity: 'rare' },
  ];
  if (!airOnly) {
    for (const cw of curatedWeapons) {
      let wy = getTerrainHeight(cw.x, cw.z);
      for (const slab of floorSlabs) {
        if (cw.x >= slab.minX && cw.x <= slab.maxX && cw.z >= slab.minZ && cw.z <= slab.maxZ) {
          wy = Math.max(wy, slab.topY);
        }
      }
      const mesh = createLootMesh('weapon', cw.id, cw.rarity);
      mesh.position.set(cw.x, wy, cw.z);
      worldGroup.add(mesh);
      lootPickups.push({
        uid: nextLootId++,
        type: 'weapon',
        weaponId: cw.id,
        rarity: cw.rarity,
        amount: 1,
        x: cw.x,
        y: wy,
        z: cw.z,
        mesh,
        collected: false,
        spawnTime: 0,
      });
    }
  }

  // Extra fuel cans near Airport, Military Base, Bourg-Soleil, Port-Écume, Quartier Central & Ferme du Val
  const extraFuelSpots = [
    { x: 360, z: -42 },
    { x: 360, z: 68 },
    { x: 358, z: 120 },
    { x: -332, z: -276 },
    { x: -188, z: -32 },
    { x: -14, z: 454 },
    { x: 86, z: -58 },
    { x: 228, z: 300 },
  ];
  if (!noVehicles) {
    for (const fs of extraFuelSpots) {
      const fy = getTerrainHeight(fs.x, fs.z);
      const fcMesh = createLootMesh('fuel_can');
      fcMesh.position.set(fs.x, fy, fs.z);
      worldGroup.add(fcMesh);
      lootPickups.push({
        uid: nextLootId++,
        type: 'fuel_can',
        amount: 1,
        x: fs.x,
        y: fy,
        z: fs.z,
        mesh: fcMesh,
        collected: false,
        spawnTime: 0,
      });
    }
  }

  const randomLootCount = airOnly ? 24 : 118;
  for (let i = 0; i < randomLootCount; i++) {
    let lx = 0;
    let lz = 0;
    if (i < (airOnly ? 12 : 60)) {
      const poi = POIS[i % POIS.length];
      const ang = rng() * Math.PI * 2;
      const d = 6 + rng() * (poi.radius * 0.62);
      lx = poi.x + Math.cos(ang) * d;
      lz = poi.z + Math.sin(ang) * d;
    } else {
      const ang = rng() * Math.PI * 2;
      const d = 32 + Math.sqrt(rng()) * 575;
      lx = Math.cos(ang) * d;
      lz = Math.sin(ang) * d;
    }
    const ly = getTerrainHeight(lx, lz);
    if (ly < 1.1) continue;

    let finalY = ly;
    for (const slab of floorSlabs) {
      if (lx >= slab.minX && lx <= slab.maxX && lz >= slab.minZ && lz <= slab.maxZ) {
        finalY = Math.max(finalY, slab.topY);
      }
    }

    const roll = rng();
    let type: LootType = 'weapon';
    let weaponId: WeaponId | undefined;
    let rarity: Rarity | undefined;
    let amount = 1;

    if (airOnly) {
      if (roll < 0.45) {
        type = 'fuel_can';
        amount = 1;
      } else if (roll < 0.72) {
        type = 'shield';
        amount = 35;
      } else {
        type = 'medkit';
        amount = 40;
      }
    } else if (roll < (noVehicles ? 0.58 : 0.52)) {
      type = 'weapon';
      weaponId = WEAPON_IDS[Math.floor(rng() * WEAPON_IDS.length)];
      rarity = rarities[Math.floor(rng() * rarities.length)];
    } else if (roll < (noVehicles ? 0.8 : 0.72)) {
      type = 'shield';
      amount = 35;
    } else if (noVehicles || roll < 0.9) {
      type = 'medkit';
      amount = 40;
    } else {
      type = 'fuel_can';
      amount = 1;
    }

    const mesh = createLootMesh(type, weaponId, rarity);
    mesh.position.set(lx, finalY, lz);
    worldGroup.add(mesh);
    lootPickups.push({
      uid: nextLootId++,
      type,
      weaponId,
      rarity,
      amount,
      x: lx,
      y: finalY,
      z: lz,
      mesh,
      collected: false,
      spawnTime: 0,
    });
  }

  return {
    worldGroup,
    boxColliders,
    cylinderColliders,
    floorSlabs,
    chests,
    lootPickups,
    vehicles,
    gasStations,
    houseCenters,
    disposables,
  };
}
