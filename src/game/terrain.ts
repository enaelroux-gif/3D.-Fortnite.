import * as THREE from 'three';
import type { POILocation } from './types';

export const MAP_SCALE = 1.8;
export const ISLAND_WORLD_SIZE = 1656; // 920 * 1.8
export const ISLAND_HALF = ISLAND_WORLD_SIZE / 2;
export const ISLAND_PLAYABLE_RADIUS = 706; // ~392 * 1.8
export const MINIMAP_WORLD_SPAN = 1584; // 880 * 1.8
export const WATER_LEVEL = 0;

export const DESERT_CENTER = { x: -350, z: 298 };

export const MILITARY_BOUNDS = {
  cx: -342,
  cz: -278,
  halfSize: 52,
};

export const AIRPORT_BOUNDS = {
  cx: 392,
  cz: 32,
  minX: 330,
  maxX: 454,
  minZ: -102,
  maxZ: 164,
  runwayX: 406,
  runwayW: 32,
  runwayZ: -94,
  runwayL: 250,
  helipadX: 362,
  helipadZ: 124,
};

export interface SmallAirstripConfig {
  name: string;
  cx: number;
  cz: number;
  runwayW: number;
  runwayL: number;
  targetY: number;
  hangarSide: -1 | 1;
  rampDir: -1 | 1;
  planeVariant: 'bush_gold' | 'jet_blue';
}

export const SMALL_AIRSTRIPS: SmallAirstripConfig[] = [
  {
    name: 'Piste Nord-Ouest',
    cx: -190,
    cz: -215,
    runwayW: 18,
    runwayL: 112,
    targetY: 5.2,
    hangarSide: -1,
    rampDir: -1,
    planeVariant: 'bush_gold',
  },
  {
    name: 'Piste Sud-Est',
    cx: 165,
    cz: 470,
    runwayW: 18,
    runwayL: 112,
    targetY: 3.8,
    hangarSide: 1,
    rampDir: 1,
    planeVariant: 'jet_blue',
  },
];

export interface LakeConfig {
  name: string;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  rot: number;
  maxDepth: number;
}

export const LAKES_CONFIG: LakeConfig[] = [
  {
    name: 'Grand Lac Émeraude',
    cx: -102,
    cz: 202,
    rx: 86,
    rz: 66,
    rot: 0.25,
    maxDepth: 3.1,
  },
  {
    name: 'Lac Boréal',
    cx: 175,
    cz: -378,
    rx: 72,
    rz: 58,
    rot: -0.3,
    maxDepth: 2.9,
  },
  {
    name: 'Lagune des Roseaux',
    cx: -385,
    cz: 82,
    rx: 64,
    rz: 54,
    rot: 0.4,
    maxDepth: 2.7,
  },
];

export interface RiverPath {
  name: string;
  points: [number, number][];
  halfWidth: number;
  maxDepth: number;
}

export const RIVER_PATHS: RiverPath[] = [
  {
    name: 'Rivière Émeraude',
    points: [
      [175, -378],
      [132, -265],
      [62, -162],
      [-28, -74],
      [-76, 48],
      [-102, 202],
      [-128, 340],
      [-165, 680],
    ],
    halfWidth: 14.5,
    maxDepth: 2.7,
  },
  {
    name: 'Rivière du Levant',
    points: [
      [-40, 232],
      [82, 245],
      [165, 222],
      [285, 210],
      [445, 245],
      [700, 275],
    ],
    halfWidth: 12.5,
    maxDepth: 2.5,
  },
];

export interface BridgeCrossing {
  name: string;
  x: number;
  z: number;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  length: number;
  width: number;
  deckY: number;
}

export const BRIDGE_CROSSINGS: BridgeCrossing[] = [
  {
    name: 'Pont de Bourg-Soleil',
    x: -54,
    z: -9,
    ax: 0,
    az: 0,
    bx: -198,
    bz: -32,
    length: 42,
    width: 9.8,
    deckY: 4.1,
  },
  {
    name: 'Pont du Nord',
    x: -7.5,
    z: -94,
    ax: 0,
    az: 0,
    bx: -12,
    bz: -145,
    length: 40,
    width: 9.2,
    deckY: 4.1,
  },
  {
    name: 'Pont du Levant',
    x: 31,
    z: 240,
    ax: 22,
    az: 130,
    bx: 36,
    bz: 295,
    length: 38,
    width: 9.4,
    deckY: 3.9,
  },
  {
    name: "Pont de l'Oasis",
    x: -138,
    z: 431,
    ax: -205,
    az: 418,
    bx: -22,
    bz: 454,
    length: 40,
    width: 9.2,
    deckY: 3.7,
  },
  {
    name: 'Pont de la Ferme',
    x: 290,
    z: 212,
    ax: 230,
    az: 295,
    bx: 318,
    bz: 175,
    length: 38,
    width: 9.6,
    deckY: 3.9,
  },
  {
    name: 'Pont Boréal',
    x: 144,
    z: -296,
    ax: 92,
    az: -330,
    bx: 225,
    bz: -242,
    length: 40,
    width: 9.2,
    deckY: 4.9,
  },
];

export const POIS: POILocation[] = [
  { name: 'Carrefour Central', x: 0, z: 0, radius: 42 },
  { name: 'Quartier Central', x: 82, z: -62, radius: 66 },
  { name: 'Bourg-Soleil', x: -198, z: -32, radius: 74 },
  { name: 'Base Militaire Bastion', x: -342, z: -278, radius: 86 },
  { name: 'Aéroport Horizon', x: 392, z: 32, radius: 118 },
  { name: 'Oasis du Désert', x: -350, z: 315, radius: 72 },
  { name: 'Port-Écume', x: -22, z: 454, radius: 66 },
  { name: 'Val-Bois', x: 225, z: -242, radius: 64 },
  { name: 'Pics Boréaux', x: 32, z: -424, radius: 62 },
  { name: "Rives d'Émeraude", x: -30, z: 132, radius: 42 },
  { name: 'Refuge du Lac Boréal', x: 92, z: -330, radius: 42 },
  { name: 'Ferme du Val', x: 230, z: 295, radius: 68 },
  { name: 'Piste Nord-Ouest', x: -190, z: -215, radius: 74 },
  { name: 'Piste Sud-Est', x: 165, z: 470, radius: 74 },
];

export interface RoadSegment {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  width: number;
  paved?: boolean;
}

export interface RoundaboutConfig {
  cx: number;
  cz: number;
  outerRadius: number;
  innerRadius: number;
  paved: boolean;
}

export const ROUNDABOUTS: RoundaboutConfig[] = [
  { cx: 0, cz: 0, outerRadius: 13.5, innerRadius: 5.8, paved: true },
  { cx: 82, cz: -62, outerRadius: 11.5, innerRadius: 4.5, paved: true },
  { cx: -198, cz: -32, outerRadius: 11.0, innerRadius: 4.4, paved: true },
  { cx: -22, cz: 454, outerRadius: 10.5, innerRadius: 4.2, paved: true },
  { cx: 230, cz: 295, outerRadius: 9.6, innerRadius: 3.6, paved: false },
];

export interface ForestZone {
  name: string;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  rot: number;
  style: 'pine' | 'oak' | 'mixed';
}

export const FOREST_ZONES: ForestZone[] = [
  { name: 'Forêt de Val-Bois', cx: 268, cz: -305, rx: 105, rz: 82, rot: -0.25, style: 'pine' },
  { name: 'Pinède des Pics Boréaux', cx: -38, cz: -348, rx: 94, rz: 84, rot: 0.3, style: 'pine' },
  { name: "Bois d'Émeraude", cx: -192, cz: 118, rx: 86, rz: 78, rot: -0.2, style: 'mixed' },
  { name: "Forêt de l'Ouest", cx: -435, cz: -145, rx: 92, rz: 88, rot: 0.2, style: 'mixed' },
  { name: 'Bois du Levant', cx: 148, cz: 148, rx: 82, rz: 70, rot: 0.15, style: 'oak' },
  { name: 'Bosquet du Sud-Est', cx: 368, cz: 358, rx: 88, rz: 72, rot: -0.35, style: 'oak' },
  { name: 'Forêt du Nord-Est', cx: 418, cz: -215, rx: 86, rz: 80, rot: 0.28, style: 'pine' },
];

export interface GasStationConfig {
  name: string;
  x: number;
  z: number;
  yaw: number;
}

export const GAS_STATIONS_CONFIG: GasStationConfig[] = [
  { name: 'Station Aéroport Horizon', x: 344, z: -116, yaw: 0 },
  { name: 'Station Route Ouest', x: -114, z: -18, yaw: 0.16 },
  { name: 'Station Oasis du Désert', x: -288, z: 332, yaw: -0.38 },
  { name: 'Station Val-Bois', x: 258, z: -186, yaw: -0.9 },
  { name: 'Station Quartier Central', x: 146, z: -42, yaw: 0.25 },
  { name: 'Station Ferme du Val', x: 186, z: 322, yaw: -0.58 },
];

interface RoadPolylineSpec {
  points: [number, number][];
  width: number;
  paved: boolean;
  stepsPerSpan?: number;
}

// Sample smooth Catmull-Rom spline curves while honoring bridge alignment anchors cleanly
function buildCurvedRoadSegments(routes: RoadPolylineSpec[]): RoadSegment[] {
  const out: RoadSegment[] = [];
  for (const route of routes) {
    const pts = route.points;
    if (pts.length < 2) continue;
    const sampled: [number, number][] = [];
    if (pts.length === 2) {
      sampled.push(pts[0], pts[1]);
    } else {
      const steps = route.stepsPerSpan ?? 6;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(pts.length - 1, i + 2)];
        const startS = i === 0 ? 0 : 1;
        for (let s = startS; s <= steps; s++) {
          const t = s / steps;
          const t2 = t * t;
          const t3 = t2 * t;
          const x =
            0.5 *
            (2 * p1[0] +
              (-p0[0] + p2[0]) * t +
              (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
              (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
          const z =
            0.5 *
            (2 * p1[1] +
              (-p0[1] + p2[1]) * t +
              (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
              (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
          sampled.push([x, z]);
        }
      }
    }
    for (let i = 0; i < sampled.length - 1; i++) {
      out.push({
        ax: sampled[i][0],
        az: sampled[i][1],
        bx: sampled[i + 1][0],
        bz: sampled[i + 1][1],
        width: route.width,
        paved: route.paved,
      });
    }
  }
  return out;
}

export interface CurvedRoadPolyline {
  points: [number, number][];
  width: number;
  paved: boolean;
}

// Sample dense Catmull-Rom spline polylines (~3.2m step) for crisp 3D road ribbon meshes
function buildDenseRoadPolylines(routes: RoadPolylineSpec[]): CurvedRoadPolyline[] {
  const result: CurvedRoadPolyline[] = [];
  for (const route of routes) {
    const pts = route.points;
    if (pts.length < 2) continue;
    const sampled: [number, number][] = [];
    if (pts.length === 2) {
      const dx = pts[1][0] - pts[0][0];
      const dz = pts[1][1] - pts[0][1];
      const dist = Math.hypot(dx, dz) || 1;
      const n = Math.max(2, Math.ceil(dist / 3.2));
      for (let s = 0; s <= n; s++) {
        const t = s / n;
        sampled.push([pts[0][0] + dx * t, pts[0][1] + dz * t]);
      }
    } else {
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(pts.length - 1, i + 2)];
        const chord = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
        const steps = Math.max(6, Math.ceil(chord / 3.2));
        const startS = i === 0 ? 0 : 1;
        for (let s = startS; s <= steps; s++) {
          const t = s / steps;
          const t2 = t * t;
          const t3 = t2 * t;
          const x =
            0.5 *
            (2 * p1[0] +
              (-p0[0] + p2[0]) * t +
              (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
              (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
          const z =
            0.5 *
            (2 * p1[1] +
              (-p0[1] + p2[1]) * t +
              (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
              (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
          sampled.push([x, z]);
        }
      }
    }
    result.push({ points: sampled, width: route.width, paved: route.paved });
  }
  return result;
}

const ROAD_ROUTES: RoadPolylineSpec[] = [
  // East-West Trunk Highway: Bourg-Soleil <-> Pont de Bourg-Soleil <-> Carrefour Central
  {
    points: [
      [0, 0],
      [-28, -5],
      [-54, -9],
      [-80, -13],
      [-132, -18],
      [-174, -22],
      [-198, -32],
    ],
    width: 8.6,
    paved: true,
    stepsPerSpan: 5,
  },
  // Central Avenue & Airport Expressway: Carrefour Central -> Quartier Central -> Aéroport Horizon
  {
    points: [
      [0, 0],
      [28, -22],
      [58, -58],
      [82, -62],
      [114, -56],
      [158, -36],
      [246, -15],
      [330, 12],
    ],
    width: 8.8,
    paved: true,
    stepsPerSpan: 5,
  },
  // South Coastal Highway: Carrefour Central -> Pont du Levant -> Port-Écume
  {
    points: [
      [0, 0],
      [14, 70],
      [26, 152],
      [31, 240],
      [36, 300],
      [14, 386],
      [-22, 454],
    ],
    width: 8.2,
    paved: true,
    stepsPerSpan: 5,
  },
  // North Alpine Trail: Carrefour Central -> Pont du Nord -> Pics Boréaux
  {
    points: [
      [0, 0],
      [-5, -52],
      [-7.5, -94],
      [-10, -145],
      [4, -242],
      [-2, -335],
      [16, -396],
      [32, -424],
    ],
    width: 7.4,
    paved: false,
    stepsPerSpan: 5,
  },
  // Northwest Military Boulevard: Bourg-Soleil -> Base Militaire Bastion
  {
    points: [
      [-198, -32],
      [-212, -62],
      [-252, -132],
      [-298, -202],
      [-342, -278],
    ],
    width: 8.4,
    paved: true,
    stepsPerSpan: 5,
  },
  // Desert Scenic Trail: Bourg-Soleil -> Lagune -> Oasis du Désert -> Pont de l'Oasis -> Port-Écume
  {
    points: [
      [-198, -32],
      [-248, 52],
      [-286, 146],
      [-318, 232],
      [-350, 315],
      [-304, 360],
      [-252, 398],
      [-205, 418],
      [-138, 431],
      [-92, 441],
      [-22, 454],
    ],
    width: 7.5,
    paved: false,
    stepsPerSpan: 5,
  },
  // Southeast Agricultural Highway: Port-Écume -> Ferme du Val -> Pont de la Ferme -> Aéroport
  {
    points: [
      [-22, 454],
      [78, 414],
      [162, 354],
      [230, 295],
      [256, 302],
      [284, 228],
      [290, 212],
      [318, 175],
      [325, 108],
      [330, 34],
    ],
    width: 8.0,
    paved: true,
    stepsPerSpan: 5,
  },
  // Northern Perimeter Loop: Base Militaire -> Pics Boréaux -> Pont Boréal -> Val-Bois -> Airport North Gate
  {
    points: [
      [-342, -278],
      [-342, -318],
      [-275, -365],
      [-135, -388],
      [-45, -412],
      [32, -424],
      [38, -388],
      [64, -342],
      [114, -314],
      [144, -296],
      [196, -242],
      [225, -242],
      [225, -204],
      [284, -158],
      [318, -112],
      [330, -80],
    ],
    width: 7.4,
    paved: false,
    stepsPerSpan: 4,
  },
  // Northeast Paved Connector: Quartier Central -> Val-Bois Boulevard
  {
    points: [
      [82, -62],
      [116, -54],
      [152, -56],
      [184, -148],
      [225, -204],
      [225, -242],
    ],
    width: 7.8,
    paved: true,
    stepsPerSpan: 5,
  },
];

export const ROAD_SEGMENTS: RoadSegment[] = buildCurvedRoadSegments(ROAD_ROUTES);
export const ROAD_POLYLINES: CurvedRoadPolyline[] = buildDenseRoadPolylines(ROAD_ROUTES);

const ROAD_GRID_MIN = -850;
const ROAD_GRID_CELL_SIZE = 50;
const ROAD_GRID_DIM = 34; // covers [-850, +850]
const ROAD_GRID: RoadSegment[][] = Array.from({ length: ROAD_GRID_DIM * ROAD_GRID_DIM }, () => []);

for (let i = 0; i < ROAD_SEGMENTS.length; i++) {
  const seg = ROAD_SEGMENTS[i];
  const pad = seg.width * 0.5 + 2.4;
  const minCx = Math.max(0, Math.floor((Math.min(seg.ax, seg.bx) - pad - ROAD_GRID_MIN) / ROAD_GRID_CELL_SIZE));
  const maxCx = Math.min(ROAD_GRID_DIM - 1, Math.floor((Math.max(seg.ax, seg.bx) + pad - ROAD_GRID_MIN) / ROAD_GRID_CELL_SIZE));
  const minCz = Math.max(0, Math.floor((Math.min(seg.az, seg.bz) - pad - ROAD_GRID_MIN) / ROAD_GRID_CELL_SIZE));
  const maxCz = Math.min(ROAD_GRID_DIM - 1, Math.floor((Math.max(seg.az, seg.bz) + pad - ROAD_GRID_MIN) / ROAD_GRID_CELL_SIZE));
  for (let cz = minCz; cz <= maxCz; cz++) {
    const rowOff = cz * ROAD_GRID_DIM;
    for (let cx = minCx; cx <= maxCx; cx++) {
      ROAD_GRID[rowOff + cx].push(seg);
    }
  }
}

// Deterministic hash noise
function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x: number, z: number): number {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    v += amp * (valueNoise(x * freq, z * freq) * 2 - 1);
    freq *= 2.04;
    amp *= 0.5;
  }
  return v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function distToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq === 0) return Math.hypot(px - ax, pz - az);
  let t = ((px - ax) * dx + (pz - az) * dz) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

export function getRoadFactor(x: number, z: number): number {
  let best = 0;
  const gx = Math.floor((x - ROAD_GRID_MIN) / ROAD_GRID_CELL_SIZE);
  const gz = Math.floor((z - ROAD_GRID_MIN) / ROAD_GRID_CELL_SIZE);
  if (gx >= 0 && gx < ROAD_GRID_DIM && gz >= 0 && gz < ROAD_GRID_DIM) {
    const bucket = ROAD_GRID[gz * ROAD_GRID_DIM + gx];
    for (let i = 0; i < bucket.length; i++) {
      const seg = bucket[i];
      const d = distToSegment(x, z, seg.ax, seg.az, seg.bx, seg.bz);
      const halfW = seg.width * 0.5;
      if (d < halfW + 2.2) {
        const f = 1 - Math.max(0, Math.min(1, (d - halfW * 0.72) / (halfW * 0.28 + 2.2)));
        if (f > best) best = f;
      }
    }
  }
  for (let i = 0; i < ROUNDABOUTS.length; i++) {
    const rb = ROUNDABOUTS[i];
    const d = Math.hypot(x - rb.cx, z - rb.cz);
    if (d < rb.outerRadius + 2.0) {
      const f = 1 - Math.max(0, Math.min(1, (d - rb.outerRadius * 0.75) / (rb.outerRadius * 0.25 + 2.0)));
      if (f > best) best = f;
    }
  }
  return best;
}

export function getForestFactor(x: number, z: number): { factor: number; style: 'pine' | 'oak' | 'mixed' | null } {
  let best = 0;
  let bestStyle: 'pine' | 'oak' | 'mixed' | null = null;
  for (let i = 0; i < FOREST_ZONES.length; i++) {
    const fz = FOREST_ZONES[i];
    const dx = x - fz.cx;
    const dz = z - fz.cz;
    if (Math.abs(dx) > fz.rx + 28 || Math.abs(dz) > fz.rz + 28) continue;
    const cosR = Math.cos(fz.rot);
    const sinR = Math.sin(fz.rot);
    const lx = (dx * cosR - dz * sinR) / fz.rx;
    const lz = (dx * sinR + dz * cosR) / fz.rz;
    const wobble = fbm(x * 0.018 + i * 2.3, z * 0.018 - i * 1.9) * 0.18;
    const dNorm = Math.hypot(lx, lz) + wobble;
    if (dNorm < 1.15) {
      const f = 1 - smoothstep(0.55, 1.15, dNorm);
      if (f > best) {
        best = f;
        bestStyle = fz.style;
      }
    }
  }
  return { factor: best, style: bestStyle };
}

// Compute organic inland lake & river depth factor (carve: 0..1, bank: 0..1, label)
export function getInlandWaterInfo(x: number, z: number): {
  waterDepthFactor: number;
  bankFactor: number;
  targetBedY: number;
  name: string | null;
} {
  let bestWater = 0;
  let bestBank = 0;
  let targetBedY = 0;
  let hitName: string | null = null;

  // Lakes
  for (let i = 0; i < LAKES_CONFIG.length; i++) {
    const lake = LAKES_CONFIG[i];
    const dx = x - lake.cx;
    const dz = z - lake.cz;
    if (Math.abs(dx) > lake.rx + 36 || Math.abs(dz) > lake.rz + 36) continue;
    const cosR = Math.cos(lake.rot);
    const sinR = Math.sin(lake.rot);
    const lx = (dx * cosR - dz * sinR) / lake.rx;
    const lz = (dx * sinR + dz * cosR) / lake.rz;
    const radial = Math.hypot(lx, lz);
    const shoreWobble = fbm(x * 0.014 + i * 3.1, z * 0.014 - i * 2.4) * 0.16;
    const dNorm = radial + shoreWobble;

    if (dNorm < 1.24) {
      const bank = 1 - smoothstep(0.95, 1.24, dNorm);
      if (bank > bestBank) bestBank = bank;
      if (dNorm < 1.0) {
        const w = 1 - smoothstep(0.58, 1.0, dNorm);
        if (w > bestWater) {
          bestWater = w;
          targetBedY = -lake.maxDepth * (0.45 + 0.55 * (1 - smoothstep(0.15, 0.96, dNorm)));
          hitName = lake.name;
        }
      }
    }
  }

  // Winding Rivers
  for (let rIdx = 0; rIdx < RIVER_PATHS.length; rIdx++) {
    const river = RIVER_PATHS[rIdx];
    const pts = river.points;
    let minD = 9999;
    for (let s = 0; s < pts.length - 1; s++) {
      const d = distToSegment(x, z, pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1]);
      if (d < minD) minD = d;
    }
    const meander = fbm(x * 0.016 - rIdx * 4.5, z * 0.016 + rIdx * 2.1) * 5.2;
    const dEff = minD + meander;
    const hw = river.halfWidth;

    if (dEff < hw + 13) {
      const bank = 1 - smoothstep(hw - 1.5, hw + 13, dEff);
      if (bank > bestBank) bestBank = bank;
      if (dEff < hw + 2.2) {
        const w = 1 - smoothstep(hw * 0.52, hw + 2.2, dEff);
        if (w > bestWater) {
          bestWater = w;
          const bed = -river.maxDepth * (0.5 + 0.5 * (1 - smoothstep(0, hw, dEff)));
          if (bed < targetBedY) targetBedY = bed;
          hitName = hitName ?? river.name;
        }
      }
    }
  }

  return { waterDepthFactor: bestWater, bankFactor: bestBank, targetBedY, name: hitName };
}

// South-West Desert Biome (0..1)
export function getDesertFactor(x: number, z: number): number {
  const dx = x - DESERT_CENTER.x;
  const dz = z - DESERT_CENTER.z;
  const dist = Math.hypot(dx * 0.88, dz * 0.95);
  const wobble = fbm(x * 0.0085 + 4.2, z * 0.0085 - 1.7) * 44;
  return 1 - smoothstep(205, 315, dist + wobble);
}

// Airport flat runway/tarmac zone (0..1)
export function getAirportPadFactor(x: number, z: number): number {
  const dx = Math.abs(x - AIRPORT_BOUNDS.cx);
  const dz = Math.abs(z - AIRPORT_BOUNDS.cz);
  const bx = 1 - smoothstep(64, 84, dx);
  const bz = 1 - smoothstep(134, 158, dz);
  return Math.min(bx, bz);
}

// Small single-runway airstrip flat pads (0..1)
export function getSmallAirstripPadFactor(x: number, z: number): number {
  let best = 0;
  for (let i = 0; i < SMALL_AIRSTRIPS.length; i++) {
    const a = SMALL_AIRSTRIPS[i];
    const dx = Math.abs(x - a.cx);
    const dz = Math.abs(z - a.cz);
    if (dx < 52 && dz < 96) {
      const bx = 1 - smoothstep(34, 52, dx);
      const bz = 1 - smoothstep(74, 96, dz);
      const f = Math.min(bx, bz);
      if (f > best) best = f;
    }
  }
  return best;
}

// Military Base flat compound (0..1)
export function getMilitaryPadFactor(x: number, z: number): number {
  const dx = Math.abs(x - MILITARY_BOUNDS.cx);
  const dz = Math.abs(z - MILITARY_BOUNDS.cz);
  const bx = 1 - smoothstep(54, 74, dx);
  const bz = 1 - smoothstep(54, 74, dz);
  return Math.min(bx, bz);
}

// Gas station flat forecourt pad (0..1)
export function getGasStationPadFactor(x: number, z: number): number {
  let best = 0;
  for (let i = 1; i < GAS_STATIONS_CONFIG.length; i++) {
    const gs = GAS_STATIONS_CONFIG[i];
    const d = Math.hypot(x - gs.x, z - gs.z);
    if (d < 24) {
      const f = 1 - smoothstep(13, 24, d);
      if (f > best) best = f;
    }
  }
  return best;
}

interface MountainPeak {
  x: number;
  z: number;
  height: number;
  radius: number;
}

const MOUNTAINS: MountainPeak[] = [
  { x: -115, z: -465, height: 48, radius: 155 }, // Pic de l'Aigle (Nord-Ouest)
  { x: 265, z: -455, height: 42, radius: 138 },  // Massif Boréal (Nord-Est)
  { x: 455, z: -325, height: 32, radius: 120 },  // Cap Granit
  { x: 355, z: 405, height: 30, radius: 125 },   // Crête Sud-Est
  { x: -535, z: 225, height: 28, radius: 118 },  // Mesa Rouge du Désert
  { x: -520, z: -58, height: 26, radius: 112 },  // Colline Ouest
  { x: -290, z: 505, height: 22, radius: 98 },   // Cap des Dunes Sud
];

export function getTerrainHeight(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);
  const angle = Math.atan2(z, x);
  const coastRadius =
    680 +
    Math.sin(angle * 3 + 0.4) * 38 +
    Math.cos(angle * 5 - 1.2) * 24 +
    fbm(x * 0.0046, z * 0.0046) * 44;

  const coastDelta = coastRadius - distFromCenter;
  if (coastDelta < -72) {
    return -7.8;
  }

  let h = 0;
  if (coastDelta < 0) {
    const t = Math.max(0, 1 + coastDelta / 72);
    h = -7.8 + t * 7.8;
  } else if (coastDelta < 38) {
    const t = coastDelta / 38;
    h = t * t * (3 - 2 * t) * 2.8;
  } else {
    const inlandT = Math.min(1, (coastDelta - 38) / 96);
    const rolling = fbm(x * 0.004 + 3.1, z * 0.004 - 2.4) * 7.0 + 4.3;
    h = 2.8 + inlandT * rolling;
  }

  // Desert sand dune ripples
  const desert = getDesertFactor(x, z);
  if (desert > 0.05 && coastDelta > 18) {
    const dune = Math.sin(x * 0.055 + z * 0.036 + fbm(x * 0.014, z * 0.014) * 2.5) * 2.1;
    h += desert * dune;
  }

  // Add mountain peaks
  for (let i = 0; i < MOUNTAINS.length; i++) {
    const m = MOUNTAINS[i];
    const dm = Math.hypot(x - m.x, z - m.z);
    if (dm < m.radius) {
      const t = 1 - dm / m.radius;
      const ridgeNoise = 0.86 + 0.28 * valueNoise(x * 0.028, z * 0.028);
      h += Math.pow(t, 1.85) * m.height * ridgeNoise;
    }
  }

  // Flatten POI pads cleanly
  const poiTargetHeights = [4.4, 4.6, 4.6, 8.2, 3.6, 5.2, 2.8, 6.0, 11.8, 3.6, 5.2, 4.4, 5.2, 3.8];
  for (let i = 0; i < POIS.length; i++) {
    const poi = POIS[i];
    const dp = Math.hypot(x - poi.x, z - poi.z);
    if (dp < poi.radius) {
      const blend = 1 - smoothstep(poi.radius * 0.54, poi.radius, dp);
      h = h * (1 - blend) + poiTargetHeights[i] * blend;
    }
  }

  // Enforce flat tarmac pads for Airport, Small Airstrips, Military Base & Gas Stations
  const airportPad = getAirportPadFactor(x, z);
  if (airportPad > 0.01) {
    h = h * (1 - airportPad) + 3.6 * airportPad;
  }
  for (let i = 0; i < SMALL_AIRSTRIPS.length; i++) {
    const a = SMALL_AIRSTRIPS[i];
    const dx = Math.abs(x - a.cx);
    const dz = Math.abs(z - a.cz);
    if (dx < 52 && dz < 96) {
      const f = Math.min(1 - smoothstep(34, 52, dx), 1 - smoothstep(74, 96, dz));
      if (f > 0.01) {
        h = h * (1 - f) + a.targetY * f;
      }
    }
  }
  const milPad = getMilitaryPadFactor(x, z);
  if (milPad > 0.01) {
    h = h * (1 - milPad) + 8.2 * milPad;
  }
  const gsTargets = [3.6, 4.6, 5.2, 5.4, 4.6, 4.4];
  for (let i = 1; i < GAS_STATIONS_CONFIG.length; i++) {
    const gs = GAS_STATIONS_CONFIG[i];
    const d = Math.hypot(x - gs.x, z - gs.z);
    if (d < 24) {
      const f = 1 - smoothstep(13, 24, d);
      h = h * (1 - f) + gsTargets[i] * f;
    }
  }

  // Smooth road grading (outside water channels) for crisp 3D roadbed seating
  const road = getRoadFactor(x, z);
  if (road > 0.01 && h > 1.4) {
    const smoothed = h * 0.78 + 4.3 * 0.22;
    h = h * (1 - road * 0.42) + smoothed * (road * 0.42);
  }

  // Carve wide winding rivers & grand inland lakes cleanly below WATER_LEVEL = 0
  if (coastDelta > -20) {
    const waterInfo = getInlandWaterInfo(x, z);
    if (waterInfo.bankFactor > 0.005) {
      // Gently lower surrounding riverbanks/lakeshores toward ~1.6-2.4m so shores feel natural
      const bankTarget = Math.min(h, 2.3 + (1 - waterInfo.bankFactor) * 2.2);
      h = h * (1 - waterInfo.bankFactor * 0.72) + bankTarget * (waterInfo.bankFactor * 0.72);
    }
    if (waterInfo.waterDepthFactor > 0.005) {
      h = h * (1 - waterInfo.waterDepthFactor) + waterInfo.targetBedY * waterInfo.waterDepthFactor;
    }
  }

  return h;
}

export function getTerrainSlopeY(x: number, z: number): number {
  const eps = 1.3;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  const dx = (hR - hL) / (2 * eps);
  const dz = (hU - hD) / (2 * eps);
  return 1 / Math.sqrt(dx * dx + 1 + dz * dz);
}

export function getNearestPOIName(x: number, z: number): string {
  for (let i = 0; i < POIS.length; i++) {
    const p = POIS[i];
    if (Math.hypot(x - p.x, z - p.z) <= p.radius + 18) {
      return p.name;
    }
  }
  const water = getInlandWaterInfo(x, z);
  if (water.waterDepthFactor > 0.35 && water.name) {
    return water.name;
  }
  if (getDesertFactor(x, z) > 0.45) return 'Désert Ardent';
  const h = getTerrainHeight(x, z);
  if (h > 21) return 'Sommets Enneigés';
  if (h > 13.5) return 'Crêtes Rocheuses';
  if (h < 1.5) return 'Rivage Émeraude';
  return "Plaines de l'Île";
}

export function createTerrainTexture(maxAnisotropy: number): THREE.CanvasTexture {
  // Step 1: Compute single-pass heightGrid + biome albedo at 384x384 (~55x faster than 1280x1280 7-pass!), then upscale cleanly to 2048x2048 for crisp roads
  const baseSize = 384;
  const gridStride = baseSize + 2;
  const heightGrid = new Float32Array(gridStride * gridStride);
  const stepWorld = ISLAND_WORLD_SIZE / (baseSize - 1);

  for (let gy = 0; gy < gridStride; gy++) {
    const wz = ((gy - 1) / (baseSize - 1) - 0.5) * ISLAND_WORLD_SIZE;
    const rowOff = gy * gridStride;
    for (let gx = 0; gx < gridStride; gx++) {
      const wx = ((gx - 1) / (baseSize - 1) - 0.5) * ISLAND_WORLD_SIZE;
      heightGrid[rowOff + gx] = getTerrainHeight(wx, wz);
    }
  }

  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = baseSize;
  baseCanvas.height = baseSize;
  const bCtx = baseCanvas.getContext('2d')!;
  const imgData = bCtx.createImageData(baseSize, baseSize);
  const data = imgData.data;

  const invTwoStep = 1 / (2 * stepWorld);
  for (let py = 0; py < baseSize; py++) {
    const wz = (py / (baseSize - 1) - 0.5) * ISLAND_WORLD_SIZE;
    const gRow = (py + 1) * gridStride;
    for (let px = 0; px < baseSize; px++) {
      const wx = (px / (baseSize - 1) - 0.5) * ISLAND_WORLD_SIZE;
      const gIdx = gRow + (px + 1);
      const h = heightGrid[gIdx];
      if (h < -4.2) {
        const idx = (py * baseSize + px) * 4;
        data[idx] = 20;
        data[idx + 1] = 128;
        data[idx + 2] = 180;
        data[idx + 3] = 255;
        continue;
      }

      const hW = heightGrid[gIdx - 1];
      const hE = heightGrid[gIdx + 1];
      const hN = heightGrid[gIdx - gridStride];
      const hS = heightGrid[gIdx + gridStride];
      const dx = (hE - hW) * invTwoStep;
      const dz = (hS - hN) * invTwoStep;
      const slopeY = 1 / Math.sqrt(dx * dx + 1 + dz * dz);
      const desert = getDesertFactor(wx, wz);
      const waterInfo = getInlandWaterInfo(wx, wz);
      const detail = valueNoise(wx * 0.14, wz * 0.14);
      const fine = valueNoise(wx * 0.45, wz * 0.45);

      const sunRelief = Math.max(0.75, Math.min(1.14, 0.96 + (h - hW) * 0.15 + (h - hN) * 0.1));

      let r = 72;
      let g = 142;
      let b = 62;

      if (h < 1.55) {
        if (h < -0.15) {
          // Deep turquoise-emerald lake/riverbed & coastal shallows
          const depthTint = Math.max(0, Math.min(1, (-h - 0.15) / 2.6));
          r = 32 - depthTint * 12 + detail * 12;
          g = 164 - depthTint * 36 + detail * 16;
          b = 198 - depthTint * 18 + detail * 14;
        } else if (h < 0.32) {
          // Wet pebble / sandy shoreline & gentle foam
          const foam = fine > 0.55 ? 24 : 0;
          r = 174 + detail * 16 + foam;
          g = 166 + detail * 14 + foam;
          b = 128 + detail * 12 + foam;
        } else {
          // Coastal sand & inland lakeside sandy/pebble banks
          if (waterInfo.bankFactor > 0.35) {
            r = 186 + detail * 18;
            g = 172 + detail * 15;
            b = 132 + detail * 14;
          } else {
            r = 224 + detail * 18;
            g = 200 + detail * 15;
            b = 146 + detail * 12;
          }
        }
      } else if (slopeY < 0.79 || h > 16.5) {
        if (h > 25.5 && slopeY > 0.7) {
          r = 234 + fine * 12;
          g = 240 + fine * 12;
          b = 248 + fine * 10;
        } else if (desert > 0.45) {
          const strata = Math.sin(h * 1.45) * 10;
          r = 168 + detail * 26 + fine * 12 + strata;
          g = 112 + detail * 18 + fine * 10 + strata * 0.6;
          b = 76 + detail * 14;
        } else {
          const rock = 92 + detail * 32 + fine * 16;
          r = rock;
          g = rock + 4;
          b = rock + 11;
        }
      } else {
        const patch = valueNoise(wx * 0.022 + 8, wz * 0.022 - 4);
        const lush = valueNoise(wx * 0.065 - 3, wz * 0.065 + 5);
        const bankLush = waterInfo.bankFactor * 16;
        const forest = getForestFactor(wx, wz);

        let grassR = 54 + patch * 34 + fine * 14 - lush * 8 - bankLush * 0.4;
        let grassG = 138 + patch * 30 + detail * 14 + lush * 10 + bankLush * 0.5;
        let grassB = 48 + patch * 16 + fine * 8;

        // Lush forest-floor moss, pine needles & dappled woodland shadow under FOREST_ZONES
        if (forest.factor > 0.02) {
          const litter = valueNoise(wx * 0.24, wz * 0.24);
          const fR = (forest.style === 'pine' ? 38 : 44) + litter * 18;
          const fG = (forest.style === 'pine' ? 92 : 108) + litter * 20;
          const fB = (forest.style === 'pine' ? 36 : 34) + litter * 10;
          grassR = grassR * (1 - forest.factor * 0.85) + fR * (forest.factor * 0.85);
          grassG = grassG * (1 - forest.factor * 0.85) + fG * (forest.factor * 0.85);
          grassB = grassB * (1 - forest.factor * 0.85) + fB * (forest.factor * 0.85);
        }

        // Farmland plowed crop & golden wheat patches near Ferme du Val (230, 295)
        const farmDist = Math.hypot(wx - 292, wz - 332);
        if (farmDist < 68 && slopeY > 0.9 && desert < 0.1) {
          const fieldBlend = 1 - smoothstep(42, 68, farmDist);
          const furrow = Math.sin((wx * 0.72 + wz * 0.45) * 1.15) * 8;
          const isWheat = wx > 292;
          const cropR = (isWheat ? 196 : 68) + furrow + detail * 10;
          const cropG = (isWheat ? 168 : 132) + furrow + detail * 10;
          const cropB = (isWheat ? 78 : 42) + detail * 8;
          grassR = grassR * (1 - fieldBlend * 0.8) + cropR * (fieldBlend * 0.8);
          grassG = grassG * (1 - fieldBlend * 0.8) + cropG * (fieldBlend * 0.8);
          grassB = grassB * (1 - fieldBlend * 0.8) + cropB * (fieldBlend * 0.8);
        }

        if (fine > 0.87 && patch > 0.55 && forest.factor < 0.25) {
          grassR = 235;
          grassG = 212;
          grassB = 112;
        }

        if (desert > 0.02) {
          const ripple = Math.sin(wx * 0.24 + wz * 0.16) * 7;
          const desR = 220 + detail * 18 + ripple;
          const desG = 180 + detail * 15 + ripple * 0.7;
          const desB = 112 + detail * 12;
          r = grassR * (1 - desert) + desR * desert;
          g = grassG * (1 - desert) + desG * desert;
          b = grassB * (1 - desert) + desB * desert;
        } else {
          r = grassR;
          g = grassG;
          b = grassB;
        }
      }

      const idx = (py * baseSize + px) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(r * sunRelief)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(g * sunRelief)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(b * sunRelief)));
      data[idx + 3] = 255;
    }
  }
  bCtx.putImageData(imgData, 0, 0);

  // Step 2: Upscale to 2048x2048 and draw crisp asphalt roads (masked outside water channels!), plazas, airport & military pads
  const outSize = 2048;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outSize;
  outCanvas.height = outSize;
  const ctx = outCanvas.getContext('2d')!;
  ctx.drawImage(baseCanvas, 0, 0, outSize, outSize);

  const toPx = (wx: number) => ((wx / ISLAND_WORLD_SIZE) + 0.5) * outSize;
  const scalePx = outSize / ISLAND_WORLD_SIZE;

  // Generate micro-textured asphalt & dirt road patterns for crisp road surfaces
  const asphaltTile = document.createElement('canvas');
  asphaltTile.width = 64;
  asphaltTile.height = 64;
  const aCtx = asphaltTile.getContext('2d')!;
  aCtx.fillStyle = '#28313f';
  aCtx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 420; i++) {
    const px = (i * 29 + (i % 7) * 5) % 64;
    const py = (i * 53 + (i % 5) * 3) % 64;
    aCtx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.14)';
    aCtx.fillRect(px, py, 1.5, 1.5);
  }
  const asphaltPattern = ctx.createPattern(asphaltTile, 'repeat') ?? '#28313f';

  const dirtTile = document.createElement('canvas');
  dirtTile.width = 64;
  dirtTile.height = 64;
  const dCtx = dirtTile.getContext('2d')!;
  dCtx.fillStyle = '#9a8060';
  dCtx.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 320; i++) {
    const px = (i * 37) % 64;
    const py = (i * 61) % 64;
    dCtx.fillStyle = i % 2 === 0 ? 'rgba(214, 192, 156, 0.14)' : 'rgba(92, 70, 44, 0.14)';
    dCtx.fillRect(px, py, 2, 2);
  }
  const dirtPattern = ctx.createPattern(dirtTile, 'repeat') ?? '#9a8060';

  // Helper to collect dry spans along each road segment so river bridges remain exposed above water
  const drySpans: { seg: RoadSegment; p0x: number; p0z: number; p1x: number; p1z: number }[] = [];
  for (const seg of ROAD_SEGMENTS) {
    const segLen = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az);
    const steps = Math.max(1, Math.ceil(segLen / 7));
    let runStart: [number, number] | null = null;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const wx = seg.ax + (seg.bx - seg.ax) * t;
      const wz = seg.az + (seg.bz - seg.az) * t;
      const water = getInlandWaterInfo(wx, wz);
      const dry = water.waterDepthFactor < 0.2;
      if (dry && !runStart) {
        runStart = [wx, wz];
      } else if (!dry && runStart) {
        drySpans.push({ seg, p0x: runStart[0], p0z: runStart[1], p1x: wx, p1z: wz });
        runStart = null;
      }
    }
    if (runStart) {
      drySpans.push({ seg, p0x: runStart[0], p0z: runStart[1], p1x: seg.bx, p1z: seg.bz });
    }
  }

  // Pass A: Gravel / compacted earth shoulders underneath all roads
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const span of drySpans) {
    ctx.strokeStyle = span.seg.paved ? '#6c665f' : '#7b644a';
    ctx.lineWidth = (span.seg.width + (span.seg.paved ? 3.1 : 2.2)) * scalePx;
    ctx.beginPath();
    ctx.moveTo(toPx(span.p0x), toPx(span.p0z));
    ctx.lineTo(toPx(span.p1x), toPx(span.p1z));
    ctx.stroke();
  }
  for (const rb of ROUNDABOUTS) {
    ctx.fillStyle = rb.paved ? '#6c665f' : '#7b644a';
    ctx.beginPath();
    ctx.arc(toPx(rb.cx), toPx(rb.cz), (rb.outerRadius + 1.5) * scalePx, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Pass B: Textured asphalt & rural trail surfaces (layered cleanly over shoulders)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const span of drySpans) {
    ctx.strokeStyle = span.seg.paved ? asphaltPattern : dirtPattern;
    ctx.lineWidth = span.seg.width * scalePx;
    ctx.beginPath();
    ctx.moveTo(toPx(span.p0x), toPx(span.p0z));
    ctx.lineTo(toPx(span.p1x), toPx(span.p1z));
    ctx.stroke();
  }
  for (const rb of ROUNDABOUTS) {
    ctx.fillStyle = rb.paved ? asphaltPattern : dirtPattern;
    ctx.beginPath();
    ctx.arc(toPx(rb.cx), toPx(rb.cz), rb.outerRadius * scalePx, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Pass C: Crisp road markings, edge fog lines, center dashed lines & wheel tracks
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const span of drySpans) {
    const ax = toPx(span.p0x);
    const az = toPx(span.p0z);
    const bx = toPx(span.p1x);
    const bz = toPx(span.p1z);
    const len = Math.hypot(bx - ax, bz - az) || 1;
    if (span.seg.paved) {
      const nx = (-(bz - az) / len) * (span.seg.width * 0.44 * scalePx);
      const ny = ((bx - ax) / len) * (span.seg.width * 0.44 * scalePx);
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
      ctx.lineWidth = 0.28 * scalePx;
      ctx.beginPath();
      ctx.moveTo(ax + nx, az + ny);
      ctx.lineTo(bx + nx, bz + ny);
      ctx.moveTo(ax - nx, az - ny);
      ctx.lineTo(bx - nx, bz - ny);
      ctx.stroke();

      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 0.34 * scalePx;
      ctx.setLineDash([3.6 * scalePx, 3.6 * scalePx]);
      ctx.beginPath();
      ctx.moveTo(ax, az);
      ctx.lineTo(bx, bz);
      ctx.stroke();
      ctx.restore();
    } else {
      // Twin tire wheel tracks on rural dirt roads
      const nx = (-(bz - az) / len) * (span.seg.width * 0.22 * scalePx);
      const ny = ((bx - ax) / len) * (span.seg.width * 0.22 * scalePx);
      ctx.strokeStyle = 'rgba(84, 64, 42, 0.38)';
      ctx.lineWidth = 0.9 * scalePx;
      ctx.beginPath();
      ctx.moveTo(ax + nx, az + ny);
      ctx.lineTo(bx + nx, bz + ny);
      ctx.moveTo(ax - nx, az - ny);
      ctx.lineTo(bx - nx, bz - ny);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Pass D: Landscaped Roundabout Islands, Stone Curbs, Crosswalks & Urban Plazas
  ctx.save();
  // Quartier Central urban block plaza & Bourg-Soleil town square
  ctx.fillStyle = '#3f4752';
  ctx.fillRect(toPx(52), toPx(-92), 62 * scalePx, 58 * scalePx);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 0.45 * scalePx;
  ctx.strokeRect(toPx(52), toPx(-92), 62 * scalePx, 58 * scalePx);

  ctx.fillStyle = '#57534e';
  ctx.fillRect(toPx(-220), toPx(-48), 44 * scalePx, 32 * scalePx);

  for (const rb of ROUNDABOUTS) {
    const rx = toPx(rb.cx);
    const rz = toPx(rb.cz);
    // Outer ring marking
    ctx.strokeStyle = rb.paved ? 'rgba(248, 250, 252, 0.72)' : 'rgba(214, 198, 172, 0.6)';
    ctx.lineWidth = 0.36 * scalePx;
    ctx.beginPath();
    ctx.arc(rx, rz, (rb.outerRadius - 0.5) * scalePx, 0, Math.PI * 2);
    ctx.stroke();

    if (rb.paved) {
      // Pedestrian zebra crosswalks on 4 cardinal entries
      ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
      for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
        ctx.save();
        ctx.translate(rx, rz);
        ctx.rotate(ang);
        for (let st = -3; st <= 3; st += 1.5) {
          ctx.fillRect((rb.outerRadius - 1.2) * scalePx, st * scalePx, 2.2 * scalePx, 0.75 * scalePx);
        }
        ctx.restore();
      }
    }

    // Raised stone ring curb & emerald grass center island
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(rx, rz, (rb.innerRadius + 0.7) * scalePx, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f7d3a';
    ctx.beginPath();
    ctx.arc(rx, rz, rb.innerRadius * scalePx, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Military Base concrete compound (-342, -278)
  ctx.save();
  const milX = MILITARY_BOUNDS.cx - MILITARY_BOUNDS.halfSize;
  const milZ = MILITARY_BOUNDS.cz - MILITARY_BOUNDS.halfSize;
  const milW = MILITARY_BOUNDS.halfSize * 2;
  ctx.fillStyle = '#525b66';
  ctx.fillRect(toPx(milX), toPx(milZ), milW * scalePx, milW * scalePx);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 0.65 * scalePx;
  ctx.strokeRect(toPx(milX + 2), toPx(milZ + 2), (milW - 4) * scalePx, (milW - 4) * scalePx);
  const hx = toPx(MILITARY_BOUNDS.cx);
  const hz = toPx(MILITARY_BOUNDS.cz);
  ctx.fillStyle = '#3f4752';
  ctx.beginPath();
  ctx.arc(hx, hz, 12.5 * scalePx, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 0.85 * scalePx;
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.font = `bold ${Math.round(12 * scalePx)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', hx, hz);
  ctx.restore();

  // Airport Horizon Tarmac, Taxiways, Helipad & Runway 18/36
  ctx.save();
  ctx.fillStyle = '#475569';
  ctx.fillRect(
    toPx(AIRPORT_BOUNDS.minX),
    toPx(AIRPORT_BOUNDS.minZ),
    (AIRPORT_BOUNDS.maxX - AIRPORT_BOUNDS.minX) * scalePx,
    (AIRPORT_BOUNDS.maxZ - AIRPORT_BOUNDS.minZ) * scalePx,
  );

  // Terminal curb & crosswalk
  ctx.fillStyle = '#334155';
  ctx.fillRect(toPx(AIRPORT_BOUNDS.minX), toPx(-24), 9 * scalePx, 70 * scalePx);
  ctx.fillStyle = '#f8fafc';
  for (let cz = -6; cz <= 32; cz += 4.5) {
    ctx.fillRect(toPx(AIRPORT_BOUNDS.minX + 7), toPx(cz), 1.5 * scalePx, 2.4 * scalePx);
  }

  // Parallel Taxiway & Connectors
  ctx.fillStyle = '#293241';
  ctx.fillRect(toPx(376), toPx(-88), 12 * scalePx, 236 * scalePx);
  ctx.fillRect(toPx(356), toPx(-48), 50 * scalePx, 10 * scalePx);
  ctx.fillRect(toPx(356), toPx(10), 50 * scalePx, 10 * scalePx);
  ctx.fillRect(toPx(356), toPx(62), 50 * scalePx, 10 * scalePx);
  ctx.fillRect(toPx(388), toPx(-90), 18 * scalePx, 11 * scalePx);
  ctx.fillRect(toPx(388), toPx(140), 18 * scalePx, 11 * scalePx);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 0.6 * scalePx;
  ctx.beginPath();
  ctx.moveTo(toPx(382), toPx(-84));
  ctx.lineTo(toPx(382), toPx(145));
  ctx.moveTo(toPx(358), toPx(-43));
  ctx.lineTo(toPx(406), toPx(-43));
  ctx.moveTo(toPx(358), toPx(15));
  ctx.lineTo(toPx(406), toPx(15));
  ctx.moveTo(toPx(358), toPx(67));
  ctx.lineTo(toPx(406), toPx(67));
  ctx.moveTo(toPx(382), toPx(-84));
  ctx.lineTo(toPx(406), toPx(-84));
  ctx.moveTo(toPx(382), toPx(145));
  ctx.lineTo(toPx(406), toPx(145));
  ctx.stroke();

  // Airport Helipad Circle + H
  const ahx = toPx(AIRPORT_BOUNDS.helipadX);
  const ahz = toPx(AIRPORT_BOUNDS.helipadZ);
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(ahx, ahz, 11.5 * scalePx, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 0.9 * scalePx;
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.font = `bold ${Math.round(11 * scalePx)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', ahx, ahz);

  // Main Runway 18 / 36
  const rwX = toPx(AIRPORT_BOUNDS.runwayX);
  const rwZ = toPx(AIRPORT_BOUNDS.runwayZ);
  const rwW = AIRPORT_BOUNDS.runwayW * scalePx;
  const rwL = AIRPORT_BOUNDS.runwayL * scalePx;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(rwX, rwZ, rwW, rwL);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 0.65 * scalePx;
  ctx.strokeRect(rwX + 1.2 * scalePx, rwZ + 1.2 * scalePx, rwW - 2.4 * scalePx, rwL - 2.4 * scalePx);

  ctx.save();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 0.9 * scalePx;
  ctx.setLineDash([7 * scalePx, 6 * scalePx]);
  ctx.beginPath();
  ctx.moveTo(rwX + rwW * 0.5, rwZ + 28 * scalePx);
  ctx.lineTo(rwX + rwW * 0.5, rwZ + rwL - 28 * scalePx);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#f8fafc';
  for (let s = 0; s < 5; s++) {
    const sx = rwX + (4.2 + s * 5.2) * scalePx;
    ctx.fillRect(sx, rwZ + 3.5 * scalePx, 2.6 * scalePx, 10 * scalePx);
    ctx.fillRect(sx, rwZ + rwL - 13.5 * scalePx, 2.6 * scalePx, 10 * scalePx);
  }
  ctx.fillRect(rwX + 6 * scalePx, rwZ + 36 * scalePx, 4.6 * scalePx, 11 * scalePx);
  ctx.fillRect(rwX + rwW - 10.6 * scalePx, rwZ + 36 * scalePx, 4.6 * scalePx, 11 * scalePx);
  ctx.fillRect(rwX + 6 * scalePx, rwZ + rwL - 47 * scalePx, 4.6 * scalePx, 11 * scalePx);
  ctx.fillRect(rwX + rwW - 10.6 * scalePx, rwZ + rwL - 47 * scalePx, 4.6 * scalePx, 11 * scalePx);

  ctx.font = `bold ${Math.round(8.2 * scalePx)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('18', rwX + rwW * 0.5, rwZ + 20 * scalePx);
  ctx.fillText('36', rwX + rwW * 0.5, rwZ + rwL - 20 * scalePx);
  ctx.restore();

  // Small single-runway airstrips with hangar apron & ramp markings
  for (const sa of SMALL_AIRSTRIPS) {
    ctx.save();
    const minX = sa.cx - sa.runwayW * 0.5;
    const minZ = sa.cz - sa.runwayL * 0.5;
    const wPx = sa.runwayW * scalePx;
    const lPx = sa.runwayL * scalePx;
    // Compact apron pad extending to the hangar
    const apronX = sa.hangarSide < 0 ? sa.cx - 32 : sa.cx - sa.runwayW * 0.5 - 3;
    ctx.fillStyle = '#475569';
    ctx.fillRect(toPx(apronX), toPx(sa.cz - 24), 35 * scalePx, 48 * scalePx);
    // Single asphalt runway
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(toPx(minX), toPx(minZ), wPx, lPx);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 0.55 * scalePx;
    ctx.strokeRect(toPx(minX) + 1.0 * scalePx, toPx(minZ) + 1.0 * scalePx, wPx - 2.0 * scalePx, lPx - 2.0 * scalePx);
    // Dashed centerline
    ctx.save();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 0.75 * scalePx;
    ctx.setLineDash([5.5 * scalePx, 5 * scalePx]);
    ctx.beginPath();
    ctx.moveTo(toPx(sa.cx), toPx(minZ + 12));
    ctx.lineTo(toPx(sa.cx), toPx(minZ + sa.runwayL - 12));
    ctx.stroke();
    ctx.restore();
    // Threshold zebra bars & yellow tremplin lead-in chevron
    ctx.fillStyle = '#f8fafc';
    for (let s = 0; s < 3; s++) {
      const bx = minX + 3.4 + s * 4.4;
      ctx.fillRect(toPx(bx), toPx(minZ + 2.5), 2.2 * scalePx, 7 * scalePx);
      ctx.fillRect(toPx(bx), toPx(minZ + sa.runwayL - 9.5), 2.2 * scalePx, 7 * scalePx);
    }
    const rampZ = sa.rampDir < 0 ? minZ + 14 : minZ + sa.runwayL - 14;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 0.9 * scalePx;
    ctx.beginPath();
    ctx.moveTo(toPx(sa.cx - 4), toPx(rampZ - sa.rampDir * 4));
    ctx.lineTo(toPx(sa.cx), toPx(rampZ + sa.rampDir * 3));
    ctx.lineTo(toPx(sa.cx + 4), toPx(rampZ - sa.rampDir * 4));
    ctx.stroke();
    ctx.restore();
  }

  // Gas station paved concrete forecourts
  for (const gs of GAS_STATIONS_CONFIG) {
    ctx.save();
    ctx.translate(toPx(gs.x), toPx(gs.z));
    ctx.rotate(-gs.yaw);
    ctx.fillStyle = '#3f4752';
    ctx.fillRect(-11 * scalePx, -9 * scalePx, 22 * scalePx, 18 * scalePx);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 0.45 * scalePx;
    ctx.strokeRect(-10.5 * scalePx, -8.5 * scalePx, 21 * scalePx, 17 * scalePx);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createTerrainBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = valueNoise(x * 0.22, y * 0.22) * 0.58 + valueNoise(x * 0.68, y * 0.68) * 0.42;
      const v = Math.max(0, Math.min(255, Math.round(n * 255)));
      const idx = (y * size + x) * 4;
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(78, 78);
  tex.needsUpdate = true;
  return tex;
}

export function createWaterBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const w1 = Math.sin(u * 3 + Math.cos(v * 2)) * 0.5 + 0.5;
      const w2 = Math.cos(v * 4 - Math.sin(u * 2)) * 0.5 + 0.5;
      const w3 = Math.sin((u + v) * 7) * 0.5 + 0.5;
      const val = Math.round((w1 * 0.44 + w2 * 0.34 + w3 * 0.22) * 255);
      const idx = (y * size + x) * 4;
      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(125, 125);
  tex.needsUpdate = true;
  return tex;
}

export function createTerrainMesh(maxAnisotropy: number): {
  terrainMesh: THREE.Mesh;
  waterMesh: THREE.Mesh;
  terrainTex: THREE.CanvasTexture;
  terrainBumpTex: THREE.CanvasTexture;
  waterBumpTex: THREE.CanvasTexture;
} {
  const segments = 224;
  const geo = new THREE.PlaneGeometry(ISLAND_WORLD_SIZE, ISLAND_WORLD_SIZE, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, getTerrainHeight(x, z));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const terrainTex = createTerrainTexture(maxAnisotropy);
  const terrainBumpTex = createTerrainBumpTexture();
  const terrainMat = new THREE.MeshStandardMaterial({
    map: terrainTex,
    bumpMap: terrainBumpTex,
    bumpScale: 0.42,
    roughness: 0.86,
    metalness: 0.03,
  });

  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = false;

  // Stylized sparkling turquoise water filling ocean, inland lakes & wide rivers
  const waterBumpTex = createWaterBumpTexture();
  const waterGeo = new THREE.PlaneGeometry(5600, 5600, 1, 1);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    bumpMap: waterBumpTex,
    bumpScale: 0.24,
    roughness: 0.1,
    metalness: 0.38,
    envMapIntensity: 1.45,
    transparent: true,
    opacity: 0.88,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = WATER_LEVEL;
  waterMesh.receiveShadow = false;

  return { terrainMesh, waterMesh, terrainTex, terrainBumpTex, waterBumpTex };
}
