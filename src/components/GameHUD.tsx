import { Car, Crosshair, Fan, Footprints, Fuel, Pause, Plane, Power, Shield, Ship, Skull, Users, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '../game/types';
import { RARITY_COLORS, RARITY_LABELS, WEAPON_SPECS } from '../game/weapons';
import { Minimap } from './Minimap';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRequestLock: () => void;
  onToggleEngine: () => void;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}:${rem.toString().padStart(2, '0')}` : `${rem}s`;
}

export function GameHUD({
  hud,
  muted,
  onToggleMute,
  onPause,
  onRequestLock,
  onToggleEngine,
}: GameHUDProps) {
  const activeSlot = hud.inventory[hud.activeSlot];
  const activeSpec = activeSlot ? WEAPON_SPECS[activeSlot.id] : null;
  const isSniperScope = hud.isAiming && hud.activeWeaponId === 'bolt_carbine' && !hud.activeVehicleKind;
  const isBoatMegaScope = hud.isAiming && hud.activeVehicleKind === 'boat';
  const isAirCockpit =
    hud.gameMode === 'air_combat' &&
    hud.activeVehicleKind === 'airplane' &&
    Boolean(hud.airCockpit);
  const isAirOpticalSight =
    !isAirCockpit &&
    hud.isAiming &&
    (hud.activeVehicleKind === 'airplane' || hud.activeVehicleKind === 'helicopter');
  const hideStandardReticle =
    isSniperScope || isBoatMegaScope || isAirOpticalSight || isAirCockpit;
  const hpColor =
    hud.hp > 50 ? 'bg-emerald-500' : hud.hp > 25 ? 'bg-amber-500' : 'bg-rose-500';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* Storm & Damage Vignettes */}
      {hud.inStorm && (
        <div
          className="pointer-events-none fixed inset-0 border-[6px] border-purple-500/55"
          style={{
            boxShadow: 'inset 0 0 90px rgba(147, 51, 234, 0.45)',
          }}
        />
      )}
      {hud.damageFlash > 0.02 && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            background: `radial-gradient(circle, transparent 52%, rgba(239, 68, 68, ${Math.min(0.45, hud.damageFlash * 0.45)}) 100%)`,
          }}
        />
      )}

      {/* TOP ROW */}
      <div className="relative flex items-start justify-between gap-4">
        {/* Top-Left: Minimap, Zone Status & 360° Front/Rear Cockpit Radar */}
        <div className="flex items-start gap-2.5">
          <div className="flex flex-col gap-2">
            <Minimap
              playerX={hud.playerX}
              playerZ={hud.playerZ}
              playerYaw={hud.playerYaw}
              storm={hud.storm}
              dropState={hud.dropState}
              busLine={hud.busLine}
              gameMode={hud.gameMode}
              mapScale={hud.mapScale}
            />
            <div className="rounded-lg border border-white/15 bg-slate-950/85 px-3 py-2 text-xs">
              <div className="flex items-center justify-between gap-3 text-slate-200 font-medium">
                <span className="truncate max-w-[115px]">{hud.poiName}</span>
                <span className="font-mono-num text-amber-400 font-semibold">
                  {hud.storm.isShrinking ? 'Rétrécit' : `Zone ${hud.storm.phase}`} · {formatTimer(hud.storm.phaseTimer)}
                </span>
              </div>
              {hud.gameMode === 'air_combat' && (
                <div className="mt-1 flex items-center justify-between gap-2 border-t border-white/10 pt-1 text-[11px] text-sky-300 font-semibold">
                  <span className="flex items-center gap-1">
                    <Plane className="h-3 w-3" />
                    Avions uniquement
                  </span>
                  <span className={hud.mapScale > 1 ? 'text-emerald-300' : ''}>
                    {hud.mapScale > 1 ? 'Carte ×3' : 'Duel aérien'}
                  </span>
                </div>
              )}
              {hud.gameMode === 'no_vehicles' && (
                <div className="mt-1 flex items-center justify-between gap-2 border-t border-white/10 pt-1 text-[11px] text-emerald-300 font-semibold">
                  <span className="flex items-center gap-1">
                    <Footprints className="h-3 w-3" />
                    Sans véhicules
                  </span>
                  <span className="text-slate-300">À pied</span>
                </div>
              )}
            {hud.autoAimAllowed && (
              <div className="mt-1 flex items-center justify-between gap-3 border-t border-white/10 pt-1 text-[11px]">
                <span className="text-slate-400">Recalibrage [I]</span>
                <span
                  className={
                    !hud.autoAimEnabled
                      ? 'font-medium text-amber-300'
                      : hud.autoAimLocked
                        ? 'font-semibold text-emerald-400'
                        : 'text-sky-300'
                  }
                >
                  {!hud.autoAimEnabled
                    ? 'Coupé'
                    : hud.autoAimLocked
                      ? 'Verrouillé'
                      : 'Actif'}
                </span>
              </div>
            )}
          </div>
          </div>

          {/* 360° Front / Rear Threat Radar in Air Combat Cockpit */}
          {hud.dropState === 'ground' && isAirCockpit && hud.airCockpit && (() => {
            const c = hud.airCockpit;
            const rearDanger = c.nearestRearMeters !== null && c.nearestRearMeters <= 260;
            return (
              <div className="flex flex-col items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-slate-950/88 p-2.5 shadow-lg">
                <div className="flex w-full items-center justify-between gap-2 font-mono-num text-[10px] font-bold text-emerald-300">
                  <span>RADAR</span>
                  <span className="text-emerald-400/80">{c.radarRangeMeters}m</span>
                </div>
                <div className="relative h-28 w-28 overflow-hidden rounded-full border border-emerald-400/60 bg-slate-950">
                  {/* Front (top) and Rear (bottom) semicircular tint */}
                  <div
                    className="absolute inset-x-0 top-0 h-1/2 border-b border-emerald-400/35"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 100%, rgba(16, 185, 129, 0.16), transparent 85%)',
                    }}
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-1/2"
                    style={{
                      background:
                        rearDanger
                          ? 'radial-gradient(circle at 50% 0%, rgba(244, 63, 94, 0.25), transparent 85%)'
                          : 'radial-gradient(circle at 50% 0%, rgba(245, 158, 11, 0.1), transparent 85%)',
                    }}
                  />
                  {/* Range ring & vertical axis */}
                  <div className="absolute inset-5 rounded-full border border-emerald-400/25" />
                  <div className="absolute bottom-0 left-1/2 top-0 w-px -translate-x-1/2 bg-emerald-400/20" />
                  {/* Front / Rear labels */}
                  <span className="absolute left-1/2 top-0.5 -translate-x-1/2 font-mono-num text-[8px] font-bold tracking-wider text-emerald-300/90">
                    AVANT
                  </span>
                  <span
                    className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 font-mono-num text-[8px] font-bold tracking-wider ${
                      c.rearEnemyCount > 0 ? 'text-rose-300' : 'text-amber-300/70'
                    }`}
                  >
                    ARRIÈRE
                  </span>
                  {/* Center player aircraft icon pointing forward */}
                  <div
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                    style={{
                      width: 0,
                      height: 0,
                      borderLeft: '4px solid transparent',
                      borderRight: '4px solid transparent',
                      borderBottom: '8px solid #86efac',
                    }}
                  />
                  {/* Enemy blips */}
                  {c.radarBlips.map((blip) => (
                    <div
                      key={blip.uid}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
                        blip.isLockTarget
                          ? 'h-2 w-2 bg-lime-300 ring-2 ring-lime-300/60'
                          : blip.isBehind
                            ? 'h-1.5 w-1.5 bg-rose-400'
                            : 'h-1.5 w-1.5 bg-emerald-300'
                      }`}
                      style={{
                        left: `${50 + blip.relX * 43}%`,
                        top: `${50 - blip.relZ * 43}%`,
                      }}
                    />
                  ))}
                </div>
                <div className="flex w-full items-center justify-between gap-2 font-mono-num text-[10px] font-bold">
                  <span className="text-emerald-300">AV: {c.frontEnemyCount}</span>
                  <span className={c.rearEnemyCount > 0 ? 'text-rose-400' : 'text-slate-400'}>
                    AR: {c.rearEnemyCount}
                  </span>
                </div>
                {rearDanger && (
                  <div className="w-full rounded border border-rose-400/60 bg-rose-500/20 px-1.5 py-0.5 text-center font-mono-num text-[9px] font-bold text-rose-200">
                    MENACE ARRIÈRE · {c.nearestRearMeters}m
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Top-Center: Storm Alert or Pointer Lock Hint */}
        <div className="flex flex-col items-center gap-2 pt-1">
          {hud.inStorm && (
            <div className="rounded-lg border border-purple-400/50 bg-purple-950/90 px-4 py-1.5 text-xs font-semibold tracking-wide text-purple-100">
              Hors zone de sécurité · Rejoignez le cercle blanc (-{hud.storm.damagePerSec} PV/s)
            </div>
          )}
          {!hud.pointerLocked && (
            <button
              type="button"
              onClick={onRequestLock}
              className="pointer-events-auto rounded-lg border border-amber-400/50 bg-slate-950/90 px-4 py-1.5 text-xs font-medium text-amber-200 hover:bg-slate-900 transition-colors cursor-pointer"
            >
              Cliquez sur le jeu pour verrouiller la souris · Échap pour pause
            </button>
          )}
        </div>

        {/* Top-Right: Alive Count, Eliminations, Controls & Kill Feed */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-4 rounded-lg border border-white/15 bg-slate-950/85 px-4 py-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-sky-400" />
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xs text-slate-400">
                    {hud.botCount === 0 ? 'Exploration' : 'Survivants'}
                  </span>
                  <span className="font-display text-2xl font-bold leading-none text-white font-mono-num">
                    {hud.botCount === 0 ? 'Sans bots' : hud.aliveCount}
                  </span>
                </div>
              </div>
              <div className="h-5 w-px bg-white/15" />
              <div className="flex items-center gap-2">
                <Skull className="h-4 w-4 text-amber-400" />
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xs text-slate-400">Élim.</span>
                  <span className="font-display text-2xl font-bold leading-none text-amber-400 font-mono-num">
                    {hud.eliminations}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Activer le son' : 'Couper le son'}
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-950/85 text-slate-200 hover:bg-slate-900 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onPause}
              title="Pause"
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-950/85 text-slate-200 hover:bg-slate-900 transition-colors cursor-pointer"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          {/* Kill Feed */}
          {hud.killFeed.length > 0 && (
            <div className="flex flex-col items-end gap-1 pt-1">
              {hud.killFeed.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded bg-slate-950/75 px-2.5 py-1 text-xs text-slate-300 border border-white/10"
                >
                  <span className={entry.killerIsPlayer ? 'font-semibold text-amber-400' : 'text-slate-200'}>
                    {entry.killer}
                  </span>
                  <span className="mx-1.5 text-slate-500">· {entry.weaponName} ·</span>
                  <span className={entry.victimIsPlayer ? 'font-semibold text-rose-400' : 'text-slate-300'}>
                    {entry.victim}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4x SNIPER OPTICAL SCOPE OVERLAY */}
      {isSniperScope && (
        <div
          className="pointer-events-none fixed inset-0 flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle, transparent 31%, rgba(2, 6, 23, 0.96) 33.5%, rgba(2, 6, 23, 0.99) 100%)',
          }}
        >
          <div className="relative h-[66vmin] w-[66vmin] rounded-full border-2 border-slate-300/60">
            {/* Horizontal & Vertical Hairlines */}
            <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-slate-950/90" />
            <div className="absolute bottom-0 left-1/2 top-0 w-px -translate-x-1/2 bg-slate-950/90" />
            {/* Thin Illuminated Center Aim Cross */}
            <div className="absolute left-1/2 top-1/2 h-6 w-px -translate-x-1/2 -translate-y-1/2 bg-rose-500" />
            <div className="absolute left-1/2 top-1/2 h-px w-6 -translate-x-1/2 -translate-y-1/2 bg-rose-500" />
            <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-400" />
            {/* Mildots along vertical & horizontal axes */}
            {[-18, -12, -6, 6, 12, 18].map((pct) => (
              <div
                key={`v-${pct}`}
                className="absolute left-1/2 h-0.5 w-2.5 -translate-x-1/2 bg-slate-950/90"
                style={{ top: `${50 + pct}%` }}
              />
            ))}
            {[-18, -12, -6, 6, 12, 18].map((pct) => (
              <div
                key={`h-${pct}`}
                className="absolute top-1/2 h-2.5 w-0.5 -translate-y-1/2 bg-slate-950/90"
                style={{ left: `${50 + pct}%` }}
              />
            ))}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded bg-slate-950/80 px-2.5 py-0.5 font-mono-num text-[11px] font-semibold tracking-wider text-amber-300">
              {hud.autoAimLocked ? 'CIBLE VERROUILLÉE · [O] QUITTER' : 'SNIPER 4x · [O] QUITTER'}
            </div>
          </div>
        </div>
      )}

      {/* 8x NAVAL 20MM MEGA OPTICAL SCOPE OVERLAY */}
      {isBoatMegaScope && (
        <div
          className="pointer-events-none fixed inset-0 flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle, transparent 36%, rgba(2, 12, 27, 0.94) 38.5%, rgba(2, 6, 23, 0.99) 100%)',
          }}
        >
          <div className="relative h-[76vmin] w-[76vmin] rounded-full border-2 border-sky-400/75">
            {/* Inner Telemetry Ring */}
            <div className="absolute inset-8 rounded-full border border-sky-400/25" />
            {/* Fine Horizontal & Vertical Ballistic Hairlines */}
            <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-sky-300/65" />
            <div className="absolute bottom-0 left-1/2 top-0 w-px -translate-x-1/2 bg-sky-300/65" />
            {/* Precision Illuminated Center Cross */}
            <div className="absolute left-1/2 top-1/2 h-7 w-px -translate-x-1/2 -translate-y-1/2 bg-amber-400" />
            <div className="absolute left-1/2 top-1/2 h-px w-7 -translate-x-1/2 -translate-y-1/2 bg-amber-400" />
            <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-300 bg-sky-400/80" />
            {/* Ballistic Drop & Windage Ticks */}
            {[-24, -16, -8, 8, 16, 24].map((pct) => (
              <div
                key={`bv-${pct}`}
                className="absolute left-1/2 h-0.5 w-3.5 -translate-x-1/2 bg-sky-300/85"
                style={{ top: `${50 + pct}%` }}
              />
            ))}
            {[-24, -16, -8, 8, 16, 24].map((pct) => (
              <div
                key={`bh-${pct}`}
                className="absolute top-1/2 h-3.5 w-0.5 -translate-y-1/2 bg-sky-300/85"
                style={{ left: `${50 + pct}%` }}
              />
            ))}
            <div className="absolute left-1/2 top-4 -translate-x-1/2 rounded border border-sky-400/40 bg-slate-950/85 px-3 py-0.5 font-mono-num text-[11px] font-bold tracking-wider text-sky-300">
              MÉGA VISEUR 8x · CANON 20MM LONGUE PORTÉE
            </div>
            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2.5 rounded border border-sky-400/40 bg-slate-950/90 px-3 py-1 font-mono-num text-[11px] font-semibold tracking-wider text-amber-300">
              <span className="text-sky-200">
                DIST : {hud.scopeRangeMeters !== null ? `${hud.scopeRangeMeters} m` : '--- m'}
              </span>
              <span className="text-slate-500">·</span>
              <span>
                {hud.autoAimLocked ? 'CIBLE VERROUILLÉE · [O / CLIC D]' : '[CLIC G] TIRER · [O / CLIC D] QUITTER'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* AIR-TO-GROUND 20MM OPTICAL GUN SIGHT OVERLAY */}
      {isAirOpticalSight && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div className="relative h-[68vmin] w-[68vmin] rounded-full border-2 border-amber-400/70">
            <div className="absolute inset-8 rounded-full border border-sky-400/30" />
            <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-amber-300/45" />
            <div className="absolute bottom-0 left-1/2 top-0 w-px -translate-x-1/2 bg-amber-300/45" />
            {/* Precision Air-to-Ground Center Aim Pip & Brackets */}
            <div className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-400" />
            <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500" />
            {[-20, -10, 10, 20].map((pct) => (
              <div
                key={`av-${pct}`}
                className="absolute left-1/2 h-0.5 w-3 -translate-x-1/2 bg-amber-300/80"
                style={{ top: `${50 + pct}%` }}
              />
            ))}
            {[-20, -10, 10, 20].map((pct) => (
              <div
                key={`ah-${pct}`}
                className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 bg-amber-300/80"
                style={{ left: `${50 + pct}%` }}
              />
            ))}
            <div className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded border border-amber-400/45 bg-slate-950/85 px-3 py-0.5 font-mono-num text-[11px] font-bold tracking-wider text-amber-300">
              {hud.gameMode === 'air_combat' ? 'VISEUR AÉRIEN' : 'VISEUR AIR-SOL'} · CANONS 20MM · ALT {hud.altitude} m
            </div>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded border border-amber-400/45 bg-slate-950/90 px-3 py-1 font-mono-num text-[11px] font-semibold tracking-wider text-sky-200">
              <span>
                {hud.gameMode === 'air_combat' ? 'CIBLE' : 'SOL / CIBLE'} : {hud.scopeRangeMeters !== null ? `${hud.scopeRangeMeters} m` : '--- m'}
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-amber-300">
                {hud.autoAimLocked ? 'VERROUILLÉ · [O] QUITTER' : '[CLIC G] 20MM · [CLIC D] ROQUETTES · [O] QUITTER'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* FIGHTER COCKPIT & GREEN HUD VISOR (AIR COMBAT ONLY) */}
      {hud.dropState === 'ground' && isAirCockpit && hud.airCockpit && (() => {
        const cockpit = hud.airCockpit;
        const rollDeg = -(cockpit.rollRad * 180) / Math.PI;
        const pitchOffsetPx = Math.sin(cockpit.pitchRad) * 98;
        const pitchLabel = `${cockpit.pitchDeg >= 0 ? '+' : ''}${cockpit.pitchDeg}°`;
        const lockPct = Math.max(
          0,
          Math.min(100, (cockpit.lockSeconds / cockpit.lockRequiredSeconds) * 100),
        );
        const missileReady = cockpit.missileCooldownSec <= 0.05;

        return (
          <div className="pointer-events-none fixed inset-0 overflow-hidden">
            {/* Subtle cockpit canopy frame & peripheral edge shadow */}
            <div
              className="fixed inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at center, transparent 58%, rgba(2, 10, 18, 0.42) 100%)',
              }}
            />
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="fixed inset-0 h-full w-full opacity-75"
              aria-hidden="true"
            >
              {/* Canopy arch & corner struts */}
              <path
                d="M 0 18 L 15 3 C 36 -1, 64 -1, 85 3 L 100 18"
                fill="none"
                stroke="#0f172a"
                strokeWidth="1.6"
              />
              <path
                d="M 0 18 L 15 3 C 36 -1, 64 -1, 85 3 L 100 18"
                fill="none"
                stroke="#1e293b"
                strokeWidth="0.45"
              />
              <line x1="0" y1="86" x2="17" y2="100" stroke="#0f172a" strokeWidth="2.2" />
              <line x1="100" y1="86" x2="83" y2="100" stroke="#0f172a" strokeWidth="2.2" />
              <line x1="0" y1="18" x2="10" y2="42" stroke="#0f172a" strokeWidth="1.1" />
              <line x1="100" y1="18" x2="90" y2="42" stroke="#0f172a" strokeWidth="1.1" />
            </svg>

            {/* 3D Projected Enemy Aircraft Target Brackets */}
            {cockpit.targets.map((tgt) => {
              const highlight = tgt.isLockTarget;
              const lockedHere = highlight && cockpit.isLocked;
              return (
                <div
                  key={tgt.uid}
                  className="fixed -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${tgt.screenX * 100}%`,
                    top: `${tgt.screenY * 100}%`,
                  }}
                >
                  <div
                    className={`relative flex h-9 w-9 items-center justify-center ${
                      lockedHere
                        ? 'scale-110'
                        : highlight
                          ? 'scale-105'
                          : 'opacity-90'
                    }`}
                  >
                    <div
                      className={`absolute left-0 top-0 h-2.5 w-2.5 border-l-2 border-t-2 ${
                        lockedHere
                          ? 'border-lime-300'
                          : highlight
                            ? 'border-emerald-300'
                            : 'border-emerald-400/80'
                      }`}
                    />
                    <div
                      className={`absolute right-0 top-0 h-2.5 w-2.5 border-r-2 border-t-2 ${
                        lockedHere
                          ? 'border-lime-300'
                          : highlight
                            ? 'border-emerald-300'
                            : 'border-emerald-400/80'
                      }`}
                    />
                    <div
                      className={`absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 ${
                        lockedHere
                          ? 'border-lime-300'
                          : highlight
                            ? 'border-emerald-300'
                            : 'border-emerald-400/80'
                      }`}
                    />
                    <div
                      className={`absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 ${
                        lockedHere
                          ? 'border-lime-300'
                          : highlight
                            ? 'border-emerald-300'
                            : 'border-emerald-400/80'
                      }`}
                    />
                    {lockedHere && (
                      <div className="h-2.5 w-2.5 rotate-45 border border-lime-300 bg-lime-400/30" />
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-col items-center gap-0.5">
                    <div className="h-0.5 w-8 overflow-hidden bg-emerald-950/90">
                      <div
                        className="h-full bg-emerald-400"
                        style={{ width: `${Math.round(tgt.hpRatio * 100)}%` }}
                      />
                    </div>
                    <span
                      className={`whitespace-nowrap rounded bg-slate-950/75 px-1 font-mono-num text-[9px] font-bold ${
                        lockedHere
                          ? 'text-lime-300'
                          : tgt.distMeters <= 100
                            ? 'text-emerald-200'
                            : highlight
                              ? 'text-emerald-300'
                              : 'text-emerald-400/75'
                      }`}
                    >
                      {tgt.distMeters}m
                      {lockedHere
                        ? ' · VERROUILLÉ'
                        : tgt.distMeters <= 100
                          ? ' · PORTÉE'
                          : highlight && cockpit.lockSeconds > 0.2
                            ? ` · ${cockpit.lockSeconds.toFixed(1)}s`
                            : ''}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Green Holographic HUD Glass & Center Gun Sight */}
            <div className="fixed inset-0 flex items-center justify-center">
              <div className="relative flex h-[54vmin] w-[54vmin] max-h-[480px] max-w-[480px] items-center justify-center">
                {/* Green HUD top & side framing brackets */}
                <div className="absolute left-3 top-3 h-5 w-5 border-l-2 border-t-2 border-emerald-400/60" />
                <div className="absolute right-3 top-3 h-5 w-5 border-r-2 border-t-2 border-emerald-400/60" />
                <div className="absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-emerald-400/60" />
                <div className="absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-emerald-400/60" />

                {/* Top telemetry strip */}
                <div className="absolute top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded border border-emerald-400/40 bg-slate-950/65 px-2.5 py-0.5 font-mono-num text-[10px] font-bold tracking-wider text-emerald-300">
                  &lt; 100M · ALT {hud.altitude}M · {hud.vehicleSpeedKmh} KM/H · {pitchLabel} · [X] BOUCLE · [V] 180° HAUT
                </div>

                {/* Steep Dive / Vertical Immelmann / Chandelle 180° badge */}
                {cockpit.maneuverKind !== 'none' && (
                  <div
                    className={`absolute top-9 left-1/2 flex w-52 -translate-x-1/2 flex-col items-center gap-1 rounded border bg-slate-950/80 px-2.5 py-1 ${
                      cockpit.maneuverKind === 'chandelle'
                        ? 'border-sky-300/70'
                        : 'border-lime-300/70'
                    }`}
                  >
                    <span
                      className={`font-mono-num text-[10px] font-bold tracking-wider ${
                        cockpit.maneuverKind === 'chandelle'
                          ? 'text-sky-300'
                          : 'text-lime-300'
                      }`}
                    >
                      {cockpit.maneuverKind === 'chandelle'
                        ? 'VIRAGE 180° EN HAUTEUR ↺'
                        : 'DEMI-TOUR EN HAUTEUR ↑'}
                    </span>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-emerald-950">
                      <div
                        className={`h-full ${
                          cockpit.maneuverKind === 'chandelle'
                            ? 'bg-sky-300'
                            : 'bg-lime-300'
                        }`}
                        style={{ width: `${Math.round(cockpit.maneuverProgress * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
                {cockpit.maneuverKind === 'none' && cockpit.isDiving && (
                  <div className="absolute top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded border border-amber-400/70 bg-slate-950/80 px-2.5 py-0.5 font-mono-num text-[10px] font-bold tracking-wider text-amber-300">
                    PIQUÉ {pitchLabel} · ACCÉLÉRATION
                  </div>
                )}

                {/* Artificial Horizon & Steep Pitch Ladder */}
                <div className="absolute inset-8 overflow-hidden">
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                    style={{
                      transform: `rotate(${rollDeg.toFixed(2)}deg) translateY(${pitchOffsetPx.toFixed(1)}px)`,
                    }}
                  >
                    {/* +60° pitch bar */}
                    <div className="absolute -translate-y-24 flex items-center gap-8 text-[8px] font-mono-num text-emerald-400/60">
                      <div className="h-0.5 w-6 border-t border-dashed border-emerald-400/55" />
                      <span>+60</span>
                      <div className="h-0.5 w-6 border-t border-dashed border-emerald-400/55" />
                    </div>
                    {/* +30° pitch bar */}
                    <div className="absolute -translate-y-12 flex items-center gap-8 text-[8px] font-mono-num text-emerald-400/70">
                      <div className="h-0.5 w-8 border-t border-dashed border-emerald-400/65" />
                      <span>+30</span>
                      <div className="h-0.5 w-8 border-t border-dashed border-emerald-400/65" />
                    </div>
                    {/* Horizon line */}
                    <div className="flex items-center gap-14">
                      <div className="h-0.5 w-16 bg-emerald-400/75" />
                      <div className="h-0.5 w-16 bg-emerald-400/75" />
                    </div>
                    {/* -30° pitch bar */}
                    <div className="absolute translate-y-12 flex items-center gap-8 text-[8px] font-mono-num text-amber-300/75">
                      <div className="h-0.5 w-8 border-t border-dashed border-amber-300/65" />
                      <span>-30</span>
                      <div className="h-0.5 w-8 border-t border-dashed border-amber-300/65" />
                    </div>
                    {/* -60° pitch bar */}
                    <div className="absolute translate-y-24 flex items-center gap-8 text-[8px] font-mono-num text-amber-300/75">
                      <div className="h-0.5 w-6 border-t border-dashed border-amber-300/60" />
                      <span>-60</span>
                      <div className="h-0.5 w-6 border-t border-dashed border-amber-300/60" />
                    </div>
                  </div>
                </div>

                {/* Center Green Forward Gun Reticle */}
                <div className="relative flex items-center justify-center">
                  <div
                    className={`h-14 w-14 rounded-full border-2 ${
                      cockpit.isLocked
                        ? 'border-lime-300'
                        : 'border-emerald-400/85'
                    }`}
                  />
                  <div className="absolute left-1/2 -top-4 h-3 w-0.5 -translate-x-1/2 bg-emerald-400" />
                  <div className="absolute left-1/2 top-[110%] h-3 w-0.5 -translate-x-1/2 bg-emerald-400" />
                  <div className="absolute top-1/2 -left-4 h-0.5 w-3 -translate-y-1/2 bg-emerald-400" />
                  <div className="absolute top-1/2 left-[110%] h-0.5 w-3 -translate-y-1/2 bg-emerald-400" />
                  <div
                    className={`absolute h-2 w-2 rounded-full ${
                      cockpit.isLocked ? 'bg-lime-300' : 'bg-emerald-400'
                    }`}
                  />
                </div>

                {/* Lock-On 10s & Dedicated Auto-Homing Missile 15s Cooldown Bar */}
                <div className="absolute bottom-2 left-1/2 flex w-72 -translate-x-1/2 flex-col items-center gap-1 rounded border border-emerald-400/45 bg-slate-950/85 px-3 py-1.5">
                  <div className="flex w-full items-center justify-between font-mono-num text-[10px] font-bold">
                    <span
                      className={
                        cockpit.missileWarnReason !== 'none'
                          ? 'text-rose-300'
                          : cockpit.isLocked
                            ? 'text-lime-300'
                            : 'text-emerald-300'
                      }
                    >
                      {cockpit.missileWarnReason === 'need_lock'
                        ? 'VERROUILLAGE 10s REQUIS !'
                        : cockpit.missileWarnReason === 'cooldown'
                          ? `RÉCUPÉRATION (${cockpit.missileCooldownSec.toFixed(1)}s)`
                          : cockpit.isLocked
                            ? 'VERROUILLÉ · MISSILE PRÊT [CLIC D]'
                            : cockpit.lockSeconds > 0.05
                              ? `BLOCAGE ${cockpit.lockSeconds.toFixed(1)}s / 10s`
                              : 'VISER AVION 10s POUR MISSILE AUTO'}
                    </span>
                    <span className={missileReady ? 'text-emerald-300' : 'text-amber-300'}>
                      {missileReady
                        ? 'PRÊT'
                        : `RÉCUP. ${cockpit.missileCooldownSec.toFixed(1)}s`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-950">
                    <div
                      className={`h-full transition-all duration-75 ${
                        cockpit.isLocked ? 'bg-lime-300' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${lockPct}%` }}
                    />
                  </div>
                  {!missileReady && (
                    <div className="h-1 w-full overflow-hidden rounded-full bg-slate-900">
                      <div
                        className="h-full bg-amber-400 transition-all duration-75"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(
                              100,
                              (1 - cockpit.missileCooldownSec / cockpit.missileMaxCooldownSec) * 100,
                            ),
                          )}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* AIRBORNE / BATTLE BUS BANNER */}
      {hud.dropState !== 'ground' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-36 flex justify-center px-4">
          <div className="flex flex-col items-center gap-1 rounded-xl border border-sky-400/50 bg-slate-950/90 px-5 py-3 text-center shadow-xl">
            {hud.dropState === 'bus' && (
              <>
                <div className="flex items-center gap-2 text-sm font-bold tracking-wide text-amber-300">
                  <span>BUS DE COMBAT EN VOL</span>
                  <span className="text-slate-500">·</span>
                  <span className="rounded border border-amber-400/60 bg-amber-500/20 px-2 py-0.5 font-mono-num text-xs text-amber-200">
                    ESPACE
                  </span>
                  <span className="text-white">SAUTER DU BUS</span>
                </div>
                <div className="text-xs text-slate-300">
                  Zone survolée : <span className="font-semibold text-sky-300">{hud.poiName}</span> · Altitude{' '}
                  <span className="font-mono-num font-semibold text-white">{hud.altitude} m</span> · Souris pour observer l’île
                </div>
              </>
            )}
            {hud.dropState === 'skydiving' && (
              <>
                <div className="flex items-center gap-2 text-sm font-bold tracking-wide text-sky-300">
                  <span>CHUTE LIBRE</span>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono-num text-white">{hud.altitude} m</span>
                  <span className="text-slate-500">·</span>
                  <span className="rounded border border-sky-400/60 bg-sky-500/20 px-2 py-0.5 font-mono-num text-xs text-sky-200">
                    ESPACE
                  </span>
                  <span className="text-white">OUVRIR LE PLANEUR</span>
                </div>
                <div className="text-xs text-slate-300">
                  Dirigez votre descente avec ZQSD / WASD · Déploiement automatique près du sol
                </div>
              </>
            )}
            {hud.dropState === 'gliding' && (
              <>
                <div className="flex items-center gap-2 text-sm font-bold tracking-wide text-emerald-300">
                  <span>PLANEUR DÉPLOYÉ</span>
                  <span className="text-slate-500">·</span>
                  <span className="font-mono-num text-white">{hud.altitude} m</span>
                  <span className="text-slate-500">·</span>
                  <span className="rounded border border-emerald-400/60 bg-emerald-500/20 px-2 py-0.5 font-mono-num text-xs text-emerald-200">
                    ESPACE
                  </span>
                  <span className="text-white">PIQUER</span>
                </div>
                <div className="text-xs text-slate-300">
                  Planez vers votre zone d’atterrissage avec ZQSD / WASD
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* VEHICLE HUD BANNER (AIRPLANE, HELICOPTER OR CAR) */}
      {hud.dropState === 'ground' && hud.activeVehicleKind && (() => {
        const vHp = hud.vehicleHp ?? 0;
        const vMax = hud.vehicleMaxHp ?? 500;
        const vPct = vMax > 0 ? Math.max(0, Math.min(100, (vHp / vMax) * 100)) : 0;
        const vBarColor =
          vPct > 50 ? 'bg-emerald-500' : vPct >= 25 ? 'bg-amber-500' : 'bg-rose-500';
        const isCritical = hud.vehicleHp !== null && vHp < 125;

        const isAirMode = hud.gameMode === 'air_combat';
        const showFuel = !isAirMode && hud.vehicleFuel !== null && hud.vehicleMaxFuel !== null;
        const vFuel = hud.vehicleFuel ?? 0;
        const vMaxFuel = hud.vehicleMaxFuel ?? 100;
        const fPct = vMaxFuel > 0 ? Math.max(0, Math.min(100, (vFuel / vMaxFuel) * 100)) : 0;
        const isLowFuel = showFuel && fPct > 0 && fPct <= 20;
        const isEmptyFuel = showFuel && fPct <= 0;
        const fBarColor = isEmptyFuel
          ? 'bg-rose-600'
          : isLowFuel
            ? 'bg-rose-500'
            : fPct < 45
              ? 'bg-amber-500'
              : 'bg-sky-400';

        const rocketReady = hud.vehicleRocketReadyRatio >= 0.99;

        return (
          <div className="pointer-events-none fixed inset-x-0 bottom-24 flex justify-center px-4">
            <div className="flex min-w-[360px] max-w-lg flex-col items-center gap-2 rounded-xl border border-sky-400/45 bg-slate-950/90 px-5 py-3 text-center shadow-xl">
              <div className="flex flex-wrap items-center justify-center gap-2.5 text-sm font-bold tracking-wide">
                {hud.activeVehicleKind === 'airplane' ? (
                  <Plane className="h-4 w-4 text-sky-400" />
                ) : hud.activeVehicleKind === 'helicopter' ? (
                  <Fan className="h-4 w-4 text-emerald-400" />
                ) : hud.activeVehicleKind === 'boat' ? (
                  <Ship className="h-4 w-4 text-sky-400" />
                ) : (
                  <Car className="h-4 w-4 text-amber-400" />
                )}
                <span className="text-white">{hud.activeVehicleName}</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono-num text-amber-300">{hud.vehicleSpeedKmh} km/h</span>
                {(hud.activeVehicleKind === 'airplane' || hud.activeVehicleKind === 'helicopter') && (
                  <>
                    <span className="text-slate-500">·</span>
                    <span className="font-mono-num text-sky-300">Alt. {hud.altitude} m</span>
                  </>
                )}
              </div>

              <div className={`grid w-full gap-3 ${showFuel ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {hud.vehicleHp !== null && hud.vehicleMaxHp !== null && (
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-slate-200">
                        PV
                        {isCritical && (
                          <span className="ml-1.5 rounded bg-rose-500/20 px-1 py-0.5 text-[10px] font-bold text-rose-400">
                            Critique !
                          </span>
                        )}
                      </span>
                      <span
                        className={`font-mono-num font-bold ${
                          isCritical ? 'text-rose-400' : 'text-white'
                        }`}
                      >
                        {vHp}/{vMax}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-md bg-slate-800">
                      <div
                        className={`h-full transition-all duration-100 ${vBarColor}`}
                        style={{ width: `${vPct}%` }}
                      />
                    </div>
                  </div>
                )}

                {showFuel && (
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1 font-medium text-slate-200">
                        <Fuel className="h-3 w-3 text-amber-400" />
                        Essence
                        {isEmptyFuel ? (
                          <span className="rounded bg-rose-500/20 px-1 py-0.5 text-[10px] font-bold text-rose-400">
                            Panne !
                          </span>
                        ) : isLowFuel ? (
                          <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[10px] font-bold text-amber-300">
                            Réserve
                          </span>
                        ) : null}
                      </span>
                      <span
                        className={`font-mono-num font-bold ${
                          isEmptyFuel || isLowFuel ? 'text-rose-400' : 'text-sky-200'
                        }`}
                      >
                        {Math.round(fPct)}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-md bg-slate-800">
                      <div
                        className={`h-full transition-all duration-100 ${fBarColor}`}
                        style={{ width: `${fPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {!isAirMode && hud.isRefueling ? (
                <div className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                  {hud.gasStationName ?? 'Station-service'} · Ravitaillement en cours
                </div>
              ) : !isAirMode && hud.fuelCans > 0 && vFuel < vMaxFuel ? (
                <div className="rounded-md border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-[11px] font-medium text-amber-200">
                  [R] Utiliser un bidon (+50% essence · {hud.fuelCans} dispo)
                </div>
              ) : null}

              {hud.vehicleHasWeapons && (
                <div className="flex w-full items-center justify-between gap-3 rounded-md border border-white/10 bg-slate-900/75 px-3 py-1.5 text-[11px]">
                  {isAirCockpit && hud.airCockpit ? (
                    <>
                      <span className="font-medium text-emerald-300">
                        Canons Laser <span className="text-slate-400">[Clic G]</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            hud.airCockpit.isLocked && rocketReady
                              ? 'font-semibold text-lime-300'
                              : rocketReady
                                ? 'font-semibold text-emerald-300'
                                : 'text-slate-400'
                          }
                        >
                          {hud.airCockpit.isLocked && rocketReady
                            ? 'Missile Autoguidé [Clic D]'
                            : 'Missile Auto 10s/15s [Clic D]'}{' '}
                          <span className="font-mono-num text-[10px]">
                            {!rocketReady
                              ? `· Récup. ${hud.airCockpit.missileCooldownSec.toFixed(1)}s`
                              : hud.airCockpit.isLocked
                                ? '· Verrouillé'
                                : '· Viser 10s'}
                          </span>
                        </span>
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full transition-all duration-75 ${
                              rocketReady ? 'bg-emerald-400' : 'bg-slate-500'
                            }`}
                            style={{ width: `${Math.round(hud.vehicleRocketReadyRatio * 100)}%` }}
                          />
                        </div>
                      </div>
                    </>
                  ) : hud.vehicleHasRockets ? (
                    <>
                      <span className="font-medium text-amber-300">
                        Canons 20mm <span className="text-slate-400">[Clic G]</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={rocketReady ? 'font-semibold text-orange-300' : 'text-slate-400'}>
                          Roquettes [Clic D]
                        </span>
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full transition-all duration-75 ${
                              rocketReady ? 'bg-orange-400' : 'bg-slate-500'
                            }`}
                            style={{ width: `${Math.round(hud.vehicleRocketReadyRatio * 100)}%` }}
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="font-medium text-sky-300">
                        Canon 20mm Longue Portée <span className="text-slate-400">[Clic G]</span>
                      </span>
                      <span className="font-semibold text-amber-300">
                        Méga Viseur 8× <span className="text-slate-400">[O / Clic D]</span>
                      </span>
                    </>
                  )}
                </div>
              )}

              {hud.activeVehicleKind === 'airplane' && (
                <div className="flex w-full items-center justify-between gap-2 rounded-md border border-white/10 bg-slate-900/80 px-3 py-1.5 text-[11px]">
                  <span
                    className={
                      isEmptyFuel || hud.vehicleEngineOff
                        ? 'font-semibold text-amber-300'
                        : 'font-medium text-emerald-300'
                    }
                  >
                    {isEmptyFuel
                      ? 'Panne sèche · Vol plané (Q/D virer · C descendre)'
                      : hud.vehicleEngineOff
                        ? 'Moteur coupé · Vol plané (Q/D virer · C descendre)'
                        : 'Moteur actif · Propulsion disponible'}
                  </span>
                  <button
                    type="button"
                    disabled={isEmptyFuel}
                    onClick={onToggleEngine}
                    className={`pointer-events-auto flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      isEmptyFuel
                        ? 'cursor-not-allowed border-slate-700 bg-slate-800/70 text-slate-500'
                        : hud.vehicleEngineOff
                          ? 'cursor-pointer border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/35'
                          : 'cursor-pointer border-rose-400/60 bg-rose-500/20 text-rose-200 hover:bg-rose-500/35'
                    }`}
                  >
                    <Power className="h-3 w-3" />
                    {hud.vehicleEngineOff ? 'Démarrer [M]' : 'Arrêt Moteur [M]'}
                  </button>
                </div>
              )}

              <div className="text-[11px] text-slate-300">
                {hud.activeVehicleKind === 'airplane'
                  ? hud.gameMode === 'air_combat'
                    ? 'Souris / Q·D Piloter · Z/S Vitesse · Espace/C Altitude · Clic G Lasers · Clic D Missile Autoguidé (10s blocage · 15s récup.)'
                    : 'Z/S Accélérer/Freiner · Q/D Virage · Espace Monter · C Descendre · M Moteur · O Viseur Air-Sol · Clic G/D Armes · E Quitter'
                  : hud.activeVehicleKind === 'helicopter'
                    ? 'Z/S Avancer/Reculer · Q/D Pivoter · Espace Monter · C Descendre · O Viseur Air-Sol · Clic G/D Armes · E Quitter'
                    : hud.activeVehicleKind === 'boat'
                      ? 'Z/S Naviguer · Q/D Gouvernail · Espace Frein · Shift/U Turbo · Clic G Canon 20mm · O/Clic D Viseur · E Quitter'
                      : 'Z/S Avancer/Reculer · Q/D Tourner · Espace Frein à main · Shift/U Turbo · E Quitter'}
              </div>
            </div>
          </div>
        );
      })()}

      {/* CENTER CROSSHAIR, HITMARKER & INTERACTION PROMPT */}
      {hud.dropState === 'ground' && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          {/* Reticle (hidden when full sniper scope is active or inside a vehicle) */}
          <div className="relative flex items-center justify-center">
            {/* Reticle for ground combat OR armed aircraft/helicopter/boat */}
            {!hideStandardReticle && (!hud.activeVehicleKind || hud.vehicleHasWeapons) && (
              <div
                className={`relative transition-transform duration-75 ${
                  hud.isAiming ? 'scale-75' : hud.vehicleHasWeapons ? 'scale-125' : 'scale-100'
                }`}
              >
                {/* 4 crosshair ticks */}
                <div
                  className={`absolute left-1/2 -top-3.5 h-2 w-0.5 -translate-x-1/2 shadow-sm ${
                    hud.autoAimLocked
                      ? 'bg-emerald-400'
                      : hud.vehicleHasWeapons
                        ? 'bg-amber-300/90'
                        : 'bg-white/90'
                  }`}
                />
                <div
                  className={`absolute left-1/2 top-1.5 h-2 w-0.5 -translate-x-1/2 shadow-sm ${
                    hud.autoAimLocked
                      ? 'bg-emerald-400'
                      : hud.vehicleHasWeapons
                        ? 'bg-amber-300/90'
                        : 'bg-white/90'
                  }`}
                />
                <div
                  className={`absolute top-1/2 -left-3.5 h-0.5 w-2 -translate-y-1/2 shadow-sm ${
                    hud.autoAimLocked
                      ? 'bg-emerald-400'
                      : hud.vehicleHasWeapons
                        ? 'bg-amber-300/90'
                        : 'bg-white/90'
                  }`}
                />
                <div
                  className={`absolute top-1/2 left-1.5 h-0.5 w-2 -translate-y-1/2 shadow-sm ${
                    hud.autoAimLocked
                      ? 'bg-emerald-400'
                      : hud.vehicleHasWeapons
                        ? 'bg-amber-300/90'
                        : 'bg-white/90'
                  }`}
                />
                <div
                  className={`h-1 w-1 rounded-full ${
                    hud.autoAimLocked ? 'bg-emerald-300' : 'bg-amber-400'
                  }`}
                />
                {hud.autoAimLocked && (
                  <>
                    <div className="absolute -left-5 -top-5 h-2.5 w-2.5 border-l-2 border-t-2 border-emerald-400" />
                    <div className="absolute -right-5 -top-5 h-2.5 w-2.5 border-r-2 border-t-2 border-emerald-400" />
                    <div className="absolute -bottom-5 -left-5 h-2.5 w-2.5 border-b-2 border-l-2 border-emerald-400" />
                    <div className="absolute -bottom-5 -right-5 h-2.5 w-2.5 border-b-2 border-r-2 border-emerald-400" />
                  </>
                )}
              </div>
            )}

            {hud.isAiming && !hideStandardReticle && !hud.activeVehicleKind && (
              <div className="absolute -bottom-8 whitespace-nowrap rounded bg-slate-950/75 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-amber-300">
                {hud.autoAimLocked ? 'CIBLE VERROUILLÉE · VISEUR [O]' : 'VISEUR [O]'}
              </div>
            )}
            {(hud.activeVehicleKind === 'airplane' || hud.activeVehicleKind === 'helicopter') &&
              !hideStandardReticle && (
                <div className="absolute -bottom-9 whitespace-nowrap rounded border border-amber-400/35 bg-slate-950/80 px-2 py-0.5 font-mono-num text-[10px] font-semibold tracking-wide text-amber-300">
                  {hud.scopeRangeMeters !== null ? `${hud.scopeRangeMeters} m · ` : ''}
                  {hud.gameMode === 'air_combat' ? '[O] VISEUR AÉRIEN' : '[O] VISEUR AIR-SOL'}
                </div>
              )}

            {/* Hitmarker X */}
            {hud.hitMarkerKind !== 'none' && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Crosshair
                  className={`h-7 w-7 rotate-45 ${
                    hud.hitMarkerKind === 'elim'
                      ? 'text-rose-500'
                      : hud.hitMarkerKind === 'shield'
                        ? 'text-sky-400'
                        : 'text-amber-300'
                  }`}
                />
              </div>
            )}
          </div>

          {/* Reload indicator */}
          {hud.isReloading && !hud.activeVehicleKind && (
            <div className="absolute top-[56%] flex flex-col items-center gap-1 rounded-md border border-white/15 bg-slate-950/85 px-3 py-1.5">
              <span className="text-[11px] font-medium text-amber-300">Rechargement</span>
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-amber-400 transition-all duration-75"
                  style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Interaction Prompt */}
          {hud.interactionPrompt && !hud.activeVehicleKind && (
            <div className="absolute top-[63%] flex items-center gap-2.5 rounded-lg border border-amber-400/45 bg-slate-950/90 px-3.5 py-2 shadow-lg">
              <span className="flex h-6 w-6 items-center justify-center rounded border border-amber-400/60 bg-amber-500/20 font-mono-num text-xs font-bold text-amber-300">
                {hud.interactionPrompt.keyHint}
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-white">
                  {hud.interactionPrompt.label}
                </span>
                {hud.interactionPrompt.sublabel && (
                  <span className="text-[11px] text-slate-400">
                    {hud.interactionPrompt.sublabel}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* BOTTOM ROW */}
      <div className="relative flex items-end justify-between gap-4">
        {/* Bottom-Left: Shield & Health Bars */}
        <div className="flex w-72 flex-col gap-2 rounded-xl border border-white/15 bg-slate-950/85 p-3.5">
          {/* Shield */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-sky-300">
                <Shield className="h-3.5 w-3.5" /> Bouclier
              </span>
              <span className="font-mono-num font-bold text-sky-300">
                {hud.shield} / {hud.maxShield}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-md bg-slate-800">
              <div
                className="h-full bg-sky-400 transition-all duration-100"
                style={{ width: `${Math.max(0, Math.min(100, (hud.shield / hud.maxShield) * 100))}%` }}
              />
            </div>
          </div>

          {/* Health */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-semibold text-slate-100">
                Points de vie
                {hud.isCrouching && (
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                    Accroupi
                  </span>
                )}
              </span>
              <span className="font-mono-num font-bold text-white">
                {hud.hp} / {hud.maxHp}
              </span>
            </div>
            <div className="h-3.5 w-full overflow-hidden rounded-md bg-slate-800">
              <div
                className={`h-full transition-all duration-100 ${hpColor}`}
                style={{ width: `${Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))}%` }}
              />
            </div>
          </div>

          {/* Fuel Cans (hidden in air_combat and no_vehicles) */}
          {hud.gameMode !== 'air_combat' && hud.gameMode !== 'no_vehicles' && (
            <div className="flex items-center justify-between border-t border-white/10 pt-1.5 text-xs">
              <span className="flex items-center gap-1.5 font-medium text-amber-300">
                <Fuel className="h-3.5 w-3.5" /> Bidons d’essence
              </span>
              <span className="font-mono-num font-semibold text-slate-200">
                {hud.fuelCans} / 3
                {hud.fuelCans > 0 && hud.activeVehicleKind && (
                  <span className="ml-1.5 text-[10px] text-amber-300">[R]</span>
                )}
              </span>
            </div>
          )}
        </div>

        {/* Bottom-Right: Weapon Slots & Controls */}
        <div className="flex flex-col items-end gap-2">
          {hud.gameMode !== 'air_combat' && activeSlot && activeSpec && (
            <div className="flex items-baseline gap-2.5 rounded-lg border border-white/15 bg-slate-950/85 px-3.5 py-2">
              <span className="text-xs font-medium text-slate-300">
                {activeSpec.name}
              </span>
              <span className="text-xs text-slate-500">·</span>
              <span
                className="text-xs font-semibold"
                style={{ color: RARITY_COLORS[activeSlot.rarity] }}
              >
                {RARITY_LABELS[activeSlot.rarity]}
              </span>
              <span className="text-xs text-slate-500">·</span>
              <span className="font-mono-num text-lg font-bold text-white">
                {activeSlot.ammo}
                <span className="text-xs font-normal text-slate-400"> / {activeSlot.maxAmmo}</span>
              </span>
            </div>
          )}

          {hud.gameMode !== 'air_combat' && (
            <div className="flex items-center gap-2">
              {[0, 1, 2].map((idx) => {
                const slot = hud.inventory[idx];
                const isSelected = hud.activeSlot === idx;
                const spec = slot ? WEAPON_SPECS[slot.id] : null;
                const rColor = slot ? RARITY_COLORS[slot.rarity] : '#334155';

                return (
                  <div
                    key={idx}
                    className={`flex h-16 w-28 flex-col justify-between rounded-lg border px-2.5 py-2 transition-colors ${
                      isSelected
                        ? 'border-amber-400 bg-slate-900/95'
                        : 'border-white/15 bg-slate-950/85 opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono-num font-bold text-slate-400">{idx + 1}</span>
                      {slot && (
                        <span
                          className="h-1.5 w-6 rounded-full"
                          style={{ backgroundColor: rColor }}
                        />
                      )}
                    </div>
                    {slot && spec ? (
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="truncate text-xs font-semibold text-white">
                          {spec.shortName}
                        </span>
                        <span className="font-mono-num text-xs font-bold text-amber-300">
                          {slot.ammo}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-500">Vide</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="text-[11px] text-slate-300/90 bg-slate-950/75 px-3 py-1 rounded border border-white/10">
            {hud.gameMode === 'air_combat'
              ? 'Cockpit · Souris / Q·D Piloter · Z/S Vitesse · Espace/C Altitude · M Moteur · Clic G Lasers · Clic D Missile Autoguidé (10s blocage · 15s récup.)'
              : `ZQSD / WASD déplacer · Espace sauter / bus / planeur · C accroupir · Shift / U sprinter · O / Clic D viseur ·${hud.autoAimAllowed ? ' I recalibrage ·' : ''} Clic G tirer · E coffre / objet / véhicule · R recharger`}
          </div>
        </div>
      </div>
    </div>
  );
}
