import * as THREE from 'three';
import {
  animateCharacterRig,
  type CharacterRig,
  createCharacterRig,
  setRigWeaponVisual,
  triggerRigMuzzleFlash,
} from './characterModel';
import {
  getWalkableGroundY,
  hasLineOfSight,
  raycastEnvironment,
  resolveHorizontalCollisions,
} from './physics';
import {
  getInlandWaterInfo,
  getTerrainHeight,
  ISLAND_PLAYABLE_RADIUS,
  POIS,
  WATER_LEVEL,
} from './terrain';
import type {
  AirplaneVariant,
  ChestEntity,
  GameMode,
  LootPickup,
  PlayerDropState,
  Rarity,
  StormState,
  VehicleEntity,
  WeaponId,
  WeaponSlot,
} from './types';
import { createAirplaneEntity } from './vehicles';
import { createWeaponSlot, getWeaponScore, WEAPON_SPECS } from './weapons';
import type { WorldData } from './worldBuilder';

interface SharedBotGliderAssets {
  wingGeo: THREE.BoxGeometry;
  spineGeo: THREE.BoxGeometry;
  barGeo: THREE.CylinderGeometry;
  strutGeo: THREE.CylinderGeometry;
  wingMats: THREE.MeshStandardMaterial[];
  trimMat: THREE.MeshStandardMaterial;
  barMat: THREE.MeshStandardMaterial;
}

let sharedBotGliderAssets: SharedBotGliderAssets | null = null;

function getSharedBotGliderAssets(): SharedBotGliderAssets {
  if (sharedBotGliderAssets) return sharedBotGliderAssets;
  const wingColors = [0xdc2626, 0x059669, 0x9333ea, 0xea580c];
  sharedBotGliderAssets = {
    wingGeo: new THREE.BoxGeometry(1.75, 0.08, 1.05),
    spineGeo: new THREE.BoxGeometry(0.28, 0.14, 1.35),
    barGeo: new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8),
    strutGeo: new THREE.CylinderGeometry(0.025, 0.025, 0.6, 6),
    wingMats: wingColors.map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.38, metalness: 0.3 }),
    ),
    trimMat: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.3 }),
    barMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.55 }),
  };
  return sharedBotGliderAssets;
}

function createBotGliderMesh(idx: number): THREE.Group {
  const a = getSharedBotGliderAssets();
  const glider = new THREE.Group();
  const wingMat = a.wingMats[idx % a.wingMats.length];

  const wingL = new THREE.Mesh(a.wingGeo, wingMat);
  wingL.position.set(-0.78, 2.18, 0);
  wingL.rotation.y = 0.28;
  wingL.rotation.z = 0.1;

  const wingR = new THREE.Mesh(a.wingGeo, wingMat);
  wingR.position.set(0.78, 2.18, 0);
  wingR.rotation.y = -0.28;
  wingR.rotation.z = -0.1;

  const spine = new THREE.Mesh(a.spineGeo, a.trimMat);
  spine.position.set(0, 2.24, 0);

  const handleBar = new THREE.Mesh(a.barGeo, a.barMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 1.72, 0.18);

  const strutL = new THREE.Mesh(a.strutGeo, a.barMat);
  strutL.position.set(-0.32, 1.96, 0.12);
  const strutR = new THREE.Mesh(a.strutGeo, a.barMat);
  strutR.position.set(0.32, 1.96, 0.12);

  glider.add(wingL, wingR, spine, handleBar, strutL, strutR);
  glider.visible = false;
  return glider;
}

export function disposeSharedBotGliderAssets() {
  if (!sharedBotGliderAssets) return;
  sharedBotGliderAssets.wingGeo.dispose();
  sharedBotGliderAssets.spineGeo.dispose();
  sharedBotGliderAssets.barGeo.dispose();
  sharedBotGliderAssets.strutGeo.dispose();
  for (const m of sharedBotGliderAssets.wingMats) m.dispose();
  sharedBotGliderAssets.trimMat.dispose();
  sharedBotGliderAssets.barMat.dispose();
  sharedBotGliderAssets = null;
}

const BOT_NAMES = [
  'Kael_FR', 'Nova_99', 'Zephyr', 'LoupGris', 'Faucon', 'Orion_X', 'Lyra', 'Atlas',
  'Soren', 'Valkyrie', 'Tempête', 'Mirage', 'Éclair', 'Cobalt', 'Phoenix', 'Onyx',
  'Météore', 'Vortex', 'Comète', 'Alpin', 'Corsaire', 'Titan', 'Spectre', 'Aurore',
  'Dune', 'Granit', 'Rafale', 'Silex', 'Horizon', 'Foudre', 'Boréal', 'Sirocco',
  'Mistral', 'Givre', 'Basalte', 'Émeraude', 'Rubis', 'Topaze', 'Zénith', 'Nébula',
  'Solstice', 'Équinoxe', 'Delta', 'Omega', 'Vega', 'Sirius', 'Procyon', 'Rigel',
  'Altair', 'Polaris', 'Cygnus', 'Draco', 'Pégase', 'Lynx_07', 'Jaguar', 'Panthère',
  'Guépard', 'Aigle_R', 'Épervier', 'Condor', 'Tornade', 'Cyclone', 'Ouragan', 'Blizzard',
  'Volcan', 'Magma', 'Quartz', 'Obsidienne', 'Saphir', 'Ambre', 'Krypton', 'Argon',
  'Xénon', 'Pulsar', 'Quasar',
];

export type BotMode = 'roam' | 'loot' | 'combat' | 'flee_storm';

export interface BotEntity {
  id: number;
  name: string;
  alive: boolean;
  pos: THREE.Vector3;
  velY: number;
  yaw: number;
  grounded: boolean;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  weapon: WeaponSlot;
  rig: CharacterRig;
  mode: BotMode;
  targetId: number | null; // 0 = player, >0 = bot id
  targetX: number;
  targetZ: number;
  thinkTimer: number;
  fireCooldown: number;
  burstRemaining: number;
  burstPause: number;
  strafeDir: number;
  strafeTimer: number;
  recoil: number;
  phaseOffset: number;
  stuckTimer: number;
  avoidTimer: number;
  chestSeekTimer: number;
  targetChestUid: number | null;
  blockedChestUid: number | null;
  blockedChestUntil: number;
  lastX: number;
  lastZ: number;
  eliminations: number;
  dropState: PlayerDropState;
  busJumpProgress: number;
  dropLandX: number;
  dropLandZ: number;
  gliderGroup: THREE.Group;
  vehicleUid: number | null;
  vehicleRef?: VehicleEntity | null;
  vehicleCooldown: number;
  targetVehicleUid: number | null;
  vehicleGoalX: number;
  vehicleGoalZ: number;
}

let sharedAirStubRig: CharacterRig | null = null;
function getSharedAirStubRig(): CharacterRig {
  if (sharedAirStubRig) return sharedAirStubRig;
  const g = new THREE.Group();
  g.visible = false;
  const m = new THREE.Mesh();
  m.visible = false;
  sharedAirStubRig = {
    root: g,
    hipsPivot: g,
    spinePivot: g,
    headPivot: g,
    leftHipPivot: g,
    leftKneePivot: g,
    leftAnklePivot: g,
    rightHipPivot: g,
    rightKneePivot: g,
    rightAnklePivot: g,
    leftShoulderPivot: g,
    leftElbowPivot: g,
    rightShoulderPivot: g,
    rightElbowPivot: g,
    weaponGroup: g,
    weaponBarrelMesh: m,
    weaponStockMesh: m,
    weaponPumpMesh: m,
    weaponSniperOpticMesh: m,
    muzzleFlashMesh: m,
    contactShadow: m,
    crouchBlend: 0,
    aimBlend: 0,
    airBlend: 0,
    runBlend: 0,
    landBounce: 0,
    wasGrounded: true,
    muzzleFlashTimer: 0,
    muzzleRoll: 0,
  };
  return sharedAirStubRig;
}

export interface BotShotEvent {
  shooterId: number;
  shooterName: string;
  ox: number;
  oy: number;
  oz: number;
  dx: number;
  dy: number;
  dz: number;
  weaponId: WeaponId;
  rarity: Rarity;
}

export interface BusRoute {
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
}

export function spawnBots(
  count: number,
  playerSpawnX: number,
  playerSpawnZ: number,
  scene: THREE.Scene,
  world: WorldData,
  busRoute?: BusRoute,
  gameMode: GameMode = 'battle_royale',
  mapScale = 1,
): BotEntity[] {
  const bots: BotEntity[] = [];
  const starterWeapons: WeaponId[] = ['pulse_pistol', 'pulse_pistol', 'nova_smg', 'cyclone_ar'];
  const starterRarities: Rarity[] = ['common', 'common', 'uncommon'];
  const airOnly = gameMode === 'air_combat';
  const scale = airOnly ? Math.max(1, mapScale) : 1;
  const lightweightAirplanes = airOnly && count >= 200;
  const airVariants: AirplaneVariant[] = [
    'jet_blue',
    'jet_red',
    'bush_gold',
    'stealth_black',
    'interceptor_emerald',
  ];
  let nextAirBotPlaneUid = 1000;
  for (let vi = 0; vi < world.vehicles.length; vi++) {
    if (world.vehicles[vi].uid >= nextAirBotPlaneUid) {
      nextAirBotPlaneUid = world.vehicles[vi].uid + 1;
    }
  }

  const busDx = busRoute ? busRoute.endX - busRoute.startX : 0;
  const busDz = busRoute ? busRoute.endZ - busRoute.startZ : 1;
  const busLenSq = busDx * busDx + busDz * busDz || 1;

  for (let i = 0; i < count; i++) {
    let sx = 0;
    let sz = 0;
    let sy = 3;

    if (!airOnly) {
      for (let attempt = 0; attempt < 60; attempt++) {
        if (i < Math.min(Math.round(count * 0.55), count) && attempt < 25) {
          const poi = POIS[i % POIS.length];
          const ang = Math.random() * Math.PI * 2;
          const r = 16 + Math.random() * (poi.radius + 18);
          sx = poi.x + Math.cos(ang) * r;
          sz = poi.z + Math.sin(ang) * r;
        } else {
          const ang = Math.random() * Math.PI * 2;
          const r = 32 + Math.sqrt(Math.random()) * 605;
          sx = Math.cos(ang) * r;
          sz = Math.sin(ang) * r;
        }

        if (playerSpawnX > -9000 && Math.hypot(sx - playerSpawnX, sz - playerSpawnZ) < 46) continue;
        const h = getTerrainHeight(sx, sz);
        if (h < 1.5 || getInlandWaterInfo(sx, sz).waterDepthFactor > 0.08) continue;

        let insideWall = false;
        for (const b of world.boxColliders) {
          if (sx >= b.minX - 1.0 && sx <= b.maxX + 1.0 && sz >= b.minZ - 1.0 && sz <= b.maxZ + 1.0) {
            insideWall = true;
            break;
          }
        }
        if (insideWall) continue;

        sy = getWalkableGroundY(sx, sz, h + 1, world.floorSlabs);
        break;
      }
    }

    const wId = starterWeapons[i % starterWeapons.length];
    const rar = starterRarities[i % starterRarities.length];
    const rig = airOnly ? getSharedAirStubRig() : createCharacterRig(false, i);
    const gliderGroup = airOnly ? new THREE.Group() : createBotGliderMesh(i);
    if (!airOnly) {
      rig.root.add(gliderGroup);
      setRigWeaponVisual(rig, wId);
    }

    let startX = sx;
    let startY = sy;
    let startZ = sz;
    let initialDropState: PlayerDropState = 'ground';
    let busJumpProgress = 0;
    let initialVehicleUid: number | null = null;
    let initialVehicleRef: VehicleEntity | null = null;
    let initYaw = Math.random() * Math.PI * 2;
    let initGoalX = 0;
    let initGoalZ = 0;

    if (airOnly) {
      // Spawn each bot directly piloting a fighter jet in open sky clear of floating earth chunks
      let ax = 0;
      let az = 0;
      const ay = 40 + (i % 8) * 14;
      const maxAttempts = count >= 400 ? 8 : 30;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const ringFrac = (i + Math.random() * 0.7) / Math.max(1, count);
        const angle = ringFrac * Math.PI * 2 * 5 + attempt * 0.75;
        const rad = (95 + ((i * 73 + attempt * 41) % 480)) * scale;
        ax = Math.cos(angle) * rad;
        az = Math.sin(angle) * rad;
        if (
          playerSpawnX > -9000 &&
          Math.hypot(ax - playerSpawnX, az - playerSpawnZ) < 95
        ) {
          continue;
        }
        let insideChunk = false;
        for (let bi = 0; bi < world.boxColliders.length; bi++) {
          const b = world.boxColliders[bi];
          if (
            ay + 5 >= b.minY &&
            ay - 5 <= b.maxY &&
            ax >= b.minX - 10 &&
            ax <= b.maxX + 10 &&
            az >= b.minZ - 10 &&
            az <= b.maxZ + 10
          ) {
            insideChunk = true;
            break;
          }
        }
        if (!insideChunk) break;
      }
      const ayaw = Math.atan2(-ax, -az) + (Math.random() - 0.5) * 1.1;
      const variant = airVariants[i % airVariants.length];
      const plane = createAirplaneEntity(
        nextAirBotPlaneUid++,
        ax,
        ay,
        az,
        ayaw,
        variant,
        world.disposables.materials,
        false,
        lightweightAirplanes,
      );
      plane.airborne = true;
      plane.speed = 32 + (i % 5) * 1.4;
      plane.hp = 360;
      plane.maxHp = 360;
      plane.fuel = 240;
      plane.maxFuel = 240;
      plane.occupantBotId = i + 1;
      world.worldGroup.add(plane.group);
      world.vehicles.push(plane);

      initialVehicleUid = plane.uid;
      initialVehicleRef = plane;
      startX = ax;
      startY = ay + 0.5;
      startZ = az;
      initYaw = ayaw;

      const gAng = Math.random() * Math.PI * 2;
      const gRad = (80 + Math.random() * 380) * scale;
      initGoalX = Math.cos(gAng) * gRad;
      initGoalZ = Math.sin(gAng) * gRad;
    } else if (busRoute) {
      initialDropState = 'bus';
      startX = busRoute.startX;
      startY = 112;
      startZ = busRoute.startZ;
      rig.root.visible = false;

      // Project target landing spot onto bus corridor so bots jump over their destination sector
      const projT =
        ((sx - busRoute.startX) * busDx + (sz - busRoute.startZ) * busDz) / busLenSq;
      const jitterT = (Math.random() - 0.5) * 0.14;
      busJumpProgress = THREE.MathUtils.clamp(projT + jitterT, 0.06, 0.94);
    }

    if (!airOnly) {
      rig.root.position.set(startX, startY, startZ);
      scene.add(rig.root);
    }

    // Give each bot an initial diverse POI or sector patrol destination
    const initPoi = POIS[(i * 3 + 1) % POIS.length];
    const roamAng = Math.random() * Math.PI * 2;
    const roamR = 14 + Math.random() * 28;

    bots.push({
      id: i + 1,
      name:
        i < BOT_NAMES.length
          ? BOT_NAMES[i]
          : `${BOT_NAMES[i % BOT_NAMES.length]}_${Math.floor(i / BOT_NAMES.length) + 1}`,
      alive: true,
      pos: new THREE.Vector3(startX, startY, startZ),
      velY: 0,
      yaw: initYaw,
      grounded: initialDropState === 'ground' && !airOnly,
      hp: 100,
      maxHp: 100,
      shield: Math.random() < 0.3 ? 25 : 0,
      maxShield: 100,
      weapon: createWeaponSlot(wId, rar),
      rig,
      mode: 'roam',
      targetId: null,
      targetX: initPoi.x + Math.cos(roamAng) * roamR,
      targetZ: initPoi.z + Math.sin(roamAng) * roamR,
      thinkTimer: Math.random() * 0.2,
      fireCooldown: 0.4 + Math.random() * 0.6,
      burstRemaining: 3,
      burstPause: 0,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      strafeTimer: 0.7 + Math.random() * 1.1,
      recoil: 0,
      phaseOffset: Math.random() * Math.PI * 2,
      stuckTimer: 0,
      avoidTimer: 0,
      chestSeekTimer: 0,
      targetChestUid: null,
      blockedChestUid: null,
      blockedChestUntil: 0,
      lastX: startX,
      lastZ: startZ,
      eliminations: 0,
      dropState: initialDropState,
      busJumpProgress,
      dropLandX: sx,
      dropLandZ: sz,
      gliderGroup,
      vehicleUid: initialVehicleUid,
      vehicleRef: initialVehicleRef,
      vehicleCooldown: 2 + Math.random() * 5,
      targetVehicleUid: null,
      vehicleGoalX: initGoalX,
      vehicleGoalZ: initGoalZ,
    });
  }

  return bots;
}

export interface BotUpdateContext {
  dt: number;
  elapsed: number;
  gameMode?: GameMode;
  mapScale?: number;
  playerAlive: boolean;
  playerPos: THREE.Vector3;
  playerVel?: THREE.Vector3;
  cameraPos: THREE.Vector3;
  storm: StormState;
  world: WorldData;
  bots: BotEntity[];
  activeVehicle: VehicleEntity | null;
  busProgress: number;
  busX: number;
  busY: number;
  busZ: number;
  onBotOpenChest: (bot: BotEntity, chest: ChestEntity) => void;
  onBotCollectLoot: (bot: BotEntity, loot: LootPickup) => void;
  onBotFire: (shot: BotShotEvent) => void;
  onBotSyncVehicle: (v: VehicleEntity) => void;
  onBotVehicleFire: (v: VehicleEntity, bot: BotEntity, targetPos: THREE.Vector3) => void;
}

let animFrameCounter = 0;
const _botVehPosTmp = new THREE.Vector3();

function isVehicleAllowedForBot(
  v: VehicleEntity,
  activeVehicle: VehicleEntity | null,
  gameMode: GameMode = 'battle_royale',
): boolean {
  if (v.destroyed || v === activeVehicle || v.occupantBotId !== null) return false;
  if (gameMode === 'no_vehicles') return false;
  if (gameMode === 'air_combat') {
    if (v.kind !== 'airplane') return false;
  } else {
    // STRICT RULE: Bots may ONLY enter cars, boats, and airplanes — NEVER helicopters
    if (v.kind !== 'car' && v.kind !== 'boat' && v.kind !== 'airplane') return false;
  }
  if (v.hp < 150 || v.fuel < 18) return false;
  return true;
}

function getVehicleByUid(vehicles: VehicleEntity[], uid: number): VehicleEntity | null {
  for (let i = 0; i < vehicles.length; i++) {
    if (vehicles[i].uid === uid) return vehicles[i];
  }
  return null;
}

function enterVehicleForBot(bot: BotEntity, v: VehicleEntity, storm: StormState) {
  if (v.kind === 'helicopter' || v.destroyed || v.occupantBotId !== null) return;
  bot.vehicleUid = v.uid;
  bot.vehicleRef = v;
  bot.targetVehicleUid = null;
  v.occupantBotId = bot.id;
  v.engineOff = false;
  bot.rig.root.visible = false;
  bot.gliderGroup.visible = false;
  bot.dropState = 'ground';
  bot.pos.set(v.x, v.y + 0.5, v.z);

  const ang = Math.random() * Math.PI * 2;
  const rad = Math.random() * Math.max(40, storm.currentRadius * 0.72);
  bot.vehicleGoalX = storm.currentCenterX + Math.cos(ang) * rad;
  bot.vehicleGoalZ = storm.currentCenterZ + Math.sin(ang) * rad;
}

function exitVehicleForBot(
  bot: BotEntity,
  v: VehicleEntity,
  world: WorldData,
  storm: StormState,
) {
  bot.vehicleUid = null;
  bot.vehicleRef = null;
  if (v.occupantBotId === bot.id) {
    v.occupantBotId = null;
  }
  bot.vehicleCooldown = 12;

  const clampBound = ISLAND_PLAYABLE_RADIUS - 2;
  const sideDist = v.kind === 'car' ? 2.6 : v.kind === 'boat' ? 3.5 : 4.2;
  let exitX = THREE.MathUtils.clamp(v.x + Math.cos(v.yaw) * sideDist, -clampBound, clampBound);
  let exitZ = THREE.MathUtils.clamp(v.z - Math.sin(v.yaw) * sideDist, -clampBound, clampBound);

  if (v.kind === 'boat') {
    const curG = getWalkableGroundY(exitX, exitZ, v.y + 1.8, world.floorSlabs);
    if (curG < 0.05) {
      const probeAngles = [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5, 0.78, -0.78, 2.35, -2.35];
      for (const rProbe of [3.5, 5.8]) {
        let foundDry = false;
        for (const a of probeAngles) {
          const px = THREE.MathUtils.clamp(v.x + Math.cos(a) * rProbe, -clampBound, clampBound);
          const pz = THREE.MathUtils.clamp(v.z + Math.sin(a) * rProbe, -clampBound, clampBound);
          if (getWalkableGroundY(px, pz, v.y + 1.8, world.floorSlabs) >= 0.05) {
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

  _botVehPosTmp.set(exitX, v.y, exitZ);
  resolveHorizontalCollisions(
    _botVehPosTmp,
    0.46,
    1.75,
    world.boxColliders,
    world.cylinderColliders,
  );
  const gY = getWalkableGroundY(_botVehPosTmp.x, _botVehPosTmp.z, v.y + 1.5, world.floorSlabs);

  if (v.kind === 'airplane' && v.airborne && v.y - gY > 5.5) {
    bot.dropState = 'gliding';
    bot.pos.set(_botVehPosTmp.x, v.y - 0.5, _botVehPosTmp.z);
    bot.velY = -3.5;
    bot.grounded = false;
    bot.gliderGroup.visible = true;
    bot.dropLandX = storm.nextCenterX + (Math.random() - 0.5) * 45;
    bot.dropLandZ = storm.nextCenterZ + (Math.random() - 0.5) * 45;
  } else {
    v.speed *= 0.25;
    bot.dropState = 'ground';
    bot.pos.set(_botVehPosTmp.x, Math.max(-0.35, Math.max(gY, v.y)), _botVehPosTmp.z);
    bot.velY = 0;
    bot.grounded = true;
    bot.gliderGroup.visible = false;
  }

  bot.rig.root.visible = true;
  bot.rig.root.position.copy(bot.pos);
  bot.lastX = bot.pos.x;
  bot.lastZ = bot.pos.z;
}

function updateBotInVehicle(bot: BotEntity, v: VehicleEntity, ctx: BotUpdateContext) {
  const { dt, elapsed, playerAlive, playerPos, storm, world, bots } = ctx;
  v.gunCooldown = Math.max(0, v.gunCooldown - dt);
  v.rocketCooldown = Math.max(0, v.rocketCooldown - dt);
  bot.thinkTimer -= dt;
  bot.strafeTimer -= dt;
  if (bot.strafeTimer <= 0) {
    bot.strafeDir = Math.random() < 0.5 ? 1 : -1;
    bot.strafeTimer = 1.4 + Math.random() * 1.4;
  }

  // Refresh strategic vehicle waypoint or combat target every ~0.35s (staggered at high bot counts)
  const airOnly = ctx.gameMode === 'air_combat';
  const mapScale = airOnly ? Math.max(1, ctx.mapScale ?? 1) : 1;
  const airClampBound = 715 * mapScale;
  const maxAirAlt = airOnly && mapScale > 1 ? 210 : 155;
  if (bot.thinkTimer <= 0) {
    bot.thinkTimer =
      bots.length >= 350
        ? 0.55 + Math.random() * 0.45
        : bots.length >= 150
          ? 0.38 + Math.random() * 0.25
          : 0.28 + Math.random() * 0.2;
    const distStorm = Math.hypot(v.x - storm.currentCenterX, v.z - storm.currentCenterZ);
    if (distStorm > storm.currentRadius * 0.85) {
      bot.vehicleGoalX = storm.nextCenterX + (Math.random() - 0.5) * 45 * mapScale;
      bot.vehicleGoalZ = storm.nextCenterZ + (Math.random() - 0.5) * 45 * mapScale;
    } else if (airOnly && v.kind === 'airplane') {
      const dogTarget = findNearestCandidate(
        bot,
        mapScale > 1 ? 560 : 420,
        playerAlive,
        playerPos,
        bots,
      );
      bot.targetId = dogTarget;
      const dogPos = dogTarget !== null ? getTargetPosition(dogTarget, playerAlive, playerPos, bots) : null;
      if (dogPos) {
        const dxT = dogPos.x - v.x;
        const dzT = dogPos.z - v.z;
        const distT = Math.hypot(dxT, dzT) || 1;
        if (distT < 26) {
          // Break away briefly at very close range to avoid endless head-on collisions
          const perpX = -dzT / distT;
          const perpZ = dxT / distT;
          bot.vehicleGoalX = dogPos.x + perpX * 28 * bot.strafeDir;
          bot.vehicleGoalZ = dogPos.z + perpZ * 28 * bot.strafeDir;
        } else {
          // Align nose directly toward target intercept path
          bot.vehicleGoalX = dogPos.x;
          bot.vehicleGoalZ = dogPos.z;
        }
      } else if (Math.hypot(bot.vehicleGoalX - v.x, bot.vehicleGoalZ - v.z) < 42 * mapScale) {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * Math.max(45 * mapScale, storm.currentRadius * 0.72);
        bot.vehicleGoalX = storm.currentCenterX + Math.cos(ang) * rad;
        bot.vehicleGoalZ = storm.currentCenterZ + Math.sin(ang) * rad;
      }
    } else if (Math.hypot(bot.vehicleGoalX - v.x, bot.vehicleGoalZ - v.z) < 28) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * Math.max(45, storm.currentRadius * 0.72);
      bot.vehicleGoalX = storm.currentCenterX + Math.cos(ang) * rad;
      bot.vehicleGoalZ = storm.currentCenterZ + Math.sin(ang) * rad;
    }
  }

  // Force exit if critically damaged or almost out of fuel (never bail out when sky-only has no ground)
  if (!airOnly && (v.hp < 120 || v.fuel <= 5)) {
    exitVehicleForBot(bot, v, world, storm);
    return;
  }

  if (v.kind === 'car') {
    const closeEnemyId = findNearestCandidate(bot, 22, playerAlive, playerPos, bots);
    if (storm.currentRadius < 62 || closeEnemyId !== null) {
      if (closeEnemyId !== null) {
        const ePos = getTargetPosition(closeEnemyId, playerAlive, playerPos, bots);
        if (
          ePos &&
          hasLineOfSight(
            v.x,
            v.y + 1.5,
            v.z,
            ePos.x,
            ePos.y + 1.1,
            ePos.z,
            world.boxColliders,
            world.cylinderColliders,
          )
        ) {
          exitVehicleForBot(bot, v, world, storm);
          bot.mode = 'combat';
          bot.targetId = closeEnemyId;
          return;
        }
      } else {
        exitVehicleForBot(bot, v, world, storm);
        return;
      }
    }

    const dx = bot.vehicleGoalX - v.x;
    const dz = bot.vehicleGoalZ - v.z;
    const desiredYaw = Math.atan2(dx, dz);
    let yawDiff = desiredYaw - v.yaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;

    // Obstacle / water lookahead avoidance
    const probeDist = 9.5;
    const fwdX = Math.sin(v.yaw);
    const fwdZ = Math.cos(v.yaw);
    const aheadClear = raycastEnvironment(
      v.x,
      v.y + 1.0,
      v.z,
      fwdX,
      0,
      fwdZ,
      probeDist,
      world.boxColliders,
      world.cylinderColliders,
    );
    const aheadWater = getTerrainHeight(v.x + fwdX * probeDist, v.z + fwdZ * probeDist) < -0.15;
    let steer = THREE.MathUtils.clamp(yawDiff * 1.4, -1, 1);
    if (aheadClear < probeDist - 0.5 || aheadWater) {
      steer = bot.strafeDir;
    }

    v.speed = Math.min(20.5, v.speed + 16 * dt);
    v.fuel = Math.max(0, v.fuel - 0.65 * dt);
    const speedRatio = Math.min(1, Math.abs(v.speed) / 6);
    v.yaw += steer * 1.85 * speedRatio * dt;
    v.steerAngle = THREE.MathUtils.damp(v.steerAngle, steer * 0.42, 10, dt);

    const prevX = v.x;
    const prevZ = v.z;
    _botVehPosTmp.set(v.x + Math.sin(v.yaw) * v.speed * dt, v.y, v.z + Math.cos(v.yaw) * v.speed * dt);
    if (getTerrainHeight(_botVehPosTmp.x, _botVehPosTmp.z) < -0.25) {
      _botVehPosTmp.x = prevX;
      _botVehPosTmp.z = prevZ;
      v.speed = -4;
      bot.strafeDir *= -1;
    }
    const hit = resolveHorizontalCollisions(
      _botVehPosTmp,
      v.radius,
      v.height,
      world.boxColliders,
      world.cylinderColliders,
    );
    if (hit) {
      v.speed = -5;
      bot.strafeDir *= -1;
    }
    v.x = THREE.MathUtils.clamp(_botVehPosTmp.x, -720, 720);
    v.z = THREE.MathUtils.clamp(_botVehPosTmp.z, -720, 720);
    const gY = Math.max(0.45, getWalkableGroundY(v.x, v.z, v.y + 0.6, world.floorSlabs));
    v.y = THREE.MathUtils.damp(v.y, gY, 12, dt);
    v.pitch = THREE.MathUtils.damp(v.pitch, 0, 10, dt);
    v.roll = THREE.MathUtils.damp(v.roll, -steer * 0.05, 10, dt);
    v.wheelSpin += (v.speed / 0.43) * dt;
  } else if (v.kind === 'boat') {
    const distStorm = Math.hypot(v.x - storm.currentCenterX, v.z - storm.currentCenterZ);
    if (storm.currentRadius < 95 && distStorm > storm.currentRadius - 8) {
      // Try stepping ashore when storm shrinks inland
      if (getTerrainHeight(v.x, v.z) > -1.8) {
        exitVehicleForBot(bot, v, world, storm);
        return;
      }
    }

    const dx = bot.vehicleGoalX - v.x;
    const dz = bot.vehicleGoalZ - v.z;
    const desiredYaw = Math.atan2(dx, dz);
    let yawDiff = desiredYaw - v.yaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;

    const fwdX = Math.sin(v.yaw);
    const fwdZ = Math.cos(v.yaw);
    const landAhead =
      getTerrainHeight(v.x + fwdX * 14, v.z + fwdZ * 14) > 0.05 ||
      getTerrainHeight(v.x + fwdX * 7, v.z + fwdZ * 7) > 0.05;
    let steer = THREE.MathUtils.clamp(yawDiff * 1.1, -1, 1);
    if (landAhead) {
      steer = bot.strafeDir;
    }

    v.speed = Math.min(landAhead ? 11 : 19, v.speed + 12 * dt);
    v.fuel = Math.max(0, v.fuel - 0.55 * dt);
    v.yaw += steer * 1.45 * dt;

    const prevX = v.x;
    const prevZ = v.z;
    _botVehPosTmp.set(v.x + Math.sin(v.yaw) * v.speed * dt, WATER_LEVEL, v.z + Math.cos(v.yaw) * v.speed * dt);
    if (getTerrainHeight(_botVehPosTmp.x, _botVehPosTmp.z) > 0.14) {
      _botVehPosTmp.x = prevX;
      _botVehPosTmp.z = prevZ;
      v.speed = -4.5;
      bot.strafeDir *= -1;
    }
    const hit = resolveHorizontalCollisions(
      _botVehPosTmp,
      v.radius,
      v.height,
      world.boxColliders,
      world.cylinderColliders,
    );
    if (hit) {
      v.speed = -3.5;
      bot.strafeDir *= -1;
    }
    v.x = THREE.MathUtils.clamp(_botVehPosTmp.x, -760, 760);
    v.z = THREE.MathUtils.clamp(_botVehPosTmp.z, -760, 760);
    v.y = WATER_LEVEL + Math.sin(elapsed * 2.2 + v.uid) * 0.06;
    v.pitch = THREE.MathUtils.damp(v.pitch, THREE.MathUtils.clamp(v.speed * 0.005, -0.05, 0.09), 8, dt);
    v.roll = THREE.MathUtils.damp(v.roll, -steer * 0.16, 8, dt);
    v.propSpin += (6 + Math.abs(v.speed) * 1.3) * dt;

    // Long-range 20mm naval turret combat
    const navalTarget = findNearestCandidate(bot, 185, playerAlive, playerPos, bots);
    if (navalTarget !== null) {
      const tPos = getTargetPosition(navalTarget, playerAlive, playerPos, bots);
      if (tPos) {
        const aimYaw = Math.atan2(tPos.x - v.x, tPos.z - v.z);
        if (v.turretYawPivot) {
          v.turretYawPivot.rotation.y = aimYaw - v.yaw;
        }
        if (
          v.gunCooldown <= 0 &&
          hasLineOfSight(
            v.x,
            v.y + 1.85,
            v.z,
            tPos.x,
            tPos.y + 1.1,
            tPos.z,
            world.boxColliders,
            world.cylinderColliders,
          )
        ) {
          v.gunCooldown = 0.28 + Math.random() * 0.12;
          ctx.onBotVehicleFire(v, bot, tPos);
        }
      }
    }
  } else if (v.kind === 'airplane') {
    if (!airOnly && storm.currentRadius < 95) {
      exitVehicleForBot(bot, v, world, storm);
      return;
    }

    const dx = bot.vehicleGoalX - v.x;
    const dz = bot.vehicleGoalZ - v.z;
    const desiredYaw = Math.atan2(dx, dz);
    let yawDiff = desiredYaw - v.yaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;

    const steer = THREE.MathUtils.clamp(yawDiff * 1.25, -1, 1);
    v.speed = Math.min(airOnly ? 44 : 41, v.speed + 16 * dt);
    v.fuel = airOnly ? v.maxFuel : Math.max(0, v.fuel - 0.85 * dt);
    v.yaw += steer * (v.airborne ? (airOnly ? 1.18 : 1.05) : 1.2) * dt;

    const gAtPlane = airOnly
      ? 24
      : Math.max(0.8, getWalkableGroundY(v.x, v.z, v.y + 0.8, world.floorSlabs));
    if (!v.airborne && (airOnly || v.speed > 21)) {
      v.airborne = true;
      v.pitch = 0.22;
      if (!airOnly) v.y = gAtPlane + 0.5;
    }

    if (v.airborne) {
      const lookAheadTerrain = airOnly
        ? 22
        : Math.max(
            getTerrainHeight(v.x + Math.sin(v.yaw) * 42, v.z + Math.cos(v.yaw) * 42),
            gAtPlane,
          );
      const airTarget = airOnly
        ? bot.targetId
        : findNearestCandidate(bot, 210, playerAlive, playerPos, bots);
      const airTargetPos =
        airTarget !== null ? getTargetPosition(airTarget, playerAlive, playerPos, bots) : null;
      const desiredCruise =
        airOnly && airTargetPos
          ? THREE.MathUtils.clamp(airTargetPos.y + 4, 34, maxAirAlt - 15)
          : airOnly
            ? 50 + (bot.id % 8) * 14
            : 46;
      const cruiseAlt = airOnly
        ? THREE.MathUtils.clamp(desiredCruise, 30, maxAirAlt - 12)
        : Math.min(138, Math.max(desiredCruise, lookAheadTerrain + 36));
      const altErr = cruiseAlt - v.y;
      const targetPitch = THREE.MathUtils.clamp(altErr * 0.028, -0.26, 0.38);
      v.pitch = THREE.MathUtils.damp(v.pitch, targetPitch, 3.8, dt);
      v.roll = THREE.MathUtils.damp(v.roll, -steer * 0.46, 4.5, dt);

      const hSpd = v.speed * Math.cos(v.pitch);
      const vSpd = v.speed * Math.sin(v.pitch);
      const minAlt = airOnly ? 22 : Math.max(2.5, gAtPlane + 2.5);
      _botVehPosTmp.set(
        THREE.MathUtils.clamp(v.x + Math.sin(v.yaw) * hSpd * dt, -airClampBound, airClampBound),
        Math.max(minAlt, Math.min(maxAirAlt, v.y + vSpd * dt)),
        THREE.MathUtils.clamp(v.z + Math.cos(v.yaw) * hSpd * dt, -airClampBound, airClampBound),
      );
      if (airOnly && world.boxColliders.length > 0) {
        const hitChunk = resolveHorizontalCollisions(
          _botVehPosTmp,
          2.6,
          3.8,
          world.boxColliders,
          world.cylinderColliders,
        );
        if (hitChunk) {
          v.yaw += bot.strafeDir * 1.45 * dt * 8;
          v.pitch = Math.max(v.pitch, 0.24);
          _botVehPosTmp.y = Math.min(maxAirAlt, _botVehPosTmp.y + 1.2);
        }
      }
      v.x = _botVehPosTmp.x;
      v.y = _botVehPosTmp.y;
      v.z = _botVehPosTmp.z;

      // Air-to-air dogfighting & ground strafing with twin 20mm / laser cannons
      if (airTargetPos && v.gunCooldown <= 0) {
        const tx = airTargetPos.x - v.x;
        const ty = airTargetPos.y + 0.6 - v.y;
        const tz = airTargetPos.z - v.z;
        const tDist = Math.hypot(tx, ty, tz) || 1;
        const dotFwd =
          (tx * Math.sin(v.yaw) + tz * Math.cos(v.yaw)) / Math.max(1, Math.hypot(tx, tz));
        const inAirToAirCone =
          Math.abs(ty) < (airOnly ? 65 : 85) &&
          dotFwd > (airOnly ? 0.72 : 0.76) &&
          tDist <= (airOnly ? 100 : 265);
        const inStrafeCone = !airOnly && dotFwd > 0.65 && v.y > airTargetPos.y + 8 && tDist < 210;
        const farAiSkirmish =
          airOnly &&
          airTarget !== 0 &&
          bots.length >= 250 &&
          Math.hypot(v.x - playerPos.x, v.z - playerPos.z) > 500;
        if (
          (inAirToAirCone || inStrafeCone) &&
          hasLineOfSight(
            v.x,
            v.y - 0.5,
            v.z,
            airTargetPos.x,
            airTargetPos.y + 1.1,
            airTargetPos.z,
            world.boxColliders,
            world.cylinderColliders,
            !airOnly,
          )
        ) {
          v.gunCooldown = farAiSkirmish
            ? 0.68 + Math.random() * 0.35
            : airOnly && bots.length >= 250
              ? 0.28 + Math.random() * 0.18
              : airOnly
                ? 0.19 + Math.random() * 0.13
                : 0.22 + Math.random() * 0.13;
          ctx.onBotVehicleFire(v, bot, airTargetPos);
        }
      }
    } else {
      _botVehPosTmp.set(v.x + Math.sin(v.yaw) * v.speed * dt, v.y, v.z + Math.cos(v.yaw) * v.speed * dt);
      const hit = resolveHorizontalCollisions(
        _botVehPosTmp,
        2.35,
        3.4,
        world.boxColliders,
        world.cylinderColliders,
      );
      if (hit) {
        v.yaw += bot.strafeDir * 0.8;
        v.speed *= 0.45;
      }
      v.x = THREE.MathUtils.clamp(_botVehPosTmp.x, -airClampBound, airClampBound);
      v.z = THREE.MathUtils.clamp(_botVehPosTmp.z, -airClampBound, airClampBound);
      v.y = THREE.MathUtils.damp(v.y, gAtPlane, 10, dt);
      v.pitch = THREE.MathUtils.damp(v.pitch, 0, 8, dt);
      v.roll = THREE.MathUtils.damp(v.roll, -steer * 0.05, 8, dt);
      v.wheelSpin += (v.speed / 0.32) * dt;
    }
    v.propSpin += (6 + Math.abs(v.speed) * 0.9) * dt;
  }

  ctx.onBotSyncVehicle(v);
  bot.pos.set(v.x, v.y + 0.5, v.z);
  bot.yaw = v.yaw;
}

export function updateBots(ctx: BotUpdateContext) {
  const { dt, elapsed, playerAlive, playerPos, cameraPos, storm, world, bots } = ctx;
  animFrameCounter++;

  for (let i = 0; i < bots.length; i++) {
    const bot = bots[i];
    if (!bot.alive) continue;

    // 0A. Riding inside the flying Battle Bus
    if (bot.dropState === 'bus') {
      bot.pos.set(ctx.busX, ctx.busY - 1.5, ctx.busZ);
      bot.rig.root.visible = false;
      if (ctx.busProgress >= bot.busJumpProgress) {
        bot.dropState = 'skydiving';
        bot.pos.set(
          ctx.busX + (Math.random() - 0.5) * 3.5,
          ctx.busY - 2.2,
          ctx.busZ + (Math.random() - 0.5) * 3.5,
        );
        bot.rig.root.visible = true;
        bot.gliderGroup.visible = false;
        bot.lastX = bot.pos.x;
        bot.lastZ = bot.pos.z;
      } else {
        continue;
      }
    }

    // 0B. Skydiving & Gliding descent toward landing zone
    if (bot.dropState === 'skydiving' || bot.dropState === 'gliding') {
      const dx = bot.dropLandX - bot.pos.x;
      const dz = bot.dropLandZ - bot.pos.z;
      const dist = Math.hypot(dx, dz);
      const dirX = dist > 0.5 ? dx / dist : Math.sin(bot.yaw);
      const dirZ = dist > 0.5 ? dz / dist : Math.cos(bot.yaw);

      const horizSpeed =
        bot.dropState === 'gliding'
          ? Math.min(24, Math.max(7, dist * 0.9))
          : Math.min(20, Math.max(5, dist * 0.65));
      const fallSpeed = bot.dropState === 'gliding' ? 8.2 : 22.0;

      const botAirClamp = ISLAND_PLAYABLE_RADIUS - 2;
      bot.pos.x = THREE.MathUtils.clamp(bot.pos.x + dirX * horizSpeed * dt, -botAirClamp, botAirClamp);
      bot.pos.z = THREE.MathUtils.clamp(bot.pos.z + dirZ * horizSpeed * dt, -botAirClamp, botAirClamp);
      bot.pos.y -= fallSpeed * dt;

      resolveHorizontalCollisions(
        bot.pos,
        0.42,
        1.75,
        world.boxColliders,
        world.cylinderColliders,
      );

      const groundY = getWalkableGroundY(bot.pos.x, bot.pos.z, bot.pos.y, world.floorSlabs);
      if (bot.dropState === 'skydiving' && bot.pos.y - groundY <= 25) {
        bot.dropState = 'gliding';
        bot.gliderGroup.visible = true;
      }

      if (bot.pos.y <= groundY) {
        bot.pos.y = groundY;
        bot.velY = 0;
        bot.grounded = true;
        bot.dropState = 'ground';
        bot.gliderGroup.visible = false;
        bot.rig.root.rotation.x = 0;
        bot.lastX = bot.pos.x;
        bot.lastZ = bot.pos.z;
      } else {
        const targetYaw = Math.atan2(dirX, dirZ);
        let yawDiff = targetYaw - bot.yaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        bot.yaw += yawDiff * Math.min(1, dt * 7);

        bot.rig.root.position.copy(bot.pos);
        bot.rig.root.rotation.y = bot.yaw;
        bot.rig.root.rotation.x = bot.dropState === 'skydiving' ? 0.5 : 0.1;

        const camDistSq =
          (bot.pos.x - cameraPos.x) * (bot.pos.x - cameraPos.x) +
          (bot.pos.z - cameraPos.z) * (bot.pos.z - cameraPos.z);
        if (camDistSq < 185 * 185) {
          animateCharacterRig(
            bot.rig,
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
            elapsed,
            bot.phaseOffset,
          );
        }
        continue;
      }
    }

    // 0C. Piloting/driving an allowed vehicle (car, boat, or airplane — NEVER helicopter)
    if (bot.vehicleUid !== null) {
      const veh =
        bot.vehicleRef && bot.vehicleRef.uid === bot.vehicleUid
          ? bot.vehicleRef
          : getVehicleByUid(world.vehicles, bot.vehicleUid);
      if (!veh || veh.destroyed || veh.occupantBotId !== bot.id || veh.kind === 'helicopter') {
        bot.vehicleUid = null;
        bot.vehicleRef = null;
        if (veh && veh.occupantBotId === bot.id) veh.occupantBotId = null;
        if (ctx.gameMode !== 'air_combat') {
          bot.rig.root.visible = true;
        }
        bot.vehicleCooldown = 6;
      } else {
        bot.vehicleRef = veh;
        updateBotInVehicle(bot, veh, ctx);
        continue;
      }
    }

    bot.vehicleCooldown = Math.max(0, bot.vehicleCooldown - dt);
    bot.thinkTimer -= dt;
    bot.fireCooldown = Math.max(0, bot.fireCooldown - dt);
    bot.burstPause = Math.max(0, bot.burstPause - dt);
    bot.strafeTimer -= dt;
    bot.avoidTimer = Math.max(0, bot.avoidTimer - dt);
    bot.recoil = Math.max(0, bot.recoil - dt * 5.8);

    if (bot.strafeTimer <= 0) {
      // Dynamic multi-directional strafing & flanking rather than staying on one side
      bot.strafeDir = Math.random() < 0.72 ? -bot.strafeDir : bot.strafeDir;
      bot.strafeTimer = 0.65 + Math.random() * 0.95;
    }

    if (bot.mode === 'loot' && bot.targetChestUid !== null) {
      bot.chestSeekTimer += dt;
      if (bot.chestSeekTimer > 3.6) {
        // Chest is behind a solid wall / house back -> blacklist briefly and roam freely
        bot.blockedChestUid = bot.targetChestUid;
        bot.blockedChestUntil = elapsed + 22;
        bot.targetChestUid = null;
        bot.chestSeekTimer = 0;
        bot.mode = 'roam';
        pickSafeRoamTarget(bot, storm, playerPos, playerAlive, elapsed);
      }
    } else {
      bot.chestSeekTimer = 0;
    }

    // Perception & decision tick (distance-scaled when 100–200 bots are active)
    if (bot.thinkTimer <= 0) {
      if (bots.length >= 90) {
        const thinkDistSq =
          (bot.pos.x - cameraPos.x) * (bot.pos.x - cameraPos.x) +
          (bot.pos.z - cameraPos.z) * (bot.pos.z - cameraPos.z);
        bot.thinkTimer =
          thinkDistSq > 260 * 260
            ? 0.72 + Math.random() * 0.22
            : thinkDistSq > 145 * 145
              ? 0.36 + Math.random() * 0.14
              : 0.19 + Math.random() * 0.12;
      } else {
        bot.thinkTimer = 0.18 + Math.random() * 0.12;
      }
      thinkForBot(bot, ctx);
      if (bot.vehicleUid !== null) continue;
    }

    // Movement execution
    const dx = bot.targetX - bot.pos.x;
    const dz = bot.targetZ - bot.pos.z;
    const distToGoal = Math.hypot(dx, dz);

    let moveX = 0;
    let moveZ = 0;
    let desiredYaw = bot.yaw;
    let moveSpeed = 5.8;

    if (bot.mode === 'combat' && bot.targetId !== null) {
      const targetPos = getTargetPosition(bot.targetId, playerAlive, playerPos, bots);
      if (targetPos) {
        const tx = targetPos.x - bot.pos.x;
        const tz = targetPos.z - bot.pos.z;
        const distToEnemy = Math.hypot(tx, tz);
        desiredYaw = Math.atan2(tx, tz);

        const spec = WEAPON_SPECS[bot.weapon.id];
        const idealRange =
          bot.weapon.id === 'thunder_shotgun' || bot.weapon.id === 'tactical_shotgun'
            ? 14
            : bot.weapon.id === 'bolt_carbine'
              ? 40
              : 23;

        const fwdX = Math.sin(desiredYaw);
        const fwdZ = Math.cos(desiredYaw);
        const rightX = Math.cos(desiredYaw);
        const rightZ = -Math.sin(desiredYaw);

        let fwdFactor = 0.15;
        if (distToEnemy > idealRange + 4) fwdFactor = 0.88;
        else if (distToEnemy < idealRange * 0.45) fwdFactor = -0.55;
        else fwdFactor = Math.sin(elapsed * 1.9 + bot.phaseOffset) * 0.35;

        // Check if strafe direction is clear of walls; flip if blocked
        const sideCheckDist = raycastEnvironment(
          bot.pos.x,
          bot.pos.y + 1.0,
          bot.pos.z,
          rightX * bot.strafeDir,
          0,
          rightZ * bot.strafeDir,
          1.8,
          world.boxColliders,
          world.cylinderColliders,
        );
        if (sideCheckDist < 1.5) {
          bot.strafeDir *= -1;
        }

        const strafeFactor = 0.72 * bot.strafeDir;
        moveX = fwdX * fwdFactor + rightX * strafeFactor;
        moveZ = fwdZ * fwdFactor + rightZ * strafeFactor;
        moveSpeed = bot.hp < 45 ? 6.4 : 5.7;

        // Occasional combat dodge jump
        if (bot.grounded && Math.random() < 0.008) {
          bot.velY = 8.2;
          bot.grounded = false;
        }

        if (distToEnemy <= spec.range * 0.92 && bot.fireCooldown <= 0 && bot.burstPause <= 0) {
          const eyeY = bot.pos.y + 1.42;
          const tEyeY = targetPos.y + 1.18;
          if (
            hasLineOfSight(
              bot.pos.x,
              eyeY,
              bot.pos.z,
              targetPos.x,
              tEyeY,
              targetPos.z,
              world.boxColliders,
              world.cylinderColliders,
            )
          ) {
            fireBotWeapon(
              bot,
              targetPos,
              ctx.onBotFire,
              bot.targetId === 0 ? ctx.playerVel : undefined,
            );
          } else {
            // Keep pursuing target around trees/rocks instead of forgetting combat immediately
            bot.targetX = targetPos.x;
            bot.targetZ = targetPos.z;
          }
        }
      } else {
        bot.mode = 'roam';
        bot.targetId = null;
      }
    } else if (distToGoal > 1.4) {
      const baseDirX = dx / distToGoal;
      const baseDirZ = dz / distToGoal;
      // Add smooth organic S-weave while roaming in open ground so paths look lively & natural
      const weave =
        bot.avoidTimer <= 0 && distToGoal > 6
          ? Math.sin(elapsed * 1.3 + bot.phaseOffset) * 0.24
          : 0;
      const cosW = Math.cos(weave);
      const sinW = Math.sin(weave);
      moveX = baseDirX * cosW - baseDirZ * sinW;
      moveZ = baseDirX * sinW + baseDirZ * cosW;
      desiredYaw = Math.atan2(moveX, moveZ);
      moveSpeed = bot.mode === 'flee_storm' ? 7.8 : 6.1;
    } else {
      pickSafeRoamTarget(bot, storm, playerPos, playerAlive, elapsed);
    }

    const moveLen = Math.hypot(moveX, moveZ);
    if (moveLen > 0.01) {
      moveX /= moveLen;
      moveZ /= moveLen;
    }

    // Smooth yaw turn
    let yawDiff = desiredYaw - bot.yaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    bot.yaw += yawDiff * Math.min(1, dt * 11);

    // Apply horizontal motion
    bot.pos.x += moveX * moveSpeed * dt;
    bot.pos.z += moveZ * moveSpeed * dt;

    // Collisions
    const collided = resolveHorizontalCollisions(
      bot.pos,
      0.42,
      1.75,
      world.boxColliders,
      world.cylinderColliders,
    );

    // Gravity & Grounding
    const prevBotX = bot.pos.x - moveX * moveSpeed * dt;
    const prevBotZ = bot.pos.z - moveZ * moveSpeed * dt;
    let groundY = getWalkableGroundY(bot.pos.x, bot.pos.z, bot.pos.y, world.floorSlabs);
    if (groundY < -0.55) {
      // Keep bots from wading into deep lakes/rivers outside bridges
      const prevGroundY = getWalkableGroundY(prevBotX, prevBotZ, bot.pos.y, world.floorSlabs);
      if (prevGroundY >= -0.55) {
        bot.pos.x = prevBotX;
        bot.pos.z = prevBotZ;
        groundY = prevGroundY;
        bot.avoidTimer = 0.9;
        pickSafeRoamTarget(bot, storm, playerPos, playerAlive, elapsed);
      }
    }
    bot.velY -= 24 * dt;
    bot.pos.y += bot.velY * dt;
    if (bot.pos.y <= groundY) {
      bot.pos.y = groundY;
      bot.velY = 0;
      bot.grounded = true;
    } else {
      bot.grounded = false;
    }

    // Smart obstacle avoidance & unstick steering (persists via avoidTimer!)
    const movedDist = Math.hypot(bot.pos.x - bot.lastX, bot.pos.z - bot.lastZ);
    const actualSpeed = dt > 0.0001 ? movedDist / dt : 0;

    if (moveLen > 0.2 && movedDist < moveSpeed * dt * 0.28) {
      bot.stuckTimer += dt;
      if (bot.stuckTimer > 0.3) {
        if (bot.grounded && Math.random() < 0.55) {
          bot.velY = 8.4;
          bot.grounded = false;
        }
        if (collided || bot.stuckTimer > 0.5) {
          // Pick the clearest open angle among 4 candidate detour directions
          const candidates = [
            bot.yaw + Math.PI * 0.45,
            bot.yaw - Math.PI * 0.45,
            bot.yaw + Math.PI * 0.8,
            bot.yaw - Math.PI * 0.8,
          ];
          let bestAng = candidates[Math.floor(Math.random() * candidates.length)];
          let bestClear = 0;
          for (const ang of candidates) {
            const clear = raycastEnvironment(
              bot.pos.x,
              bot.pos.y + 1.0,
              bot.pos.z,
              Math.sin(ang),
              0,
              Math.cos(ang),
              18,
              world.boxColliders,
              world.cylinderColliders,
            );
            if (clear > bestClear) {
              bestClear = clear;
              bestAng = ang;
            }
          }
          bot.targetX = bot.pos.x + Math.sin(bestAng) * 18;
          bot.targetZ = bot.pos.z + Math.cos(bestAng) * 18;
          bot.avoidTimer = 1.15;
          bot.stuckTimer = 0;
          if (bot.mode === 'loot' && bot.targetChestUid !== null) {
            bot.blockedChestUid = bot.targetChestUid;
            bot.blockedChestUntil = elapsed + 20;
            bot.targetChestUid = null;
            bot.mode = 'roam';
          }
        }
      }
    } else {
      bot.stuckTimer = 0;
    }
    bot.lastX = bot.pos.x;
    bot.lastZ = bot.pos.z;

    // Update Three.js Transform
    bot.rig.root.position.copy(bot.pos);
    bot.rig.root.rotation.y = bot.yaw;

    // Distance LOD for skeletal limb animation (scales smoothly up to 200 bots)
    const camDistSq =
      (bot.pos.x - cameraPos.x) * (bot.pos.x - cameraPos.x) +
      (bot.pos.z - cameraPos.z) * (bot.pos.z - cameraPos.z);
    const nearSq = bots.length >= 90 ? 105 * 105 : 125 * 125;
    const midSq = bots.length >= 90 ? 165 * 165 : 190 * 190;
    const isNear = camDistSq < nearSq;
    const isMid = !isNear && camDistSq < midSq && (i + animFrameCounter) % 2 === 0;
    if (isNear || isMid) {
      const animSpeed = moveLen > 0.1 ? Math.max(actualSpeed, moveSpeed * 0.45) : 0;
      animateCharacterRig(
        bot.rig,
        {
          horizSpeed: animSpeed,
          isGrounded: bot.grounded,
          isSprinting: bot.mode === 'flee_storm',
          isCrouching: bot.hp < 40 && bot.mode === 'combat',
          isAiming: bot.mode === 'combat',
          recoil: bot.recoil,
          aimPitch: 0,
        },
        isMid ? dt * 2 : dt,
        elapsed,
        bot.phaseOffset,
      );
    }
  }
}

function getTargetPosition(
  targetId: number,
  playerAlive: boolean,
  playerPos: THREE.Vector3,
  bots: BotEntity[],
): THREE.Vector3 | null {
  if (targetId === 0) {
    return playerAlive ? playerPos : null;
  }
  const b = bots[targetId - 1];
  if (b && b.alive) return b.pos;
  return null;
}

function thinkForBot(bot: BotEntity, ctx: BotUpdateContext) {
  const { playerAlive, playerPos, storm, world, bots, elapsed } = ctx;

  // 1. Storm Escape Priority (overrides everything)
  const distToStormCenter = Math.hypot(
    bot.pos.x - storm.currentCenterX,
    bot.pos.z - storm.currentCenterZ,
  );
  if (distToStormCenter > storm.currentRadius - 8) {
    bot.mode = 'flee_storm';
    bot.avoidTimer = 0;
    const angle = Math.atan2(
      storm.nextCenterZ - bot.pos.z,
      storm.nextCenterX - bot.pos.x,
    );
    const jitter = (Math.random() - 0.5) * 0.7;
    bot.targetX = bot.pos.x + Math.cos(angle + jitter) * 34;
    bot.targetZ = bot.pos.z + Math.sin(angle + jitter) * 34;
    const closeEnemy = findNearestCandidate(bot, 22, playerAlive, playerPos, bots);
    if (closeEnemy !== null) {
      bot.mode = 'combat';
      bot.targetId = closeEnemy;
    }
    return;
  }

  // 2. Interact with adjacent chest or ground loot
  for (let c = 0; c < world.chests.length; c++) {
    const ch = world.chests[c];
    if (ch.opened) continue;
    const d = Math.hypot(ch.x - bot.pos.x, ch.z - bot.pos.z);
    if (d < 2.8 && Math.abs(ch.y - bot.pos.y) < 2.2) {
      ctx.onBotOpenChest(bot, ch);
      bot.targetChestUid = null;
      bot.chestSeekTimer = 0;
      break;
    }
  }

  for (let l = 0; l < world.lootPickups.length; l++) {
    const lp = world.lootPickups[l];
    if (lp.collected) continue;
    const d = Math.hypot(lp.x - bot.pos.x, lp.z - bot.pos.z);
    if (d < 2.3 && Math.abs(lp.y - bot.pos.y) < 2.0) {
      const wantsLoot =
        (lp.type === 'medkit' && bot.hp < 88) ||
        (lp.type === 'shield' && bot.shield < 88) ||
        (lp.type === 'weapon' &&
          lp.weaponId &&
          lp.rarity &&
          getWeaponScore(createWeaponSlot(lp.weaponId, lp.rarity)) > getWeaponScore(bot.weapon));
      if (wantsLoot) {
        ctx.onBotCollectLoot(bot, lp);
      }
    }
  }

  // 3. Scan for nearest visible enemy (Player or other Bots)
  const scanRange = bot.weapon.id === 'bolt_carbine' ? 88 : 68;
  const candId = findNearestCandidate(bot, scanRange, playerAlive, playerPos, bots);
  if (candId !== null) {
    const tPos = getTargetPosition(candId, playerAlive, playerPos, bots);
    if (
      tPos &&
      hasLineOfSight(
        bot.pos.x,
        bot.pos.y + 1.42,
        bot.pos.z,
        tPos.x,
        tPos.y + 1.2,
        tPos.z,
        world.boxColliders,
        world.cylinderColliders,
      )
    ) {
      bot.mode = 'combat';
      bot.targetId = candId;
      bot.avoidTimer = 0;
      return;
    }
  }

  // If currently maneuvering around an obstacle, keep following detour until avoidTimer finishes!
  if (bot.avoidTimer > 0) {
    bot.mode = 'roam';
    bot.targetId = null;
    return;
  }

  // 4. Seek visible open ground loot OR unobstructed chest
  const wantsGear = bot.hp < 70 || bot.shield < 30 || getWeaponScore(bot.weapon) < 28;
  if (wantsGear) {
    // Prefer open ground loot first (never stuck behind walls)
    let bestLoot: LootPickup | null = null;
    let bestLootDist = 24;
    for (let l = 0; l < world.lootPickups.length; l++) {
      const lp = world.lootPickups[l];
      if (lp.collected) continue;
      const desired =
        (lp.type === 'medkit' && bot.hp < 85) ||
        (lp.type === 'shield' && bot.shield < 85) ||
        (lp.type === 'weapon' &&
          lp.weaponId &&
          lp.rarity &&
          getWeaponScore(createWeaponSlot(lp.weaponId, lp.rarity)) > getWeaponScore(bot.weapon));
      if (!desired) continue;
      const d = Math.hypot(lp.x - bot.pos.x, lp.z - bot.pos.z);
      if (d < bestLootDist) {
        bestLootDist = d;
        bestLoot = lp;
      }
    }
    if (bestLoot) {
      bot.mode = 'loot';
      bot.targetId = null;
      bot.targetChestUid = null;
      bot.targetX = bestLoot.x;
      bot.targetZ = bestLoot.z;
      return;
    }

    // Otherwise check nearby chest that is NOT blacklisted and has line-of-sight
    let bestChest: ChestEntity | null = null;
    let bestChestDist = 22;
    for (let c = 0; c < world.chests.length; c++) {
      const ch = world.chests[c];
      if (ch.opened) continue;
      if (bot.blockedChestUid === ch.uid && elapsed < bot.blockedChestUntil) continue;
      const d = Math.hypot(ch.x - bot.pos.x, ch.z - bot.pos.z);
      if (
        d < bestChestDist &&
        hasLineOfSight(
          bot.pos.x,
          bot.pos.y + 1.2,
          bot.pos.z,
          ch.x,
          ch.y + 0.7,
          ch.z,
          world.boxColliders,
          world.cylinderColliders,
        )
      ) {
        bestChestDist = d;
        bestChest = ch;
      }
    }
    if (bestChest) {
      bot.mode = 'loot';
      bot.targetId = null;
      bot.targetChestUid = bestChest.uid;
      bot.targetX = bestChest.x;
      bot.targetZ = bestChest.z;
      return;
    }
  }

  // 4B. Seek & board an allowed unoccupied vehicle (car, boat, or airplane — NEVER helicopter)
  if (
    ctx.gameMode !== 'no_vehicles' &&
    bot.vehicleCooldown <= 0 &&
    (ctx.gameMode === 'air_combat' || storm.currentRadius >= 85)
  ) {
    // Opportunistic immediate boarding if right next to an allowed vehicle
    for (let vIdx = 0; vIdx < world.vehicles.length; vIdx++) {
      const v = world.vehicles[vIdx];
      if (!isVehicleAllowedForBot(v, ctx.activeVehicle, ctx.gameMode)) continue;
      const reach = v.kind === 'car' ? 4.4 : v.kind === 'boat' ? 7.0 : 6.2;
      const dv = Math.hypot(v.x - bot.pos.x, v.z - bot.pos.z);
      if (dv < reach && Math.abs(v.y - bot.pos.y) < 4.2) {
        enterVehicleForBot(bot, v, storm);
        return;
      }
    }

    // Track already-targeted vehicle or pick a nearby allowed one
    if (bot.targetVehicleUid !== null) {
      const tv = getVehicleByUid(world.vehicles, bot.targetVehicleUid);
      if (tv && isVehicleAllowedForBot(tv, ctx.activeVehicle, ctx.gameMode)) {
        const dv = Math.hypot(tv.x - bot.pos.x, tv.z - bot.pos.z);
        if (dv < 85) {
          bot.mode = 'roam';
          bot.targetId = null;
          bot.targetX = tv.x;
          bot.targetZ = tv.z;
          return;
        }
      }
      bot.targetVehicleUid = null;
    }

    if ((bot.id % 2 === 0 || elapsed > 18) && Math.random() < 0.32) {
      let bestVeh: VehicleEntity | null = null;
      let bestDist = 68;
      for (let vIdx = 0; vIdx < world.vehicles.length; vIdx++) {
        const v = world.vehicles[vIdx];
        if (!isVehicleAllowedForBot(v, ctx.activeVehicle, ctx.gameMode)) continue;
        // Skip boats moored too far from walkable shore for land bots
        if (v.kind === 'boat' && getTerrainHeight(v.x, v.z) < -2.6) continue;
        const dv = Math.hypot(v.x - bot.pos.x, v.z - bot.pos.z);
        if (dv < bestDist && Math.abs(v.y - bot.pos.y) < 6.0) {
          bestDist = dv;
          bestVeh = v;
        }
      }
      if (bestVeh) {
        bot.targetVehicleUid = bestVeh.uid;
        bot.mode = 'roam';
        bot.targetId = null;
        bot.targetX = bestVeh.x;
        bot.targetZ = bestVeh.z;
        return;
      }
    }
  }

  // 5. Roam across POIs & safe sector dynamically
  if (bot.mode !== 'roam' || Math.hypot(bot.targetX - bot.pos.x, bot.targetZ - bot.pos.z) < 5) {
    bot.mode = 'roam';
    bot.targetId = null;
    bot.targetChestUid = null;
    pickSafeRoamTarget(bot, storm, playerPos, playerAlive, elapsed);
  }
}

function findNearestCandidate(
  bot: BotEntity,
  maxDist: number,
  playerAlive: boolean,
  playerPos: THREE.Vector3,
  bots: BotEntity[],
): number | null {
  let bestId: number | null = null;
  let bestScore = maxDist;

  if (playerAlive) {
    const dp = Math.hypot(playerPos.x - bot.pos.x, playerPos.z - bot.pos.z);
    if (dp < maxDist) {
      const weighted = dp * 0.88;
      if (weighted < bestScore) {
        bestScore = weighted;
        bestId = 0;
      }
    }
  }

  const len = bots.length;
  const stride = len > 120 ? Math.max(1, Math.floor(len / 48)) : 1;
  const offset = stride > 1 ? (bot.id + animFrameCounter) % stride : 0;

  for (let j = offset; j < len; j += stride) {
    const other = bots[j];
    if (!other.alive || other.id === bot.id || other.dropState !== 'ground') continue;
    const dx = other.pos.x - bot.pos.x;
    if (dx > maxDist || dx < -maxDist) continue;
    const dz = other.pos.z - bot.pos.z;
    if (dz > maxDist || dz < -maxDist) continue;
    const db = Math.hypot(dx, dz);
    if (db < bestScore) {
      bestScore = db;
      bestId = other.id;
    }
  }

  return bestId;
}

function pickSafeRoamTarget(
  bot: BotEntity,
  storm: StormState,
  playerPos: THREE.Vector3,
  playerAlive: boolean,
  elapsed: number,
) {
  // 1. Mid/late-match: converge toward active player sector inside safe zone
  if (playerAlive && (elapsed > 65 || Math.random() < 0.25)) {
    const ang = Math.random() * Math.PI * 2;
    const offset = 18 + Math.random() * 34;
    const tx = playerPos.x + Math.cos(ang) * offset;
    const tz = playerPos.z + Math.sin(ang) * offset;
    const dSafe = Math.hypot(tx - storm.nextCenterX, tz - storm.nextCenterZ);
    if (dSafe < storm.currentRadius * 0.88) {
      bot.targetX = tx;
      bot.targetZ = tz;
      return;
    }
  }

  // 2. Patrol toward a random POI inside the safe zone or medium-distance sector waypoint
  if (Math.random() < 0.45) {
    const poi = POIS[Math.floor(Math.random() * POIS.length)];
    const ang = Math.random() * Math.PI * 2;
    const r = 12 + Math.random() * poi.radius;
    const tx = poi.x + Math.cos(ang) * r;
    const tz = poi.z + Math.sin(ang) * r;
    if (
      Math.hypot(tx - storm.currentCenterX, tz - storm.currentCenterZ) < storm.currentRadius * 0.88 &&
      getTerrainHeight(tx, tz) > 0.6
    ) {
      bot.targetX = tx;
      bot.targetZ = tz;
      return;
    }
  }

  // 3. Intermediate sector waypoint (24..54m in a new direction) so bots constantly move around
  for (let tries = 0; tries < 4; tries++) {
    const stepAng = bot.yaw + (Math.random() - 0.5) * 2.4;
    const stepDist = 24 + Math.random() * 30;
    const candX = bot.pos.x + Math.sin(stepAng) * stepDist;
    const candZ = bot.pos.z + Math.cos(stepAng) * stepDist;
    if (
      Math.hypot(candX - storm.nextCenterX, candZ - storm.nextCenterZ) < storm.currentRadius * 0.85 &&
      getTerrainHeight(candX, candZ) > 0.6
    ) {
      bot.targetX = candX;
      bot.targetZ = candZ;
      return;
    }
  }

  const ang = Math.random() * Math.PI * 2;
  const r = Math.random() * Math.max(20, storm.nextRadius * 0.78);
  bot.targetX = storm.nextCenterX + Math.cos(ang) * r;
  bot.targetZ = storm.nextCenterZ + Math.sin(ang) * r;
}

function fireBotWeapon(
  bot: BotEntity,
  targetPos: THREE.Vector3,
  onBotFire: (shot: BotShotEvent) => void,
  targetVel?: THREE.Vector3,
) {
  const spec = WEAPON_SPECS[bot.weapon.id];
  const fwdX = Math.sin(bot.yaw);
  const fwdZ = Math.cos(bot.yaw);
  const rightX = Math.cos(bot.yaw);
  const rightZ = -Math.sin(bot.yaw);

  // Align muzzle position to right-hand rifle barrel
  const ox = bot.pos.x + fwdX * 0.65 - rightX * 0.22;
  const oy = bot.pos.y + 1.28;
  const oz = bot.pos.z + fwdZ * 0.65 - rightZ * 0.22;

  const rawDx = targetPos.x - ox;
  const rawDy = (targetPos.y + 1.05) - oy;
  const rawDz = targetPos.z - oz;
  const rawDist = Math.hypot(rawDx, rawDy, rawDz) || 1;
  const leadTime = targetVel ? Math.min(0.45, rawDist / Math.max(40, spec.projectileSpeed)) * 0.78 : 0;

  const aimX = rawDx + (targetVel ? targetVel.x * leadTime : 0);
  const aimY = rawDy + (targetVel ? targetVel.y * leadTime * 0.5 : 0);
  const aimZ = rawDz + (targetVel ? targetVel.z * leadTime : 0);
  const len = Math.hypot(aimX, aimY, aimZ) || 1;

  const botSpread = spec.spread * 0.8 + (bot.targetId === 0 && rawDist < 48 ? 0.012 : 0.018);
  const pellets = spec.pellets;

  for (let p = 0; p < pellets; p++) {
    const sx = (Math.random() - 0.5) * botSpread * 2;
    const sy = (Math.random() - 0.5) * botSpread * 1.3;
    const sz = (Math.random() - 0.5) * botSpread * 2;

    const dx = aimX / len + sx;
    const dy = aimY / len + sy;
    const dz = aimZ / len + sz;
    const dLen = Math.hypot(dx, dy, dz) || 1;

    onBotFire({
      shooterId: bot.id,
      shooterName: bot.name,
      ox,
      oy,
      oz,
      dx: dx / dLen,
      dy: dy / dLen,
      dz: dz / dLen,
      weaponId: bot.weapon.id,
      rarity: bot.weapon.rarity,
    });
  }

  bot.recoil = 1;
  triggerRigMuzzleFlash(bot.rig);
  bot.fireCooldown = 1 / Math.min(spec.fireRate, 6.5);
  bot.burstRemaining--;
  if (bot.burstRemaining <= 0) {
    bot.burstRemaining = 3 + Math.floor(Math.random() * 4);
    bot.burstPause = 0.35 + Math.random() * 0.4;
  }
}
