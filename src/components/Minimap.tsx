import { useEffect, useRef } from 'react';
import {
  AIRPORT_BOUNDS,
  BRIDGE_CROSSINGS,
  DESERT_CENTER,
  FOREST_ZONES,
  GAS_STATIONS_CONFIG,
  LAKES_CONFIG,
  MILITARY_BOUNDS,
  MINIMAP_WORLD_SPAN,
  POIS,
  RIVER_PATHS,
  ROAD_SEGMENTS,
  ROUNDABOUTS,
} from '../game/terrain';
import type { GameMode, PlayerDropState, StormState } from '../game/types';

interface MinimapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  storm: StormState;
  dropState?: PlayerDropState;
  busLine?: { startX: number; startZ: number; endX: number; endZ: number } | null;
  gameMode?: GameMode;
  mapScale?: number;
}

const MAP_SIZE = 156;

export function Minimap({
  playerX,
  playerZ,
  playerYaw,
  storm,
  dropState = 'ground',
  busLine = null,
  gameMode = 'battle_royale',
  mapScale = 1,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const effectiveSpan = MINIMAP_WORLD_SPAN * Math.max(1, mapScale);
    const toMap = (wx: number, wz: number) => ({
      x: ((wx / effectiveSpan) + 0.5) * MAP_SIZE,
      y: ((wz / effectiveSpan) + 0.5) * MAP_SIZE,
    });
    const scaleR = MAP_SIZE / effectiveSpan;
    const airOnly = gameMode === 'air_combat';

    if (airOnly) {
      // Sky & clouds aerial radar background (no ground map)
      const skyGrad = ctx.createRadialGradient(
        MAP_SIZE * 0.5,
        MAP_SIZE * 0.5,
        10,
        MAP_SIZE * 0.5,
        MAP_SIZE * 0.5,
        MAP_SIZE * 0.72,
      );
      skyGrad.addColorStop(0, '#1e6091');
      skyGrad.addColorStop(0.55, '#0c4a6e');
      skyGrad.addColorStop(1, '#082f49');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

      // Soft stylized cloud puffs
      ctx.fillStyle = 'rgba(224, 242, 254, 0.14)';
      const cloudSpots = [
        [32, 34, 15],
        [44, 30, 11],
        [118, 42, 16],
        [128, 48, 11],
        [42, 118, 17],
        [110, 122, 14],
      ];
      for (const [cx, cy, cr] of cloudSpots) {
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle radar range rings & crosshairs
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.2)';
      ctx.lineWidth = 0.8;
      for (const r of [24, 48, 70]) {
        ctx.beginPath();
        ctx.arc(MAP_SIZE / 2, MAP_SIZE / 2, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(MAP_SIZE / 2, 4);
      ctx.lineTo(MAP_SIZE / 2, MAP_SIZE - 4);
      ctx.moveTo(4, MAP_SIZE / 2);
      ctx.lineTo(MAP_SIZE - 4, MAP_SIZE / 2);
      ctx.stroke();
    } else {
      // Ocean background
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

      // Island landmass (1.8x coast radius ~ 682m)
      ctx.fillStyle = '#2d5a34';
      ctx.beginPath();
      ctx.arc(MAP_SIZE / 2, MAP_SIZE / 2, 684 * scaleR, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!airOnly) {
      // Biome regions clipped to island
      ctx.save();
    ctx.beginPath();
    ctx.arc(MAP_SIZE / 2, MAP_SIZE / 2, 676 * scaleR, 0, Math.PI * 2);
    ctx.clip();

    // Dense Forest Zones
    for (const fz of FOREST_ZONES) {
      const fp = toMap(fz.cx, fz.cz);
      ctx.save();
      ctx.translate(fp.x, fp.y);
      ctx.rotate(-fz.rot);
      ctx.fillStyle = '#1b4325';
      ctx.beginPath();
      ctx.ellipse(0, 0, fz.rx * scaleR, fz.rz * scaleR, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // South-West Desert
    const des = toMap(DESERT_CENTER.x, DESERT_CENTER.z);
    ctx.fillStyle = '#c49a5b';
    ctx.beginPath();
    ctx.arc(des.x, des.y, 245 * scaleR, 0, Math.PI * 2);
    ctx.fill();

    // Northern Snow Peaks
    const peak1 = toMap(-115, -465);
    const peak2 = toMap(265, -455);
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(peak1.x, peak1.y, 82 * scaleR, 0, Math.PI * 2);
    ctx.arc(peak2.x, peak2.y, 74 * scaleR, 0, Math.PI * 2);
    ctx.fill();

    // Wide winding rivers
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const river of RIVER_PATHS) {
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = Math.max(2.0, river.halfWidth * 2 * scaleR);
      ctx.beginPath();
      for (let i = 0; i < river.points.length; i++) {
        const pt = toMap(river.points[i][0], river.points[i][1]);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    // Grand inland lakes
    for (const lake of LAKES_CONFIG) {
      const lp = toMap(lake.cx, lake.cz);
      ctx.save();
      ctx.translate(lp.x, lp.y);
      ctx.rotate(-lake.rot);
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#d6c18b';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, lake.rx * scaleR, lake.rz * scaleR, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Coastal sand rim
    ctx.strokeStyle = '#c2a66c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(MAP_SIZE / 2, MAP_SIZE / 2, 684 * scaleR, 0, Math.PI * 2);
    ctx.stroke();

    // Military Base & Airport tarmac patches
    const milTopLeft = toMap(
      MILITARY_BOUNDS.cx - MILITARY_BOUNDS.halfSize,
      MILITARY_BOUNDS.cz - MILITARY_BOUNDS.halfSize,
    );
    ctx.fillStyle = '#475569';
    ctx.fillRect(
      milTopLeft.x,
      milTopLeft.y,
      MILITARY_BOUNDS.halfSize * 2 * scaleR,
      MILITARY_BOUNDS.halfSize * 2 * scaleR,
    );

    const airTopLeft = toMap(AIRPORT_BOUNDS.minX, AIRPORT_BOUNDS.minZ);
    ctx.fillStyle = '#334155';
    ctx.fillRect(
      airTopLeft.x,
      airTopLeft.y,
      (AIRPORT_BOUNDS.maxX - AIRPORT_BOUNDS.minX) * scaleR,
      (AIRPORT_BOUNDS.maxZ - AIRPORT_BOUNDS.minZ) * scaleR,
    );
    const rw = toMap(AIRPORT_BOUNDS.runwayX + AIRPORT_BOUNDS.runwayW * 0.5, AIRPORT_BOUNDS.runwayZ);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(rw.x, rw.y);
    ctx.lineTo(rw.x, rw.y + AIRPORT_BOUNDS.runwayL * scaleR);
    ctx.stroke();
    const ah = toMap(AIRPORT_BOUNDS.helipadX, AIRPORT_BOUNDS.helipadZ);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ah.x, ah.y, 1.9, 0, Math.PI * 2);
    ctx.stroke();

    // Roads & Roundabouts
    ctx.strokeStyle = '#b4a58b';
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    for (const seg of ROAD_SEGMENTS) {
      const a = toMap(seg.ax, seg.az);
      const b = toMap(seg.bx, seg.bz);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (const rb of ROUNDABOUTS) {
      const rp = toMap(rb.cx, rb.cz);
      ctx.strokeStyle = '#cbbba0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, Math.max(2.2, rb.outerRadius * scaleR), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Bridges over rivers (warm timber/steel span markers)
    for (const br of BRIDGE_CROSSINGS) {
      const bp = toMap(br.x, br.z);
      const yaw = Math.atan2(br.bz - br.az, br.bx - br.ax);
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.rotate(yaw);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-br.length * 0.45 * scaleR, -1.3, br.length * 0.9 * scaleR, 2.6);
      ctx.restore();
    }

    // Gas Stations (amber pump squares)
    for (const gs of GAS_STATIONS_CONFIG) {
      const gp = toMap(gs.x, gs.z);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(gp.x - 2.1, gp.y - 2.1, 4.2, 4.2);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 0.6;
      ctx.strokeRect(gp.x - 2.1, gp.y - 2.1, 4.2, 4.2);
    }

      // POI markers
      ctx.fillStyle = '#f8fafc';
      for (const poi of POIS) {
        const p = toMap(poi.x, poi.z);
        ctx.fillRect(p.x - 1.3, p.y - 1.3, 2.6, 2.6);
      }
    }

    // Battle Bus flight trajectory line
    if (busLine) {
      const s = toMap(busLine.startX, busLine.startZ);
      const e = toMap(busLine.endX, busLine.endZ);
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
      ctx.restore();
    }

    // Storm shaded outer area
    const curC = toMap(storm.currentCenterX, storm.currentCenterZ);
    const curR = Math.max(2, storm.currentRadius * scaleR);
    ctx.fillStyle = 'rgba(147, 51, 234, 0.34)';
    ctx.beginPath();
    ctx.rect(0, 0, MAP_SIZE, MAP_SIZE);
    ctx.arc(curC.x, curC.y, curR, 0, Math.PI * 2, true);
    ctx.fill('evenodd');

    // Current safe zone ring (white)
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(curC.x, curC.y, curR, 0, Math.PI * 2);
    ctx.stroke();

    // Next safe zone ring (dashed cyan)
    const nextC = toMap(storm.nextCenterX, storm.nextCenterZ);
    const nextR = Math.max(2, storm.nextRadius * scaleR);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(nextC.x, nextC.y, nextR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Player marker (Battle Bus icon while onboard, arrow otherwise)
    const pp = toMap(playerX, playerZ);
    ctx.save();
    ctx.translate(pp.x, pp.y);
    if (dropState === 'bus' && busLine) {
      const busAngle = Math.atan2(busLine.endZ - busLine.startZ, busLine.endX - busLine.startX);
      ctx.rotate(busAngle);
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-6, -3.5, 12, 7);
      ctx.strokeRect(-6, -3.5, 12, 7);
    } else {
      ctx.rotate(-playerYaw);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -6.5);
      ctx.lineTo(4.5, 4.5);
      ctx.lineTo(0, 2);
      ctx.lineTo(-4.5, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }, [playerX, playerZ, playerYaw, storm, dropState, busLine, gameMode, mapScale]);

  return (
    <canvas
      ref={canvasRef}
      width={MAP_SIZE}
      height={MAP_SIZE}
      className="block rounded-lg border border-white/20 bg-slate-950/90"
    />
  );
}
