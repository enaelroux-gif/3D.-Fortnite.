import * as THREE from 'three';
import { getTerrainHeight, ISLAND_PLAYABLE_RADIUS } from './terrain';
import type { BoxCollider, CylinderCollider, FloorSlab } from './types';

export function getWalkableGroundY(
  x: number,
  z: number,
  currentY: number,
  floorSlabs: FloorSlab[],
): number {
  let gY = getTerrainHeight(x, z);
  for (let i = 0; i < floorSlabs.length; i++) {
    const s = floorSlabs[i];
    if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
      let slabY = s.topY;
      if (s.slopeAxis === 'z' && s.topYStart !== undefined && s.topYEnd !== undefined) {
        const t = (z - s.minZ) / (s.maxZ - s.minZ || 1);
        slabY = s.topYStart + (s.topYEnd - s.topYStart) * t;
      } else if (s.slopeAxis === 'x' && s.topYStart !== undefined && s.topYEnd !== undefined) {
        const t = (x - s.minX) / (s.maxX - s.minX || 1);
        slabY = s.topYStart + (s.topYEnd - s.topYStart) * t;
      }
      if (currentY >= slabY - 1.15) {
        if (slabY > gY) gY = slabY;
      }
    }
  }
  return gY;
}

export function resolveHorizontalCollisions(
  pos: THREE.Vector3,
  radius: number,
  height: number,
  boxColliders: BoxCollider[],
  cylinderColliders: CylinderCollider[],
): boolean {
  let collided = false;
  const charMinY = pos.y + 0.25;
  const charMaxY = pos.y + height;

  // Circle vs AABB (smooth wall sliding)
  for (let i = 0; i < boxColliders.length; i++) {
    const b = boxColliders[i];
    if (charMaxY <= b.minY || charMinY >= b.maxY) continue;

    const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
    const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      collided = true;
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        // Center is inside box; push out via nearest edge
        const penLeft = Math.abs(pos.x - b.minX);
        const penRight = Math.abs(b.maxX - pos.x);
        const penTop = Math.abs(pos.z - b.minZ);
        const penBot = Math.abs(b.maxZ - pos.z);
        const minPen = Math.min(penLeft, penRight, penTop, penBot);
        if (minPen === penLeft) pos.x = b.minX - radius;
        else if (minPen === penRight) pos.x = b.maxX + radius;
        else if (minPen === penTop) pos.z = b.minZ - radius;
        else pos.z = b.maxZ + radius;
      }
    }
  }

  // Circle vs Cylinder (trees & rocks)
  for (let i = 0; i < cylinderColliders.length; i++) {
    const c = cylinderColliders[i];
    if (charMaxY <= c.minY || charMinY >= c.maxY) continue;
    const dx = pos.x - c.x;
    const dz = pos.z - c.z;
    const minDist = radius + c.radius;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      collided = true;
      const dist = Math.sqrt(distSq) || 0.001;
      const push = minDist - dist;
      pos.x += (dx / dist) * push;
      pos.z += (dz / dist) * push;
    }
  }

  // Keep within playable island bounds (avoid deep ocean)
  const rFromCenter = Math.hypot(pos.x, pos.z);
  const maxIslandR = ISLAND_PLAYABLE_RADIUS;
  if (rFromCenter > maxIslandR) {
    const scale = maxIslandR / rFromCenter;
    pos.x *= scale;
    pos.z *= scale;
    collided = true;
  }

  return collided;
}

// Fast slab ray vs AABB
function rayIntersectsAABB(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  b: BoxCollider,
): number {
  let tmin = 0;
  let tmax = maxDist;

  if (Math.abs(dx) < 1e-6) {
    if (ox < b.minX || ox > b.maxX) return -1;
  } else {
    const inv = 1 / dx;
    let t1 = (b.minX - ox) * inv;
    let t2 = (b.maxX - ox) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return -1;
  }

  if (Math.abs(dy) < 1e-6) {
    if (oy < b.minY || oy > b.maxY) return -1;
  } else {
    const inv = 1 / dy;
    let t1 = (b.minY - oy) * inv;
    let t2 = (b.maxY - oy) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return -1;
  }

  if (Math.abs(dz) < 1e-6) {
    if (oz < b.minZ || oz > b.maxZ) return -1;
  } else {
    const inv = 1 / dz;
    let t1 = (b.minZ - oz) * inv;
    let t2 = (b.maxZ - oz) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return -1;
  }

  return tmin;
}

// Fast 2D cylinder raycast + vertical check
function rayIntersectsCylinder(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  c: CylinderCollider,
): number {
  const a = dx * dx + dz * dz;
  if (a < 1e-7) return -1;
  const fx = ox - c.x;
  const fz = oz - c.z;
  const b = 2 * (fx * dx + fz * dz);
  const cVal = fx * fx + fz * fz - c.radius * c.radius;
  const disc = b * b - 4 * a * cVal;
  if (disc < 0) return -1;
  const sqrtD = Math.sqrt(disc);
  const t = (-b - sqrtD) / (2 * a);
  if (t < 0 || t > maxDist) return -1;
  const hitY = oy + dy * t;
  if (hitY < c.minY || hitY > c.maxY) return -1;
  return t;
}

export function raycastEnvironment(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  boxColliders: BoxCollider[],
  cylinderColliders: CylinderCollider[],
  includeTerrain = true,
): number {
  let closest = maxDist;

  for (let i = 0; i < boxColliders.length; i++) {
    const b = boxColliders[i];
    if (!b.blocksBullets) continue;
    const t = rayIntersectsAABB(ox, oy, oz, dx, dy, dz, closest, b);
    if (t >= 0 && t < closest) closest = t;
  }

  for (let i = 0; i < cylinderColliders.length; i++) {
    const c = cylinderColliders[i];
    if (!c.blocksBullets) continue;
    const t = rayIntersectsCylinder(ox, oy, oz, dx, dy, dz, closest, c);
    if (t >= 0 && t < closest) closest = t;
  }

  if (includeTerrain) {
    // Terrain raymarch up to closest hit
    const step = 3.0;
    for (let t = step; t < closest; t += step) {
      const rx = ox + dx * t;
      const ry = oy + dy * t;
      const rz = oz + dz * t;
      const th = getTerrainHeight(rx, rz);
      if (ry <= th) {
        // Refine binary search 3 iterations
        let lo = t - step;
        let hi = t;
        for (let k = 0; k < 3; k++) {
          const mid = (lo + hi) * 0.5;
          const my = oy + dy * mid;
          const mth = getTerrainHeight(ox + dx * mid, oz + dz * mid);
          if (my <= mth) hi = mid;
          else lo = mid;
        }
        closest = Math.min(closest, hi);
        break;
      }
    }
  }

  return closest;
}

export function hasLineOfSight(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  boxColliders: BoxCollider[],
  cylinderColliders: CylinderCollider[],
  includeTerrain = true,
): boolean {
  const vx = bx - ax;
  const vy = by - ay;
  const vz = bz - az;
  const dist = Math.hypot(vx, vy, vz);
  if (dist < 0.1) return true;
  const inv = 1 / dist;
  const hitDist = raycastEnvironment(
    ax,
    ay,
    az,
    vx * inv,
    vy * inv,
    vz * inv,
    dist,
    boxColliders,
    cylinderColliders,
    includeTerrain,
  );
  return hitDist >= dist - 0.35;
}
