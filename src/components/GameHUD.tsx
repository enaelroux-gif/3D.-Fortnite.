import { Car, Crosshair, Fan, Fuel, Pause, Plane, Power, Shield, Ship, Skull, Users, Volume2, VolumeX } from 'lucide-react';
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
  const isAirOpticalSight =
    hud.isAiming &&
    (hud.activeVehicleKind === 'airplane' || hud.activeVehicleKind === 'helicopter');
  const hideStandardReticle = isSniperScope || isBoatMegaScope || isAirOpticalSight;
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
        {/* Top-Left: Minimap & Zone Status */}
        <div className="flex flex-col gap-2">
          <Minimap
            playerX={hud.playerX}
            playerZ={hud.playerZ}
            playerYaw={hud.playerYaw}
            storm={hud.storm}
            dropState={hud.dropState}
            busLine={hud.busLine}
          />
          <div className="rounded-lg border border-white/15 bg-slate-950/85 px-3 py-2 text-xs">
            <div className="flex items-center justify-between gap-3 text-slate-200 font-medium">
              <span className="truncate max-w-[115px]">{hud.poiName}</span>
              <span className="font-mono-num text-amber-400 font-semibold">
                {hud.storm.isShrinking ? 'Rétrécit' : `Zone ${hud.storm.phase}`} · {formatTimer(hud.storm.phaseTimer)}
              </span>
            </div>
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
              VISEUR AIR-SOL · CANONS 20MM · ALT {hud.altitude} m
            </div>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded border border-amber-400/45 bg-slate-950/90 px-3 py-1 font-mono-num text-[11px] font-semibold tracking-wider text-sky-200">
              <span>
                SOL / CIBLE : {hud.scopeRangeMeters !== null ? `${hud.scopeRangeMeters} m` : '--- m'}
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-amber-300">
                {hud.autoAimLocked ? 'VERROUILLÉ · [O] QUITTER' : '[CLIC G] 20MM · [CLIC D] ROQUETTES · [O] QUITTER'}
              </span>
            </div>
          </div>
        </div>
      )}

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

        const vFuel = hud.vehicleFuel ?? 0;
        const vMaxFuel = hud.vehicleMaxFuel ?? 100;
        const fPct = vMaxFuel > 0 ? Math.max(0, Math.min(100, (vFuel / vMaxFuel) * 100)) : 0;
        const isLowFuel = fPct > 0 && fPct <= 20;
        const isEmptyFuel = fPct <= 0;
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

              <div className="grid w-full grid-cols-2 gap-3">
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

                {hud.vehicleFuel !== null && hud.vehicleMaxFuel !== null && (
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
                        {vFuel}%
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

              {hud.isRefueling ? (
                <div className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                  {hud.gasStationName ?? 'Station-service'} · Ravitaillement en cours
                </div>
              ) : hud.fuelCans > 0 && vFuel < vMaxFuel ? (
                <div className="rounded-md border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-[11px] font-medium text-amber-200">
                  [R] Utiliser un bidon (+50% essence · {hud.fuelCans} dispo)
                </div>
              ) : null}

              {hud.vehicleHasWeapons && (
                <div className="flex w-full items-center justify-between gap-3 rounded-md border border-white/10 bg-slate-900/75 px-3 py-1.5 text-[11px]">
                  {hud.vehicleHasRockets ? (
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
                  ? 'Z/S Accélérer/Freiner · Q/D Virage · Espace Monter · C Descendre · M Moteur · O Viseur Air-Sol · Clic G/D Armes · E Quitter'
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
                  [O] VISEUR AIR-SOL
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

          {/* Fuel Cans */}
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
        </div>

        {/* Bottom-Right: Weapon Slots & Controls */}
        <div className="flex flex-col items-end gap-2">
          {activeSlot && activeSpec && (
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

          <div className="text-[11px] text-slate-300/90 bg-slate-950/75 px-3 py-1 rounded border border-white/10">
            ZQSD / WASD déplacer · Espace sauter / bus / planeur · C accroupir · Shift / U sprinter · O / Clic D viseur ·{hud.autoAimAllowed ? ' I recalibrage ·' : ''} Clic G tirer · E coffre / objet / véhicule · R recharger
          </div>
        </div>
      </div>
    </div>
  );
}
