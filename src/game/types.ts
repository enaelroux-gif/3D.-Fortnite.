import type * as THREE from 'three';

export type GamePhase = 'menu' | 'playing' | 'paused' | 'victory' | 'defeat';

export type GameMode = 'battle_royale' | 'air_combat';

export interface GameModeMeta {
  id: GameMode;
  label: string;
  shortLabel: string;
  description: string;
}

export const GAME_MODES: GameModeMeta[] = [
  {
    id: 'battle_royale',
    label: 'Battle Royale',
    shortLabel: 'Battle Royale',
    description: 'Île complète : bus volant, coffres, voitures, F1, hélicos, bateaux et avions.',
  },
  {
    id: 'air_combat',
    label: 'Avions uniquement',
    shortLabel: 'Avions seuls',
    description: 'Ciel infini, nuages, morceaux de terre flottants et avions uniquement — aucune carte au sol.',
  },
];

export type GraphicsQuality = 'imac_optimized' | 'high';

export type BotCountOption = 0 | 25 | 50 | 75 | 100 | 200;

export type CharacterSkinId = 'horizon_scout' | 'apex_phantom' | 'f1_racer' | 'valkyrie_prime';

export interface CharacterSkinMeta {
  id: CharacterSkinId;
  name: string;
  role: string;
  description: string;
  badge: string;
  primaryHex: string;
  accentHex: string;
}

export const CHARACTER_SKINS: CharacterSkinMeta[] = [
  {
    id: 'horizon_scout',
    name: 'Léo',
    role: 'Éclaireur Horizon',
    description: 'Veste bomber cobalt, t-shirt tactique et sac d’expédition ambre.',
    badge: 'Classique',
    primaryHex: '#2563eb',
    accentHex: '#f59e0b',
  },
  {
    id: 'apex_phantom',
    name: 'Kuro',
    role: 'Phantom Apex',
    description: 'Armure carbone & or sculptée, cornes cyber, visière V néon, grèves et cape tactique.',
    badge: 'Cyber',
    primaryHex: '#0f172a',
    accentHex: '#22d3ee',
  },
  {
    id: 'f1_racer',
    name: 'Enzo',
    role: 'Pilote Formule 1',
    description: 'Combinaison Grand Prix rouge & carbone, harnais 6 points, collier HANS et casque iridium.',
    badge: 'Grand Prix',
    primaryHex: '#dc2626',
    accentHex: '#fbbf24',
  },
  {
    id: 'valkyrie_prime',
    name: 'Aria',
    role: 'Valkyrie Solaire',
    description: 'Armure blanc perle & or impérial, casque ailé à visière plasma violette et réacteur ailé.',
    badge: 'Nouveau ★',
    primaryHex: '#f8fafc',
    accentHex: '#a855f7',
  },
];

export type PlayerDropState = 'bus' | 'skydiving' | 'gliding' | 'ground';

export type WeaponId =
  | 'pulse_pistol'
  | 'cyclone_ar'
  | 'thunder_shotgun'
  | 'tactical_shotgun'
  | 'nova_smg'
  | 'bolt_carbine';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  shortName: string;
  damage: number;
  fireRate: number; // shots per second
  magSize: number;
  reloadTime: number; // seconds
  spread: number; // radians
  pellets: number;
  range: number;
  projectileSpeed: number;
  automatic: boolean;
  color: string;
  accentHex: number;
  adsFov: number;
}

export interface WeaponSlot {
  id: WeaponId;
  rarity: Rarity;
  ammo: number;
  maxAmmo: number;
}

export type LootType = 'weapon' | 'medkit' | 'shield' | 'ammo' | 'fuel_can';

export interface LootPickup {
  uid: number;
  type: LootType;
  weaponId?: WeaponId;
  rarity?: Rarity;
  amount: number;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
  spawnTime: number;
}

export interface ChestEntity {
  uid: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  opened: boolean;
  openProgress: number;
  group: THREE.Group;
  lidPivot: THREE.Group;
  glowMesh: THREE.Mesh;
}

export interface GasStationEntity {
  uid: number;
  name: string;
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  blocksBullets: boolean;
}

export interface CylinderCollider {
  x: number;
  z: number;
  radius: number;
  minY: number;
  maxY: number;
  blocksBullets: boolean;
}

export interface FloorSlab {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  slopeAxis?: 'x' | 'z';
  topYStart?: number;
  topYEnd?: number;
}

export interface POILocation {
  name: string;
  x: number;
  z: number;
  radius: number;
}

export interface KillFeedEntry {
  id: number;
  killer: string;
  victim: string;
  weaponName: string;
  killerIsPlayer: boolean;
  victimIsPlayer: boolean;
  timestamp: number;
}

export interface MatchStats {
  placement: number;
  totalCombatants: number;
  eliminations: number;
  damageDealt: number;
  chestsOpened: number;
  survivalTimeSec: number;
  shotsFired: number;
  shotsHit: number;
}

export interface StormState {
  phase: number;
  isShrinking: boolean;
  phaseTimer: number;
  currentCenterX: number;
  currentCenterZ: number;
  currentRadius: number;
  nextCenterX: number;
  nextCenterZ: number;
  nextRadius: number;
  damagePerSec: number;
}

export interface InteractionPrompt {
  label: string;
  sublabel?: string;
  keyHint: string;
}

export type VehicleKind = 'airplane' | 'car' | 'helicopter' | 'boat';
export type CarVariant = 'civil' | 'military' | 'service' | 'formula1';
export type AirplaneVariant = 'jet_blue' | 'jet_red' | 'bush_gold';
export type HelicopterVariant = 'tactical_green' | 'rescue_red' | 'stealth_black';
export type BoatVariant = 'patrol_navy' | 'coastguard_red' | 'stealth_teal';

export interface VehicleEntity {
  uid: number;
  kind: VehicleKind;
  variant: CarVariant | AirplaneVariant | HelicopterVariant | BoatVariant;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  speed: number;
  strafeSpeed: number;
  verticalSpeed: number;
  steerAngle: number;
  airborne: boolean;
  wheelSpin: number;
  propSpin: number;
  group: THREE.Group;
  visualPivot: THREE.Group;
  wheelMeshes: THREE.Object3D[];
  frontWheelPivots: THREE.Object3D[];
  spinParts: THREE.Object3D[];
  rotorParts: THREE.Object3D[];
  tailRotorParts: THREE.Object3D[];
  turretYawPivot?: THREE.Object3D;
  turretPitchPivot?: THREE.Object3D;
  radius: number;
  halfLength: number;
  height: number;
  hp: number;
  maxHp: number;
  fuel: number;
  maxFuel: number;
  hasWeapons: boolean;
  hasRockets: boolean;
  gunCooldown: number;
  rocketCooldown: number;
  muzzleAlternator: number;
  engineOff: boolean;
  occupantBotId: number | null;
  destroyed: boolean;
  cockpitHideParts?: THREE.Object3D[];
}

export interface AirCockpitTargetBlip {
  uid: number;
  screenX: number; // 0..1
  screenY: number; // 0..1
  distMeters: number;
  isLockTarget: boolean;
  hpRatio: number;
}

export interface AirCockpitHudState {
  rollRad: number;
  pitchRad: number;
  lockTargetUid: number | null;
  lockSeconds: number;
  lockRequiredSeconds: number;
  isLocked: boolean;
  missileCooldownSec: number;
  missileMaxCooldownSec: number;
  targets: AirCockpitTargetBlip[];
}

export interface LastMatchResult {
  victory: boolean;
  stats: MatchStats;
}

export interface HudSnapshot {
  phase: GamePhase;
  gameMode: GameMode;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  fuelCans: number;
  aliveCount: number;
  totalCombatants: number;
  eliminations: number;
  damageDealt: number;
  chestsOpened: number;
  survivalTimeSec: number;
  inventory: (WeaponSlot | null)[];
  activeSlot: number;
  activeWeaponId: WeaponId | null;
  isReloading: boolean;
  reloadProgress: number;
  isAiming: boolean;
  isCrouching: boolean;
  inStorm: boolean;
  storm: StormState;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  pointerLocked: boolean;
  hitMarkerKind: 'none' | 'body' | 'shield' | 'elim';
  damageFlash: number;
  damageDirectionAngle: number | null;
  interactionPrompt: InteractionPrompt | null;
  killFeed: KillFeedEntry[];
  poiName: string;
  botCount: BotCountOption;
  dropState: PlayerDropState;
  altitude: number;
  busLine: { startX: number; startZ: number; endX: number; endZ: number } | null;
  autoAimAllowed: boolean;
  autoAimEnabled: boolean;
  autoAimLocked: boolean;
  activeVehicleKind: VehicleKind | null;
  activeVehicleName: string | null;
  vehicleSpeedKmh: number;
  vehicleHp: number | null;
  vehicleMaxHp: number | null;
  vehicleFuel: number | null;
  vehicleMaxFuel: number | null;
  vehicleHasWeapons: boolean;
  vehicleHasRockets: boolean;
  vehicleRocketReadyRatio: number;
  vehicleEngineOff: boolean;
  scopeRangeMeters: number | null;
  isRefueling: boolean;
  gasStationName: string | null;
  characterSkin: CharacterSkinId;
  airCockpit: AirCockpitHudState | null;
  lastMatchResult: LastMatchResult | null;
  stats: MatchStats | null;
}
