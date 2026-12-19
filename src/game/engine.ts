import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SoundEngine } from './audio';
import {
  type BotEntity,
  type BotShotEvent,
  disposeSharedBotGliderAssets,
  spawnBots,
  updateBots,
} from './botAI';
import {
  animateCharacterRig,
  type CharacterRig,
  createCharacterRig,
  disposeSharedCharacterAssets,
  setRigWeaponVisual,
  triggerRigMuzzleFlash,
} from './characterModel';
import {
  getWalkableGroundY,
  raycastEnvironment,
  resolveHorizontalCollisions,
} from './physics';
import {
  createTerrainMesh,
  getNearestPOIName,
  getTerrainHeight,
  ISLAND_PLAYABLE_RADIUS,
  WATER_LEVEL,
} from './terrain';
import {
  AIR_COMBAT_BOT_OPTIONS,
  type AirCockpitHudState,
  type AirCockpitTargetBlip,
  type AirRadarBlip,
  type AirplaneVariant,
  BATTLE_ROYALE_BOT_OPTIONS,
  type BotCountOption,
  type CharacterSkinId,
  type ChestEntity,
  type GameMode,
  type GamePhase,
  getAirplaneClassMeta,
  type GraphicsQuality,
  type HudSnapshot,
  type InteractionPrompt,
  type KillFeedEntry,
  type LastMatchResult,
  type LootPickup,
  type MatchStats,
  type PlayerDropState,
  type Rarity,
  type StormState,
  type VehicleEntity,
  type WeaponId,
  type WeaponSlot,
} from './types';
import { createAirplaneEntity, disposeSharedVehicleAssets } from './vehicles';
import {
  createWeaponSlot,
  getWeaponDamage,
  getWeaponScore,
  RARITY_LABELS,
  WEAPON_SPECS,
} from './weapons';
import { buildWorld, createLootMesh, type WorldData } from './worldBuilder';

const DEFAULT_BOTS: BotCountOption = 50;
const MAX_TRACERS = 480;
const MAX_PARTICLES = 150;
const AIR_LOCK_REQUIRED_SEC = 10.0;
const AIR_HOMING_COOLDOWN_SEC = 15.0;
const AIR_COMBAT_LASER_RANGE = 100;
const AIR_COMBAT_MAX_CLIMB_RAD = 1.32;
const AIR_COMBAT_MAX_DIVE_RAD = -1.32;
const AIR_IMMELMANN_DURATION_SEC = 1.75;
const AIR_CHANDELLE_DURATION_SEC = 2.15;
const AIR_IMMELMANN_COOLDOWN_SEC = 0.65;

interface ActiveProjectile {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  distTraveled: number;
  maxRange: number;
  damage: number;
  shooterId: number; // 0 = player, >0 = bot id
  shooterName: string;
  weaponId: WeaponId;
  isRocket: boolean;
  weaponLabel?: string;
  homingTargetVehicleUid?: number | null;
  mesh: THREE.Mesh;
}

interface BurstParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
}

interface StormPhaseRule {
  waitSec: number;
  shrinkSec: number;
  targetRadius: number;
  dps: number;
}

const STORM_PHASES: StormPhaseRule[] = [
  { waitSec: 25, shrinkSec: 32, targetRadius: 510, dps: 2 },
  { waitSec: 20, shrinkSec: 28, targetRadius: 330, dps: 3 },
  { waitSec: 16, shrinkSec: 25, targetRadius: 200, dps: 5 },
  { waitSec: 14, shrinkSec: 22, targetRadius: 110, dps: 8 },
  { waitSec: 10, shrinkSec: 18, targetRadius: 48, dps: 12 },
  { waitSec: 8, shrinkSec: 16, targetRadius: 14, dps: 18 },
];

// Pre-allocated math helpers (Zero GC in render loop)
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _aimOrigin = new THREE.Vector3();
const _aimTarget = new THREE.Vector3();
const _muzzlePos = new THREE.Vector3();
const _shotDir = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _pivotPos = new THREE.Vector3();
const _quatTmp = new THREE.Quaternion();
const _upVec = new THREE.Vector3(0, 1, 0);
const _zAxis = new THREE.Vector3(0, 0, 1);
const _lookAtTmp = new THREE.Vector3();
const _vehPosTmp = new THREE.Vector3();
const _projTmp = new THREE.Vector3();
const _cockpitEye = new THREE.Vector3();
const _cockpitLook = new THREE.Vector3();
const _cockpitUp = new THREE.Vector3();
const _homingDesiredDir = new THREE.Vector3();
const _airPlayerFwd = new THREE.Vector3();

function isRendererSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createSkyDome(): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#184e99');
  grad.addColorStop(0.42, '#4d98df');
  grad.addColorStop(0.68, '#b5dcf2');
  grad.addColorStop(1.0, '#d8ecf6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Warm sun glow & disc aligned roughly with directional sun azimuth
  const sunX = 330;
  const sunY = 74;
  const sunHalo = ctx.createRadialGradient(sunX, sunY, 3, sunX, sunY, 58);
  sunHalo.addColorStop(0.0, 'rgba(255, 252, 232, 0.96)');
  sunHalo.addColorStop(0.14, 'rgba(255, 240, 195, 0.65)');
  sunHalo.addColorStop(0.45, 'rgba(255, 224, 165, 0.22)');
  sunHalo.addColorStop(1.0, 'rgba(255, 224, 165, 0)');
  ctx.fillStyle = sunHalo;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.SphereGeometry(2650, 28, 18);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false });
  return new THREE.Mesh(geo, mat);
}

function normCloudGeo(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.getAttribute('uv')) {
    const count = g.getAttribute('position').count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  return g;
}

function createCloudsInstancedMesh(): THREE.InstancedMesh {
  const puffA = normCloudGeo(new THREE.SphereGeometry(14, 10, 8));
  puffA.scale(1.6, 0.72, 1.1);
  const puffB = normCloudGeo(new THREE.SphereGeometry(11, 10, 8));
  puffB.scale(1.3, 0.7, 1.0);
  puffB.translate(14, -2, 2);
  const puffC = normCloudGeo(new THREE.SphereGeometry(10, 10, 8));
  puffC.scale(1.2, 0.68, 1.0);
  puffC.translate(-13, -2.5, -2);
  const puffD = normCloudGeo(new THREE.SphereGeometry(9, 10, 8));
  puffD.scale(1.25, 0.65, 1.1);
  puffD.translate(2, 4.5, -3);

  const mergedCloud = mergeGeometries([puffA, puffB, puffC, puffD], false)!;
  puffA.dispose();
  puffB.dispose();
  puffC.dispose();
  puffD.dispose();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.0,
    transparent: true,
    opacity: 0.88,
  });
  const count = 38;
  const inst = new THREE.InstancedMesh(mergedCloud, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (i % 3) * 0.4;
    const rad = 190 + (i % 5) * 165;
    dummy.position.set(
      Math.cos(ang) * rad,
      134 + (i % 4) * 16,
      Math.sin(ang) * rad,
    );
    dummy.rotation.set(0, ang, 0);
    const s = 0.85 + (i % 4) * 0.3;
    dummy.scale.set(s, s * 0.75, s);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.computeBoundingSphere();
  return inst;
}

interface BattleBusVisuals {
  group: THREE.Group;
  fans: THREE.Object3D[];
  flames: THREE.Mesh[];
  beacon: THREE.Object3D;
}

function createBattleBusMesh(): BattleBusVisuals {
  const bus = new THREE.Group();
  const fans: THREE.Object3D[] = [];
  const flames: THREE.Mesh[] = [];

  const blueMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.24,
    metalness: 0.42,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });
  const yellowMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.28,
    metalness: 0.32,
    clearcoat: 0.65,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.52,
    metalness: 0.55,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e2a47,
    emissive: 0x0284c7,
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.82,
    clearcoat: 1.0,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.05,
    roughness: 0.15,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const amberBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.0,
    roughness: 0.15,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88, metalness: 0.05 });
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.68,
  });
  const flameInnerMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.92,
  });
  const burnerMat = new THREE.MeshBasicMaterial({
    color: 0xfb923c,
    transparent: true,
    opacity: 0.9,
  });

  // 1. Sculpted Armored Battle Bus Body (+Z forward)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-4.85, 0.36);
  hullShape.lineTo(5.35, 0.36);
  hullShape.lineTo(5.68, 0.82); // angled front bumper nose
  hullShape.lineTo(5.48, 1.48); // front hood edge
  hullShape.lineTo(4.25, 1.62); // hood cowl
  hullShape.lineTo(3.45, 2.74); // raked panoramic windshield
  hullShape.lineTo(-4.45, 2.74); // long roof deck
  hullShape.lineTo(-4.95, 2.15); // tapered rear
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 3.16,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  hullGeo.translate(0, 0, -1.58);
  hullGeo.rotateY(-Math.PI / 2);
  const hullMesh = new THREE.Mesh(hullGeo, blueMat);
  bus.add(hullMesh);

  // Lower armored side skirts & front bullbar
  const skirtGeo = new THREE.BoxGeometry(3.44, 0.32, 10.35);
  const skirt = new THREE.Mesh(skirtGeo, darkMat);
  skirt.position.set(0, 0.42, 0.25);
  const bullBarGeo = new THREE.BoxGeometry(3.25, 0.62, 0.34);
  const bullBar = new THREE.Mesh(bullBarGeo, chromeMat);
  bullBar.position.set(0, 0.72, 5.78);
  const grilleGeo = new THREE.BoxGeometry(2.25, 0.56, 0.14);
  const grille = new THREE.Mesh(grilleGeo, darkMat);
  grille.position.set(0, 1.06, 5.62);
  bus.add(skirt, bullBar, grille);

  // Signature twin yellow racing stripes along chassis & hood
  const stripeGeo = new THREE.BoxGeometry(3.46, 0.26, 9.75);
  const stripe = new THREE.Mesh(stripeGeo, yellowMat);
  stripe.position.set(0, 1.24, -0.15);
  const roofTrimGeo = new THREE.BoxGeometry(3.38, 0.14, 7.95);
  const roofTrim = new THREE.Mesh(roofTrimGeo, yellowMat);
  roofTrim.position.set(0, 2.82, -0.5);
  bus.add(stripe, roofTrim);

  // Panoramic recessed front windshield & side passenger windows + mullions
  const windshieldGeo = new THREE.BoxGeometry(2.96, 0.96, 0.18);
  const windshield = new THREE.Mesh(windshieldGeo, glassMat);
  windshield.position.set(0, 2.15, 3.88);
  windshield.rotation.x = -0.62;
  bus.add(windshield);

  const sideWinGeo = new THREE.BoxGeometry(3.42, 0.78, 7.15);
  const sideWin = new THREE.Mesh(sideWinGeo, glassMat);
  sideWin.position.set(0, 2.08, -0.45);
  bus.add(sideWin);

  const mullionGeo = new THREE.BoxGeometry(3.46, 0.84, 0.14);
  for (let mz = -3.4; mz <= 2.6; mz += 1.2) {
    const mullion = new THREE.Mesh(mullionGeo, blueMat);
    mullion.position.set(0, 2.08, mz);
    bus.add(mullion);
  }

  // Headlights, Taillights & Roof Marker Lights
  const lightGeo = new THREE.BoxGeometry(0.46, 0.22, 0.14);
  for (const sx of [-1.22, 1.22]) {
    const hl = new THREE.Mesh(lightGeo, headlightMat);
    hl.position.set(sx, 1.08, 5.64);
    const tl = new THREE.Mesh(lightGeo, taillightMat);
    tl.position.set(sx, 1.12, -4.96);
    bus.add(hl, tl);
  }

  // Rear Spoiler Wing
  const wingGeo = new THREE.BoxGeometry(3.56, 0.12, 0.72);
  const wing = new THREE.Mesh(wingGeo, yellowMat);
  wing.position.set(0, 3.08, -4.65);
  wing.rotation.x = 0.14;
  const wingStrutGeo = new THREE.BoxGeometry(0.14, 0.38, 0.34);
  for (const sx of [-1.15, 1.15]) {
    const ws = new THREE.Mesh(wingStrutGeo, darkMat);
    ws.position.set(sx, 2.86, -4.55);
    bus.add(ws);
  }
  bus.add(wing);

  // Tucked Landing Wheels in Lower Arches
  const wheelTireGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.42, 14);
  wheelTireGeo.rotateZ(Math.PI / 2);
  const wheelRimGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.45, 10);
  wheelRimGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-1.62, 3.15],
    [1.62, 3.15],
    [-1.62, -2.75],
    [1.62, -2.75],
  ]) {
    const tire = new THREE.Mesh(wheelTireGeo, tireMat);
    tire.position.set(wx, 0.22, wz);
    const rim = new THREE.Mesh(wheelRimGeo, chromeMat);
    rim.position.set(wx, 0.22, wz);
    bus.add(tire, rim);
  }

  // Roof Utility Rack, Rotating Strobe Beacon & Antenna
  const rackRailGeo = new THREE.BoxGeometry(0.12, 0.16, 6.2);
  for (const sx of [-1.25, 1.25]) {
    const rail = new THREE.Mesh(rackRailGeo, chromeMat);
    rail.position.set(sx, 2.98, -0.5);
    bus.add(rail);
  }
  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 3.05, 2.35);
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.18, 10), darkMat);
  const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.28, 10), amberBeaconMat);
  beaconDome.position.y = 0.2;
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.12), chromeMat);
  radarBar.position.y = 0.38;
  beaconGroup.add(beaconBase, beaconDome, radarBar);
  bus.add(beaconGroup);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.9, 6), chromeMat);
  antenna.position.set(-1.15, 3.85, -3.55);
  bus.add(antenna);

  // 2. Twin Lateral Vectored Jet Turbines + Animated Fans + Dual-Layer Plumes
  const nacPts = [
    new THREE.Vector2(0.42, -1.45),
    new THREE.Vector2(0.68, -0.7),
    new THREE.Vector2(0.76, 0.45),
    new THREE.Vector2(0.72, 1.3),
    new THREE.Vector2(0.56, 1.45),
  ];
  const nacelleGeo = new THREE.LatheGeometry(nacPts, 16);
  nacelleGeo.rotateX(Math.PI / 2);
  const intakeGeo = new THREE.TorusGeometry(0.64, 0.08, 8, 18);
  const fanBladeGeo = new THREE.BoxGeometry(1.12, 0.14, 0.05);
  const pylonGeo = new THREE.BoxGeometry(0.95, 0.26, 1.6);
  const finGeo = new THREE.BoxGeometry(0.75, 0.1, 0.95);
  const outerPlumeGeo = new THREE.ConeGeometry(0.62, 3.2, 12);
  outerPlumeGeo.rotateX(-Math.PI / 2);
  const innerPlumeGeo = new THREE.ConeGeometry(0.32, 2.0, 10);
  innerPlumeGeo.rotateX(-Math.PI / 2);

  for (const sx of [-2.45, 2.45]) {
    const pylon = new THREE.Mesh(pylonGeo, darkMat);
    pylon.position.set(sx * 0.76, 1.62, -1.35);
    pylon.rotation.z = sx > 0 ? 0.14 : -0.14;
    bus.add(pylon);

    const nac = new THREE.Mesh(nacelleGeo, darkMat);
    nac.position.set(sx, 1.65, -1.35);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.77, 0.42, 16), yellowMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(sx, 1.65, -1.05);
    const intake = new THREE.Mesh(intakeGeo, chromeMat);
    intake.position.set(sx, 1.65, 0.08);
    const winglet = new THREE.Mesh(finGeo, blueMat);
    winglet.position.set(sx + (sx > 0 ? 0.65 : -0.65), 1.85, -1.65);
    winglet.rotation.z = sx > 0 ? 0.45 : -0.45;
    bus.add(nac, band, intake, winglet);

    const fanGroup = new THREE.Group();
    fanGroup.position.set(sx, 1.65, -0.08);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(fanBladeGeo, chromeMat);
      blade.rotation.z = (b / 4) * Math.PI;
      fanGroup.add(blade);
    }
    bus.add(fanGroup);
    fans.push(fanGroup);

    const outerFlame = new THREE.Mesh(outerPlumeGeo, flameOuterMat);
    outerFlame.position.set(sx, 1.65, -4.3);
    const innerFlame = new THREE.Mesh(innerPlumeGeo, flameInnerMat);
    innerFlame.position.set(sx, 1.65, -3.7);
    bus.add(outerFlame, innerFlame);
    flames.push(outerFlame, innerFlame);
  }

  // 3. Sculpted Teardrop Hot-Air Balloon Envelope (LatheGeometry) + Tubular Frame + Burner
  const balloonPts = [
    new THREE.Vector2(1.45, 4.95),
    new THREE.Vector2(2.35, 6.2),
    new THREE.Vector2(3.65, 7.85),
    new THREE.Vector2(4.48, 9.65),
    new THREE.Vector2(4.42, 11.45),
    new THREE.Vector2(3.45, 12.9),
    new THREE.Vector2(1.75, 13.78),
    new THREE.Vector2(0.0, 14.05),
  ];
  const balloonGeo = new THREE.LatheGeometry(balloonPts, 24);
  const balloonMesh = new THREE.Mesh(balloonGeo, blueMat);
  balloonMesh.position.z = -0.35;
  bus.add(balloonMesh);

  // Gold equatorial belt, lower throat collar & metallic crown cap on balloon
  const throatCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.48, 0.55, 20), yellowMat);
  throatCollar.position.set(0, 5.15, -0.35);
  const eqBand = new THREE.Mesh(new THREE.CylinderGeometry(4.52, 4.48, 1.35, 24), yellowMat);
  eqBand.position.set(0, 10.15, -0.35);
  const upperBand = new THREE.Mesh(new THREE.CylinderGeometry(3.62, 4.02, 0.72, 24), chromeMat);
  upperBand.position.set(0, 12.25, -0.35);
  const crownCap = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.95, 12), yellowMat);
  crownCap.position.set(0, 14.42, -0.35);
  bus.add(throatCollar, eqBand, upperBand, crownCap);

  // Brass burner frame + glowing flame
  const burnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.09, 8, 16), chromeMat);
  burnerRing.rotation.x = Math.PI / 2;
  burnerRing.position.set(0, 4.45, -0.35);
  const burnerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.45, 10), burnerMat);
  burnerFlame.position.set(0, 4.65, -0.35);
  bus.add(burnerRing, burnerFlame);

  // 4 diagonal steel suspension struts from bus roof to balloon load collar
  const cableGeo = new THREE.CylinderGeometry(0.065, 0.075, 2.75, 6);
  for (const [bx, bz, rx, rz] of [
    [-1.25, 1.35, -0.18, 0.08],
    [1.25, 1.35, -0.18, -0.08],
    [-1.25, -2.05, 0.18, 0.08],
    [1.25, -2.05, 0.18, -0.08],
  ]) {
    const cable = new THREE.Mesh(cableGeo, chromeMat);
    cable.position.set(bx, 3.95, bz);
    cable.rotation.set(rx, 0, rz);
    bus.add(cable);
  }

  bus.scale.setScalar(1.22);
  return { group: bus, fans, flames, beacon: beaconGroup };
}

function createGliderMesh(): THREE.Group {
  const glider = new THREE.Group();
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32, metalness: 0.35 });
  const barMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.6 });

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.05), wingMat);
  wingL.position.set(-0.78, 2.18, 0);
  wingL.rotation.y = 0.28;
  wingL.rotation.z = 0.1;

  const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.05), wingMat);
  wingR.position.set(0.78, 2.18, 0);
  wingR.rotation.y = -0.28;
  wingR.rotation.z = -0.1;

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 1.35), trimMat);
  spine.position.set(0, 2.24, 0);

  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), barMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 1.72, 0.18);

  const strutL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6), barMat);
  strutL.position.set(-0.32, 1.96, 0.12);
  const strutR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6), barMat);
  strutR.position.set(0.32, 1.96, 0.12);

  glider.add(wingL, wingR, spine, handleBar, strutL, strutR);
  glider.visible = false;
  return glider;
}

export class BattleRoyaleEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  public sound = new SoundEngine();

  private isSoftwareGl: boolean;
  private contextLost = false;
  private quality: GraphicsQuality = 'imac_optimized';
  private sensitivity = 1.0;
  private gameMode: GameMode = 'battle_royale';
  private botCount: BotCountOption = DEFAULT_BOTS;
  private characterSkin: CharacterSkinId = 'horizon_scout';
  private airplaneVariant: AirplaneVariant = 'jet_blue';
  private autoAimPreference = false;
  private matchAutoAimAllowed = false;
  private matchAutoAimEnabled = false;
  private autoAimLocked = false;
  private uSprintToggled = false;
  private uKeyDownAt = 0;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private envRT: THREE.WebGLRenderTarget;
  private terrainMesh: THREE.Mesh;
  private waterMesh: THREE.Mesh;
  private terrainTex: THREE.CanvasTexture;
  private terrainBumpTex: THREE.CanvasTexture;
  private waterBumpTex: THREE.CanvasTexture;
  private skyDome: THREE.Mesh;
  private cloudsMesh: THREE.InstancedMesh;
  private stormMesh: THREE.Mesh;
  private busGroup: THREE.Group;
  private busFans: THREE.Object3D[];
  private busFlames: THREE.Mesh[];
  private busBeacon: THREE.Object3D;
  private gliderGroup: THREE.Group | null = null;

  private world: WorldData | null = null;
  private bots: BotEntity[] = [];
  private playerRig: CharacterRig | null = null;
  private menuAirplane: VehicleEntity | null = null;
  private activeVehicle: VehicleEntity | null = null;
  private lastMatchResult: LastMatchResult | null = null;

  // Battle Bus flight state
  private dropState: PlayerDropState = 'ground';
  private busStartX = 0;
  private busStartZ = -610;
  private busEndX = 0;
  private busEndZ = 610;
  private busYaw = 0;
  private busProgress = 0;

  private projectiles: ActiveProjectile[] = [];
  private particles: BurstParticle[] = [];
  private tracerGeo: THREE.BoxGeometry;
  private particleGeo: THREE.BoxGeometry;

  private phase: GamePhase = 'menu';
  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;
  private hudEmitAccum = 0;
  private nextKillId = 1;
  private nextLootId = 5000;
  private matchSeed = 1337;

  // Input state
  private keysDown = new Set<string>();
  private keyCodesDown = new Set<string>();
  private isFiring = false;
  private isAiming = false;
  private rightMouseAiming = false;
  private scopeToggled = false;
  private pointerLocked = false;
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Player state
  private playerAlive = true;
  private playerPos = new THREE.Vector3(0, 4, 24);
  private prevPlayerPos = new THREE.Vector3(0, 4, 24);
  private playerVel = new THREE.Vector3(0, 0, 0);
  private playerVelY = 0;
  private playerGrounded = true;
  private playerBodyYaw = 0;
  private camYaw = 0;
  private camPitch = 0.22;
  private currentCamDist = 4.6;
  private playerHp = 100;
  private playerShield = 50;
  private inventory: (WeaponSlot | null)[] = [null, null, null];
  private activeSlot = 0;
  private fireCooldown = 0;
  private reloadTimer = 0;
  private isReloading = false;
  private playerRecoil = 0;
  private isCrouching = false;
  private camPivotHeight = 1.58;
  private fuelCans = 0;
  private isRefueling = false;
  private nearbyGasStationName: string | null = null;
  private refuelSoundCooldown = 0;
  private scopeRangeMeters: number | null = null;
  private airLockTargetUid: number | null = null;
  private airLockSeconds = 0;
  private airLocked = false;
  private airMouseTurnAccum = 0;
  private airMissileWarnReason: 'none' | 'need_lock' | 'cooldown' = 'none';
  private airMissileWarnTimer = 0;
  private airManeuverKind: 'none' | 'immelmann' | 'chandelle' = 'none';
  private airImmelmannProgress = 0;
  private airImmelmannCooldown = 0;
  private airImmelmannStartYaw = 0;
  private airImmelmannStartPitch = 0;
  private airImmelmannStartRoll = 0;
  private airImmelmannRollDir = 1;

  // Match telemetry
  private eliminations = 0;
  private damageDealt = 0;
  private chestsOpened = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private hitMarkerKind: 'none' | 'body' | 'shield' | 'elim' = 'none';
  private hitMarkerTimer = 0;
  private damageFlash = 0;
  private damageDirectionAngle: number | null = null;
  private killFeed: KillFeedEntry[] = [];
  private finalStats: MatchStats | null = null;

  // Storm state
  private storm: StormState = {
    phase: 1,
    isShrinking: false,
    phaseTimer: STORM_PHASES[0].waitSec,
    currentCenterX: 0,
    currentCenterZ: 0,
    currentRadius: 740,
    nextCenterX: 0,
    nextCenterZ: 0,
    nextRadius: STORM_PHASES[0].targetRadius,
    damagePerSec: STORM_PHASES[0].dps,
  };
  private stormStartCenterX = 0;
  private stormStartCenterZ = 0;
  private stormStartRadius = 740;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    // Single WebGLRenderer creation (avoids dummy context churn on reload)
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.isSoftwareGl = isRendererSoftwareWebGL(this.renderer);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyQualitySettings();

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    // Scene & Atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xaad4eb);
    this.scene.fog = new THREE.FogExp2(0xb7daed, 0.00082);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(68, width / height, 0.25, 2900);

    // Studio PMREM Environment (cleanly dispose temporary RoomEnvironment scene)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    this.scene.environment = this.envRT.texture;
    pmremGenerator.dispose();

    // Lighting rig (Warm Golden Sun + Cool Sky Hemisphere)
    const hemi = new THREE.HemisphereLight(0x9bd3ff, 0x4b6a3b, 0.86);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfff3db, 2.18);
    this.sunLight.position.set(70, 105, 50);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 240;
    const d = 54;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Sky, Clouds, Battle Bus & Terrain
    this.skyDome = createSkyDome();
    this.scene.add(this.skyDome);

    this.cloudsMesh = createCloudsInstancedMesh();
    this.scene.add(this.cloudsMesh);

    const busVisuals = createBattleBusMesh();
    this.busGroup = busVisuals.group;
    this.busFans = busVisuals.fans;
    this.busFlames = busVisuals.flames;
    this.busBeacon = busVisuals.beacon;
    this.busGroup.visible = false;
    this.scene.add(this.busGroup);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const { terrainMesh, waterMesh, terrainTex, terrainBumpTex, waterBumpTex } =
      createTerrainMesh(maxAniso);
    this.terrainMesh = terrainMesh;
    this.waterMesh = waterMesh;
    this.terrainTex = terrainTex;
    this.terrainBumpTex = terrainBumpTex;
    this.waterBumpTex = waterBumpTex;
    this.scene.add(this.terrainMesh, this.waterMesh);

    // Storm Cylinder Wall
    const stormGeo = new THREE.CylinderGeometry(1, 1, 220, 48, 1, true);
    const stormMat = new THREE.MeshBasicMaterial({
      color: 0x9333ea,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.stormMesh = new THREE.Mesh(stormGeo, stormMat);
    this.stormMesh.position.y = 75;
    this.scene.add(this.stormMesh);

    // Pre-allocate pooled projectiles & particles (Zero runtime allocation)
    this.tracerGeo = new THREE.BoxGeometry(0.095, 0.095, 3.0);
    this.particleGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);

    for (let i = 0; i < MAX_TRACERS; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const mesh = new THREE.Mesh(this.tracerGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        distTraveled: 0,
        maxRange: 100,
        damage: 20,
        shooterId: 0,
        shooterName: '',
        weaponId: 'cyclone_ar',
        isRocket: false,
        homingTargetVehicleUid: null,
        mesh,
      });
    }

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.35,
        mesh,
      });
    }

    // Build initial world preview for menu backdrop
    this.setupMatchWorld(true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitHud();
    this.clock.start();
    this.scheduleNextTick();
  }

  public setQuality(q: GraphicsQuality) {
    this.quality = q;
    this.applyQualitySettings();
  }

  public setSensitivity(val: number) {
    this.sensitivity = val;
  }

  private getAirMapScale(forMenu = false): number {
    if (forMenu || this.gameMode !== 'air_combat') return 1;
    return this.botCount >= 400 ? 3 : 1;
  }

  public setGameMode(mode: GameMode) {
    const changed = this.gameMode !== mode;
    this.gameMode = mode;
    if (mode === 'air_combat') {
      if (!AIR_COMBAT_BOT_OPTIONS.includes(this.botCount)) {
        this.botCount = 100;
      }
    } else if (!BATTLE_ROYALE_BOT_OPTIONS.includes(this.botCount)) {
      this.botCount = 100;
    }
    if (changed && this.phase === 'menu') {
      this.setupMatchWorld(true);
    }
    this.emitHud();
  }

  public setBotCount(count: BotCountOption) {
    this.botCount = count;
    this.emitHud();
  }

  public setAutoAim(enabled: boolean) {
    // Auto-recalibration mode can only be configured at match start (on the menu)
    if (this.phase === 'menu') {
      this.autoAimPreference = enabled;
      this.emitHud();
    }
  }

  public setAirplaneVariant(variant: AirplaneVariant) {
    this.airplaneVariant = variant;
    if (this.phase === 'menu' && this.gameMode === 'air_combat' && this.world) {
      if (this.menuAirplane) {
        this.world.worldGroup.remove(this.menuAirplane.group);
        this.menuAirplane = null;
      }
      this.menuAirplane = createAirplaneEntity(
        998,
        this.playerPos.x,
        this.playerPos.y,
        this.playerPos.z,
        0.55,
        this.airplaneVariant,
        this.world.disposables.materials,
        false,
        false,
      );
      this.world.worldGroup.add(this.menuAirplane.group);
    }
    this.emitHud();
  }

  public setCharacterSkin(skin: CharacterSkinId) {
    this.characterSkin = skin;
    if (this.phase === 'menu' && this.playerRig) {
      const prevVis = this.playerRig.root.visible;
      const prevPos = this.playerRig.root.position.clone();
      const prevRotY = this.playerRig.root.rotation.y;
      const glider = this.gliderGroup;
      if (glider && glider.parent === this.playerRig.root) {
        this.playerRig.root.remove(glider);
      }
      this.scene.remove(this.playerRig.root);
      this.playerRig = createCharacterRig(true, 0, this.characterSkin);
      this.playerRig.root.position.copy(prevPos);
      this.playerRig.root.rotation.y = prevRotY;
      this.playerRig.root.visible = prevVis;
      const activeWeapon = this.inventory[this.activeSlot]?.id ?? 'pulse_pistol';
      setRigWeaponVisual(this.playerRig, activeWeapon);
      if (glider) {
        this.playerRig.root.add(glider);
      }
      this.scene.add(this.playerRig.root);
    }
    this.emitHud();
  }

  private applyQualitySettings() {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (this.quality === 'imac_optimized') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
    }
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
  }

  private clearDynamicWorld() {
    if (this.world) {
      this.scene.remove(this.world.worldGroup);
      for (const g of this.world.disposables.geometries) g.dispose();
      for (const m of this.world.disposables.materials) m.dispose();
      for (const t of this.world.disposables.textures) t.dispose();
      for (const lp of this.world.lootPickups) {
        lp.mesh.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = child as THREE.Mesh;
            m.geometry.dispose();
            if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
            else m.material.dispose();
          }
        });
      }
      this.world = null;
    }
    for (const b of this.bots) {
      if (b.rig.root.parent === this.scene) {
        this.scene.remove(b.rig.root);
      }
    }
    this.bots = [];
    if (this.gliderGroup) {
      this.gliderGroup.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material.dispose();
        }
      });
      this.gliderGroup = null;
    }
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
      this.playerRig = null;
    }
    this.menuAirplane = null;
    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const pt of this.particles) {
      pt.active = false;
      pt.mesh.visible = false;
    }
  }

  private setupMatchWorld(forMenu = false) {
    this.clearDynamicWorld();
    this.camera.up.set(0, 1, 0);
    this.matchSeed = Math.floor(Math.random() * 999999) + 1;
    const isAirModeMenu = forMenu && this.gameMode === 'air_combat';
    const airOnly = !forMenu && this.gameMode === 'air_combat';
    const airMapScale = this.getAirMapScale(forMenu);
    this.camera.far = airMapScale > 1 ? 6500 : 2900;
    this.camera.updateProjectionMatrix();
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = airMapScale > 1 ? 0.00032 : 0.00082;
    }
    this.skyDome.scale.setScalar(airMapScale > 1 ? 2.2 : 1.0);
    this.cloudsMesh.scale.setScalar(airMapScale > 1 ? 2.8 : 1.0);
    this.terrainMesh.visible = !airOnly && !isAirModeMenu;
    this.waterMesh.visible = !airOnly && !isAirModeMenu;
    this.world = buildWorld(
      this.matchSeed,
      isAirModeMenu || airOnly ? 'air_combat' : 'battle_royale',
      airMapScale,
    );
    this.scene.add(this.world.worldGroup);

    // Randomize Battle Bus flight corridor across the island
    const busAngle = Math.random() * Math.PI * 2;
    const lateral = (Math.random() - 0.5) * 160;
    const perpX = -Math.sin(busAngle);
    const perpZ = Math.cos(busAngle);
    this.busStartX = -Math.cos(busAngle) * 610 + perpX * lateral;
    this.busStartZ = -Math.sin(busAngle) * 610 + perpZ * lateral;
    this.busEndX = Math.cos(busAngle) * 610 + perpX * lateral;
    this.busEndZ = Math.sin(busAngle) * 610 + perpZ * lateral;
    this.busYaw = Math.atan2(this.busEndX - this.busStartX, this.busEndZ - this.busStartZ);
    this.busProgress = 0.05;

    let playerSpawnPlane: VehicleEntity | null = null;
    if (isAirModeMenu) {
      this.dropState = 'ground';
      this.busGroup.visible = false;
      this.playerPos.set(0, 88, 18);
      this.menuAirplane = createAirplaneEntity(
        998,
        0,
        88,
        18,
        0.55,
        this.airplaneVariant,
        this.world.disposables.materials,
        false,
        false,
      );
      this.world.worldGroup.add(this.menuAirplane.group);
    } else if (forMenu) {
      this.dropState = 'ground';
      this.busGroup.visible = false;
      this.playerPos.set(0, getTerrainHeight(0, 18), 18);
    } else if (airOnly) {
      this.dropState = 'ground';
      this.busGroup.visible = false;
      let px = 0;
      let pz = 0;
      const py = 88;
      for (let attempt = 0; attempt < 25; attempt++) {
        const startAng = Math.random() * Math.PI * 2;
        const startRad = (220 + attempt * 8) * airMapScale;
        px = Math.cos(startAng) * startRad;
        pz = Math.sin(startAng) * startRad;
        let blocked = false;
        for (let bi = 0; bi < this.world.boxColliders.length; bi++) {
          const b = this.world.boxColliders[bi];
          if (
            py + 6 >= b.minY &&
            py - 6 <= b.maxY &&
            px >= b.minX - 16 &&
            px <= b.maxX + 16 &&
            pz >= b.minZ - 16 &&
            pz <= b.maxZ + 16
          ) {
            blocked = true;
            break;
          }
        }
        if (!blocked) break;
      }
      const pYaw = Math.atan2(-px, -pz);
      const planeMeta = getAirplaneClassMeta(this.airplaneVariant);
      playerSpawnPlane = createAirplaneEntity(
        999,
        px,
        py,
        pz,
        pYaw,
        this.airplaneVariant,
        this.world.disposables.materials,
        true,
      );
      playerSpawnPlane.airborne = true;
      playerSpawnPlane.speed = Math.min(35, planeMeta.maxSpeed * 0.72);
      playerSpawnPlane.hp = planeMeta.maxHp;
      playerSpawnPlane.maxHp = planeMeta.maxHp;
      playerSpawnPlane.fuel = planeMeta.maxFuel;
      playerSpawnPlane.maxFuel = planeMeta.maxFuel;
      if (playerSpawnPlane.cockpitHideParts) {
        for (let ci = 0; ci < playerSpawnPlane.cockpitHideParts.length; ci++) {
          playerSpawnPlane.cockpitHideParts[ci].visible = false;
        }
      }
      this.world.worldGroup.add(playerSpawnPlane.group);
      this.world.vehicles.push(playerSpawnPlane);
      this.syncVehicleTransform(playerSpawnPlane);
      this.playerPos.set(px, py + 0.5, pz);
    } else {
      this.dropState = 'bus';
      const bx = THREE.MathUtils.lerp(this.busStartX, this.busEndX, this.busProgress);
      const bz = THREE.MathUtils.lerp(this.busStartZ, this.busEndZ, this.busProgress);
      this.playerPos.set(bx, 112, bz);
      this.busGroup.position.set(bx, 114, bz);
      this.busGroup.rotation.y = this.busYaw;
      this.busGroup.visible = true;
    }

    this.playerVelY = 0;
    this.prevPlayerPos.copy(this.playerPos);
    this.playerVel.set(0, 0, 0);
    this.playerGrounded = forMenu;
    this.playerBodyYaw = playerSpawnPlane ? playerSpawnPlane.yaw : this.busYaw;
    this.camYaw = (playerSpawnPlane ? playerSpawnPlane.yaw : this.busYaw) + Math.PI;
    this.camPitch = forMenu ? 0.2 : airOnly ? 0 : 0.44;
    this.currentCamDist = forMenu ? 4.6 : airOnly ? 15.8 : 19.5;
    this.playerAlive = true;
    this.playerHp = 100;
    this.playerShield = 50;
    this.inventory = [createWeaponSlot('pulse_pistol', 'common'), null, null];
    this.activeSlot = 0;
    this.fireCooldown = 0;
    this.reloadTimer = 0;
    this.isReloading = false;
    this.playerRecoil = 0;
    this.isCrouching = false;
    this.camPivotHeight = 1.58;
    this.autoAimLocked = false;
    this.activeVehicle = playerSpawnPlane;
    this.fuelCans = 0;
    this.isRefueling = false;
    this.nearbyGasStationName = null;
    this.refuelSoundCooldown = 0;
    this.scopeRangeMeters = null;
    this.airLockTargetUid = null;
    this.airLockSeconds = 0;
    this.airLocked = false;
    this.airMouseTurnAccum = 0;
    this.airMissileWarnReason = 'none';
    this.airMissileWarnTimer = 0;
    this.airManeuverKind = 'none';
    this.airImmelmannProgress = 0;
    this.airImmelmannCooldown = 0;
    this.airImmelmannStartYaw = 0;
    this.airImmelmannStartPitch = 0;
    this.airImmelmannStartRoll = 0;
    this.airImmelmannRollDir = 1;

    this.eliminations = 0;
    this.damageDealt = 0;
    this.chestsOpened = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.elapsed = 0;
    this.hitMarkerKind = 'none';
    this.hitMarkerTimer = 0;
    this.damageFlash = 0;
    this.damageDirectionAngle = null;
    this.killFeed = [];
    this.finalStats = null;

    // Reset Storm (scaled 3x when air_combat uses 400 / 750 / 1000 bots)
    const nextAng = Math.random() * Math.PI * 2;
    const nextDist = (60 + Math.random() * 95) * airMapScale;
    this.stormStartCenterX = 0;
    this.stormStartCenterZ = 0;
    this.stormStartRadius = 740 * airMapScale;
    this.storm = {
      phase: 1,
      isShrinking: false,
      phaseTimer: STORM_PHASES[0].waitSec,
      currentCenterX: 0,
      currentCenterZ: 0,
      currentRadius: 740 * airMapScale,
      nextCenterX: Math.cos(nextAng) * nextDist,
      nextCenterZ: Math.sin(nextAng) * nextDist,
      nextRadius: STORM_PHASES[0].targetRadius * airMapScale,
      damagePerSec: STORM_PHASES[0].dps,
    };

    // Player Rig + attached Glider
    this.playerRig = createCharacterRig(true, 0, this.characterSkin);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.visible = forMenu && !isAirModeMenu && !playerSpawnPlane;
    setRigWeaponVisual(this.playerRig, 'pulse_pistol');
    this.gliderGroup = createGliderMesh();
    this.playerRig.root.add(this.gliderGroup);
    this.scene.add(this.playerRig.root);

    // Spawn Enemy Bots (airborne planes in air_combat, Battle Bus in BR)
    const menuPreviewBots = isAirModeMenu ? 0 : Math.min(this.botCount, 24);
    this.bots = spawnBots(
      forMenu ? menuPreviewBots : this.botCount,
      forMenu || airOnly ? this.playerPos.x : -99999,
      forMenu || airOnly ? this.playerPos.z : -99999,
      this.scene,
      this.world,
      forMenu || airOnly
        ? undefined
        : {
            startX: this.busStartX,
            startZ: this.busStartZ,
            endX: this.busEndX,
            endZ: this.busEndZ,
          },
      forMenu ? 'battle_royale' : this.gameMode,
      airMapScale,
    );
  }

  public startNewGame(
    overrideBotCount?: BotCountOption,
    overrideAutoAim?: boolean,
    overrideCharacterSkin?: CharacterSkinId,
    overrideGameMode?: GameMode,
    overrideAirplaneVariant?: AirplaneVariant,
  ) {
    if (overrideGameMode !== undefined) {
      this.gameMode = overrideGameMode;
    }
    if (overrideBotCount !== undefined) {
      this.botCount = overrideBotCount;
    }
    if (this.gameMode === 'air_combat' && !AIR_COMBAT_BOT_OPTIONS.includes(this.botCount)) {
      this.botCount = 100;
    } else if (
      this.gameMode !== 'air_combat' &&
      !BATTLE_ROYALE_BOT_OPTIONS.includes(this.botCount)
    ) {
      this.botCount = 100;
    }
    if (overrideAutoAim !== undefined && this.phase === 'menu') {
      this.autoAimPreference = overrideAutoAim;
    }
    if (overrideCharacterSkin !== undefined) {
      this.characterSkin = overrideCharacterSkin;
    }
    if (overrideAirplaneVariant !== undefined) {
      this.airplaneVariant = overrideAirplaneVariant;
    }
    // Lock whether auto-recalibration is allowed for this match (disabled in air_combat)
    this.matchAutoAimAllowed =
      this.gameMode === 'air_combat' ? false : this.autoAimPreference;
    this.matchAutoAimEnabled = this.matchAutoAimAllowed;
    this.autoAimLocked = false;
    this.uSprintToggled = false;
    this.lastMatchResult = null;

    this.sound.unlock();
    this.setupMatchWorld(false);
    this.phase = 'playing';
    this.keysDown.clear();
    this.keyCodesDown.clear();
    this.isFiring = false;
    this.rightMouseAiming = false;
    this.scopeToggled = false;
    this.isAiming = false;
    this.requestPointerLockSafe();
    this.emitHud();
  }

  public returnToMenu() {
    this.phase = 'menu';
    this.isFiring = false;
    this.rightMouseAiming = false;
    this.scopeToggled = false;
    this.isAiming = false;
    this.autoAimLocked = false;
    this.uSprintToggled = false;
    this.activeVehicle = null;
    this.isRefueling = false;
    this.nearbyGasStationName = null;
    this.keysDown.clear();
    this.keyCodesDown.clear();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.setupMatchWorld(true);
    this.emitHud();
  }

  public resumeGame() {
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.requestPointerLockSafe();
      this.emitHud();
    }
  }

  public pauseGame() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.isFiring = false;
      this.rightMouseAiming = false;
      this.scopeToggled = false;
      this.isAiming = false;
      this.autoAimLocked = false;
      this.uSprintToggled = false;
      this.keysDown.clear();
      this.keyCodesDown.clear();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
      this.emitHud();
    }
  }

  public requestPointerLockSafe() {
    try {
      const el = this.renderer.domElement;
      if (document.pointerLockElement !== el && el.requestPointerLock) {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch {
      // Fallback drag-to-look remains active automatically
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    canvas.addEventListener('wheel', this.handleWheel, { passive: true });
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = () => {
    this.contextLost = false;
    this.clock.getDelta();
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handleWindowBlur = () => {
    this.keysDown.clear();
    this.keyCodesDown.clear();
    this.isFiring = false;
    this.rightMouseAiming = false;
    this.scopeToggled = false;
    this.isAiming = false;
    this.isDraggingLook = false;
  };

  private handlePointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    this.keysDown.add(k);
    this.keyCodesDown.add(e.code);

    if (e.code === 'Escape' || k === 'p') {
      if (this.phase === 'playing' && !this.pointerLocked) {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (this.dropState === 'bus') {
        if (!e.repeat) this.jumpFromBus();
        return;
      }
      if (this.dropState === 'skydiving') {
        if (!e.repeat) {
          this.dropState = 'gliding';
          if (this.gliderGroup) this.gliderGroup.visible = true;
          this.sound.playPickup();
          this.emitHud();
        }
        return;
      }
      if (this.dropState === 'gliding') {
        if (!e.repeat) {
          const gY = getTerrainHeight(this.playerPos.x, this.playerPos.z);
          if (this.playerPos.y - gY > 26) {
            this.dropState = 'skydiving';
            if (this.gliderGroup) this.gliderGroup.visible = false;
            this.emitHud();
          }
        }
        return;
      }
      this.isCrouching = false;
      if (!this.activeVehicle && this.playerGrounded) {
        this.playerVelY = 9.2;
        this.playerGrounded = false;
      }
    } else if ((e.code === 'KeyO' || k === 'o') && !e.repeat) {
      if (this.dropState !== 'ground' || this.gameMode === 'air_combat') return;
      if (
        this.activeVehicle &&
        this.activeVehicle.kind !== 'boat' &&
        this.activeVehicle.kind !== 'airplane' &&
        this.activeVehicle.kind !== 'helicopter'
      ) {
        return;
      }
      this.scopeToggled = !this.scopeToggled;
      this.isAiming = this.rightMouseAiming || this.scopeToggled;
      this.emitHud();
    } else if ((e.code === 'KeyI' || k === 'i') && !e.repeat) {
      if (this.matchAutoAimAllowed) {
        this.matchAutoAimEnabled = !this.matchAutoAimEnabled;
        if (!this.matchAutoAimEnabled) {
          this.autoAimLocked = false;
        }
        this.sound.playPickup();
        this.emitHud();
      }
    } else if ((e.code === 'KeyU' || k === 'u') && !e.repeat) {
      this.uKeyDownAt = performance.now();
    } else if ((e.code === 'KeyM' || k === 'm') && !e.repeat) {
      this.toggleVehicleEngine();
    } else if ((e.code === 'KeyX' || k === 'x') && !e.repeat) {
      if (this.gameMode === 'air_combat') {
        this.tryStartAirManeuver('immelmann');
      }
    } else if ((e.code === 'KeyV' || k === 'v') && !e.repeat) {
      if (this.gameMode === 'air_combat') {
        this.tryStartAirManeuver('chandelle');
      }
    } else if ((e.code === 'KeyC' || k === 'c' || e.code === 'ControlLeft') && !e.repeat) {
      if (this.dropState !== 'ground' || this.activeVehicle) return;
      this.isCrouching = !this.isCrouching;
    } else if ((k === 'e' || k === 'f') && !e.repeat) {
      if (this.dropState !== 'ground') return;
      if (this.activeVehicle) {
        if (this.gameMode !== 'air_combat') {
          this.exitActiveVehicle();
        }
      } else {
        this.tryPlayerInteract();
      }
    } else if (k === 'r') {
      if (this.dropState !== 'ground') return;
      if (this.activeVehicle) {
        if (!e.repeat) this.tryUseFuelCanInVehicle();
        return;
      }
      this.startReload();
    } else if (e.code === 'Digit1' || k === '1' || k === '&') {
      this.switchSlot(0);
    } else if (e.code === 'Digit2' || k === '2' || k === 'é') {
      this.switchSlot(1);
    } else if (e.code === 'Digit3' || k === '3' || k === '"') {
      this.switchSlot(2);
    }
  };

  private jumpFromBus() {
    if (this.dropState !== 'bus') return;
    this.dropState = 'skydiving';
    this.playerVelY = -6;
    this.playerGrounded = false;
    this.currentCamDist = 6.2;
    if (this.playerRig) {
      this.playerRig.root.visible = true;
    }
    if (this.gliderGroup) {
      this.gliderGroup.visible = false;
    }
    this.sound.playPickup();
    this.emitHud();
  }

  private handleKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    this.keysDown.delete(k);
    this.keyCodesDown.delete(e.code);

    if (e.code === 'KeyU' || k === 'u') {
      if (this.phase === 'playing' && this.dropState === 'ground' && !this.activeVehicle) {
        if (performance.now() - this.uKeyDownAt < 260) {
          this.uSprintToggled = !this.uSprintToggled;
        } else {
          this.uSprintToggled = false;
        }
      } else {
        this.uSprintToggled = false;
      }
    }
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    this.sound.unlock();

    if (e.button === 0) {
      if (!this.pointerLocked) {
        this.requestPointerLockSafe();
        this.isDraggingLook = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
      if (this.activeVehicle) {
        if (this.activeVehicle.hasWeapons) {
          this.isFiring = true;
          this.tryVehicleFireCannon();
        }
      } else {
        this.isFiring = true;
        this.tryPlayerFire(true);
      }
    } else if (e.button === 2) {
      if (this.activeVehicle) {
        if (this.activeVehicle.kind === 'boat') {
          this.rightMouseAiming = true;
          this.isAiming = this.rightMouseAiming || this.scopeToggled;
          this.emitHud();
        } else if (this.activeVehicle.hasRockets) {
          this.tryVehicleFireRocket();
        }
      } else {
        this.rightMouseAiming = true;
        this.isAiming = this.rightMouseAiming || this.scopeToggled;
      }
    }
  };

  private handleMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.isFiring = false;
      this.isDraggingLook = false;
    } else if (e.button === 2) {
      this.rightMouseAiming = false;
      this.isAiming = this.rightMouseAiming || this.scopeToggled;
    }
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;

    const fovScale = Math.max(0.22, Math.min(1, this.camera.fov / 68));

    // In air_combat cockpit mode, mouse steers the aircraft nose directly (forward-locked view)
    if (this.gameMode === 'air_combat' && this.activeVehicle?.kind === 'airplane') {
      const v = this.activeVehicle;
      const turnMult = getAirplaneClassMeta(v.variant as AirplaneVariant).turnRateMult;
      const airSens = 0.0019 * this.sensitivity * fovScale * turnMult;
      let dx = 0;
      let dy = 0;
      if (this.pointerLocked) {
        dx = e.movementX;
        dy = e.movementY;
      } else if (this.isDraggingLook || this.isAiming) {
        dx = (e.clientX - this.lastPointerX) * 1.35;
        dy = (e.clientY - this.lastPointerY) * 1.35;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      } else {
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
      if (this.airManeuverKind !== 'none') {
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        return;
      }
      if (dx !== 0 || dy !== 0) {
        const turnDelta = -dx * airSens;
        v.yaw += turnDelta;
        v.pitch = THREE.MathUtils.clamp(
          v.pitch - dy * airSens,
          AIR_COMBAT_MAX_DIVE_RAD,
          AIR_COMBAT_MAX_CLIMB_RAD,
        );
        this.airMouseTurnAccum = THREE.MathUtils.clamp(
          this.airMouseTurnAccum + turnDelta * 4.5,
          -1,
          1,
        );
        this.camYaw = v.yaw + Math.PI;
        this.camPitch = -v.pitch;
      }
      return;
    }

    const maxDownPitch =
      this.activeVehicle &&
      (this.activeVehicle.kind === 'airplane' || this.activeVehicle.kind === 'helicopter')
        ? 1.24
        : 0.95;
    const sens = 0.0022 * this.sensitivity * fovScale;
    if (this.pointerLocked) {
      this.camYaw -= e.movementX * sens;
      this.camPitch = THREE.MathUtils.clamp(
        this.camPitch + e.movementY * sens,
        -0.42,
        maxDownPitch,
      );
    } else if (this.isDraggingLook || this.isAiming) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * sens * 1.4;
      this.camPitch = THREE.MathUtils.clamp(
        this.camPitch + dy * sens * 1.4,
        -0.42,
        maxDownPitch,
      );
    } else {
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing') return;
    const dir = e.deltaY > 0 ? 1 : -1;
    let next = (this.activeSlot + dir + 3) % 3;
    for (let i = 0; i < 3; i++) {
      if (this.inventory[next]) {
        this.switchSlot(next);
        return;
      }
      next = (next + dir + 3) % 3;
    }
  };

  private switchSlot(idx: number) {
    if (idx < 0 || idx > 2) return;
    if (!this.inventory[idx]) return;
    if (this.activeSlot !== idx) {
      this.activeSlot = idx;
      this.isReloading = false;
      this.reloadTimer = 0;
      if (this.playerRig) {
        setRigWeaponVisual(this.playerRig, this.inventory[idx]!.id);
      }
    }
  }

  private startReload() {
    const slot = this.inventory[this.activeSlot];
    if (!slot || this.isReloading || slot.ammo >= slot.maxAmmo) return;
    this.isReloading = true;
    this.reloadTimer = WEAPON_SPECS[slot.id].reloadTime;
    this.sound.playReload();
  }

  private tryPlayerInteract() {
    if (!this.world || !this.playerAlive) return;

    // 1. Check nearest unopened chest within 2.8m
    let bestChest: ChestEntity | null = null;
    let bestChestDist = 2.8;
    for (const ch of this.world.chests) {
      if (ch.opened) continue;
      const d = Math.hypot(ch.x - this.playerPos.x, ch.z - this.playerPos.z);
      if (d < bestChestDist && Math.abs(ch.y - this.playerPos.y) < 2.6) {
        bestChestDist = d;
        bestChest = ch;
      }
    }
    if (bestChest) {
      this.openChest(bestChest, true);
      return;
    }

    // 2. Check nearest drivable car, boat or flyable aircraft/helicopter
    let bestVehicle: VehicleEntity | null = null;
    let bestVehicleDist = Infinity;
    for (const v of this.world.vehicles) {
      if (v.destroyed || v.occupantBotId !== null) continue;
      const maxReach = v.kind === 'car' ? 4.2 : v.kind === 'boat' ? 7.2 : 6.2;
      const d = Math.hypot(v.x - this.playerPos.x, v.z - this.playerPos.z);
      if (d < maxReach && Math.abs(v.y - this.playerPos.y) < 4.2 && d < bestVehicleDist) {
        bestVehicleDist = d;
        bestVehicle = v;
      }
    }
    if (bestVehicle) {
      this.enterVehicle(bestVehicle);
      return;
    }

    // 3. Check nearest loot pickup within 3.2m
    let bestLoot: LootPickup | null = null;
    let bestLootDist = 3.2;
    for (const lp of this.world.lootPickups) {
      if (lp.collected) continue;
      const d = Math.hypot(lp.x - this.playerPos.x, lp.z - this.playerPos.z);
      if (d < bestLootDist && Math.abs(lp.y - this.playerPos.y) < 2.5) {
        bestLootDist = d;
        bestLoot = lp;
      }
    }
    if (bestLoot) {
      this.collectLootByPlayer(bestLoot);
    }
  }

  public toggleVehicleEngine() {
    if (this.phase !== 'playing' || this.dropState !== 'ground') return;
    const v = this.activeVehicle;
    if (!v || v.destroyed || v.kind !== 'airplane') return;
    if (v.engineOff) {
      if (this.gameMode !== 'air_combat' && v.fuel <= 0) return;
      v.engineOff = false;
      this.sound.playVehicleEnter(true);
    } else {
      v.engineOff = true;
      this.sound.playPickup();
    }
    this.emitHud();
  }

  private tryUseFuelCanInVehicle() {
    if (this.gameMode === 'air_combat' || this.gameMode === 'no_vehicles') return;
    const v = this.activeVehicle;
    if (!v || v.destroyed || this.fuelCans <= 0) return;
    if (v.fuel >= v.maxFuel - 0.5) return;
    this.fuelCans--;
    v.fuel = Math.min(v.maxFuel, v.fuel + 50);
    this.sound.playRefuel();
    this.emitHud();
  }

  private enterVehicle(v: VehicleEntity) {
    if (v.destroyed) return;
    this.activeVehicle = v;
    this.isCrouching = false;
    this.isAiming = false;
    this.scopeToggled = false;
    this.rightMouseAiming = false;
    this.isFiring = false;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.autoAimLocked = false;
    this.uSprintToggled = false;
    this.isRefueling = false;
    this.nearbyGasStationName = null;
    this.scopeRangeMeters = null;
    this.camYaw = v.yaw + Math.PI;
    this.camPitch = v.kind === 'car' ? 0.24 : v.kind === 'boat' ? 0.16 : 0.22;
    this.currentCamDist =
      v.kind === 'airplane' ? 14.5 : v.kind === 'helicopter' ? 11.8 : v.kind === 'boat' ? 10.2 : 7.2;
    if (this.playerRig) {
      this.playerRig.root.visible = false;
    }
    this.sound.playVehicleEnter(v.kind !== 'car' && v.kind !== 'boat');
    this.emitHud();
  }

  private exitActiveVehicle() {
    const v = this.activeVehicle;
    if (!v || !this.world) return;

    const sideDist = v.kind === 'car' ? 2.65 : v.kind === 'boat' ? 3.4 : 4.2;
    const clampBound = ISLAND_PLAYABLE_RADIUS - 2;
    let exitX = THREE.MathUtils.clamp(v.x + Math.cos(v.yaw) * sideDist, -clampBound, clampBound);
    let exitZ = THREE.MathUtils.clamp(v.z - Math.sin(v.yaw) * sideDist, -clampBound, clampBound);
    _vehPosTmp.set(exitX, v.y, exitZ);
    const blockedRight = resolveHorizontalCollisions(
      _vehPosTmp,
      0.55,
      1.75,
      this.world.boxColliders,
      this.world.cylinderColliders,
    );
    if (blockedRight) {
      const altX = THREE.MathUtils.clamp(v.x - Math.cos(v.yaw) * sideDist, -clampBound, clampBound);
      const altZ = THREE.MathUtils.clamp(v.z + Math.sin(v.yaw) * sideDist, -clampBound, clampBound);
      _vehPosTmp.set(altX, v.y, altZ);
      resolveHorizontalCollisions(
        _vehPosTmp,
        0.55,
        1.75,
        this.world.boxColliders,
        this.world.cylinderColliders,
      );
      exitX = _vehPosTmp.x;
      exitZ = _vehPosTmp.z;
    } else {
      exitX = _vehPosTmp.x;
      exitZ = _vehPosTmp.z;
    }

    // For boats near a dock or shore, prefer stepping directly onto dry land/pier if within 5.5m
    if (v.kind === 'boat') {
      const curG = getWalkableGroundY(exitX, exitZ, v.y + 1.8, this.world.floorSlabs);
      if (curG < 0.05) {
        const probeAngles = [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5, 0.78, -0.78, 2.35, -2.35];
        for (const rProbe of [3.5, 5.2]) {
          let foundDry = false;
          for (const a of probeAngles) {
            const px = THREE.MathUtils.clamp(v.x + Math.cos(a) * rProbe, -clampBound, clampBound);
            const pz = THREE.MathUtils.clamp(v.z + Math.sin(a) * rProbe, -clampBound, clampBound);
            const pg = getWalkableGroundY(px, pz, v.y + 1.8, this.world.floorSlabs);
            if (pg >= 0.05) {
              exitX = px;
              exitZ = pz;
              foundDry = true;
              break;
            }
          }
          if (foundDry) break;
        }
      }
    }

    const groundY = getWalkableGroundY(exitX, exitZ, v.y + 1.5, this.world.floorSlabs);

    this.activeVehicle = null;
    this.isAiming = false;
    this.scopeToggled = false;
    this.rightMouseAiming = false;
    this.isFiring = false;
    this.isRefueling = false;
    this.nearbyGasStationName = null;
    this.scopeRangeMeters = null;
    if ((v.kind === 'airplane' || v.kind === 'helicopter') && v.y - groundY > 4.5) {
      this.dropState = 'skydiving';
      this.playerPos.set(exitX, v.y - 0.5, exitZ);
      this.playerVelY = -4;
      this.playerGrounded = false;
      this.currentCamDist = 6.2;
      if (this.gliderGroup) this.gliderGroup.visible = false;
    } else {
      v.speed *= 0.25;
      v.verticalSpeed = 0;
      this.playerPos.set(exitX, Math.max(-0.42, Math.max(groundY, v.y)), exitZ);
      this.playerVelY = 0;
      this.playerGrounded = true;
      this.currentCamDist = 4.65;
    }

    if (this.playerRig) {
      this.playerRig.root.visible = true;
      this.playerRig.root.position.copy(this.playerPos);
    }
    this.sound.playPickup();
    this.emitHud();
  }

  private openChest(chest: ChestEntity, byPlayer: boolean, bot?: BotEntity) {
    if (chest.opened || !this.world) return;
    chest.opened = true;
    chest.glowMesh.visible = false;

    if (byPlayer) {
      this.chestsOpened++;
      this.sound.playChestOpen();
    }

    // Spawn a high-value weapon + shield/medkit next to chest
    const chestRarities: Rarity[] = ['uncommon', 'rare', 'rare', 'epic', 'legendary'];
    const weaponPool: WeaponId[] = [
      'cyclone_ar',
      'thunder_shotgun',
      'tactical_shotgun',
      'nova_smg',
      'bolt_carbine',
    ];
    const wId = weaponPool[Math.floor(Math.random() * weaponPool.length)];
    const rar = chestRarities[Math.floor(Math.random() * chestRarities.length)];

    const offsetAngle = chest.yaw + (Math.random() - 0.5) * 0.8;
    const lx = chest.x + Math.sin(offsetAngle) * 1.15;
    const lz = chest.z + Math.cos(offsetAngle) * 1.15;
    const ly = getWalkableGroundY(lx, lz, chest.y + 0.5, this.world.floorSlabs);

    const weaponMesh = createLootMesh('weapon', wId, rar);
    weaponMesh.position.set(lx, ly, lz);
    this.world.worldGroup.add(weaponMesh);

    const wLoot: LootPickup = {
      uid: this.nextLootId++,
      type: 'weapon',
      weaponId: wId,
      rarity: rar,
      amount: 1,
      x: lx,
      y: ly,
      z: lz,
      mesh: weaponMesh,
      collected: false,
      spawnTime: this.elapsed,
    };
    this.world.lootPickups.push(wLoot);

    // Bonus consumable (shield or medkit)
    const bonusType = Math.random() < 0.6 ? 'shield' : 'medkit';
    const bx = chest.x + Math.sin(offsetAngle + 0.7) * 1.25;
    const bz = chest.z + Math.cos(offsetAngle + 0.7) * 1.25;
    const by = getWalkableGroundY(bx, bz, chest.y + 0.5, this.world.floorSlabs);
    const bonusMesh = createLootMesh(bonusType);
    bonusMesh.position.set(bx, by, bz);
    this.world.worldGroup.add(bonusMesh);

    const bLoot: LootPickup = {
      uid: this.nextLootId++,
      type: bonusType,
      amount: bonusType === 'shield' ? 35 : 40,
      x: bx,
      y: by,
      z: bz,
      mesh: bonusMesh,
      collected: false,
      spawnTime: this.elapsed,
    };
    this.world.lootPickups.push(bLoot);

    // If opened by a bot, bot immediately grabs upgrades
    if (bot) {
      const candidateSlot = createWeaponSlot(wId, rar);
      if (getWeaponScore(candidateSlot) > getWeaponScore(bot.weapon)) {
        bot.weapon = candidateSlot;
        setRigWeaponVisual(bot.rig, wId);
        wLoot.collected = true;
        wLoot.mesh.visible = false;
      }
      if (bonusType === 'shield' && bot.shield < bot.maxShield) {
        bot.shield = Math.min(bot.maxShield, bot.shield + 35);
        bLoot.collected = true;
        bLoot.mesh.visible = false;
      } else if (bonusType === 'medkit' && bot.hp < bot.maxHp) {
        bot.hp = Math.min(bot.maxHp, bot.hp + 40);
        bLoot.collected = true;
        bLoot.mesh.visible = false;
      }
    }
  }

  private collectLootByPlayer(lp: LootPickup) {
    if (lp.collected) return;

    if (lp.type === 'medkit') {
      if (this.playerHp >= 100) return;
      this.playerHp = Math.min(100, this.playerHp + lp.amount);
      lp.collected = true;
      lp.mesh.visible = false;
      this.sound.playPickup();
      return;
    }

    if (lp.type === 'shield') {
      if (this.playerShield >= 100) return;
      this.playerShield = Math.min(100, this.playerShield + lp.amount);
      lp.collected = true;
      lp.mesh.visible = false;
      this.sound.playPickup();
      return;
    }

    if (lp.type === 'fuel_can') {
      if (this.fuelCans >= 3) return;
      this.fuelCans++;
      lp.collected = true;
      lp.mesh.visible = false;
      this.sound.playPickup();
      this.emitHud();
      return;
    }

    if (lp.type === 'weapon' && lp.weaponId && lp.rarity) {
      const newWeapon = createWeaponSlot(lp.weaponId, lp.rarity);
      // Put in empty slot first
      const emptyIdx = this.inventory.findIndex((s) => s === null);
      if (emptyIdx !== -1) {
        this.inventory[emptyIdx] = newWeapon;
        this.switchSlot(emptyIdx);
      } else {
        // Swap with active slot and drop old weapon on ground
        const old = this.inventory[this.activeSlot];
        this.inventory[this.activeSlot] = newWeapon;
        if (this.playerRig) {
          setRigWeaponVisual(this.playerRig, newWeapon.id);
        }
        if (old && this.world) {
          const dropMesh = createLootMesh('weapon', old.id, old.rarity);
          dropMesh.position.set(lp.x, lp.y, lp.z);
          this.world.worldGroup.add(dropMesh);
          this.world.lootPickups.push({
            uid: this.nextLootId++,
            type: 'weapon',
            weaponId: old.id,
            rarity: old.rarity,
            amount: 1,
            x: lp.x,
            y: lp.y,
            z: lp.z,
            mesh: dropMesh,
            collected: false,
            spawnTime: this.elapsed,
          });
        }
      }
      this.isReloading = false;
      this.reloadTimer = 0;
      lp.collected = true;
      lp.mesh.visible = false;
      this.sound.playPickup();
    }
  }

  private tryPlayerFire(isInitialClick: boolean) {
    if (
      !this.playerAlive ||
      this.phase !== 'playing' ||
      this.dropState !== 'ground' ||
      this.activeVehicle ||
      !this.world
    ) {
      return;
    }
    const slot = this.inventory[this.activeSlot];
    if (!slot) return;

    const spec = WEAPON_SPECS[slot.id];
    if (!isInitialClick && !spec.automatic) return;
    if (this.isReloading || this.fireCooldown > 0) return;

    if (slot.ammo <= 0) {
      this.startReload();
      return;
    }

    // If start-of-match auto-recalibration is enabled, snap camera aim cleanly onto visible opponent before firing
    if (this.matchAutoAimEnabled) {
      this.applyAutoRecalibration(0.016, true);
    }

    slot.ammo--;
    this.fireCooldown = 1 / spec.fireRate;
    this.playerRecoil = 1.0;
    this.shotsFired++;

    // Snap player orientation & upper body toward aim stance so gun barrel aligns cleanly
    this.playerBodyYaw = this.camYaw + Math.PI;
    if (this.playerRig) {
      this.playerRig.aimBlend = Math.max(this.playerRig.aimBlend, 0.9);
      triggerRigMuzzleFlash(this.playerRig);
      animateCharacterRig(
        this.playerRig,
        {
          horizSpeed: 0,
          isGrounded: this.playerGrounded,
          isSprinting: false,
          isCrouching: this.isCrouching,
          isAiming: true,
          recoil: this.playerRecoil,
          aimPitch: this.camPitch,
        },
        0.016,
        this.elapsed,
        0,
      );
      this.playerRig.root.rotation.y = this.playerBodyYaw;
      this.playerRig.root.updateMatrixWorld(true);
    }

    // Compute exact 3D aim forward ray from current camYaw & camPitch
    const aimCosP = Math.cos(this.camPitch);
    _camForward.set(
      -Math.sin(this.camYaw) * aimCosP,
      -Math.sin(this.camPitch),
      -Math.cos(this.camYaw) * aimCosP,
    ).normalize();
    _aimOrigin.copy(this.camera.position);
    const camHitDist = raycastEnvironment(
      _aimOrigin.x,
      _aimOrigin.y,
      _aimOrigin.z,
      _camForward.x,
      _camForward.y,
      _camForward.z,
      spec.range,
      this.world.boxColliders,
      this.world.cylinderColliders,
    );

    // Also check if camera ray passes near an alive bot closer than wall hit
    let bestTargetDist = camHitDist;
    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (!b.alive) continue;
      const dx = b.pos.x - _aimOrigin.x;
      const dy = (b.pos.y + 1.15) - _aimOrigin.y;
      const dz = b.pos.z - _aimOrigin.z;
      const proj = dx * _camForward.x + dy * _camForward.y + dz * _camForward.z;
      if (proj < 2 || proj > bestTargetDist) continue;
      const perpSq = dx * dx + dy * dy + dz * dz - proj * proj;
      if (perpSq < 0.72 * 0.72) {
        bestTargetDist = proj;
      }
    }

    _aimTarget.copy(_aimOrigin).addScaledVector(_camForward, bestTargetDist);

    // Muzzle world position directly from rifle barrel tip
    if (this.playerRig) {
      this.playerRig.muzzleFlashMesh.getWorldPosition(_muzzlePos);
    } else {
      const fwdX = Math.sin(this.playerBodyYaw);
      const fwdZ = Math.cos(this.playerBodyYaw);
      _muzzlePos.set(
        this.playerPos.x + fwdX * 0.65 - Math.cos(this.playerBodyYaw) * 0.24,
        this.playerPos.y + (this.isCrouching ? 0.96 : 1.3),
        this.playerPos.z + fwdZ * 0.65 + Math.sin(this.playerBodyYaw) * 0.24,
      );
    }

    _shotDir.copy(_aimTarget).sub(_muzzlePos).normalize();

    // Gunsmoke puff & brass shell ejection particles
    this.spawnImpactParticles(_muzzlePos.x, _muzzlePos.y, _muzzlePos.z, 0xfef08a, 2);
    this.spawnShellEjection(
      this.playerPos.x - Math.cos(this.playerBodyYaw) * 0.22 + Math.sin(this.playerBodyYaw) * 0.35,
      this.playerPos.y + (this.isCrouching ? 0.95 : 1.28),
      this.playerPos.z + Math.sin(this.playerBodyYaw) * 0.22 + Math.cos(this.playerBodyYaw) * 0.35,
    );

    const dmg = getWeaponDamage(slot.id, slot.rarity);
    const spreadMult = (this.isAiming ? 0.25 : 1.0) * (this.isCrouching ? 0.65 : 1.0);

    for (let p = 0; p < spec.pellets; p++) {
      const sx = (Math.random() - 0.5) * spec.spread * 2 * spreadMult;
      const sy = (Math.random() - 0.5) * spec.spread * 2 * spreadMult;
      const sz = (Math.random() - 0.5) * spec.spread * 2 * spreadMult;
      const dx = _shotDir.x + sx;
      const dy = _shotDir.y + sy;
      const dz = _shotDir.z + sz;
      const inv = 1 / (Math.hypot(dx, dy, dz) || 1);
      this.spawnProjectile(
        _muzzlePos.x,
        _muzzlePos.y,
        _muzzlePos.z,
        dx * inv,
        dy * inv,
        dz * inv,
        spec.projectileSpeed,
        spec.range,
        dmg,
        0,
        'Vous',
        slot.id,
      );
    }

    this.sound.playShoot(slot.id, 1);

    // Realistic per-weapon camera recoil punch
    const kickPitch =
      slot.id === 'bolt_carbine'
        ? 0.036
        : slot.id === 'thunder_shotgun'
          ? 0.025
          : slot.id === 'tactical_shotgun'
            ? 0.02
            : slot.id === 'cyclone_ar'
              ? 0.011
              : 0.008;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch - kickPitch, -0.42, 0.95);
    this.camYaw += (Math.random() - 0.5) * 0.005;

    if (slot.ammo === 0) {
      this.startReload();
    }
  }

  private handleBotFire = (shot: BotShotEvent) => {
    const spec = WEAPON_SPECS[shot.weaponId];
    const dmg = getWeaponDamage(shot.weaponId, shot.rarity);
    this.spawnProjectile(
      shot.ox,
      shot.oy,
      shot.oz,
      shot.dx,
      shot.dy,
      shot.dz,
      spec.projectileSpeed,
      spec.range,
      dmg,
      shot.shooterId,
      shot.shooterName,
      shot.weaponId,
    );

    // Audible distance attenuation for nearby bot gunfights
    const d = Math.hypot(shot.ox - this.playerPos.x, shot.oz - this.playerPos.z);
    if (d < 65) {
      const vol = Math.max(0.05, 1 - d / 65) * 0.48;
      this.sound.playShoot(shot.weaponId, vol);
    }
  };

  private computeAircraftMuzzleAndTarget(
    v: VehicleEntity,
    sideSign: number,
    isRocketPod: boolean,
  ) {
    const sideOffset =
      (v.kind === 'airplane' ? (isRocketPod ? 6.05 : 4.75) : isRocketPod ? 2.05 : 1.55) *
      sideSign;
    const localY = v.kind === 'airplane' ? 1.24 : isRocketPod ? 1.12 : 1.16;
    const localZ = v.kind === 'airplane' ? (isRocketPod ? 1.15 : 2.35) : isRocketPod ? 1.0 : 1.95;

    v.group.updateMatrixWorld(true);
    _muzzlePos.set(sideOffset, localY, localZ).applyMatrix4(v.visualPivot.matrixWorld);

    // In air_combat cockpit mode, weapons strictly fire forward along the aircraft nose sightline
    if (this.gameMode === 'air_combat' && v.kind === 'airplane') {
      _aimTarget.set(0, 3.05, 190).applyMatrix4(v.visualPivot.matrixWorld);
      _shotDir.copy(_aimTarget).sub(_muzzlePos).normalize();
      return;
    }

    const cosY = Math.cos(v.yaw);
    const sinY = Math.sin(v.yaw);
    const sinP = Math.sin(v.pitch);
    const cosP = Math.cos(v.pitch);
    const fwdX = sinY * cosP;
    const fwdY = sinP;
    const fwdZ = cosY * cosP;

    const aimCosP = Math.cos(this.camPitch);
    _camForward
      .set(
        -Math.sin(this.camYaw) * aimCosP,
        -Math.sin(this.camPitch),
        -Math.cos(this.camYaw) * aimCosP,
      )
      .normalize();

    const dotNose = _camForward.x * fwdX + _camForward.y * fwdY + _camForward.z * fwdZ;
    if ((dotNose > -0.25 || _camForward.y < -0.04) && this.world) {
      // Always raycast from camera along screen reticle so air-to-ground rockets & 20mm converge on exact ground aim
      _aimOrigin.copy(this.camera.position);
      const minRayDist = this.isAiming ? 4 : 13;
      const maxRange = 560;
      let bestDist = raycastEnvironment(
        _aimOrigin.x,
        _aimOrigin.y,
        _aimOrigin.z,
        _camForward.x,
        _camForward.y,
        _camForward.z,
        maxRange,
        this.world.boxColliders,
        this.world.cylinderColliders,
        this.gameMode !== 'air_combat',
      );
      if (bestDist < minRayDist) bestDist = maxRange;

      for (let i = 0; i < this.bots.length; i++) {
        const b = this.bots[i];
        if (!b.alive || b.dropState === 'bus') continue;
        const dx = b.pos.x - _aimOrigin.x;
        const dy = b.pos.y + 1.15 - _aimOrigin.y;
        const dz = b.pos.z - _aimOrigin.z;
        const proj = dx * _camForward.x + dy * _camForward.y + dz * _camForward.z;
        if (proj < minRayDist || proj > bestDist) continue;
        const perpSq = dx * dx + dy * dy + dz * dz - proj * proj;
        if (perpSq < 1.55 * 1.55) bestDist = proj;
      }
      for (let i = 0; i < this.world.vehicles.length; i++) {
        const veh = this.world.vehicles[i];
        if (veh.destroyed || veh === v) continue;
        const dx = veh.x - _aimOrigin.x;
        const dy = veh.y + veh.height * 0.5 - _aimOrigin.y;
        const dz = veh.z - _aimOrigin.z;
        const proj = dx * _camForward.x + dy * _camForward.y + dz * _camForward.z;
        if (proj < minRayDist || proj > bestDist) continue;
        const perpSq = dx * dx + dy * dy + dz * dz - proj * proj;
        if (perpSq < veh.radius * veh.radius) bestDist = proj;
      }
      _aimTarget.copy(_aimOrigin).addScaledVector(_camForward, Math.max(18, bestDist));
      _shotDir.copy(_aimTarget).sub(_muzzlePos).normalize();
    } else {
      _shotDir.set(fwdX, fwdY, fwdZ).normalize();
    }
  }

  private computeLongRangeCameraHit(maxRange: number): number | null {
    if (!this.world) return null;
    const aimCosP = Math.cos(this.camPitch);
    _camForward
      .set(
        -Math.sin(this.camYaw) * aimCosP,
        -Math.sin(this.camPitch),
        -Math.cos(this.camYaw) * aimCosP,
      )
      .normalize();

    _aimOrigin.copy(this.camera.position);
    let bestDist = raycastEnvironment(
      _aimOrigin.x,
      _aimOrigin.y,
      _aimOrigin.z,
      _camForward.x,
      _camForward.y,
      _camForward.z,
      maxRange,
      this.world.boxColliders,
      this.world.cylinderColliders,
      this.gameMode !== 'air_combat',
    );

    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (!b.alive || b.dropState === 'bus') continue;
      const dx = b.pos.x - _aimOrigin.x;
      const dy = b.pos.y + 1.15 - _aimOrigin.y;
      const dz = b.pos.z - _aimOrigin.z;
      const proj = dx * _camForward.x + dy * _camForward.y + dz * _camForward.z;
      if (proj < 4 || proj > bestDist) continue;
      const perpSq = dx * dx + dy * dy + dz * dz - proj * proj;
      if (perpSq < 1.2 * 1.2) bestDist = proj;
    }

    for (let i = 0; i < this.world.vehicles.length; i++) {
      const veh = this.world.vehicles[i];
      if (veh.destroyed || veh === this.activeVehicle) continue;
      const dx = veh.x - _aimOrigin.x;
      if (dx > maxRange || dx < -maxRange) continue;
      const dz = veh.z - _aimOrigin.z;
      if (dz > maxRange || dz < -maxRange) continue;
      const dy = veh.y + veh.height * 0.5 - _aimOrigin.y;
      const proj = dx * _camForward.x + dy * _camForward.y + dz * _camForward.z;
      if (proj < 4 || proj > bestDist) continue;
      const perpSq = dx * dx + dy * dy + dz * dz - proj * proj;
      if (perpSq < veh.radius * veh.radius) bestDist = proj;
    }

    _aimTarget.copy(_aimOrigin).addScaledVector(_camForward, Math.max(12, bestDist));
    return bestDist < maxRange - 1 ? Math.round(bestDist) : null;
  }

  private computeBoatMuzzleAndTarget(v: VehicleEntity) {
    const sinY = Math.sin(v.yaw);
    const cosY = Math.cos(v.yaw);
    this.computeLongRangeCameraHit(520);

    // Bow turret base sits at local (0, 1.62, 1.48), barrel tip extends 2.45m toward aim direction
    const baseX = v.x + sinY * 1.48;
    const baseY = v.y + 1.62;
    const baseZ = v.z + cosY * 1.48;
    _muzzlePos.set(
      baseX + _camForward.x * 2.45,
      baseY + _camForward.y * 2.45,
      baseZ + _camForward.z * 2.45,
    );
    _shotDir.copy(_aimTarget).sub(_muzzlePos).normalize();
  }

  private tryVehicleFireCannon() {
    const v = this.activeVehicle;
    if (!v || v.destroyed || !v.hasWeapons || v.gunCooldown > 0 || !this.playerAlive) return;

    if (v.kind === 'boat') {
      v.gunCooldown = 0.165;
      this.computeBoatMuzzleAndTarget(v);
      this.spawnImpactParticles(_muzzlePos.x, _muzzlePos.y, _muzzlePos.z, 0x38bdf8, 3);

      const spread = this.isAiming ? 0.0014 : 0.0042;
      const dx = _shotDir.x + (Math.random() - 0.5) * spread;
      const dy = _shotDir.y + (Math.random() - 0.5) * spread;
      const dz = _shotDir.z + (Math.random() - 0.5) * spread;
      const inv = 1 / (Math.hypot(dx, dy, dz) || 1);

      this.spawnProjectile(
        _muzzlePos.x,
        _muzzlePos.y,
        _muzzlePos.z,
        dx * inv,
        dy * inv,
        dz * inv,
        430,
        520,
        46,
        0,
        'Vous',
        'bolt_carbine',
        false,
        'Canon 20mm Naval',
      );
      this.shotsFired++;
      this.sound.playCannon();
      return;
    }

    const isAirCombatLaser = this.gameMode === 'air_combat' && v.kind === 'airplane';
    const airClassMeta = isAirCombatLaser
      ? getAirplaneClassMeta(v.variant as AirplaneVariant)
      : null;
    v.gunCooldown = airClassMeta ? airClassMeta.laserCooldown : 0.125;
    const spread = isAirCombatLaser ? 0.0018 : this.isAiming ? 0.004 : 0.0085;
    for (const sideSign of [-1, 1]) {
      this.computeAircraftMuzzleAndTarget(v, sideSign, false);
      this.spawnImpactParticles(
        _muzzlePos.x,
        _muzzlePos.y,
        _muzzlePos.z,
        isAirCombatLaser ? 0x4ade80 : 0xfef08a,
        2,
      );

      const dx = _shotDir.x + (Math.random() - 0.5) * spread;
      const dy = _shotDir.y + (Math.random() - 0.5) * spread;
      const dz = _shotDir.z + (Math.random() - 0.5) * spread;
      const inv = 1 / (Math.hypot(dx, dy, dz) || 1);

      this.spawnProjectile(
        _muzzlePos.x,
        _muzzlePos.y,
        _muzzlePos.z,
        dx * inv,
        dy * inv,
        dz * inv,
        isAirCombatLaser ? 420 : 320,
        isAirCombatLaser ? AIR_COMBAT_LASER_RANGE : 540,
        airClassMeta ? airClassMeta.laserDamage : 28,
        0,
        'Vous',
        'cyclone_ar',
        false,
        isAirCombatLaser ? 'Canons Laser' : 'Canons 20mm',
      );
      this.shotsFired++;
    }
    this.sound.playCannon();
  }

  private tryVehicleFireRocket() {
    const v = this.activeVehicle;
    if (!v || v.destroyed || !v.hasWeapons || !v.hasRockets || !this.playerAlive) {
      return;
    }

    if (this.gameMode === 'air_combat' && v.kind === 'airplane') {
      if (v.rocketCooldown > 0) {
        this.airMissileWarnReason = 'cooldown';
        this.airMissileWarnTimer = 1.4;
        this.emitHud();
        return;
      }
      if (!this.airLocked || this.airLockTargetUid === null) {
        this.airMissileWarnReason = 'need_lock';
        this.airMissileWarnTimer = 1.4;
        this.emitHud();
        return;
      }

      const lockedUid = this.airLockTargetUid;
      const airMapScale = this.getAirMapScale();
      v.rocketCooldown = AIR_HOMING_COOLDOWN_SEC;
      this.airLockTargetUid = null;
      this.airLockSeconds = 0;
      this.airLocked = false;
      this.autoAimLocked = false;
      this.airMissileWarnReason = 'none';
      this.airMissileWarnTimer = 0;

      this.computeAircraftMuzzleAndTarget(v, 0, true);
      this.spawnImpactParticles(_muzzlePos.x, _muzzlePos.y, _muzzlePos.z, 0x22ffaa, 7);
      this.spawnProjectile(
        _muzzlePos.x,
        _muzzlePos.y,
        _muzzlePos.z,
        _shotDir.x,
        _shotDir.y,
        _shotDir.z,
        330,
        airMapScale > 1 ? 1400 : 950,
        280,
        0,
        'Vous',
        'thunder_shotgun',
        true,
        'Missile Autoguidé',
        lockedUid,
      );
      this.shotsFired++;
      this.sound.playRocketLaunch();
      this.emitHud();
      return;
    }

    if (v.rocketCooldown > 0) return;

    v.rocketCooldown = 2.4;

    for (const sideSign of [-1, 1]) {
      this.computeAircraftMuzzleAndTarget(v, sideSign, true);
      this.spawnImpactParticles(_muzzlePos.x, _muzzlePos.y, _muzzlePos.z, 0xf97316, 4);
      this.spawnProjectile(
        _muzzlePos.x,
        _muzzlePos.y,
        _muzzlePos.z,
        _shotDir.x,
        _shotDir.y,
        _shotDir.z,
        175,
        580,
        110,
        0,
        'Vous',
        'thunder_shotgun',
        true,
        'Roquettes',
      );
      this.shotsFired++;
    }
    this.sound.playRocketLaunch();
    this.emitHud();
  }

  private spawnProjectile(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    speed: number,
    maxRange: number,
    damage: number,
    shooterId: number,
    shooterName: string,
    weaponId: WeaponId,
    isRocket = false,
    weaponLabel?: string,
    homingTargetVehicleUid: number | null = null,
  ) {
    let slot: ActiveProjectile | null = null;
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (!p.active) {
        slot = p;
        break;
      }
    }
    if (!slot) {
      const distToPlayerSq =
        (x - this.playerPos.x) * (x - this.playerPos.x) +
        (z - this.playerPos.z) * (z - this.playerPos.z);
      const isPriorityShot = shooterId === 0 || distToPlayerSq < 440 * 440;
      if (isPriorityShot) {
        let bestDistSq = -1;
        for (let i = 0; i < this.projectiles.length; i++) {
          const cand = this.projectiles[i];
          if (cand.shooterId === 0) continue;
          const dSq =
            (cand.x - this.playerPos.x) * (cand.x - this.playerPos.x) +
            (cand.z - this.playerPos.z) * (cand.z - this.playerPos.z);
          if (dSq > bestDistSq) {
            bestDistSq = dSq;
            slot = cand;
          }
        }
        if (slot && bestDistSq < distToPlayerSq && shooterId !== 0) {
          slot = null;
        }
      }
    }
    if (!slot) return;
    const p = slot;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = dx * speed;
    p.vy = dy * speed;
    p.vz = dz * speed;
    p.distTraveled = 0;
    p.maxRange = maxRange;
    p.damage = damage;
    p.shooterId = shooterId;
    p.shooterName = shooterName;
    p.weaponId = weaponId;
    p.isRocket = isRocket;
    p.weaponLabel = weaponLabel;
    p.homingTargetVehicleUid = homingTargetVehicleUid;

    const mat = p.mesh.material as THREE.MeshBasicMaterial;
    const isNaval20mm = weaponLabel === 'Canon 20mm Naval';
    const isAir20mm = weaponLabel === 'Canons 20mm';
    const isHomingLaser =
      weaponLabel === 'Missile Autoguidé' || weaponLabel === 'Laser Autoguidé';
    const isLaserBolt = weaponLabel === 'Canons Laser';
    const isLaserRocket = weaponLabel === 'Roquettes Laser';
    mat.color.setHex(
      isHomingLaser
        ? 0x22ffaa
        : isLaserRocket
          ? 0x34d399
          : isLaserBolt
            ? shooterId === 0
              ? 0x4ade80
              : 0xff3b5c
            : isRocket
              ? 0xf97316
              : isNaval20mm
                ? 0x38bdf8
                : isAir20mm
                  ? 0xfde047
                  : shooterId === 0
                    ? 0xfef08a
                    : WEAPON_SPECS[weaponId].accentHex,
    );
    p.mesh.scale.set(
      isHomingLaser ? 3.5 : isLaserRocket ? 3.1 : isLaserBolt ? 2.85 : isRocket ? 2.8 : isAir20mm ? 2.35 : isNaval20mm ? 1.85 : 1.35,
      isHomingLaser ? 3.5 : isLaserRocket ? 3.1 : isLaserBolt ? 2.85 : isRocket ? 2.8 : isAir20mm ? 2.35 : isNaval20mm ? 1.85 : 1.35,
      isHomingLaser ? 6.5 : isLaserRocket ? 4.8 : isLaserBolt ? 4.8 : isRocket ? 3.2 : isAir20mm ? 2.15 : isNaval20mm ? 1.85 : 1.15,
    );
    p.mesh.position.set(x, y, z);
    _shotDir.set(dx, dy, dz);
    _quatTmp.setFromUnitVectors(_zAxis, _shotDir);
    p.mesh.quaternion.copy(_quatTmp);
    p.mesh.visible = true;
  }

  private spawnShellEjection(x: number, y: number, z: number) {
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      if (!pt.active) {
        pt.active = true;
        pt.x = x;
        pt.y = y;
        pt.z = z;
        const sideX = -Math.cos(this.playerBodyYaw);
        const sideZ = Math.sin(this.playerBodyYaw);
        pt.vx = sideX * (2.2 + Math.random() * 1.2) + (Math.random() - 0.5) * 0.6;
        pt.vy = 2.6 + Math.random() * 1.1;
        pt.vz = sideZ * (2.2 + Math.random() * 1.2) + (Math.random() - 0.5) * 0.6;
        pt.life = 0;
        pt.maxLife = 0.32;
        (pt.mesh.material as THREE.MeshBasicMaterial).color.setHex(0xf59e0b);
        (pt.mesh.material as THREE.MeshBasicMaterial).opacity = 1;
        pt.mesh.position.set(x, y, z);
        pt.mesh.scale.set(0.45, 0.45, 0.85);
        pt.mesh.visible = true;
        return;
      }
    }
  }

  private spawnImpactParticles(x: number, y: number, z: number, colorHex: number, count = 6) {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const pt = this.particles[i];
      if (!pt.active) {
        pt.active = true;
        pt.x = x;
        pt.y = y;
        pt.z = z;
        pt.vx = (Math.random() - 0.5) * 8;
        pt.vy = 2 + Math.random() * 5;
        pt.vz = (Math.random() - 0.5) * 8;
        pt.life = 0;
        pt.maxLife = 0.25 + Math.random() * 0.2;
        (pt.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
        (pt.mesh.material as THREE.MeshBasicMaterial).opacity = 1;
        pt.mesh.position.set(x, y, z);
        pt.mesh.scale.setScalar(1);
        pt.mesh.visible = true;
        spawned++;
      }
    }
  }

  private updateProjectiles(dt: number) {
    if (!this.world) return;

    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (!p.active) continue;

      // 10s-locked dedicated auto-homing missile steering in 3D space
      if (p.homingTargetVehicleUid != null) {
        let targetVeh: VehicleEntity | null = null;
        for (let vi = 0; vi < this.world.vehicles.length; vi++) {
          const cand = this.world.vehicles[vi];
          if (cand.uid === p.homingTargetVehicleUid && !cand.destroyed) {
            targetVeh = cand;
            break;
          }
        }
        if (targetVeh) {
          const curSpeed = Math.hypot(p.vx, p.vy, p.vz) || 330;
          _homingDesiredDir.set(
            targetVeh.x - p.x,
            targetVeh.y + targetVeh.height * 0.5 - p.y,
            targetVeh.z - p.z,
          );
          if (_homingDesiredDir.lengthSq() > 0.01) {
            _homingDesiredDir.normalize();
            const invSpd = 1 / curSpeed;
            const turnBlend = Math.min(1, dt * 8.5);
            const nx = p.vx * invSpd + (_homingDesiredDir.x - p.vx * invSpd) * turnBlend;
            const ny = p.vy * invSpd + (_homingDesiredDir.y - p.vy * invSpd) * turnBlend;
            const nz = p.vz * invSpd + (_homingDesiredDir.z - p.vz * invSpd) * turnBlend;
            const nInv = 1 / (Math.hypot(nx, ny, nz) || 1);
            p.vx = nx * nInv * curSpeed;
            p.vy = ny * nInv * curSpeed;
            p.vz = nz * nInv * curSpeed;
            _shotDir.set(nx * nInv, ny * nInv, nz * nInv);
            _quatTmp.setFromUnitVectors(_zAxis, _shotDir);
            p.mesh.quaternion.copy(_quatTmp);
          }
        }
      }

      const stepX = p.vx * dt;
      const stepY = p.vy * dt;
      const stepZ = p.vz * dt;
      const stepLen = Math.hypot(stepX, stepY, stepZ);
      if (stepLen <= 0.0001) continue;

      const dirX = stepX / stepLen;
      const dirY = stepY / stepLen;
      const dirZ = stepZ / stepLen;

      // 1. Check environment collision along segment (skip invisible terrain in air_combat)
      const envHitDist = raycastEnvironment(
        p.x,
        p.y,
        p.z,
        dirX,
        dirY,
        dirZ,
        stepLen,
        this.world.boxColliders,
        this.world.cylinderColliders,
        this.gameMode !== 'air_combat',
      );

      // 2. Check character & vehicle hits along segment up to envHitDist
      let hitTargetId: number | null = null;
      let hitVehicle: VehicleEntity | null = null;
      let hitDist = envHitDist;

      // Check Player (only directly exposed when NOT protected inside an active vehicle)
      if (p.shooterId !== 0 && this.playerAlive && !this.activeVehicle) {
        const d = segmentVsCharacter(
          p.x,
          p.y,
          p.z,
          dirX,
          dirY,
          dirZ,
          hitDist,
          this.playerPos,
          0.55,
          this.isCrouching ? 1.35 : 1.75,
        );
        if (d !== null && d < hitDist) {
          hitDist = d;
          hitTargetId = 0;
        }
      }

      // Check Bots (skip bots protected inside a vehicle — hits register on vehicle hull first)
      const botPreReach = hitDist + 3.5;
      for (let bIdx = 0; bIdx < this.bots.length; bIdx++) {
        const bot = this.bots[bIdx];
        if (!bot.alive || bot.id === p.shooterId || bot.dropState === 'bus' || bot.vehicleUid !== null) {
          continue;
        }
        if (
          Math.abs(bot.pos.x - p.x) > botPreReach ||
          Math.abs(bot.pos.z - p.z) > botPreReach
        ) {
          continue;
        }
        const botCrouching = bot.hp < 40 && bot.mode === 'combat';
        const d = segmentVsCharacter(
          p.x,
          p.y,
          p.z,
          dirX,
          dirY,
          dirZ,
          hitDist,
          bot.pos,
          0.58,
          botCrouching ? 1.38 : 1.78,
        );
        if (d !== null && d < hitDist) {
          hitDist = d;
          hitTargetId = bot.id;
        }
      }

      // Check intact vehicles (bullets spark & deal damage to armor; airborne jets get wider wingspan hitbox)
      const vehPreReach = hitDist + 22;
      for (let vIdx = 0; vIdx < this.world.vehicles.length; vIdx++) {
        const veh = this.world.vehicles[vIdx];
        if (veh.destroyed) continue;
        if (veh === this.activeVehicle && p.shooterId === 0) continue;
        if (
          Math.abs(veh.x - p.x) > vehPreReach ||
          Math.abs(veh.z - p.z) > vehPreReach
        ) {
          continue;
        }
        const isFlyingPlane = veh.kind === 'airplane' && veh.airborne;
        const isPlayerAir = veh === this.activeVehicle && isFlyingPlane;
        const hitRad = isPlayerAir
          ? veh.radius * 1.85
          : isFlyingPlane
            ? veh.radius * 1.65
            : veh.radius;
        const hitH = isPlayerAir ? veh.height + 1.1 : isFlyingPlane ? veh.height + 0.6 : veh.height;
        _vehPosTmp.set(veh.x, isFlyingPlane ? veh.y - 0.35 : veh.y, veh.z);
        const d = segmentVsCharacter(
          p.x,
          p.y,
          p.z,
          dirX,
          dirY,
          dirZ,
          hitDist,
          _vehPosTmp,
          hitRad,
          hitH,
        );
        if (d !== null && d < hitDist) {
          hitDist = d;
          hitTargetId = -1;
          hitVehicle = veh;
        }
      }

      if (hitTargetId === -1 && hitVehicle) {
        const hx = p.x + dirX * hitDist;
        const hy = p.y + dirY * hitDist;
        const hz = p.z + dirZ * hitDist;
        if (p.isRocket) {
          this.explodeRocket(hx, hy, hz, p.shooterId, p.shooterName, p.weaponLabel || 'Roquettes');
        } else {
          this.spawnImpactParticles(hx, hy, hz, 0xfef08a, 5);
          this.damageVehicle(hitVehicle, p.damage, p.shooterId, p.shooterName, p.x, p.z);
        }
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      if (hitTargetId !== null) {
        const hx = p.x + dirX * hitDist;
        const hy = p.y + dirY * hitDist;
        const hz = p.z + dirZ * hitDist;
        if (p.isRocket) {
          this.explodeRocket(hx, hy, hz, p.shooterId, p.shooterName, p.weaponLabel || 'Roquettes');
        } else {
          this.applyBulletHit(p, hitTargetId, hx, hy, hz);
        }
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      if (envHitDist < stepLen - 0.01) {
        const hx = p.x + dirX * envHitDist;
        const hy = p.y + dirY * envHitDist;
        const hz = p.z + dirZ * envHitDist;
        if (p.isRocket) {
          this.explodeRocket(hx, hy, hz, p.shooterId, p.shooterName, p.weaponLabel || 'Roquettes');
        } else {
          const isHeavy20mm = p.weaponLabel === 'Canons 20mm' || p.weaponLabel === 'Canon 20mm Naval';
          this.spawnImpactParticles(hx, hy, hz, isHeavy20mm ? 0xfbbf24 : 0xcbd5e1, isHeavy20mm ? 6 : 4);
        }
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      p.x += stepX;
      p.y += stepY;
      p.z += stepZ;
      p.distTraveled += stepLen;
      p.mesh.position.set(p.x, p.y, p.z);

      if (p.isRocket && Math.random() < dt * 42) {
        const trailHex =
          p.weaponLabel === 'Missile Autoguidé' || p.weaponLabel === 'Laser Autoguidé'
            ? Math.random() < 0.6
              ? 0x22ffaa
              : 0xfacc15
            : p.weaponLabel === 'Roquettes Laser'
              ? 0x34d399
              : Math.random() < 0.55
                ? 0xfb923c
                : 0x94a3b8;
        this.spawnImpactParticles(p.x, p.y, p.z, trailHex, 1);
      } else if (p.weaponLabel === 'Canons Laser' && Math.random() < dt * 18) {
        this.spawnImpactParticles(
          p.x,
          p.y,
          p.z,
          p.shooterId === 0 ? 0x4ade80 : 0xff3b5c,
          1,
        );
      }

      if (this.gameMode !== 'air_combat') {
        const terrainFloorY = getTerrainHeight(p.x, p.z);
        const walkableSlabY =
          p.vy < -0.05 && p.y < 24
            ? getWalkableGroundY(p.x, p.z, p.y - stepY + 0.35, this.world.floorSlabs)
            : terrainFloorY;
        const surfaceFloorY = Math.max(terrainFloorY, walkableSlabY);
        if (p.y <= surfaceFloorY + 0.08) {
          if (p.isRocket) {
            this.explodeRocket(
              p.x,
              surfaceFloorY + 0.15,
              p.z,
              p.shooterId,
              p.shooterName,
              p.weaponLabel || 'Roquettes',
            );
          } else {
            const isHeavy20mm = p.weaponLabel === 'Canons 20mm' || p.weaponLabel === 'Canon 20mm Naval';
            this.spawnImpactParticles(p.x, surfaceFloorY + 0.14, p.z, isHeavy20mm ? 0xfbbf24 : 0xcbd5e1, isHeavy20mm ? 6 : 3);
          }
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
      }

      if (p.distTraveled >= p.maxRange) {
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  private explodeRocket(
    x: number,
    y: number,
    z: number,
    shooterId: number,
    shooterName: string,
    weaponLabel: string,
  ) {
    this.sound.playExplosion();
    this.spawnImpactParticles(x, y + 0.4, z, 0xf97316, 12);
    this.spawnImpactParticles(x, y + 0.9, z, 0xef4444, 7);
    this.spawnImpactParticles(x, y + 1.2, z, 0x334155, 6);

    const blastRadius = 13.0;
    let hitAny = false;
    let killedAny = false;

    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      if (!bot.alive || bot.dropState === 'bus') continue;
      const d = Math.hypot(bot.pos.x - x, bot.pos.z - z);
      if (d <= blastRadius && Math.abs(bot.pos.y + 0.9 - y) <= 9.5) {
        const falloff = 1 - d / blastRadius;
        const dmg = Math.max(30, Math.round(110 * falloff));
        let rem = dmg;
        if (bot.shield > 0) {
          const abs = Math.min(bot.shield, rem);
          bot.shield -= abs;
          rem -= abs;
        }
        bot.hp = Math.max(0, bot.hp - rem);
        if (bot.hp > 0 && bot.mode !== 'flee_storm') {
          bot.mode = 'combat';
          bot.targetId = shooterId;
        }
        hitAny = true;
        if (shooterId === 0) {
          this.damageDealt += dmg;
        }
        if (bot.hp <= 0) {
          killedAny = true;
          this.eliminateBot(bot, shooterId, shooterName, weaponLabel);
        }
      }
    }

    if (this.world) {
      const baseVehDmg =
        weaponLabel === 'Missile Autoguidé' || weaponLabel === 'Laser Autoguidé' ? 280 : 135;
      for (let i = 0; i < this.world.vehicles.length; i++) {
        const veh = this.world.vehicles[i];
        if (veh.destroyed) continue;
        if (veh === this.activeVehicle && shooterId === 0) continue;
        if (Math.abs(veh.x - x) > 25 || Math.abs(veh.z - z) > 25) continue;
        const d = Math.hypot(veh.x - x, veh.z - z);
        if (d <= blastRadius + veh.radius && Math.abs(veh.y + 1.0 - y) <= 9.5) {
          const falloff = Math.max(0.35, 1 - d / (blastRadius + veh.radius));
          const vDmg = Math.round(baseVehDmg * falloff);
          hitAny = true;
          this.damageVehicle(veh, vDmg, shooterId, shooterName);
        }
      }
    }

    if (hitAny && shooterId === 0) {
      this.shotsHit++;
      this.hitMarkerKind = killedAny ? 'elim' : 'body';
      this.hitMarkerTimer = killedAny ? 0.35 : 0.22;
      this.sound.playHit(false, killedAny);
    }
  }

  private applyBulletHit(
    proj: ActiveProjectile,
    victimId: number,
    hx: number,
    hy: number,
    hz: number,
  ) {
    const weaponName = proj.weaponLabel ?? WEAPON_SPECS[proj.weaponId].shortName;

    if (victimId === 0) {
      // Player hit!
      if (!this.playerAlive) return;
      let rem = proj.damage;
      if (this.playerShield > 0) {
        const absorbed = Math.min(this.playerShield, rem);
        this.playerShield -= absorbed;
        rem -= absorbed;
      }
      this.playerHp = Math.max(0, this.playerHp - rem);
      this.damageFlash = 1.0;
      // Compute direction angle relative to camera yaw
      const attackerAngle = Math.atan2(proj.x - this.playerPos.x, proj.z - this.playerPos.z);
      this.damageDirectionAngle = attackerAngle - this.camYaw;

      this.sound.playDamageTaken();
      this.spawnImpactParticles(hx, hy, hz, 0xef4444, 6);

      if (this.playerHp <= 0) {
        this.handlePlayerEliminated(proj.shooterName, weaponName);
      }
      return;
    }

    // Bot hit!
    const bot = this.bots[victimId - 1];
    if (!bot || !bot.alive) return;

    const hitShield = bot.shield > 0;
    let rem = proj.damage;
    if (bot.shield > 0) {
      const absorbed = Math.min(bot.shield, rem);
      bot.shield -= absorbed;
      rem -= absorbed;
    }
    bot.hp = Math.max(0, bot.hp - rem);

    // Alert bot to attacker!
    if (bot.hp > 0 && bot.mode !== 'flee_storm') {
      bot.mode = 'combat';
      bot.targetId = proj.shooterId;
    }

    this.spawnImpactParticles(hx, hy, hz, hitShield ? 0x38bdf8 : 0xfbbf24, 6);

    const killed = bot.hp <= 0;
    if (proj.shooterId === 0) {
      this.shotsHit++;
      this.damageDealt += proj.damage;
      this.hitMarkerKind = killed ? 'elim' : hitShield ? 'shield' : 'body';
      this.hitMarkerTimer = killed ? 0.35 : 0.18;
      this.sound.playHit(hitShield, killed);
    }

    if (killed) {
      this.eliminateBot(bot, proj.shooterId, proj.shooterName, weaponName);
    }
  }

  private eliminateBot(
    bot: BotEntity,
    killerId: number,
    killerName: string,
    weaponName: string,
  ) {
    if (!bot.alive) return;
    bot.alive = false;
    bot.rig.root.visible = false;
    bot.gliderGroup.visible = false;
    if (bot.vehicleUid !== null && this.world) {
      if (bot.vehicleRef && bot.vehicleRef.uid === bot.vehicleUid) {
        if (bot.vehicleRef.occupantBotId === bot.id) {
          bot.vehicleRef.occupantBotId = null;
        }
      } else {
        for (let i = 0; i < this.world.vehicles.length; i++) {
          if (
            this.world.vehicles[i].uid === bot.vehicleUid &&
            this.world.vehicles[i].occupantBotId === bot.id
          ) {
            this.world.vehicles[i].occupantBotId = null;
            break;
          }
        }
      }
      bot.vehicleUid = null;
      bot.vehicleRef = null;
    }
    this.spawnImpactParticles(bot.pos.x, bot.pos.y + 1.0, bot.pos.z, 0xf59e0b, 12);

    if (killerId === 0) {
      this.eliminations++;
    } else if (killerId > 0) {
      const killerBot = this.bots[killerId - 1];
      if (killerBot) killerBot.eliminations++;
    }

    // Drop bot's weapon + medkit/shield orb on the island (skipped in pure sky air_combat)
    if (this.world && this.gameMode !== 'air_combat') {
      const ly = getWalkableGroundY(bot.pos.x, bot.pos.z, bot.pos.y + 0.5, this.world.floorSlabs);
      const wMesh = createLootMesh('weapon', bot.weapon.id, bot.weapon.rarity);
      wMesh.position.set(bot.pos.x, ly, bot.pos.z);
      this.world.worldGroup.add(wMesh);
      this.world.lootPickups.push({
        uid: this.nextLootId++,
        type: 'weapon',
        weaponId: bot.weapon.id,
        rarity: bot.weapon.rarity,
        amount: 1,
        x: bot.pos.x,
        y: ly,
        z: bot.pos.z,
        mesh: wMesh,
        collected: false,
        spawnTime: this.elapsed,
      });

      const dropType = Math.random() < 0.5 ? 'shield' : 'medkit';
      const bMesh = createLootMesh(dropType);
      bMesh.position.set(bot.pos.x + 0.7, ly, bot.pos.z + 0.4);
      this.world.worldGroup.add(bMesh);
      this.world.lootPickups.push({
        uid: this.nextLootId++,
        type: dropType,
        amount: dropType === 'shield' ? 35 : 40,
        x: bot.pos.x + 0.7,
        y: ly,
        z: bot.pos.z + 0.4,
        mesh: bMesh,
        collected: false,
        spawnTime: this.elapsed,
      });
    }

    this.pushKillFeed(killerName, bot.name, weaponName, killerId === 0, false);
    this.checkMatchEnd();
  }

  private handlePlayerEliminated(killerName: string, weaponName: string) {
    if (!this.playerAlive) return;
    const placement = this.getAliveCount(); // includes player right before setting alive=false
    this.playerAlive = false;
    this.activeVehicle = null;
    if (this.playerRig) this.playerRig.root.visible = false;
    this.pushKillFeed(killerName, 'Vous', weaponName, false, true);

    this.lastMatchResult = {
      victory: false,
      stats: {
        placement,
        totalCombatants: this.botCount + 1,
        eliminations: this.eliminations,
        damageDealt: Math.round(this.damageDealt),
        chestsOpened: this.chestsOpened,
        survivalTimeSec: Math.round(this.elapsed),
        shotsFired: this.shotsFired,
        shotsHit: this.shotsHit,
      },
    };
    this.finalStats = this.lastMatchResult.stats;
    this.sound.playDefeat();
    this.returnToMenu();
  }

  private checkMatchEnd() {
    if (this.phase !== 'playing') return;
    if (!this.playerAlive) return;
    if (this.botCount === 0) return;
    const aliveBots = this.bots.reduce((acc, b) => acc + (b.alive ? 1 : 0), 0);
    if (aliveBots === 0) {
      this.activeVehicle = null;
      this.lastMatchResult = {
        victory: true,
        stats: {
          placement: 1,
          totalCombatants: this.botCount + 1,
          eliminations: this.eliminations,
          damageDealt: Math.round(this.damageDealt),
          chestsOpened: this.chestsOpened,
          survivalTimeSec: Math.round(this.elapsed),
          shotsFired: this.shotsFired,
          shotsHit: this.shotsHit,
        },
      };
      this.finalStats = this.lastMatchResult.stats;
      this.sound.playVictory();
      this.returnToMenu();
    }
  }

  private pushKillFeed(
    killer: string,
    victim: string,
    weaponName: string,
    killerIsPlayer: boolean,
    victimIsPlayer: boolean,
  ) {
    this.killFeed.unshift({
      id: this.nextKillId++,
      killer,
      victim,
      weaponName,
      killerIsPlayer,
      victimIsPlayer,
      timestamp: this.elapsed,
    });
    if (this.killFeed.length > 5) {
      this.killFeed.length = 5;
    }
  }

  private getAliveCount(): number {
    let count = this.playerAlive ? 1 : 0;
    for (let i = 0; i < this.bots.length; i++) {
      if (this.bots[i].alive) count++;
    }
    return count;
  }

  private updateStorm(dt: number) {
    const ruleIdx = Math.min(this.storm.phase - 1, STORM_PHASES.length - 1);
    const rule = STORM_PHASES[ruleIdx];
    this.storm.damagePerSec = rule.dps;

    this.storm.phaseTimer -= dt;
    if (!this.storm.isShrinking) {
      if (this.storm.phaseTimer <= 0) {
        this.storm.isShrinking = true;
        this.storm.phaseTimer = rule.shrinkSec;
        this.stormStartCenterX = this.storm.currentCenterX;
        this.stormStartCenterZ = this.storm.currentCenterZ;
        this.stormStartRadius = this.storm.currentRadius;
      }
    } else {
      const progress = 1 - Math.max(0, this.storm.phaseTimer) / rule.shrinkSec;
      this.storm.currentCenterX = THREE.MathUtils.lerp(
        this.stormStartCenterX,
        this.storm.nextCenterX,
        progress,
      );
      this.storm.currentCenterZ = THREE.MathUtils.lerp(
        this.stormStartCenterZ,
        this.storm.nextCenterZ,
        progress,
      );
      this.storm.currentRadius = THREE.MathUtils.lerp(
        this.stormStartRadius,
        this.storm.nextRadius,
        progress,
      );

      if (this.storm.phaseTimer <= 0) {
        this.storm.isShrinking = false;
        this.storm.currentCenterX = this.storm.nextCenterX;
        this.storm.currentCenterZ = this.storm.nextCenterZ;
        this.storm.currentRadius = this.storm.nextRadius;

        if (this.storm.phase < STORM_PHASES.length) {
          this.storm.phase++;
          const nextRule = STORM_PHASES[this.storm.phase - 1];
          const scaledTargetRadius = nextRule.targetRadius * this.getAirMapScale();
          this.storm.phaseTimer = nextRule.waitSec;
          const maxShift = Math.max(0, this.storm.currentRadius - scaledTargetRadius) * 0.55;
          const ang = Math.random() * Math.PI * 2;
          const shift = Math.random() * maxShift;
          this.storm.nextCenterX = this.storm.currentCenterX + Math.cos(ang) * shift;
          this.storm.nextCenterZ = this.storm.currentCenterZ + Math.sin(ang) * shift;
          this.storm.nextRadius = scaledTargetRadius;
        } else {
          this.storm.phaseTimer = 999;
        }
      }
    }

    // Update storm cylinder mesh
    this.stormMesh.position.set(this.storm.currentCenterX, 75, this.storm.currentCenterZ);
    this.stormMesh.scale.set(
      Math.max(1, this.storm.currentRadius),
      1,
      Math.max(1, this.storm.currentRadius),
    );

    // Apply storm damage to Player & Bots outside safe radius
    if (this.playerAlive) {
      const dp = Math.hypot(
        this.playerPos.x - this.storm.currentCenterX,
        this.playerPos.z - this.storm.currentCenterZ,
      );
      if (dp > this.storm.currentRadius) {
        this.playerHp = Math.max(0, this.playerHp - this.storm.damagePerSec * dt);
        if (this.playerHp <= 0) {
          this.handlePlayerEliminated('La Tempête', 'Zone');
        }
      }
    }

    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (!b.alive || b.dropState === 'bus') continue;
      const db = Math.hypot(
        b.pos.x - this.storm.currentCenterX,
        b.pos.z - this.storm.currentCenterZ,
      );
      if (db > this.storm.currentRadius) {
        b.hp -= this.storm.damagePerSec * dt;
        if (b.hp <= 0) {
          this.eliminateBot(b, -1, 'La Tempête', 'Zone');
        }
      }
    }
  }

  private updatePlayer(dt: number) {
    if (!this.playerAlive || !this.world || !this.playerRig) return;

    // Advance flying Battle Bus across the island & animate turbine fans + thrusters
    if (this.busGroup.visible) {
      this.busProgress += dt * 0.032;
      const bx = THREE.MathUtils.lerp(this.busStartX, this.busEndX, this.busProgress);
      const bz = THREE.MathUtils.lerp(this.busStartZ, this.busEndZ, this.busProgress);
      const by = 114 + Math.sin(this.elapsed * 1.8) * 0.65;
      this.busGroup.position.set(bx, by, bz);
      this.busGroup.rotation.y = this.busYaw;
      this.busGroup.rotation.z = Math.sin(this.elapsed * 1.2) * 0.025;
      for (let i = 0; i < this.busFans.length; i++) {
        this.busFans[i].rotation.z += dt * 16;
      }
      const flamePulse = 0.88 + Math.sin(this.elapsed * 24) * 0.14;
      for (let i = 0; i < this.busFlames.length; i++) {
        this.busFlames[i].scale.set(1, flamePulse, 1);
      }
      this.busBeacon.rotation.y += dt * 5.2;
      if (this.busProgress >= 1.28) {
        this.busGroup.visible = false;
      }
    }

    // Handle Bus Ride camera & auto-eject at end of island
    if (this.dropState === 'bus') {
      this.playerPos.set(
        this.busGroup.position.x,
        this.busGroup.position.y - 1.5,
        this.busGroup.position.z,
      );
      this.playerRig.root.visible = false;
      if (this.busProgress >= 0.96) {
        this.jumpFromBus();
        return;
      }

      if (Math.abs(this.camera.fov - 72) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 72, 8, dt);
        this.camera.updateProjectionMatrix();
      }

      const cosPitch = Math.cos(this.camPitch);
      const sinPitch = Math.sin(this.camPitch);
      const busCamDist = 20.5;
      _pivotPos.copy(this.busGroup.position).addScaledVector(_upVec, 2.2);
      _desiredCamPos.set(
        _pivotPos.x + Math.sin(this.camYaw) * cosPitch * busCamDist,
        _pivotPos.y + sinPitch * busCamDist,
        _pivotPos.z + Math.cos(this.camYaw) * cosPitch * busCamDist,
      );
      this.camera.position.copy(_desiredCamPos);
      _lookAtTmp.set(
        _pivotPos.x - Math.sin(this.camYaw) * cosPitch * 18,
        _pivotPos.y - sinPitch * 18,
        _pivotPos.z - Math.cos(this.camYaw) * cosPitch * 18,
      );
      this.camera.lookAt(_lookAtTmp);

      const snapX = Math.round(this.playerPos.x);
      const snapZ = Math.round(this.playerPos.z);
      this.sunLight.position.set(snapX + 60, 95, snapZ + 45);
      this.sunLight.target.position.set(snapX, 2, snapZ);
      this.sunLight.target.updateMatrixWorld();
      return;
    }

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.playerRecoil = Math.max(0, this.playerRecoil - dt * 6);
    this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    if (this.hitMarkerTimer <= 0) this.hitMarkerKind = 'none';
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);

    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const slot = this.inventory[this.activeSlot];
        if (slot) slot.ammo = slot.maxAmmo;
        this.isReloading = false;
        this.reloadTimer = 0;
      }
    }

    // Continuous fire for automatic weapons (ground only)
    if (this.isFiring && this.dropState === 'ground') {
      this.tryPlayerFire(false);
    }

    // Movement input supporting AZERTY (ZQSD) + QWERTY (WASD) + Arrows
    const forward =
      this.keyCodesDown.has('KeyW') ||
      this.keyCodesDown.has('ArrowUp') ||
      this.keysDown.has('z') ||
      this.keysDown.has('w');
    const backward =
      this.keyCodesDown.has('KeyS') ||
      this.keyCodesDown.has('ArrowDown') ||
      this.keysDown.has('s');
    const left =
      this.keyCodesDown.has('KeyA') ||
      this.keyCodesDown.has('ArrowLeft') ||
      this.keysDown.has('q') ||
      this.keysDown.has('a');
    const right =
      this.keyCodesDown.has('KeyD') ||
      this.keyCodesDown.has('ArrowRight') ||
      this.keysDown.has('d');

    const moveZ = (forward ? 1 : 0) - (backward ? 1 : 0);
    const moveX = (right ? 1 : 0) - (left ? 1 : 0);

    // Camera horizontal basis vectors
    const fwdX = -Math.sin(this.camYaw);
    const fwdZ = -Math.cos(this.camYaw);
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);

    let wishX = fwdX * moveZ + rightX * moveX;
    let wishZ = fwdZ * moveZ + rightZ * moveX;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 0.01) {
      wishX /= wishLen;
      wishZ /= wishLen;
    }

    // Skydiving & Gliding descent physics
    if (this.dropState === 'skydiving' || this.dropState === 'gliding') {
      const hasInput = wishLen > 0.05;
      const airDirX = hasInput ? wishX : fwdX;
      const airDirZ = hasInput ? wishZ : fwdZ;
      const horizSpeed =
        this.dropState === 'gliding'
          ? hasInput
            ? 26
            : 12
          : hasInput
            ? 21
            : 8;
      const fallSpeed =
        this.dropState === 'gliding'
          ? 7.8
          : forward
            ? 28
            : 21;

      const clampAir = ISLAND_PLAYABLE_RADIUS - 2;
      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x + airDirX * horizSpeed * dt, -clampAir, clampAir);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z + airDirZ * horizSpeed * dt, -clampAir, clampAir);
      this.playerPos.y -= fallSpeed * dt;

      resolveHorizontalCollisions(
        this.playerPos,
        0.42,
        1.75,
        this.world.boxColliders,
        this.world.cylinderColliders,
      );

      const groundY = getWalkableGroundY(
        this.playerPos.x,
        this.playerPos.z,
        this.playerPos.y,
        this.world.floorSlabs,
      );

      // Auto-deploy glider below 24m above ground
      if (this.dropState === 'skydiving' && this.playerPos.y - groundY <= 24) {
        this.dropState = 'gliding';
        if (this.gliderGroup) this.gliderGroup.visible = true;
        this.sound.playPickup();
      }

      if (this.playerPos.y <= groundY) {
        this.playerPos.y = groundY;
        this.playerVelY = 0;
        this.playerGrounded = true;
        this.dropState = 'ground';
        if (this.gliderGroup) this.gliderGroup.visible = false;
        this.playerRig.root.rotation.x = 0;
        this.emitHud();
      }

      const targetYaw = Math.atan2(airDirX, airDirZ);
      let yawDiff = targetYaw - this.playerBodyYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      this.playerBodyYaw += yawDiff * Math.min(1, dt * 8);

      this.playerRig.root.visible = true;
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerBodyYaw;
      this.playerRig.root.rotation.x = this.dropState === 'skydiving' ? 0.55 : 0.12;
      animateCharacterRig(
        this.playerRig,
        {
          horizSpeed: 0,
          isGrounded: false,
          isSprinting: false,
          isCrouching: false,
          isAiming: false,
          recoil: 0,
          aimPitch: 0,
        },
        dt,
        this.elapsed,
        0,
      );

      // Smooth wide aerial camera
      if (Math.abs(this.camera.fov - 74) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 74, 8, dt);
        this.camera.updateProjectionMatrix();
      }
      const cosPitch = Math.cos(this.camPitch);
      const sinPitch = Math.sin(this.camPitch);
      const desiredAirDist = this.dropState === 'gliding' ? 6.8 : 5.6;
      this.currentCamDist = THREE.MathUtils.damp(this.currentCamDist, desiredAirDist, 8, dt);
      _pivotPos.copy(this.playerPos).addScaledVector(_upVec, 1.5);
      _desiredCamPos.set(
        _pivotPos.x + Math.sin(this.camYaw) * cosPitch * this.currentCamDist,
        _pivotPos.y + sinPitch * this.currentCamDist,
        _pivotPos.z + Math.cos(this.camYaw) * cosPitch * this.currentCamDist,
      );
      const groundUnderCam = getTerrainHeight(_desiredCamPos.x, _desiredCamPos.z) + 0.5;
      if (_desiredCamPos.y < groundUnderCam) _desiredCamPos.y = groundUnderCam;
      this.camera.position.copy(_desiredCamPos);
      _lookAtTmp.set(
        _pivotPos.x - Math.sin(this.camYaw) * cosPitch * 18,
        _pivotPos.y - sinPitch * 18,
        _pivotPos.z - Math.cos(this.camYaw) * cosPitch * 18,
      );
      this.camera.lookAt(_lookAtTmp);

      const snapX = Math.round(this.playerPos.x);
      const snapZ = Math.round(this.playerPos.z);
      this.sunLight.position.set(snapX + 60, 95, snapZ + 45);
      this.sunLight.target.position.set(snapX, 2, snapZ);
      this.sunLight.target.updateMatrixWorld();
      return;
    }

    // Active Vehicle Driving & Flight Physics
    if (this.activeVehicle) {
      this.uSprintToggled = false;
      this.updateActiveVehicle(dt, forward, backward, left, right);
      return;
    }

    const uHeld = this.keyCodesDown.has('KeyU') || this.keysDown.has('u');
    const shiftHeld =
      this.keyCodesDown.has('ShiftLeft') || this.keyCodesDown.has('ShiftRight');
    if (moveZ <= 0 || this.isAiming) {
      this.uSprintToggled = false;
    }
    const wantsSprint =
      (shiftHeld || uHeld || this.uSprintToggled) &&
      moveZ > 0 &&
      !this.isAiming;
    if (wantsSprint && this.isCrouching) {
      this.isCrouching = false;
    }
    const sprinting = wantsSprint && !this.isCrouching;
    const speed = this.isAiming ? 4.6 : this.isCrouching ? 4.2 : sprinting ? 10.6 : 7.4;

    this.playerPos.x += wishX * speed * dt;
    this.playerPos.z += wishZ * speed * dt;

    resolveHorizontalCollisions(
      this.playerPos,
      0.42,
      this.isCrouching ? 1.35 : 1.75,
      this.world.boxColliders,
      this.world.cylinderColliders,
    );

    // Push player gently out of parked intact cars & airplanes
    for (let i = 0; i < this.world.vehicles.length; i++) {
      const v = this.world.vehicles[i];
      if (v.destroyed) continue;
      if (this.playerPos.y > v.y + v.height || this.playerPos.y + 1.75 < v.y) continue;
      const dx = this.playerPos.x - v.x;
      const dz = this.playerPos.z - v.z;
      const minD = v.radius + 0.45;
      const distSq = dx * dx + dz * dz;
      if (distSq < minD * minD) {
        const d = Math.sqrt(distSq) || 0.01;
        const push = minD - d;
        this.playerPos.x += (dx / d) * push;
        this.playerPos.z += (dz / d) * push;
      }
    }

    const rawGroundY = getWalkableGroundY(
      this.playerPos.x,
      this.playerPos.z,
      this.playerPos.y,
      this.world.floorSlabs,
    );
    const groundY = Math.max(-0.42, rawGroundY);

    this.playerVelY -= 24 * dt;
    this.playerPos.y += this.playerVelY * dt;
    if (this.playerPos.y <= groundY) {
      this.playerPos.y = groundY;
      this.playerVelY = 0;
      this.playerGrounded = true;
    } else {
      this.playerGrounded = false;
    }

    // Apply optional start-of-match auto-recalibration toward nearest visible opponent
    this.applyAutoRecalibration(dt, false);

    // Orient character smoothly toward camera aim if aiming/firing, or movement direction
    const targetBodyYaw =
      this.isAiming || this.isFiring
        ? this.camYaw + Math.PI
        : wishLen > 0.1
          ? Math.atan2(wishX, wishZ)
          : this.playerBodyYaw;

    let yawDiff = targetBodyYaw - this.playerBodyYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.playerBodyYaw += yawDiff * Math.min(1, dt * 14);

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.x = 0;
    this.playerRig.root.rotation.y = this.playerBodyYaw;
    animateCharacterRig(
      this.playerRig,
      {
        horizSpeed: wishLen * speed,
        isGrounded: this.playerGrounded,
        isSprinting: sprinting,
        isCrouching: this.isCrouching,
        isAiming: this.isAiming || this.isFiring,
        recoil: this.playerRecoil,
        aimPitch: this.camPitch,
      },
      dt,
      this.elapsed,
      0,
    );

    // Auto-pickup medkits/shields/fuel_cans when walking right over them if needed
    for (let i = 0; i < this.world.lootPickups.length; i++) {
      const lp = this.world.lootPickups[i];
      if (lp.collected) continue;
      if (lp.type === 'medkit' && this.playerHp < 100) {
        if (Math.hypot(lp.x - this.playerPos.x, lp.z - this.playerPos.z) < 1.5) {
          this.collectLootByPlayer(lp);
        }
      } else if (lp.type === 'shield' && this.playerShield < 100) {
        if (Math.hypot(lp.x - this.playerPos.x, lp.z - this.playerPos.z) < 1.5) {
          this.collectLootByPlayer(lp);
        }
      } else if (lp.type === 'fuel_can' && this.fuelCans < 3) {
        if (
          Math.hypot(lp.x - this.playerPos.x, lp.z - this.playerPos.z) < 1.6 &&
          Math.abs(lp.y - this.playerPos.y) < 2.2
        ) {
          this.collectLootByPlayer(lp);
        }
      }
    }

    // Update Third-Person Over-the-Shoulder Camera with Collision Raycast
    const activeSlotObj = this.inventory[this.activeSlot];
    const activeSpec = activeSlotObj ? WEAPON_SPECS[activeSlotObj.id] : WEAPON_SPECS.pulse_pistol;
    const isSniperScoped = this.isAiming && activeSlotObj?.id === 'bolt_carbine';
    this.playerRig.root.visible = this.playerAlive && !isSniperScoped;

    const targetFov = this.isAiming ? activeSpec.adsFov : sprinting ? 74 : 68;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 12, dt);
      this.camera.updateProjectionMatrix();
    }

    this.camPivotHeight = THREE.MathUtils.damp(
      this.camPivotHeight,
      this.isCrouching ? 1.15 : 1.58,
      12,
      dt,
    );

    _camRight.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    const shoulderOffset = this.isAiming ? 0.82 : 0.68;
    _pivotPos.copy(this.playerPos).addScaledVector(_upVec, this.camPivotHeight);
    const pivotClear = raycastEnvironment(
      _pivotPos.x,
      _pivotPos.y,
      _pivotPos.z,
      _camRight.x,
      0,
      _camRight.z,
      shoulderOffset + 0.25,
      this.world.boxColliders,
      this.world.cylinderColliders,
    );
    _pivotPos.addScaledVector(_camRight, Math.max(0, Math.min(shoulderOffset, pivotClear - 0.25)));

    const cosPitch = Math.cos(this.camPitch);
    const sinPitch = Math.sin(this.camPitch);
    const desiredDist = this.isAiming ? 2.45 : 4.65;
    const camOffsetX = Math.sin(this.camYaw) * cosPitch;
    const camOffsetY = sinPitch;
    const camOffsetZ = Math.cos(this.camYaw) * cosPitch;

    const maxCamClear = raycastEnvironment(
      _pivotPos.x,
      _pivotPos.y,
      _pivotPos.z,
      camOffsetX,
      camOffsetY,
      camOffsetZ,
      desiredDist,
      this.world.boxColliders,
      this.world.cylinderColliders,
    );
    const safeDist = Math.max(0.85, maxCamClear - 0.35);
    this.currentCamDist = THREE.MathUtils.damp(this.currentCamDist, safeDist, 18, dt);

    _desiredCamPos.set(
      _pivotPos.x + camOffsetX * this.currentCamDist,
      _pivotPos.y + camOffsetY * this.currentCamDist,
      _pivotPos.z + camOffsetZ * this.currentCamDist,
    );

    const groundUnderCam = getTerrainHeight(_desiredCamPos.x, _desiredCamPos.z) + 0.45;
    if (_desiredCamPos.y < groundUnderCam) _desiredCamPos.y = groundUnderCam;

    this.camera.position.copy(_desiredCamPos);
    _lookAtTmp.set(
      _pivotPos.x - Math.sin(this.camYaw) * cosPitch * 18,
      _pivotPos.y - sinPitch * 18,
      _pivotPos.z - Math.cos(this.camYaw) * cosPitch * 18,
    );
    this.camera.lookAt(_lookAtTmp);

    // Follow player with tight directional shadow frustum snapped to 1m grid
    const snapX = Math.round(this.playerPos.x);
    const snapZ = Math.round(this.playerPos.z);
    this.sunLight.position.set(snapX + 60, 95, snapZ + 45);
    this.sunLight.target.position.set(snapX, 2, snapZ);
    this.sunLight.target.updateMatrixWorld();
  }

  private damageVehicle(
    v: VehicleEntity,
    dmg: number,
    attackerId: number,
    attackerName: string,
    attackerX?: number,
    attackerZ?: number,
  ) {
    if (v.destroyed || dmg <= 0) return;
    v.hp = Math.max(0, v.hp - dmg);
    if (attackerId === 0) {
      this.hitMarkerKind = v.hp <= 0 ? 'elim' : 'body';
      this.hitMarkerTimer = v.hp <= 0 ? 0.35 : 0.16;
      this.sound.playHit(false, v.hp <= 0);
    } else if (v === this.activeVehicle && this.playerAlive) {
      this.damageFlash = attackerId > 0 ? 1.0 : 0.72;
      if (attackerX !== undefined && attackerZ !== undefined) {
        const attackerAngle = Math.atan2(
          attackerX - this.playerPos.x,
          attackerZ - this.playerPos.z,
        );
        this.damageDirectionAngle = attackerAngle - this.camYaw;
      }
      this.sound.playDamageTaken();
      if (attackerId > 0) {
        let bleed = Math.max(2, Math.round(dmg * 0.24));
        if (this.playerShield > 0) {
          const absorbed = Math.min(this.playerShield, bleed);
          this.playerShield -= absorbed;
          bleed -= absorbed;
        }
        if (bleed > 0) {
          this.playerHp = Math.max(1, this.playerHp - bleed);
        }
      }
    }
    if (v.hp <= 0) {
      this.explodeVehicle(v, attackerId, attackerName);
    }
  }

  private explodeVehicle(v: VehicleEntity, attackerId: number, attackerName: string) {
    if (v.destroyed) return;
    v.destroyed = true;
    v.hp = 0;
    v.speed = 0;
    v.airborne = false;
    v.group.visible = false;

    this.sound.playExplosion();
    this.spawnImpactParticles(v.x, v.y + 1.2, v.z, 0xf97316, 12);
    this.spawnImpactParticles(v.x, v.y + 1.6, v.z, 0xef4444, 8);
    this.spawnImpactParticles(v.x, v.y + 2.0, v.z, 0x334155, 8);

    // Eject player if inside the exploding vehicle (in pure-sky air_combat, plane destruction is fatal)
    if (this.activeVehicle === v) {
      this.activeVehicle = null;
      this.isRefueling = false;
      this.nearbyGasStationName = null;

      if (this.gameMode === 'air_combat') {
        this.damageFlash = 1.0;
        this.handlePlayerEliminated(attackerName || 'Explosion', v.name);
        return;
      }

      const gY = this.world
        ? getWalkableGroundY(v.x, v.z, v.y + 1.5, this.world.floorSlabs)
        : getTerrainHeight(v.x, v.z);
      const isHigh = (v.kind === 'airplane' || v.kind === 'helicopter') && v.y - gY > 5.5;
      if (isHigh) {
        this.dropState = 'skydiving';
        this.playerPos.set(v.x, v.y + 1.2, v.z);
        this.playerVelY = 4;
        this.playerGrounded = false;
      } else {
        this.dropState = 'ground';
        this.playerPos.set(v.x, Math.max(gY, v.y) + 0.6, v.z);
        this.playerVelY = 9.5;
        this.playerGrounded = false;
      }
      if (this.playerRig) {
        this.playerRig.root.visible = true;
        this.playerRig.root.position.copy(this.playerPos);
      }

      if (this.playerAlive) {
        let rem = 45;
        if (this.playerShield > 0) {
          const abs = Math.min(this.playerShield, rem);
          this.playerShield -= abs;
          rem -= abs;
        }
        this.playerHp = Math.max(0, this.playerHp - rem);
        this.damageFlash = 1.0;
        this.sound.playDamageTaken();
        if (this.playerHp <= 0) {
          this.handlePlayerEliminated(
            attackerName || 'Explosion',
            v.name,
          );
          return;
        }
      }
    }

    // Eject & blast occupant bot if inside exploding vehicle
    if (v.occupantBotId !== null) {
      const occBot = this.bots.find((b) => b.id === v.occupantBotId);
      v.occupantBotId = null;
      if (occBot && occBot.alive) {
        occBot.vehicleUid = null;
        occBot.vehicleCooldown = 14;
        occBot.rig.root.visible = this.gameMode !== 'air_combat';
        occBot.pos.set(v.x, v.y + 0.8, v.z);
        occBot.rig.root.position.copy(occBot.pos);
        const ejectDmg =
          this.gameMode === 'air_combat' ? 250 : v.kind === 'airplane' ? 120 : 95;
        let rem = ejectDmg;
        if (occBot.shield > 0) {
          const abs = Math.min(occBot.shield, rem);
          occBot.shield -= abs;
          rem -= abs;
        }
        occBot.hp = Math.max(0, occBot.hp - rem);
        if (attackerId === 0) {
          this.damageDealt += ejectDmg;
        }
        if (occBot.hp <= 0) {
          this.eliminateBot(
            occBot,
            attackerId === 0 ? 0 : -1,
            attackerId === 0 ? 'Vous' : attackerName || 'Explosion',
            v.name,
          );
        }
      }
    }

    // Blast damage to nearby bots within 9.5m
    const blastRadius = 9.5;
    for (let i = 0; i < this.bots.length; i++) {
      const bot = this.bots[i];
      if (!bot.alive || bot.dropState === 'bus' || bot.vehicleUid !== null) continue;
      const d = Math.hypot(bot.pos.x - v.x, bot.pos.z - v.z);
      if (d < blastRadius && Math.abs(bot.pos.y - v.y) < 5.5) {
        const falloff = 1 - d / blastRadius;
        const blastDmg = Math.max(18, Math.round(72 * falloff));
        let rem = blastDmg;
        if (bot.shield > 0) {
          const abs = Math.min(bot.shield, rem);
          bot.shield -= abs;
          rem -= abs;
        }
        bot.hp = Math.max(0, bot.hp - rem);
        if (attackerId === 0) {
          this.damageDealt += blastDmg;
        }
        if (bot.hp <= 0) {
          this.eliminateBot(
            bot,
            attackerId === 0 ? 0 : -1,
            attackerId === 0 ? 'Vous' : attackerName || 'Explosion',
            v.name,
          );
        }
      }
    }
    this.emitHud();
  }

  private updateActiveVehicle(
    dt: number,
    forward: boolean,
    backward: boolean,
    left: boolean,
    right: boolean,
  ) {
    const v = this.activeVehicle;
    if (!v || v.destroyed || !this.world) return;

    // Cooldowns & continuous 20mm cannon fire for armed planes & helicopters
    v.gunCooldown = Math.max(0, v.gunCooldown - dt);
    v.rocketCooldown = Math.max(0, v.rocketCooldown - dt);
    if (this.isFiring && v.hasWeapons) {
      this.tryVehicleFireCannon();
    }

    // Check nearby gas station for automatic refueling (disabled in air_combat)
    this.isRefueling = false;
    this.nearbyGasStationName = null;
    this.refuelSoundCooldown = Math.max(0, this.refuelSoundCooldown - dt);
    if (this.gameMode !== 'air_combat') {
      for (let i = 0; i < this.world.gasStations.length; i++) {
        const gs = this.world.gasStations[i];
        const dg = Math.hypot(v.x - gs.x, v.z - gs.z);
        if (dg <= gs.radius && Math.abs(v.y - gs.y) < 6.5) {
          this.nearbyGasStationName = gs.name;
          if (v.fuel < v.maxFuel - 0.1 && Math.abs(v.speed) < 12) {
            v.fuel = Math.min(v.maxFuel, v.fuel + 26 * dt);
            this.isRefueling = true;
            if (this.refuelSoundCooldown <= 0) {
              this.sound.playRefuel();
              this.refuelSoundCooldown = 0.85;
            }
          }
          break;
        }
      }
    }

    const throttle = (forward ? 1 : 0) - (backward ? 1 : 0);
    const steerInput = (left ? 1 : 0) - (right ? 1 : 0);
    const boost =
      this.keyCodesDown.has('ShiftLeft') ||
      this.keyCodesDown.has('ShiftRight') ||
      this.keyCodesDown.has('KeyU') ||
      this.keysDown.has('u');
    const hasFuel = this.gameMode === 'air_combat' ? true : v.fuel > 0;

    if (v.kind === 'car') {
      const isF1 = v.variant === 'formula1';
      const handbrake = this.keyCodesDown.has('Space');
      const maxFwd = isF1 ? (boost ? 44 : 34) : boost ? 35 : 26;
      const maxRev = isF1 ? -14 : -11;

      if (handbrake) {
        const brakeDecel = (isF1 ? 42 : 34) * dt;
        if (Math.abs(v.speed) <= brakeDecel) v.speed = 0;
        else v.speed -= Math.sign(v.speed) * brakeDecel;
      } else if (throttle > 0 && hasFuel) {
        const accelRate = isF1 ? (boost ? 36 : 27) : boost ? 28 : 20;
        v.speed = Math.min(maxFwd, v.speed + accelRate * dt);
        v.fuel = Math.max(0, v.fuel - (boost ? 2.45 : 1.15) * dt);
      } else if (throttle < 0 && hasFuel) {
        v.speed = Math.max(maxRev, v.speed - (isF1 ? 30 : 24) * dt);
        v.fuel = Math.max(0, v.fuel - 0.9 * dt);
      } else {
        const drag = (hasFuel ? 10 : 12.5) * dt;
        if (Math.abs(v.speed) <= drag) v.speed = 0;
        else v.speed -= Math.sign(v.speed) * drag;
      }

      const speedFactor = Math.min(1, Math.abs(v.speed) / 5.5);
      const steerDir = v.speed >= -0.2 ? 1 : -1;
      const yawDelta = steerInput * steerDir * (isF1 ? 2.58 : 2.15) * speedFactor * dt;
      v.yaw += yawDelta;

      if (Math.abs(yawDelta) > 0.0001) {
        this.camYaw += yawDelta * 0.72;
      }

      const prevX = v.x;
      const prevZ = v.z;
      const prevSpeed = v.speed;
      const sinY = Math.sin(v.yaw);
      const cosY = Math.cos(v.yaw);

      _vehPosTmp.set(v.x + sinY * v.speed * dt, v.y, v.z + cosY * v.speed * dt);

      // Keep cars out of deep water while allowing them to cross 3D river bridges
      const nextGroundY = getWalkableGroundY(_vehPosTmp.x, _vehPosTmp.z, v.y + 1.4, this.world.floorSlabs);
      const prevGroundY = getWalkableGroundY(prevX, prevZ, v.y + 1.4, this.world.floorSlabs);
      if (nextGroundY < 0.35 && prevGroundY >= 0.35) {
        _vehPosTmp.x = prevX;
        _vehPosTmp.z = prevZ;
        v.speed *= -0.25;
      }

      // Resolve collisions at center + front/rear bumper to eliminate wall clipping
      let hitWall = resolveHorizontalCollisions(
        _vehPosTmp,
        1.35,
        1.75,
        this.world.boxColliders,
        this.world.cylinderColliders,
      );
      for (const offset of [0.95, -0.95]) {
        const probeX = _vehPosTmp.x + sinY * offset;
        const probeZ = _vehPosTmp.z + cosY * offset;
        const preX = probeX;
        const preZ = probeZ;
        _lookAtTmp.set(probeX, v.y, probeZ);
        if (
          resolveHorizontalCollisions(
            _lookAtTmp,
            1.05,
            1.75,
            this.world.boxColliders,
            this.world.cylinderColliders,
          )
        ) {
          hitWall = true;
          _vehPosTmp.x += _lookAtTmp.x - preX;
          _vehPosTmp.z += _lookAtTmp.z - preZ;
        }
      }

      if (hitWall) {
        if (Math.abs(prevSpeed) > 12) {
          const crashDmg = Math.min(70, Math.round((Math.abs(prevSpeed) - 10) * 2.4));
          v.speed = -prevSpeed * 0.25;
          this.spawnImpactParticles(v.x + sinY * 1.6, v.y + 0.8, v.z + cosY * 1.6, 0xfbbf24, 6);
          this.damageVehicle(v, crashDmg, -1, 'Collision');
          if (v.destroyed) return;
        } else {
          v.speed *= 0.45;
        }
      }
      v.x = _vehPosTmp.x;
      v.z = _vehPosTmp.z;

      const groundY = getWalkableGroundY(v.x, v.z, v.y + 0.55, this.world.floorSlabs);
      const safeGroundY = Math.max(0.45, groundY);

      if (!v.airborne && v.y > safeGroundY + 0.5 && Math.abs(v.speed) > 12) {
        v.airborne = true;
        v.verticalSpeed = Math.max(4.5, Math.abs(v.speed) * 0.34);
      }

      if (v.airborne) {
        v.verticalSpeed -= 20 * dt;
        v.y += v.verticalSpeed * dt;
        if (v.y <= safeGroundY) {
          v.y = safeGroundY;
          v.verticalSpeed = 0;
          v.airborne = false;
        }
      } else {
        v.y = THREE.MathUtils.damp(v.y, safeGroundY, 16, dt);
        v.verticalSpeed = 0;
      }

      // Terrain, bridge & tremplin slope pitch & roll suspension
      const probeMaxY = v.y + 1.4;
      const hFront = getWalkableGroundY(v.x + sinY * 1.5, v.z + cosY * 1.5, probeMaxY, this.world.floorSlabs);
      const hBack = getWalkableGroundY(v.x - sinY * 1.5, v.z - cosY * 1.5, probeMaxY, this.world.floorSlabs);
      const hLeft = getWalkableGroundY(v.x + cosY * 0.95, v.z - sinY * 0.95, probeMaxY, this.world.floorSlabs);
      const hRight = getWalkableGroundY(v.x - cosY * 0.95, v.z + sinY * 0.95, probeMaxY, this.world.floorSlabs);
      const targetPitch = v.airborne
        ? THREE.MathUtils.clamp(Math.atan2(v.verticalSpeed, Math.max(10, Math.abs(v.speed))), -0.45, 0.45)
        : THREE.MathUtils.clamp(Math.atan2(hFront - hBack, 3.0), -0.42, 0.42);
      const targetRoll = THREE.MathUtils.clamp(
        Math.atan2(hLeft - hRight, 1.9) - steerInput * speedFactor * (isF1 ? 0.04 : 0.06),
        -0.3,
        0.3,
      );

      v.pitch = THREE.MathUtils.damp(v.pitch, targetPitch, 10, dt);
      v.roll = THREE.MathUtils.damp(v.roll, targetRoll, 10, dt);
      v.steerAngle = THREE.MathUtils.damp(v.steerAngle, steerInput * 0.42, 12, dt);
      v.wheelSpin += (v.speed / (isF1 ? 0.36 : 0.43)) * dt;

      // Ramming bots at speed deals impact damage to bot and minor bumper wear
      if (Math.abs(v.speed) > 9.5) {
        for (let i = 0; i < this.bots.length; i++) {
          const bot = this.bots[i];
          if (!bot.alive || bot.dropState === 'bus') continue;
          const dx = bot.pos.x - v.x;
          const dz = bot.pos.z - v.z;
          const d = Math.hypot(dx, dz);
          if (d < 2.25 && Math.abs(bot.pos.y - v.y) < 2.2) {
            const pushX = (dx / (d || 1)) * 3.0;
            const pushZ = (dz / (d || 1)) * 3.0;
            const botClamp = ISLAND_PLAYABLE_RADIUS - 4;
            bot.pos.x = THREE.MathUtils.clamp(bot.pos.x + pushX, -botClamp, botClamp);
            bot.pos.z = THREE.MathUtils.clamp(bot.pos.z + pushZ, -botClamp, botClamp);
            const ramDmg = Math.min(85, Math.round(Math.abs(v.speed) * 2.5));
            let rem = ramDmg;
            if (bot.shield > 0) {
              const abs = Math.min(bot.shield, rem);
              bot.shield -= abs;
              rem -= abs;
            }
            bot.hp = Math.max(0, bot.hp - rem);
            this.damageDealt += ramDmg;
            this.hitMarkerKind = bot.hp <= 0 ? 'elim' : 'body';
            this.hitMarkerTimer = 0.25;
            this.sound.playHit(false, bot.hp <= 0);
            this.spawnImpactParticles(bot.pos.x, bot.pos.y + 1.0, bot.pos.z, 0xfbbf24, 8);
            v.speed *= 0.72;
            if (bot.hp <= 0) {
              this.eliminateBot(bot, 0, 'Vous', v.name);
            }
            this.damageVehicle(v, 14, -1, 'Collision');
            if (v.destroyed) return;
          }
        }
      }
    } else if (v.kind === 'helicopter') {
      // HELICOPTER VTOL FLIGHT PHYSICS
      const climbInput =
        (this.keyCodesDown.has('Space') ? 1 : 0) -
        (this.keyCodesDown.has('KeyC') ||
        this.keysDown.has('c') ||
        this.keyCodesDown.has('ControlLeft')
          ? 1
          : 0);

      if (hasFuel) {
        const burn = boost ? 2.75 : v.airborne ? 1.45 : throttle !== 0 || climbInput !== 0 ? 0.9 : 0.28;
        v.fuel = Math.max(0, v.fuel - burn * dt);
      }

      const maxFwd = boost ? 40 : 29;
      const maxRev = -13;
      if (!v.airborne) {
        if (hasFuel && climbInput > 0) {
          v.airborne = true;
          v.verticalSpeed = 8.0;
          v.y += 0.35;
        } else if (hasFuel && throttle > 0) {
          v.speed = Math.min(13, v.speed + 12 * dt);
        } else if (hasFuel && throttle < 0) {
          v.speed = Math.max(-7, v.speed - 10 * dt);
        } else {
          v.speed = THREE.MathUtils.damp(v.speed, 0, 5.5, dt);
        }
      } else {
        if (hasFuel && throttle > 0) {
          v.speed = Math.min(maxFwd, v.speed + (boost ? 24 : 18) * dt);
        } else if (hasFuel && throttle < 0) {
          v.speed = Math.max(maxRev, v.speed - 18 * dt);
        } else {
          // Hover drag in air
          v.speed = THREE.MathUtils.damp(v.speed, 0, 2.2, dt);
        }

        const targetVert = !hasFuel
          ? -6.5
          : climbInput > 0
            ? boost
              ? 18
              : 13.5
            : climbInput < 0
              ? -12.5
              : 0;
        v.verticalSpeed = THREE.MathUtils.damp(v.verticalSpeed, targetVert, 5.5, dt);
      }

      const yawRate = v.airborne ? 2.1 : 1.35;
      const yawDelta = steerInput * yawRate * dt;
      v.yaw += yawDelta;
      if (Math.abs(yawDelta) > 0.0001) {
        this.camYaw += yawDelta * 0.85;
      }

      if (v.airborne) {
        const nextY = THREE.MathUtils.clamp(v.y + v.verticalSpeed * dt, 0.45, 170);
        _vehPosTmp.set(
          v.x + Math.sin(v.yaw) * v.speed * dt,
          nextY,
          v.z + Math.cos(v.yaw) * v.speed * dt,
        );

        if (_vehPosTmp.y < 36) {
          const hitBuilding = resolveHorizontalCollisions(
            _vehPosTmp,
            2.1,
            3.0,
            this.world.boxColliders,
            this.world.cylinderColliders,
          );
          if (hitBuilding) {
            const impactDmg = Math.max(25, Math.round(Math.abs(v.speed) * 2.0));
            v.speed *= -0.3;
            this.spawnImpactParticles(_vehPosTmp.x, _vehPosTmp.y + 1.0, _vehPosTmp.z, 0xfbbf24, 6);
            this.damageVehicle(v, impactDmg, -1, 'Collision');
            if (v.destroyed) return;
          }
        }

        v.x = _vehPosTmp.x;
        v.y = _vehPosTmp.y;
        v.z = _vehPosTmp.z;

        const distFromCenter = Math.hypot(v.x, v.z);
        if (distFromCenter > 745) {
          const s = 745 / distFromCenter;
          v.x *= s;
          v.z *= s;
          v.yaw += Math.PI * 0.4 * dt;
        }

        const rawTerrainY = getTerrainHeight(v.x, v.z);
        const walkableY = getWalkableGroundY(v.x, v.z, v.y + 0.8, this.world.floorSlabs);
        const minGroundY = Math.max(0.75, walkableY);
        if (v.y <= minGroundY) {
          if (walkableY <= 0.65 && rawTerrainY <= 0.65 && v.verticalSpeed < -7.5) {
            v.y = 1.15;
            v.verticalSpeed = 4;
            this.spawnImpactParticles(v.x, 1.0, v.z, 0x38bdf8, 7);
            this.damageVehicle(v, 55, -1, 'Crash marin');
            if (v.destroyed) return;
          } else if (v.verticalSpeed < -10.5) {
            const crashDmg = Math.round(Math.abs(v.verticalSpeed) * 4.2);
            v.y = minGroundY + 0.35;
            v.verticalSpeed = 2;
            this.spawnImpactParticles(v.x, v.y + 0.6, v.z, 0xf97316, 8);
            this.damageVehicle(v, crashDmg, -1, 'Collision');
            if (v.destroyed) return;
          } else {
            v.y = minGroundY;
            v.airborne = false;
            v.verticalSpeed = 0;
            v.pitch = 0;
            v.roll = 0;
            v.speed *= 0.65;
          }
        }

        // Helicopter tilts nose slightly down when accelerating forward, back when braking
        const targetPitch = THREE.MathUtils.clamp(-v.speed / 105, -0.32, 0.24);
        v.pitch = THREE.MathUtils.damp(v.pitch, targetPitch, 6.0, dt);
        v.roll = THREE.MathUtils.damp(v.roll, -steerInput * 0.36, 6.5, dt);
      } else {
        const prevX = v.x;
        const prevZ = v.z;
        _vehPosTmp.set(
          v.x + Math.sin(v.yaw) * v.speed * dt,
          v.y,
          v.z + Math.cos(v.yaw) * v.speed * dt,
        );
        if (
          getWalkableGroundY(_vehPosTmp.x, _vehPosTmp.z, v.y + 1.2, this.world.floorSlabs) < 0.45 &&
          getWalkableGroundY(prevX, prevZ, v.y + 1.2, this.world.floorSlabs) >= 0.45
        ) {
          _vehPosTmp.x = prevX;
          _vehPosTmp.z = prevZ;
          v.speed = 0;
        }
        const hitWall = resolveHorizontalCollisions(
          _vehPosTmp,
          2.1,
          3.0,
          this.world.boxColliders,
          this.world.cylinderColliders,
        );
        if (hitWall) v.speed *= -0.25;
        v.x = _vehPosTmp.x;
        v.z = _vehPosTmp.z;
        const gY = Math.max(0.75, getWalkableGroundY(v.x, v.z, v.y + 0.6, this.world.floorSlabs));
        v.y = THREE.MathUtils.damp(v.y, gY, 12, dt);
        v.pitch = THREE.MathUtils.damp(v.pitch, 0, 10, dt);
        v.roll = THREE.MathUtils.damp(v.roll, 0, 10, dt);
      }

      v.propSpin += (hasFuel ? (v.airborne ? 24 : 15) : 4.5) * dt;
    } else if (v.kind === 'airplane') {
      // AIRPLANE FLIGHT PHYSICS
      const climbInput =
        (this.keyCodesDown.has('Space') ? 1 : 0) -
        (this.keyCodesDown.has('KeyC') ||
        this.keysDown.has('c') ||
        this.keyCodesDown.has('ControlLeft')
          ? 1
          : 0);

      const airOnly = this.gameMode === 'air_combat';
      const engineRunning = hasFuel && !v.engineOff;
      if (airOnly && this.airImmelmannCooldown > 0) {
        this.airImmelmannCooldown = Math.max(0, this.airImmelmannCooldown - dt);
      }
      if (airOnly && (!engineRunning || v.destroyed) && this.airManeuverKind !== 'none') {
        this.airManeuverKind = 'none';
        this.airImmelmannProgress = 0;
        v.roll = 0;
        v.pitch = THREE.MathUtils.clamp(v.pitch, AIR_COMBAT_MAX_DIVE_RAD, AIR_COMBAT_MAX_CLIMB_RAD);
      }

      if (engineRunning) {
        if (airOnly) {
          v.fuel = v.maxFuel;
        } else {
          const burn = boost ? 2.9 : v.airborne ? 1.55 : throttle !== 0 ? 0.9 : 0.2;
          v.fuel = Math.max(0, v.fuel - burn * dt);
        }
      }

      const airClassMeta = airOnly ? getAirplaneClassMeta(v.variant as AirplaneVariant) : null;
      const baseMaxSpeed = airClassMeta
        ? boost
          ? airClassMeta.boostSpeed
          : airClassMeta.maxSpeed
        : boost
          ? 62
          : 48;
      const inManeuver = airOnly && this.airManeuverKind !== 'none';
      const isSteepDive = airOnly && !inManeuver && v.pitch < -0.2;
      const maxSpeed = isSteepDive ? baseMaxSpeed * 1.26 : baseMaxSpeed;
      if (throttle > 0 && engineRunning) {
        v.speed = Math.min(maxSpeed, v.speed + (boost ? 24 : 17) * dt);
      } else if (throttle < 0 && (engineRunning || v.airborne)) {
        const minSpeed = v.airborne ? 12 : -6;
        v.speed = Math.max(minSpeed, v.speed - (engineRunning ? 20 : 12) * dt);
      } else if (v.airborne) {
        const targetAirspeed = engineRunning ? 27 : v.pitch < -0.15 ? 25 : 18.5;
        v.speed = THREE.MathUtils.damp(v.speed, targetAirspeed, engineRunning ? 0.45 : 0.68, dt);
      } else {
        const drag = 8 * dt;
        if (Math.abs(v.speed) <= drag) v.speed = 0;
        else v.speed -= Math.sign(v.speed) * drag;
      }

      // Gravity acceleration when diving steeply & gentle energy bleed when climbing steeply (air_combat only)
      if (airOnly && !inManeuver) {
        if (v.pitch < -0.18) {
          v.speed = Math.min(maxSpeed, v.speed + Math.sin(-v.pitch) * 28 * dt);
        } else if (v.pitch > 0.34 && v.speed > 18) {
          v.speed = Math.max(18, v.speed - Math.sin(v.pitch) * 9 * dt);
        }
      }

      const turnMult = airClassMeta ? airClassMeta.turnRateMult : 1;
      const yawRate =
        (v.airborne ? 1.35 : 1.15 * Math.min(1, Math.abs(v.speed) / 6)) * turnMult;
      const yawDelta = inManeuver ? 0 : steerInput * yawRate * dt;
      v.yaw += yawDelta;
      if (airOnly) {
        this.camYaw = v.yaw + Math.PI;
      } else if (Math.abs(yawDelta) > 0.0001) {
        this.camYaw += yawDelta * 0.85;
      }

      const groundAtPlane = airOnly
        ? 10
        : Math.max(0.5, getWalkableGroundY(v.x, v.z, v.y + 0.8, this.world.floorSlabs));

      if (airOnly) {
        v.airborne = true;
      } else if (!v.airborne && engineRunning) {
        if ((v.speed > 15 && climbInput > 0) || v.speed > 24) {
          v.airborne = true;
          v.pitch = Math.max(v.pitch, 0.16);
          v.y = groundAtPlane + 0.35;
        }
      }

      if (v.airborne) {
        const maneuverKind = airOnly ? this.airManeuverKind : 'none';
        const inImmelmann = maneuverKind !== 'none';
        if (maneuverKind === 'immelmann') {
          this.airImmelmannProgress = Math.min(
            1,
            this.airImmelmannProgress + dt / AIR_IMMELMANN_DURATION_SEC,
          );
          const p = this.airImmelmannProgress;
          const pT = THREE.MathUtils.clamp(p / 0.78, 0, 1);
          const smoothP = pT * pT * (3 - 2 * pT);
          const rT = THREE.MathUtils.clamp((p - 0.56) / 0.44, 0, 1);
          const smoothR = rT * rT * (3 - 2 * rT);
          v.pitch =
            this.airImmelmannStartPitch + (Math.PI - this.airImmelmannStartPitch) * smoothP;
          v.roll =
            this.airImmelmannStartRoll +
            (this.airImmelmannRollDir * Math.PI - this.airImmelmannStartRoll) * smoothR;
          v.speed = THREE.MathUtils.damp(v.speed, Math.max(36, baseMaxSpeed * 0.78), 3.0, dt);
        } else if (maneuverKind === 'chandelle') {
          this.airImmelmannProgress = Math.min(
            1,
            this.airImmelmannProgress + dt / AIR_CHANDELLE_DURATION_SEC,
          );
          const p = this.airImmelmannProgress;
          const smoothP = p * p * (3 - 2 * p);
          // Sweeping 180° horizontal turn while climbing gracefully upward (right-side up)
          v.yaw = this.airImmelmannStartYaw + this.airImmelmannRollDir * Math.PI * smoothP;
          v.pitch = THREE.MathUtils.clamp(
            this.airImmelmannStartPitch * (1 - smoothP) + Math.sin(p * Math.PI) * 0.88,
            -0.95,
            1.15,
          );
          v.roll =
            this.airImmelmannStartRoll * (1 - smoothP) +
            Math.sin(p * Math.PI) * (-this.airImmelmannRollDir * 1.18);
          v.speed = THREE.MathUtils.damp(v.speed, Math.max(38, baseMaxSpeed * 0.82), 3.0, dt);
        } else if (!engineRunning) {
          // Engine stopped or fuel empty: climbing is impossible, but diving (C) & steering (Q/D) remain active
          if (climbInput < 0) {
            v.pitch = THREE.MathUtils.clamp(
              v.pitch + climbInput * (airOnly ? 1.15 : 0.72) * dt,
              airOnly ? -1.15 : -0.5,
              -0.04,
            );
          } else {
            v.pitch = THREE.MathUtils.damp(v.pitch, -0.1, 1.8, dt);
          }
        } else if (climbInput !== 0) {
          const pitchRate = airOnly ? 1.28 : 0.72;
          v.pitch = THREE.MathUtils.clamp(
            v.pitch + climbInput * pitchRate * dt,
            airOnly ? AIR_COMBAT_MAX_DIVE_RAD : -0.48,
            airOnly ? AIR_COMBAT_MAX_CLIMB_RAD : 0.54,
          );
        } else if (!airOnly) {
          v.pitch = THREE.MathUtils.damp(v.pitch, 0.01, 1.3, dt);
        }

        const airMapScale = airOnly ? this.getAirMapScale() : 1;
        const baseMaxAirAlt = airOnly ? (airMapScale > 1 ? 225 : 182) : 165;
        const maxAirAlt = inImmelmann ? baseMaxAirAlt + 55 : baseMaxAirAlt;
        const horizSpd = v.speed * Math.cos(v.pitch);
        const vertSpd = v.speed * Math.sin(v.pitch);
        const nextY = v.y + vertSpd * dt;
        const clampedY =
          airOnly && !inImmelmann && v.y > baseMaxAirAlt
            ? Math.min(v.y, nextY)
            : Math.min(maxAirAlt, nextY);
        _vehPosTmp.set(
          v.x + Math.sin(v.yaw) * horizSpd * dt,
          clampedY,
          v.z + Math.cos(v.yaw) * horizSpd * dt,
        );

        // Collision check against floating sky-islands (all altitudes in air_combat) or low-altitude buildings
        if (airOnly || _vehPosTmp.y < 36) {
          const hitObstacle = resolveHorizontalCollisions(
            _vehPosTmp,
            2.35,
            3.6,
            this.world.boxColliders,
            this.world.cylinderColliders,
          );
          if (hitObstacle) {
            const impactDmg = Math.max(45, Math.round(v.speed * 2.4));
            v.speed = Math.max(15, v.speed * 0.55);
            _vehPosTmp.y += 1.4;
            if (this.airManeuverKind !== 'none') {
              this.airManeuverKind = 'none';
              this.airImmelmannProgress = 0;
              this.airImmelmannCooldown = AIR_IMMELMANN_COOLDOWN_SEC;
              v.roll = 0;
            }
            v.pitch = Math.max(0.18, v.pitch);
            this.spawnImpactParticles(_vehPosTmp.x, _vehPosTmp.y + 1.0, _vehPosTmp.z, 0xfbbf24, 8);
            this.damageVehicle(v, impactDmg, -1, 'Collision');
            if (v.destroyed) return;
          }
        }

        v.x = _vehPosTmp.x;
        v.y = _vehPosTmp.y;
        v.z = _vehPosTmp.z;

        // Soft airspace perimeter turnback (scaled 3x when air_combat uses >= 400 bots)
        const airTurnRadius = 745 * airMapScale;
        const distFromCenter = Math.hypot(v.x, v.z);
        if (distFromCenter > airTurnRadius) {
          const s = airTurnRadius / distFromCenter;
          v.x *= s;
          v.z *= s;
          v.yaw += Math.PI * 0.35 * dt;
        }

        if (airOnly) {
          // Pure sky floor: cushion steep dives smoothly above the lower cloud sea
          if (v.y < 24 && !inImmelmann && v.pitch < -0.25) {
            v.pitch = THREE.MathUtils.damp(v.pitch, 0.14, 4.2, dt);
          }
          if (v.y < 14) {
            v.y = Math.max(10, v.y);
            if (!inImmelmann && v.pitch < 0.08) {
              v.pitch = THREE.MathUtils.damp(v.pitch, 0.14, 5, dt);
            }
          }
        } else {
          const rawTerrainY = getTerrainHeight(v.x, v.z);
          const walkableY = getWalkableGroundY(v.x, v.z, v.y + 0.8, this.world.floorSlabs);
          const minTerrainY = Math.max(0.8, walkableY);
          if (v.y <= minTerrainY) {
            if (walkableY <= 0.7 && rawTerrainY <= 0.7) {
              // Water impact damage & bounce
              v.y = 1.35;
              v.pitch = 0.18;
              v.speed = Math.max(16, v.speed * 0.65);
              this.spawnImpactParticles(v.x, 1.1, v.z, 0x38bdf8, 8);
              this.damageVehicle(v, 75, -1, 'Crash marin');
              if (v.destroyed) return;
            } else if (v.pitch < -0.24 && v.speed > 26) {
              // Hard nose-dive crash
              const crashDmg = Math.round(v.speed * 3.0);
              v.y = minTerrainY + 0.55;
              v.pitch = 0.16;
              v.speed *= 0.55;
              this.spawnImpactParticles(v.x, v.y + 0.8, v.z, 0xf97316, 10);
              this.damageVehicle(v, crashDmg, -1, 'Crash');
              if (v.destroyed) return;
            } else if (v.pitch < 0.1 && v.speed < 38) {
              // Smooth runway/ground landing
              v.airborne = false;
              v.y = minTerrainY;
              v.pitch = 0;
              v.roll *= 0.3;
            } else {
              // Pull up safely over terrain slopes
              v.y = minTerrainY + 0.45;
              v.pitch = Math.max(0.14, v.pitch + 0.25);
            }
          }
        }
        if (inImmelmann) {
          if (this.airImmelmannProgress >= 1) {
            const finalYaw =
              maneuverKind === 'chandelle'
                ? this.airImmelmannStartYaw + this.airImmelmannRollDir * Math.PI
                : v.yaw + Math.PI;
            v.yaw = Math.atan2(Math.sin(finalYaw), Math.cos(finalYaw));
            v.pitch = 0;
            v.roll = 0;
            this.camYaw = v.yaw + Math.PI;
            this.camPitch = 0;
            this.airManeuverKind = 'none';
            this.airImmelmannProgress = 0;
            this.airImmelmannCooldown = AIR_IMMELMANN_COOLDOWN_SEC;
          }
        } else {
          const combinedSteer = airOnly
            ? THREE.MathUtils.clamp(steerInput + this.airMouseTurnAccum, -1, 1)
            : steerInput;
          v.roll = THREE.MathUtils.damp(v.roll, -combinedSteer * 0.52, 5.5, dt);
          if (airOnly) {
            this.airMouseTurnAccum = THREE.MathUtils.damp(this.airMouseTurnAccum, 0, 7.5, dt);
          }
        }
      } else {
        // Taxiing on runway / ground
        const prevSpeed = v.speed;
        const prevX = v.x;
        const prevZ = v.z;
        _vehPosTmp.set(
          v.x + Math.sin(v.yaw) * v.speed * dt,
          v.y,
          v.z + Math.cos(v.yaw) * v.speed * dt,
        );
        if (
          getWalkableGroundY(_vehPosTmp.x, _vehPosTmp.z, v.y + 1.2, this.world.floorSlabs) < 0.45 &&
          getWalkableGroundY(prevX, prevZ, v.y + 1.2, this.world.floorSlabs) >= 0.45
        ) {
          _vehPosTmp.x = prevX;
          _vehPosTmp.z = prevZ;
          v.speed *= -0.2;
        }
        const hitWall = resolveHorizontalCollisions(
          _vehPosTmp,
          2.35,
          3.4,
          this.world.boxColliders,
          this.world.cylinderColliders,
        );
        if (hitWall) {
          if (Math.abs(prevSpeed) > 12) {
            const taxiDmg = Math.round((Math.abs(prevSpeed) - 9) * 2.5);
            v.speed = -prevSpeed * 0.22;
            this.damageVehicle(v, taxiDmg, -1, 'Collision');
            if (v.destroyed) return;
          } else {
            v.speed *= 0.45;
          }
        }
        v.x = _vehPosTmp.x;
        v.z = _vehPosTmp.z;
        const gY = Math.max(0.8, getWalkableGroundY(v.x, v.z, v.y + 0.5, this.world.floorSlabs));
        if (v.y > gY + 0.65 && v.speed > 12 && engineRunning) {
          // Launching off an airstrip tremplin ramp straight into flight
          v.airborne = true;
          v.pitch = Math.max(v.pitch, 0.25);
          v.y += 0.3;
        } else {
          const sinP = Math.sin(v.yaw);
          const cosP = Math.cos(v.yaw);
          const pFront = getWalkableGroundY(v.x + sinP * 2.2, v.z + cosP * 2.2, v.y + 1.4, this.world.floorSlabs);
          const pBack = getWalkableGroundY(v.x - sinP * 2.2, v.z - cosP * 2.2, v.y + 1.4, this.world.floorSlabs);
          const rampPitch = THREE.MathUtils.clamp(Math.atan2(pFront - pBack, 4.4), -0.25, 0.38);
          v.y = THREE.MathUtils.damp(v.y, gY, 12, dt);
          v.pitch = THREE.MathUtils.damp(v.pitch, rampPitch, 10, dt);
        }
        v.roll = THREE.MathUtils.damp(v.roll, -steerInput * 0.06, 8, dt);
        v.wheelSpin += (v.speed / 0.32) * dt;
      }

      v.propSpin += (engineRunning ? 6 + Math.abs(v.speed) * 0.95 : v.airborne ? 1.8 : 0) * dt;
    } else {
      // PATROL BOAT WATER & 20MM TURRET PHYSICS
      const handbrake = this.keyCodesDown.has('Space');
      const maxFwd = boost ? 34 : 25;
      const maxRev = -10;

      if (handbrake) {
        const brakeDecel = 28 * dt;
        if (Math.abs(v.speed) <= brakeDecel) v.speed = 0;
        else v.speed -= Math.sign(v.speed) * brakeDecel;
      } else if (throttle > 0 && hasFuel) {
        v.speed = Math.min(maxFwd, v.speed + (boost ? 24 : 17) * dt);
        v.fuel = Math.max(0, v.fuel - (boost ? 2.25 : 1.0) * dt);
      } else if (throttle < 0 && hasFuel) {
        v.speed = Math.max(maxRev, v.speed - 18 * dt);
        v.fuel = Math.max(0, v.fuel - 0.75 * dt);
      } else {
        const drag = 6.2 * dt;
        if (Math.abs(v.speed) <= drag) v.speed = 0;
        else v.speed -= Math.sign(v.speed) * drag;
      }

      const steerRatio = 0.35 + 0.65 * Math.min(1, Math.abs(v.speed) / 6);
      const steerDir = v.speed >= -0.25 ? 1 : -1;
      const yawDelta = steerInput * steerDir * 1.65 * steerRatio * dt;
      v.yaw += yawDelta;
      if (Math.abs(yawDelta) > 0.0001 && !this.isAiming) {
        this.camYaw += yawDelta * 0.72;
      }

      const prevX = v.x;
      const prevZ = v.z;
      const sinY = Math.sin(v.yaw);
      const cosY = Math.cos(v.yaw);
      _vehPosTmp.set(v.x + sinY * v.speed * dt, WATER_LEVEL, v.z + cosY * v.speed * dt);

      // Keep boat on water (ocean, lakes & rivers) while preventing beaching onto dry land
      const nextTerrainY = getTerrainHeight(_vehPosTmp.x, _vehPosTmp.z);
      const prevTerrainY = getTerrainHeight(prevX, prevZ);
      if (nextTerrainY > 0.18 && nextTerrainY > prevTerrainY) {
        _vehPosTmp.x = prevX;
        _vehPosTmp.z = prevZ;
        v.speed *= -0.22;
      }

      const hitObstacle = resolveHorizontalCollisions(
        _vehPosTmp,
        v.radius,
        v.height,
        this.world.boxColliders,
        this.world.cylinderColliders,
      );
      if (hitObstacle) {
        if (Math.abs(v.speed) > 13) {
          this.damageVehicle(v, Math.round(Math.abs(v.speed) * 1.8), -1, 'Collision');
          if (v.destroyed) return;
        }
        v.speed *= -0.25;
      }

      v.x = _vehPosTmp.x;
      v.z = _vehPosTmp.z;
      const distFromCenter = Math.hypot(v.x, v.z);
      if (distFromCenter > 775) {
        const s = 775 / distFromCenter;
        v.x *= s;
        v.z *= s;
        v.speed *= 0.6;
      }

      const waveY =
        WATER_LEVEL +
        Math.sin(this.elapsed * 2.2 + v.uid) * 0.06 +
        Math.min(0.09, Math.abs(v.speed) * 0.0035);
      v.y = THREE.MathUtils.damp(v.y, waveY, 10, dt);
      v.pitch = THREE.MathUtils.damp(
        v.pitch,
        THREE.MathUtils.clamp(v.speed * 0.0055, -0.06, 0.11),
        8,
        dt,
      );
      v.roll = THREE.MathUtils.damp(
        v.roll,
        -steerInput * Math.min(1, Math.abs(v.speed) / 14) * 0.22,
        8,
        dt,
      );
      v.propSpin += (hasFuel ? 6 + Math.abs(v.speed) * 1.45 : 0.8) * dt;

      if (Math.abs(v.speed) > 6 && Math.random() < dt * 16) {
        this.spawnImpactParticles(
          v.x - sinY * 3.85 + (Math.random() - 0.5) * 0.9,
          WATER_LEVEL + 0.18,
          v.z - cosY * 3.85 + (Math.random() - 0.5) * 0.9,
          0xe0f2fe,
          1,
        );
      }

      // Articulate 20mm bow turret to track player aim 360°
      if (v.turretYawPivot) {
        v.turretYawPivot.rotation.y = this.camYaw + Math.PI - v.yaw;
      }
      if (v.turretPitchPivot) {
        v.turretPitchPivot.rotation.x = THREE.MathUtils.clamp(this.camPitch, -0.45, 0.55);
      }

      if (this.matchAutoAimEnabled) {
        this.applyAutoRecalibration(dt, false);
      }
    }

    // Smoke puffs when vehicle is heavily damaged (< 200 / 500 PV)
    if (v.hp < 200 && Math.random() < dt * 7) {
      this.spawnImpactParticles(v.x, v.y + 1.35, v.z, v.hp < 90 ? 0xf97316 : 0x475569, 1);
    }

    // Apply vehicle transforms & articulated wheel/propeller/rotor animations
    this.syncVehicleTransform(v);

    // Keep playerPos synced for storm, minimap & POI tracking
    this.playerPos.set(v.x, v.y + 0.5, v.z);
    this.playerBodyYaw = v.yaw;

    const isAirCockpit = this.gameMode === 'air_combat' && v.kind === 'airplane';
    if (isAirCockpit) {
      this.updateAirCombatLock(v, dt);
    } else if (
      (v.kind === 'airplane' || v.kind === 'helicopter') &&
      this.matchAutoAimEnabled
    ) {
      this.applyAutoRecalibration(dt, false);
    }

    // Chase Camera, First-Person Fighter Cockpit, Boat 8x Mega Scope, or Aircraft Air-to-Ground Optical Sight
    const isBoatMegaScope = v.kind === 'boat' && this.isAiming;
    const isAirOpticalSight =
      !isAirCockpit && (v.kind === 'airplane' || v.kind === 'helicopter') && this.isAiming;
    const speedMaxRef = v.kind === 'airplane' ? 52 : v.kind === 'helicopter' ? 38 : 34;
    const speedRatio = Math.min(1, Math.abs(v.speed) / speedMaxRef);
    const targetFov = isAirCockpit
      ? this.isAiming
        ? 44
        : 76 + speedRatio * 7
      : isBoatMegaScope
        ? 13
        : isAirOpticalSight
          ? 30
          : 68 + speedRatio * 10;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(
        this.camera.fov,
        targetFov,
        isBoatMegaScope || isAirOpticalSight || isAirCockpit ? 14 : 7,
        dt,
      );
      this.camera.updateProjectionMatrix();
    }

    const cosPitch = Math.cos(this.camPitch);
    const sinPitch = Math.sin(this.camPitch);
    if (isAirCockpit) {
      v.group.updateMatrixWorld(true);
      _cockpitEye.set(0, 3.22, 3.65).applyMatrix4(v.visualPivot.matrixWorld);
      _cockpitLook.set(0, 3.12, 46.0).applyMatrix4(v.visualPivot.matrixWorld);
      _cockpitUp.set(0, 1, 0).transformDirection(v.visualPivot.matrixWorld).normalize();
      this.camera.position.copy(_cockpitEye);
      this.camera.up.copy(_cockpitUp);
      this.camera.lookAt(_cockpitLook);
      this.camYaw = v.yaw + Math.PI;
      this.camPitch = -v.pitch;
      this.scopeRangeMeters = this.computeLongRangeCameraHit(650);
    } else if (isBoatMegaScope) {
      this.camera.up.set(0, 1, 0);
      const sinY = Math.sin(v.yaw);
      const cosY = Math.cos(v.yaw);
      _desiredCamPos.set(v.x + sinY * 1.48, v.y + 2.85, v.z + cosY * 1.48);
      this.camera.position.copy(_desiredCamPos);
      _lookAtTmp.set(
        _desiredCamPos.x - Math.sin(this.camYaw) * cosPitch * 40,
        _desiredCamPos.y - sinPitch * 40,
        _desiredCamPos.z - Math.cos(this.camYaw) * cosPitch * 40,
      );
      this.camera.lookAt(_lookAtTmp);
      this.scopeRangeMeters = this.computeLongRangeCameraHit(520);
    } else if (isAirOpticalSight) {
      this.camera.up.set(0, 1, 0);
      const sinY = Math.sin(v.yaw);
      const cosY = Math.cos(v.yaw);
      const fwdDist = v.kind === 'airplane' ? 4.4 : 2.5;
      const sightH = v.kind === 'airplane' ? 2.55 : 2.15;
      _desiredCamPos.set(v.x + sinY * fwdDist, v.y + sightH, v.z + cosY * fwdDist);
      this.camera.position.copy(_desiredCamPos);
      _lookAtTmp.set(
        _desiredCamPos.x - Math.sin(this.camYaw) * cosPitch * 40,
        _desiredCamPos.y - sinPitch * 40,
        _desiredCamPos.z - Math.cos(this.camYaw) * cosPitch * 40,
      );
      this.camera.lookAt(_lookAtTmp);
      this.scopeRangeMeters = this.computeLongRangeCameraHit(560);
    } else {
      this.camera.up.set(0, 1, 0);
      const baseDist =
        v.kind === 'airplane' ? 14.8 : v.kind === 'helicopter' ? 11.8 : v.kind === 'boat' ? 10.2 : 7.2;
      const desiredDist = baseDist + speedRatio * 2.0;
      this.currentCamDist = THREE.MathUtils.damp(this.currentCamDist, desiredDist, 10, dt);

      const pivotH =
        v.kind === 'airplane' ? 2.4 : v.kind === 'helicopter' ? 2.2 : v.kind === 'boat' ? 2.05 : 1.55;
      _pivotPos.set(v.x, v.y + pivotH, v.z);
      _desiredCamPos.set(
        _pivotPos.x + Math.sin(this.camYaw) * cosPitch * this.currentCamDist,
        _pivotPos.y + sinPitch * this.currentCamDist,
        _pivotPos.z + Math.cos(this.camYaw) * cosPitch * this.currentCamDist,
      );
      if (this.gameMode !== 'air_combat') {
        const groundUnderCam = getTerrainHeight(_desiredCamPos.x, _desiredCamPos.z) + 0.65;
        if (_desiredCamPos.y < groundUnderCam) _desiredCamPos.y = groundUnderCam;
      }

      this.camera.position.copy(_desiredCamPos);
      _lookAtTmp.set(
        _pivotPos.x - Math.sin(this.camYaw) * cosPitch * 18,
        _pivotPos.y - sinPitch * 18,
        _pivotPos.z - Math.cos(this.camYaw) * cosPitch * 18,
      );
      this.camera.lookAt(_lookAtTmp);

      if (v.kind === 'airplane' || v.kind === 'helicopter') {
        this.scopeRangeMeters = this.computeLongRangeCameraHit(560);
      } else {
        this.scopeRangeMeters = null;
      }
    }

    const snapX = Math.round(this.playerPos.x);
    const snapZ = Math.round(this.playerPos.z);
    const snapY = this.gameMode === 'air_combat' ? Math.round(this.playerPos.y) : 2;
    this.sunLight.position.set(snapX + 60, snapY + 95, snapZ + 45);
    this.sunLight.target.position.set(snapX, snapY, snapZ);
    this.sunLight.target.updateMatrixWorld();
  }

  private syncVehicleTransform(v: VehicleEntity) {
    v.group.position.set(v.x, v.y, v.z);
    v.group.rotation.y = v.yaw;
    v.visualPivot.rotation.x = -v.pitch;
    v.visualPivot.rotation.z = v.roll;

    for (let i = 0; i < v.frontWheelPivots.length; i++) {
      v.frontWheelPivots[i].rotation.y = v.steerAngle;
    }
    for (let i = 0; i < v.wheelMeshes.length; i++) {
      v.wheelMeshes[i].rotation.x = v.wheelSpin;
    }
    for (let i = 0; i < v.spinParts.length; i++) {
      v.spinParts[i].rotation.z = v.propSpin;
    }
    for (let i = 0; i < v.rotorParts.length; i++) {
      v.rotorParts[i].rotation.y = v.propSpin;
    }
    for (let i = 0; i < v.tailRotorParts.length; i++) {
      v.tailRotorParts[i].rotation.x = v.propSpin * 1.65;
    }
  }

  private tryStartAirManeuver(kind: 'immelmann' | 'chandelle') {
    if (
      this.gameMode !== 'air_combat' ||
      this.phase !== 'playing' ||
      !this.playerAlive ||
      !this.activeVehicle ||
      this.activeVehicle.kind !== 'airplane' ||
      this.activeVehicle.destroyed ||
      this.activeVehicle.engineOff ||
      this.airManeuverKind !== 'none' ||
      this.airImmelmannCooldown > 0
    ) {
      return;
    }
    const v = this.activeVehicle;
    const steerLeft = this.keysDown.has('q') || this.keysDown.has('a') || this.keyCodesDown.has('ArrowLeft');
    const steerRight = this.keysDown.has('d') || this.keyCodesDown.has('ArrowRight');
    const turnHint = (steerLeft ? 1 : 0) - (steerRight ? 1 : 0);
    this.airManeuverKind = kind;
    this.airImmelmannProgress = 0;
    this.airImmelmannStartYaw = v.yaw;
    this.airImmelmannStartPitch = v.pitch;
    this.airImmelmannStartRoll = v.roll;
    if (kind === 'chandelle') {
      this.airImmelmannRollDir = turnHint !== 0 ? turnHint : v.roll > 0.05 ? -1 : 1;
      v.speed = Math.max(v.speed, 36);
    } else {
      this.airImmelmannRollDir = v.roll < -0.05 ? -1 : 1;
      v.speed = Math.max(v.speed, 34);
    }
    this.airMouseTurnAccum = 0;
    this.sound.playPickup();
  }

  private updateAirCombatLock(v: VehicleEntity, dt: number) {
    if (this.airMissileWarnTimer > 0) {
      this.airMissileWarnTimer = Math.max(0, this.airMissileWarnTimer - dt);
      if (this.airMissileWarnTimer <= 0) {
        this.airMissileWarnReason = 'none';
      }
    }

    if (!this.world || !this.playerAlive || this.phase !== 'playing') {
      this.airLockTargetUid = null;
      this.airLockSeconds = 0;
      this.airLocked = false;
      this.autoAimLocked = false;
      return;
    }

    const cosP = Math.cos(v.pitch);
    _airPlayerFwd
      .set(Math.sin(v.yaw) * cosP, Math.sin(v.pitch), Math.cos(v.yaw) * cosP)
      .normalize();

    const ox = v.x;
    const oy = v.y + 2.5;
    const oz = v.z;
    const maxLockDist = this.getAirMapScale() > 1 ? 760 : 580;

    let bestCandidate: VehicleEntity | null = null;
    let bestScore = Infinity;

    for (let i = 0; i < this.world.vehicles.length; i++) {
      const cand = this.world.vehicles[i];
      if (cand === v || cand.destroyed || cand.kind !== 'airplane') continue;

      const dx = cand.x - ox;
      if (dx > maxLockDist || dx < -maxLockDist) continue;
      const dz = cand.z - oz;
      if (dz > maxLockDist || dz < -maxLockDist) continue;
      const dy = cand.y + cand.height * 0.5 - oy;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 10 || dist > maxLockDist) continue;

      const inv = 1 / dist;
      const nx = dx * inv;
      const ny = dy * inv;
      const nz = dz * inv;
      const dot = nx * _airPlayerFwd.x + ny * _airPlayerFwd.y + nz * _airPlayerFwd.z;
      // Must stay within forward cockpit HUD line of sight
      if (dot < 0.90) continue;

      const envHit = raycastEnvironment(
        ox,
        oy,
        oz,
        nx,
        ny,
        nz,
        dist,
        this.world.boxColliders,
        this.world.cylinderColliders,
        false,
      );
      if (envHit < dist - 2.0) continue;

      const keepBias = cand.uid === this.airLockTargetUid ? -18 : 0;
      const score = (1 - dot) * 420 + dist * 0.08 + keepBias;
      if (score < bestScore) {
        bestScore = score;
        bestCandidate = cand;
      }
    }

    if (bestCandidate) {
      if (bestCandidate.uid === this.airLockTargetUid) {
        this.airLockSeconds = Math.min(AIR_LOCK_REQUIRED_SEC, this.airLockSeconds + dt);
      } else {
        this.airLockTargetUid = bestCandidate.uid;
        this.airLockSeconds = dt;
        this.airLocked = false;
      }
      this.airLocked = this.airLockSeconds >= AIR_LOCK_REQUIRED_SEC - 0.001;
    } else {
      this.airLockSeconds = Math.max(0, this.airLockSeconds - dt * 1.35);
      if (this.airLockSeconds <= 0) {
        this.airLockTargetUid = null;
      }
      this.airLocked = false;
    }
    this.autoAimLocked = this.airLocked;
  }

  private updateIdleVehicles(dt: number) {
    if (!this.world) return;
    for (let i = 0; i < this.world.vehicles.length; i++) {
      const v = this.world.vehicles[i];
      if (v.destroyed || v === this.activeVehicle || v.occupantBotId !== null) continue;

      if (v.hp < 200 && Math.random() < dt * 4) {
        this.spawnImpactParticles(v.x, v.y + 1.3, v.z, 0x475569, 1);
      }

      if (Math.abs(v.speed) > 0.08 || v.airborne) {
        if (v.airborne && v.kind === 'airplane') {
          // Unpiloted plane glides gently down until touching down
          v.speed = THREE.MathUtils.damp(v.speed, 16, 0.5, dt);
          v.pitch = THREE.MathUtils.damp(v.pitch, -0.18, 2.5, dt);
          v.roll = THREE.MathUtils.damp(v.roll, 0, 2.5, dt);
          const airClamp = ISLAND_PLAYABLE_RADIUS - 2;
          v.x = THREE.MathUtils.clamp(v.x + Math.sin(v.yaw) * v.speed * dt, -airClamp, airClamp);
          v.z = THREE.MathUtils.clamp(v.z + Math.cos(v.yaw) * v.speed * dt, -airClamp, airClamp);
          v.y += v.speed * Math.sin(v.pitch) * dt;
          v.propSpin += (4 + v.speed * 0.5) * dt;

          const gY = Math.max(0.8, getWalkableGroundY(v.x, v.z, v.y + 0.8, this.world.floorSlabs));
          if (v.y <= gY) {
            v.y = gY;
            v.airborne = false;
            v.pitch = 0;
            v.roll = 0;
            v.speed *= 0.4;
          }
        } else if (v.airborne && v.kind === 'helicopter') {
          // Unpiloted helicopter descends smoothly in autorotation
          v.speed = THREE.MathUtils.damp(v.speed, 0, 1.5, dt);
          v.pitch = THREE.MathUtils.damp(v.pitch, 0, 3.0, dt);
          v.roll = THREE.MathUtils.damp(v.roll, 0, 3.0, dt);
          const airClamp = ISLAND_PLAYABLE_RADIUS - 2;
          v.x = THREE.MathUtils.clamp(v.x + Math.sin(v.yaw) * v.speed * dt, -airClamp, airClamp);
          v.z = THREE.MathUtils.clamp(v.z + Math.cos(v.yaw) * v.speed * dt, -airClamp, airClamp);
          v.y -= 5.2 * dt;
          v.propSpin += 8 * dt;

          const gY = Math.max(0.75, getWalkableGroundY(v.x, v.z, v.y + 0.8, this.world.floorSlabs));
          if (v.y <= gY) {
            v.y = gY;
            v.airborne = false;
            v.verticalSpeed = 0;
            v.pitch = 0;
            v.roll = 0;
            v.speed = 0;
          }
        } else if (v.kind === 'boat') {
          const decel = 5.5 * dt;
          if (Math.abs(v.speed) <= decel) v.speed = 0;
          else v.speed -= Math.sign(v.speed) * decel;
          const prevX = v.x;
          const prevZ = v.z;
          _vehPosTmp.set(
            v.x + Math.sin(v.yaw) * v.speed * dt,
            WATER_LEVEL,
            v.z + Math.cos(v.yaw) * v.speed * dt,
          );
          if (getTerrainHeight(_vehPosTmp.x, _vehPosTmp.z) > 0.18) {
            _vehPosTmp.x = prevX;
            _vehPosTmp.z = prevZ;
            v.speed = 0;
          }
          const hit = resolveHorizontalCollisions(
            _vehPosTmp,
            v.radius,
            v.height,
            this.world.boxColliders,
            this.world.cylinderColliders,
          );
          if (hit) v.speed = 0;
          v.x = _vehPosTmp.x;
          v.z = _vehPosTmp.z;
          v.y = WATER_LEVEL + Math.sin(this.elapsed * 2.2 + v.uid) * 0.05;
          v.propSpin += (2 + Math.abs(v.speed) * 0.9) * dt;
        } else {
          const decel = 7.5 * dt;
          if (Math.abs(v.speed) <= decel) v.speed = 0;
          else v.speed -= Math.sign(v.speed) * decel;
          _vehPosTmp.set(
            v.x + Math.sin(v.yaw) * v.speed * dt,
            v.y,
            v.z + Math.cos(v.yaw) * v.speed * dt,
          );
          const hit = resolveHorizontalCollisions(
            _vehPosTmp,
            v.radius,
            v.height,
            this.world.boxColliders,
            this.world.cylinderColliders,
          );
          if (hit) v.speed = 0;
          v.x = _vehPosTmp.x;
          v.z = _vehPosTmp.z;
          const gY = Math.max(0.45, getWalkableGroundY(v.x, v.z, v.y + 0.5, this.world.floorSlabs));
          v.y = THREE.MathUtils.damp(v.y, gY, 10, dt);
          v.wheelSpin += (v.speed / 0.43) * dt;
        }
        this.syncVehicleTransform(v);
      }
    }
  }

  private updateChestsAndLoot(dt: number) {
    if (!this.world) return;

    // Animate opening chests
    for (let i = 0; i < this.world.chests.length; i++) {
      const ch = this.world.chests[i];
      if (ch.opened && ch.openProgress < 1) {
        ch.openProgress = Math.min(1, ch.openProgress + dt * 3.8);
        ch.lidPivot.rotation.x = -ch.openProgress * 1.45;
      }
    }

    // Gentle hover & spin on nearby uncollected loot
    for (let i = 0; i < this.world.lootPickups.length; i++) {
      const lp = this.world.lootPickups[i];
      if (lp.collected) continue;
      const distSq =
        (lp.x - this.playerPos.x) * (lp.x - this.playerPos.x) +
        (lp.z - this.playerPos.z) * (lp.z - this.playerPos.z);
      if (distSq < 90 * 90) {
        lp.mesh.rotation.y += dt * 1.5;
        lp.mesh.position.y = lp.y + Math.sin(this.elapsed * 2.8 + lp.uid) * 0.08;
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        pt.active = false;
        pt.mesh.visible = false;
        continue;
      }
      pt.vy -= 14 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      pt.mesh.position.set(pt.x, pt.y, pt.z);
      const t = 1 - pt.life / pt.maxLife;
      pt.mesh.scale.setScalar(t);
      (pt.mesh.material as THREE.MeshBasicMaterial).opacity = t;
    }
  }

  private getNearbyInteractionPrompt(): InteractionPrompt | null {
    if (!this.world || !this.playerAlive) return null;
    if (this.activeVehicle) return null;

    for (const ch of this.world.chests) {
      if (ch.opened) continue;
      const d = Math.hypot(ch.x - this.playerPos.x, ch.z - this.playerPos.z);
      if (d < 2.8 && Math.abs(ch.y - this.playerPos.y) < 2.6) {
        return {
          keyHint: 'E',
          label: 'Ouvrir le coffre',
          sublabel: 'Arme rare & ravitaillement',
        };
      }
    }

    for (const v of this.world.vehicles) {
      if (v.destroyed) continue;
      const maxReach = v.kind === 'car' ? 4.2 : v.kind === 'boat' ? 7.2 : 6.2;
      const d = Math.hypot(v.x - this.playerPos.x, v.z - this.playerPos.z);
      if (d < maxReach && Math.abs(v.y - this.playerPos.y) < 4.2) {
        if (v.occupantBotId !== null) {
          return {
            keyHint: '!',
            label: `${v.name} (Occupé)`,
            sublabel: `Piloté par un adversaire · ${Math.ceil(v.hp)}/${v.maxHp} PV`,
          };
        }
        return {
          keyHint: 'E',
          label: v.kind === 'car' ? `Conduire ${v.name}` : `Piloter ${v.name}`,
          sublabel: `${Math.ceil(v.hp)}/${v.maxHp} PV · ${Math.ceil(v.fuel)}% Ess. · ${
            v.kind === 'airplane'
              ? 'Z+Espace · Armes Clic G/D'
              : v.kind === 'helicopter'
                ? 'Espace/C · Armes Clic G/D'
                : v.kind === 'boat'
                  ? 'Canon 20mm · Méga Viseur [O / Clic D]'
                  : 'ZQSD · Shift/U turbo'
          }`,
        };
      }
    }

    for (const lp of this.world.lootPickups) {
      if (lp.collected) continue;
      const d = Math.hypot(lp.x - this.playerPos.x, lp.z - this.playerPos.z);
      if (d < 3.0 && Math.abs(lp.y - this.playerPos.y) < 2.4) {
        if (lp.type === 'weapon' && lp.weaponId && lp.rarity) {
          return {
            keyHint: 'E',
            label: `Ramasser ${WEAPON_SPECS[lp.weaponId].name}`,
            sublabel: RARITY_LABELS[lp.rarity],
          };
        }
        if (lp.type === 'medkit') {
          return { keyHint: 'E', label: 'Kit de Soin (+40 PV)' };
        }
        if (lp.type === 'shield') {
          return { keyHint: 'E', label: 'Potion Bouclier (+35)' };
        }
        if (lp.type === 'fuel_can') {
          return {
            keyHint: 'E',
            label: "Bidon d'essence (+50%)",
            sublabel: this.fuelCans >= 3 ? 'Stock plein (3/3)' : `Stock ${this.fuelCans}/3 · [R] en véhicule`,
          };
        }
      }
    }

    return null;
  }

  private tick = () => {
    if (this.disposed) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);

    // Subtle sky cloud drift & ocean surface ripples
    this.cloudsMesh.rotation.y += dt * 0.004;
    this.waterBumpTex.offset.x = (this.waterBumpTex.offset.x + dt * 0.015) % 1;
    this.waterBumpTex.offset.y = (this.waterBumpTex.offset.y + dt * 0.01) % 1;

    if (this.phase === 'menu') {
      const t = this.clock.elapsedTime;
      const px = this.playerPos.x;
      const py = this.playerPos.y;
      const pz = this.playerPos.z;
      if (this.gameMode === 'air_combat' && this.menuAirplane) {
        if (this.playerRig) this.playerRig.root.visible = false;
        this.menuAirplane.yaw = 0.58 + t * 0.42;
        this.menuAirplane.roll = Math.sin(t * 0.9) * 0.18;
        this.menuAirplane.pitch = Math.sin(t * 0.6) * 0.06;
        this.menuAirplane.propSpin += 20 * dt;
        this.syncVehicleTransform(this.menuAirplane);
        this.camera.position.set(px - 10.6, py + 4.9, pz + 14.4);
        this.camera.lookAt(px + 3.0, py + 1.85, pz);
      } else {
        // Live 3D rotating showcase of the selected hero overlooking the island
        if (this.playerRig) {
          this.playerRig.root.visible = true;
          this.playerRig.root.position.set(px, py, pz);
          this.playerRig.root.rotation.y = Math.sin(t * 0.55) * 0.55 + t * 0.36;
          animateCharacterRig(
            this.playerRig,
            {
              horizSpeed: 0,
              isGrounded: true,
              isSprinting: false,
              isCrouching: false,
              isAiming: false,
              recoil: 0,
              aimPitch: 0,
            },
            dt,
            t,
            0,
          );
        }
        this.camera.position.set(px - 0.52, py + 1.48, pz + 3.45);
        this.camera.lookAt(px + 0.85, py + 1.02, pz);
      }
      this.updateChestsAndLoot(dt);
    } else if (this.phase === 'playing') {
      this.elapsed += dt;
      this.prevPlayerPos.copy(this.playerPos);
      this.updatePlayer(dt);
      if (dt > 0.0001) {
        this.playerVel.set(
          (this.playerPos.x - this.prevPlayerPos.x) / dt,
          (this.playerPos.y - this.prevPlayerPos.y) / dt,
          (this.playerPos.z - this.prevPlayerPos.z) / dt,
        );
      }
      if (this.phase === 'playing' && this.dropState !== 'bus') {
        this.updateStorm(dt);
      }
      if (this.phase === 'playing' && this.world) {
        this.updateIdleVehicles(dt);
        updateBots({
          dt,
          elapsed: this.elapsed,
          gameMode: this.gameMode,
          mapScale: this.getAirMapScale(),
          playerAlive: this.playerAlive && this.dropState === 'ground',
          playerPos: this.playerPos,
          playerVel: this.playerVel,
          cameraPos: this.camera.position,
          storm: this.storm,
          world: this.world,
          bots: this.bots,
          activeVehicle: this.activeVehicle,
          busProgress: this.busProgress,
          busX: this.busGroup.position.x,
          busY: this.busGroup.position.y,
          busZ: this.busGroup.position.z,
          onBotOpenChest: (bot, chest) => this.openChest(chest, false, bot),
          onBotCollectLoot: (bot, lp) => {
            if (lp.collected) return;
            if (lp.type === 'medkit') {
              bot.hp = Math.min(bot.maxHp, bot.hp + lp.amount);
            } else if (lp.type === 'shield') {
              bot.shield = Math.min(bot.maxShield, bot.shield + lp.amount);
            } else if (lp.type === 'weapon' && lp.weaponId && lp.rarity) {
              bot.weapon = createWeaponSlot(lp.weaponId, lp.rarity);
              setRigWeaponVisual(bot.rig, lp.weaponId);
            }
            lp.collected = true;
            lp.mesh.visible = false;
          },
          onBotFire: this.handleBotFire,
          onBotSyncVehicle: (veh) => this.syncVehicleTransform(veh),
          onBotVehicleFire: (veh, bot, targetPos) => {
            const isAirDogfight = this.gameMode === 'air_combat' && veh.kind === 'airplane';
            const projSpeed = veh.kind === 'boat' ? 350 : isAirDogfight ? 380 : 295;

            // Compute target velocity for predictive lead so moving aircraft/boats are genuinely hit
            let tvx = 0;
            let tvy = 0;
            let tvz = 0;
            if (bot.targetId === 0) {
              tvx = this.playerVel.x;
              tvy = this.playerVel.y;
              tvz = this.playerVel.z;
            } else if (bot.targetId && bot.targetId > 0) {
              const tBot = this.bots[bot.targetId - 1];
              const tVeh = tBot?.vehicleRef;
              if (tVeh && !tVeh.destroyed) {
                const cosP = Math.cos(tVeh.pitch);
                tvx = Math.sin(tVeh.yaw) * tVeh.speed * cosP;
                tvy = Math.sin(tVeh.pitch) * tVeh.speed;
                tvz = Math.cos(tVeh.yaw) * tVeh.speed * cosP;
              }
            }

            const rawDx = targetPos.x - veh.x;
            const rawDy = targetPos.y + (veh.kind === 'airplane' ? 0.2 : 0.9) - (veh.y + 1.0);
            const rawDz = targetPos.z - veh.z;
            const rawDist = Math.hypot(rawDx, rawDy, rawDz) || 1;
            const leadTime = Math.min(0.9, rawDist / projSpeed) * (bot.targetId === 0 ? 0.88 : 0.82);

            const dx = rawDx + tvx * leadTime;
            const dy = rawDy + tvy * leadTime;
            const dz = rawDz + tvz * leadTime;
            const dLen = Math.hypot(dx, dy, dz) || 1;
            const spread = veh.kind === 'boat' ? 0.017 : isAirDogfight ? 0.014 : 0.02;

            const wingOffsets = isAirDogfight ? [-3.4, 3.4] : [0];
            const rightX = Math.cos(veh.yaw);
            const rightZ = -Math.sin(veh.yaw);
            for (let wi = 0; wi < wingOffsets.length; wi++) {
              const sideOff = wingOffsets[wi];
              const dirX = dx / dLen + (Math.random() - 0.5) * spread;
              const dirY = dy / dLen + (Math.random() - 0.5) * spread * 0.8;
              const dirZ = dz / dLen + (Math.random() - 0.5) * spread;
              const inv = 1 / (Math.hypot(dirX, dirY, dirZ) || 1);

              const ox = veh.x + dirX * inv * 3.4 + rightX * sideOff;
              const oy = veh.y + (veh.kind === 'boat' ? 1.8 : 0.9);
              const oz = veh.z + dirZ * inv * 3.4 + rightZ * sideOff;

              this.spawnProjectile(
                ox,
                oy,
                oz,
                dirX * inv,
                dirY * inv,
                dirZ * inv,
                projSpeed,
                isAirDogfight ? AIR_COMBAT_LASER_RANGE : 280,
                veh.kind === 'boat' ? 22 : isAirDogfight ? 11 : 16,
                bot.id,
                bot.name,
                veh.kind === 'boat' ? 'bolt_carbine' : 'cyclone_ar',
                false,
                veh.kind === 'boat'
                  ? 'Canon 20mm Naval'
                  : isAirDogfight
                    ? 'Canons Laser'
                    : 'Canons 20mm',
              );
            }
            const distP = Math.hypot(veh.x - this.playerPos.x, veh.z - this.playerPos.z);
            if (distP < 110) {
              this.sound.playShoot('cyclone_ar', Math.max(0.05, 1 - distP / 110) * 0.45);
            }
          },
        });
      }
      if (this.phase === 'playing') {
        this.updateProjectiles(dt);
        this.updateChestsAndLoot(dt);
        this.updateParticles(dt);
      }

      // Prune old kill feed entries (> 6.5s)
      while (
        this.killFeed.length > 0 &&
        this.elapsed - this.killFeed[this.killFeed.length - 1].timestamp > 6.5
      ) {
        this.killFeed.pop();
      }
    }

    if (!this.contextLost) {
      this.renderer.render(this.scene, this.camera);
    }

    // Throttle React HUD emissions (~20 Hz) for smooth CPU performance on iMac i5
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.scheduleNextTick();
  };

  private scheduleNextTick() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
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

  private emitHud() {
    const activeWeapon = this.inventory[this.activeSlot];
    const reloadTotal = activeWeapon ? WEAPON_SPECS[activeWeapon.id].reloadTime : 1;
    const inStorm =
      this.dropState !== 'bus' &&
      Math.hypot(
        this.playerPos.x - this.storm.currentCenterX,
        this.playerPos.z - this.storm.currentCenterZ,
      ) > this.storm.currentRadius;
    const groundAlt =
      this.gameMode === 'air_combat'
        ? Math.max(0, Math.round(this.playerPos.y))
        : Math.max(
            0,
            Math.round(this.playerPos.y - getTerrainHeight(this.playerPos.x, this.playerPos.z)),
          );

    this.onHudUpdate({
      phase: this.phase,
      gameMode: this.gameMode,
      hp: Math.ceil(this.playerHp),
      maxHp: 100,
      shield: Math.ceil(this.playerShield),
      maxShield: 100,
      aliveCount: this.getAliveCount(),
      totalCombatants: this.botCount + 1,
      eliminations: this.eliminations,
      damageDealt: Math.round(this.damageDealt),
      chestsOpened: this.chestsOpened,
      survivalTimeSec: Math.floor(this.elapsed),
      inventory: this.inventory.map((s) => (s ? { ...s } : null)),
      activeSlot: this.activeSlot,
      activeWeaponId: activeWeapon ? activeWeapon.id : null,
      isReloading: this.isReloading,
      reloadProgress: this.isReloading
        ? Math.max(0, Math.min(1, 1 - this.reloadTimer / reloadTotal))
        : 0,
      isAiming: this.isAiming,
      isCrouching: this.isCrouching,
      inStorm,
      storm: { ...this.storm },
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerYaw: this.camYaw,
      pointerLocked: this.pointerLocked,
      hitMarkerKind: this.hitMarkerKind,
      damageFlash: this.damageFlash,
      damageDirectionAngle: this.damageDirectionAngle,
      interactionPrompt:
        this.phase === 'playing' && this.dropState === 'ground' && this.gameMode !== 'air_combat'
          ? this.getNearbyInteractionPrompt()
          : null,
      killFeed: [...this.killFeed],
      poiName:
        this.gameMode === 'air_combat'
          ? this.getAirMapScale() > 1
            ? 'Ciel ×3 · Îlots Flottants'
            : 'Ciel · Îlots Flottants'
          : getNearestPOIName(this.playerPos.x, this.playerPos.z),
      botCount: this.botCount,
      dropState: this.dropState,
      altitude: groundAlt,
      busLine:
        this.dropState === 'bus'
          ? {
              startX: this.busStartX,
              startZ: this.busStartZ,
              endX: this.busEndX,
              endZ: this.busEndZ,
            }
          : null,
      autoAimAllowed: this.matchAutoAimAllowed,
      autoAimEnabled: this.matchAutoAimEnabled,
      autoAimLocked: this.autoAimLocked,
      activeVehicleKind: this.activeVehicle ? this.activeVehicle.kind : null,
      activeVehicleName: this.activeVehicle ? this.activeVehicle.name : null,
      vehicleSpeedKmh: this.activeVehicle ? Math.round(Math.abs(this.activeVehicle.speed) * 3.6) : 0,
      vehicleHp: this.activeVehicle ? Math.ceil(this.activeVehicle.hp) : null,
      vehicleMaxHp: this.activeVehicle ? this.activeVehicle.maxHp : null,
      fuelCans:
        this.gameMode === 'air_combat' || this.gameMode === 'no_vehicles' ? 0 : this.fuelCans,
      vehicleFuel:
        this.gameMode === 'air_combat'
          ? null
          : this.activeVehicle
            ? Math.ceil(this.activeVehicle.fuel)
            : null,
      vehicleMaxFuel:
        this.gameMode === 'air_combat'
          ? null
          : this.activeVehicle
            ? this.activeVehicle.maxFuel
            : null,
      vehicleHasWeapons: Boolean(this.activeVehicle?.hasWeapons),
      vehicleHasRockets: Boolean(this.activeVehicle?.hasRockets),
      vehicleRocketReadyRatio: this.activeVehicle
        ? Math.max(
            0,
            Math.min(
              1,
              1 -
                this.activeVehicle.rocketCooldown /
                  (this.gameMode === 'air_combat' ? AIR_HOMING_COOLDOWN_SEC : 2.6),
            ),
          )
        : 0,
      vehicleEngineOff: Boolean(this.activeVehicle?.engineOff),
      scopeRangeMeters: this.scopeRangeMeters,
      isRefueling: this.isRefueling,
      gasStationName: this.nearbyGasStationName,
      characterSkin: this.characterSkin,
      airplaneVariant: this.airplaneVariant,
      mapScale: this.getAirMapScale(),
      airCockpit: this.buildAirCockpitHudState(),
      lastMatchResult: this.lastMatchResult,
      stats: this.finalStats,
    });
  }

  private buildAirCockpitHudState(): AirCockpitHudState | null {
    if (
      this.gameMode !== 'air_combat' ||
      this.phase !== 'playing' ||
      !this.activeVehicle ||
      this.activeVehicle.kind !== 'airplane' ||
      !this.world
    ) {
      return null;
    }

    const v = this.activeVehicle;
    const mapScale = this.getAirMapScale();
    const radarRangeMeters = mapScale > 1 ? 1150 : 650;
    const headingSign = Math.cos(v.pitch) >= 0 ? 1 : -1;
    const fwdX = Math.sin(v.yaw) * headingSign;
    const fwdZ = Math.cos(v.yaw) * headingSign;
    const rightX = -Math.cos(v.yaw) * headingSign;
    const rightZ = Math.sin(v.yaw) * headingSign;

    this.camera.updateMatrixWorld();
    const targets: AirCockpitTargetBlip[] = [];
    const radarBlips: AirRadarBlip[] = [];
    let frontEnemyCount = 0;
    let rearEnemyCount = 0;
    let nearestRearMeters: number | null = null;

    for (let i = 0; i < this.world.vehicles.length; i++) {
      const veh = this.world.vehicles[i];
      if (veh === v || veh.destroyed || veh.kind !== 'airplane') continue;

      const dx = veh.x - v.x;
      const dz = veh.z - v.z;
      const dy = veh.y - v.y;
      if (Math.abs(dx) > radarRangeMeters || Math.abs(dz) > radarRangeMeters) continue;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > radarRangeMeters) continue;

      const fwdDot = dx * fwdX + dz * fwdZ;
      const rightDot = dx * rightX + dz * rightZ;
      const isBehind = fwdDot < 0;
      const distMeters = Math.round(dist);

      if (isBehind) {
        rearEnemyCount++;
        if (nearestRearMeters === null || distMeters < nearestRearMeters) {
          nearestRearMeters = distMeters;
        }
      } else {
        frontEnemyCount++;
      }

      radarBlips.push({
        uid: veh.uid,
        relX: THREE.MathUtils.clamp(rightDot / radarRangeMeters, -1, 1),
        relZ: THREE.MathUtils.clamp(fwdDot / radarRangeMeters, -1, 1),
        isBehind,
        distMeters,
        isLockTarget: veh.uid === this.airLockTargetUid,
      });

      if (dist <= 780) {
        _projTmp.set(veh.x, veh.y + 1.4, veh.z).project(this.camera);
        if (_projTmp.z >= -1 && _projTmp.z <= 1) {
          const sx = (_projTmp.x + 1) * 0.5;
          const sy = (1 - _projTmp.y) * 0.5;
          if (sx >= 0.04 && sx <= 0.96 && sy >= 0.06 && sy <= 0.94) {
            targets.push({
              uid: veh.uid,
              screenX: sx,
              screenY: sy,
              distMeters,
              isLockTarget: veh.uid === this.airLockTargetUid,
              hpRatio: veh.maxHp > 0 ? Math.max(0, Math.min(1, veh.hp / veh.maxHp)) : 0,
            });
          }
        }
      }
    }

    if (targets.length > 10) {
      targets.sort((a, b) => a.distMeters - b.distMeters);
      targets.length = 10;
    }
    if (radarBlips.length > 36) {
      radarBlips.sort((a, b) => a.distMeters - b.distMeters);
      radarBlips.length = 36;
    }

    const pitchDeg = Math.round((Math.asin(THREE.MathUtils.clamp(Math.sin(v.pitch), -1, 1)) * 180) / Math.PI);

    return {
      rollRad: v.roll,
      pitchRad: v.pitch,
      pitchDeg,
      isDiving: this.airManeuverKind === 'none' && v.pitch < -0.45,
      maneuverKind: this.airManeuverKind,
      maneuverProgress: this.airImmelmannProgress,
      immelmannCooldownSec: Math.max(0, this.airImmelmannCooldown),
      lockTargetUid: this.airLockTargetUid,
      lockSeconds: this.airLockSeconds,
      lockRequiredSeconds: AIR_LOCK_REQUIRED_SEC,
      isLocked: this.airLocked,
      missileCooldownSec: Math.max(0, v.rocketCooldown),
      missileMaxCooldownSec: AIR_HOMING_COOLDOWN_SEC,
      missileWarnReason: this.airMissileWarnTimer > 0 ? this.airMissileWarnReason : 'none',
      radarRangeMeters,
      frontEnemyCount,
      rearEnemyCount,
      nearestRearMeters,
      radarBlips,
      targets,
    };
  }

  private applyAutoRecalibration(dt: number, snapOnFire: boolean) {
    if (
      this.gameMode === 'air_combat' ||
      !this.matchAutoAimEnabled ||
      this.dropState !== 'ground' ||
      !this.playerAlive ||
      this.phase !== 'playing' ||
      !this.world ||
      (this.activeVehicle && !this.activeVehicle.hasWeapons)
    ) {
      this.autoAimLocked = false;
      return;
    }

    const activeSlotObj = this.inventory[this.activeSlot];
    const maxRange =
      this.activeVehicle?.kind === 'boat'
        ? this.isAiming
          ? 480
          : 260
        : this.activeVehicle?.kind === 'airplane' || this.activeVehicle?.kind === 'helicopter'
          ? this.isAiming
            ? 430
            : 290
          : activeSlotObj?.id === 'bolt_carbine'
            ? 145
            : 95;
    const minDot = this.isAiming ? 0.6 : 0.7;
    const maxDownPitch =
      this.activeVehicle &&
      (this.activeVehicle.kind === 'airplane' || this.activeVehicle.kind === 'helicopter')
        ? 1.24
        : 0.95;

    const cosP = Math.cos(this.camPitch);
    const fwdX = -Math.sin(this.camYaw) * cosP;
    const fwdY = -Math.sin(this.camPitch);
    const fwdZ = -Math.cos(this.camYaw) * cosP;

    const ox = this.camera.position.x;
    const oy = this.camera.position.y;
    const oz = this.camera.position.z;

    let bestScore = Infinity;
    let bestTx = 0;
    let bestTy = 0;
    let bestTz = 0;
    let bestDist = 0;
    let found = false;

    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (!b.alive || b.dropState === 'bus') continue;

      const botCrouching = b.hp < 40 && b.mode === 'combat';
      const ty = b.pos.y + (botCrouching ? 0.96 : 1.24);
      const dx = b.pos.x - ox;
      const dy = ty - oy;
      const dz = b.pos.z - oz;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 1.5 || dist > maxRange) continue;

      const invDist = 1 / dist;
      const nx = dx * invDist;
      const ny = dy * invDist;
      const nz = dz * invDist;

      const dot = nx * fwdX + ny * fwdY + nz * fwdZ;
      if (dot < minDot) continue;

      const envHit = raycastEnvironment(
        ox,
        oy,
        oz,
        nx,
        ny,
        nz,
        dist,
        this.world.boxColliders,
        this.world.cylinderColliders,
        true,
      );
      if (envHit < dist - 0.85) continue;

      const score = (1 - dot) * 90 + dist * 0.12;
      if (score < bestScore) {
        bestScore = score;
        bestTx = b.pos.x;
        bestTy = ty;
        bestTz = b.pos.z;
        bestDist = dist;
        found = true;
      }
    }

    if (!found) {
      this.autoAimLocked = false;
      return;
    }

    this.autoAimLocked = true;

    const dx = bestTx - ox;
    const dy = bestTy - oy;
    const dz = bestTz - oz;
    const desiredYaw = Math.atan2(-dx, -dz);
    const desiredPitch = THREE.MathUtils.clamp(
      Math.asin(THREE.MathUtils.clamp(-dy / bestDist, -0.96, 0.96)),
      -0.42,
      maxDownPitch,
    );

    let dYaw = desiredYaw - this.camYaw;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;

    const blend = snapOnFire
      ? 0.78
      : 1 - Math.exp(-(this.isAiming || this.isFiring ? 15 : 7.5) * dt);

    this.camYaw += dYaw * blend;
    this.camPitch = THREE.MathUtils.clamp(
      this.camPitch + (desiredPitch - this.camPitch) * blend,
      -0.42,
      maxDownPitch,
    );
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('mousedown', this.handleMouseDown);
    canvas.removeEventListener('wheel', this.handleWheel);
    canvas.removeEventListener('contextmenu', this.handleContextMenu);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.clearDynamicWorld();
    disposeSharedCharacterAssets();
    disposeSharedBotGliderAssets();
    disposeSharedVehicleAssets();

    this.busGroup.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material.dispose();
      }
    });
    this.terrainMesh.geometry.dispose();
    (this.terrainMesh.material as THREE.Material).dispose();
    this.terrainTex.dispose();
    this.terrainBumpTex.dispose();
    this.waterBumpTex.dispose();
    this.cloudsMesh.geometry.dispose();
    (this.cloudsMesh.material as THREE.Material).dispose();
    this.waterMesh.geometry.dispose();
    (this.waterMesh.material as THREE.Material).dispose();
    this.skyDome.geometry.dispose();
    ((this.skyDome.material as THREE.MeshBasicMaterial).map as THREE.Texture)?.dispose();
    (this.skyDome.material as THREE.Material).dispose();
    this.stormMesh.geometry.dispose();
    (this.stormMesh.material as THREE.Material).dispose();

    this.tracerGeo.dispose();
    this.particleGeo.dispose();
    for (const p of this.projectiles) (p.mesh.material as THREE.Material).dispose();
    for (const pt of this.particles) (pt.mesh.material as THREE.Material).dispose();

    this.envRT.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}

function segmentVsCharacter(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  charPos: THREE.Vector3,
  radius: number,
  height: number,
): number | null {
  // Check closest point on segment (horizontal XZ) to character center
  const cx = charPos.x - ox;
  const cz = charPos.z - oz;
  const horizLenSq = dx * dx + dz * dz;
  let t = 0;
  if (horizLenSq > 1e-6) {
    t = Math.max(0, Math.min(maxDist, (cx * dx + cz * dz) / horizLenSq));
  }
  const px = ox + dx * t;
  const py = oy + dy * t;
  const pz = oz + dz * t;

  const distSq = (px - charPos.x) * (px - charPos.x) + (pz - charPos.z) * (pz - charPos.z);
  if (distSq <= radius * radius && py >= charPos.y - 0.1 && py <= charPos.y + height) {
    return t;
  }
  return null;
}
