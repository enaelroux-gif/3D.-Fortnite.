import { Car, Check, Crosshair, Crown, Download, Lock, Plane, Play, RotateCcw, ShieldAlert, SlidersHorizontal, Sparkles, UserCheck, Users } from 'lucide-react';
import {
  CHARACTER_SKINS,
  type BotCountOption,
  type CharacterSkinId,
  type GraphicsQuality,
  type LastMatchResult,
} from '../game/types';

const BOT_COUNT_OPTIONS: { value: BotCountOption; label: string }[] = [
  { value: 0, label: 'Sans bots' },
  { value: 25, label: '25 bots' },
  { value: 50, label: '50 bots' },
  { value: 75, label: '75 bots' },
];

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

function CharacterEmblem({ skinId }: { skinId: CharacterSkinId }) {
  if (skinId === 'apex_phantom') {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-14 w-14 shrink-0 rounded-xl border border-cyan-400/35 bg-slate-950 p-1"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="phantomArmor" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#090d16" />
          </linearGradient>
          <linearGradient id="phantomVisor" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#06b6d4" />
            <stop offset="50%" stopColor="#67e8f9" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        {/* Crimson half-cape */}
        <path d="M12 36 L6 60 L28 58 L28 38 Z" fill="#b91c1c" />
        {/* Aero fins */}
        <path d="M22 14 L18 5 L25 11 Z" fill="#fbbf24" />
        <path d="M42 14 L46 5 L39 11 Z" fill="#fbbf24" />
        {/* Sculpted helmet */}
        <path
          d="M21 16 C21 9, 43 9, 43 16 L45 28 C45 33, 39 36, 32 36 C25 36, 19 33, 19 28 Z"
          fill="url(#phantomArmor)"
          stroke="#fbbf24"
          strokeWidth="1.4"
        />
        {/* Glowing neon cyan visor */}
        <path d="M22 21 L32 23.5 L42 21 L41 26 L32 28 L23 26 Z" fill="url(#phantomVisor)" />
        {/* Armored chest & pauldrons */}
        <path d="M12 41 L20 35 L44 35 L52 41 L47 59 L17 59 Z" fill="url(#phantomArmor)" stroke="#334155" strokeWidth="1.2" />
        <path d="M12 40 L21 35 L23 41 L14 44 Z" fill="#fbbf24" opacity="0.85" />
        <path d="M52 40 L43 35 L41 41 L50 44 Z" fill="#fbbf24" opacity="0.85" />
        {/* Sternum arc core */}
        <polygon points="32,41 37,46 32,51 27,46" fill="#22d3ee" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      className="h-14 w-14 shrink-0 rounded-xl border border-sky-400/30 bg-slate-950 p-1"
      aria-hidden="true"
    >
      {/* Head & hair */}
      <circle cx="32" cy="22" r="10.5" fill="#f1c7a6" />
      <path d="M21 20 C22 10, 42 9, 43 20 C39 15, 25 15, 21 20 Z" fill="#1e293b" />
      {/* Tactical headset */}
      <rect x="20" y="19" width="3" height="7" rx="1.5" fill="#38bdf8" />
      <rect x="41" y="19" width="3" height="7" rx="1.5" fill="#38bdf8" />
      {/* Bomber cobalt jacket */}
      <path d="M14 40 L21 34 L43 34 L50 40 L47 59 L17 59 Z" fill="#2563eb" />
      {/* Inner amber tee / collar */}
      <path d="M26 34 L38 34 L35 58 L29 58 Z" fill="#f8fafc" />
      <path d="M24 34 L32 40 L40 34" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

interface MainMenuProps {
  characterSkin: CharacterSkinId;
  botCount: BotCountOption;
  autoAim: boolean;
  quality: GraphicsQuality;
  sensitivity: number;
  lastMatchResult: LastMatchResult | null;
  onCharacterSkinChange: (skin: CharacterSkinId) => void;
  onBotCountChange: (count: BotCountOption) => void;
  onAutoAimChange: (enabled: boolean) => void;
  onQualityChange: (q: GraphicsQuality) => void;
  onSensitivityChange: (val: number) => void;
  onStart: () => void;
}

export function MainMenu({
  characterSkin,
  botCount,
  autoAim,
  quality,
  sensitivity,
  lastMatchResult,
  onCharacterSkinChange,
  onBotCountChange,
  onAutoAimChange,
  onQualityChange,
  onSensitivityChange,
  onStart,
}: MainMenuProps) {
  const activeSkin =
    CHARACTER_SKINS.find((s) => s.id === characterSkin) ?? CHARACTER_SKINS[0];

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-gradient-to-r from-slate-950/10 via-slate-950/45 to-slate-950/85 p-4 sm:p-6 md:justify-end md:pr-8 lg:pr-12">
      {/* Live 3D Hero Showcase Badge on the left side (desktop) */}
      <div className="pointer-events-none hidden md:flex fixed bottom-7 left-8 z-20 flex-col gap-1 rounded-xl border border-white/15 bg-slate-950/85 px-4 py-3 shadow-xl">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
          <Sparkles className="h-3.5 w-3.5" />
          Aperçu 3D en direct
        </div>
        <div className="font-display text-xl font-bold text-white leading-tight">
          {activeSkin.name} · <span className="text-amber-400">{activeSkin.role}</span>
        </div>
        <div className="text-xs text-slate-300">
          Modèle prêt pour le saut du bus volant
        </div>
      </div>

      <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/94 p-5 sm:p-7 shadow-2xl">
        <div className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-amber-400">
              <span>Battle Royale 3D</span>
              <span aria-hidden="true">·</span>
              <span>{botCount === 0 ? 'Exploration libre' : `${botCount} Bots IA`}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Plane className="h-3.5 w-3.5" />
                Avions, Hélicos, Bateaux &
                <Car className="h-3.5 w-3.5" />
                Voitures
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              HORIZON ROYALE
            </h1>
            <p className="max-w-xl text-xs sm:text-sm leading-relaxed text-slate-300">
              Choisissez votre combattant, sautez du bus volant, pilotez avions, hélicoptères, bateaux et voitures, et affrontez {botCount === 0 ? 'le terrain en solo' : `jusqu’à ${botCount} bots IA`}.
            </p>
          </div>

          {lastMatchResult && (
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 ${
                lastMatchResult.victory
                  ? 'border-amber-400/50 bg-amber-500/15'
                  : 'border-rose-400/35 bg-slate-900/90'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                    lastMatchResult.victory
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-400'
                      : 'border-rose-400/40 bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {lastMatchResult.victory ? (
                    <Crown className="h-4 w-4" />
                  ) : (
                    <ShieldAlert className="h-4 w-4" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span
                    className={`font-display text-base font-bold leading-tight ${
                      lastMatchResult.victory ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    {lastMatchResult.victory ? 'VICTOIRE ROYALE !' : 'FIN DE PARTIE'}
                  </span>
                  <span className="text-xs text-slate-300">
                    Top #{lastMatchResult.stats.placement} / {lastMatchResult.stats.totalCombatants} · Survie{' '}
                    <span className="font-mono-num">{formatDuration(lastMatchResult.stats.survivalTimeSec)}</span>
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-4 text-right font-mono-num text-xs">
                <div>
                  <div className="text-slate-400">Élim.</div>
                  <div className="text-base font-bold text-amber-400">
                    {lastMatchResult.stats.eliminations}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Dégâts</div>
                  <div className="text-base font-bold text-white">
                    {lastMatchResult.stats.damageDealt}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Character selector */}
          <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-slate-900/75 p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <UserCheck className="h-3.5 w-3.5 text-cyan-400" />
                Choix du personnage
              </span>
              <span className="text-[11px] text-slate-400">
                Cliquez pour changer l’aperçu 3D
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {CHARACTER_SKINS.map((skin) => {
                const selected = characterSkin === skin.id;
                const isPhantom = skin.id === 'apex_phantom';
                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => onCharacterSkinChange(skin.id)}
                    className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      selected
                        ? isPhantom
                          ? 'border-cyan-400 bg-cyan-950/45 ring-1 ring-cyan-400/70'
                          : 'border-sky-400 bg-sky-950/45 ring-1 ring-sky-400/70'
                        : 'border-white/10 bg-slate-950/75 hover:border-white/25 hover:bg-slate-900/90'
                    }`}
                  >
                    <CharacterEmblem skinId={skin.id} />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-base font-bold text-white leading-none">
                          {skin.name}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            isPhantom
                              ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/40'
                              : 'bg-slate-800 text-slate-300 border border-white/10'
                          }`}
                        >
                          {selected && <Check className="h-2.5 w-2.5" />}
                          {skin.badge}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-semibold ${
                          isPhantom ? 'text-amber-300' : 'text-sky-300'
                        }`}
                      >
                        {skin.role}
                      </span>
                      <span className="text-[11px] leading-snug text-slate-400">
                        {skin.description}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bot mode & Start-only Auto-Recalibration selector */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/75 p-3.5">
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                <Users className="h-3.5 w-3.5 text-sky-400" />
                Nombre de bots
              </span>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-950 p-1">
                {BOT_COUNT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onBotCountChange(opt.value)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      botCount === opt.value
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/75 p-3.5">
              <div className="flex flex-col gap-0.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                  <Crosshair className="h-3.5 w-3.5 text-emerald-400" />
                  Recalibrage auto vers l’adversaire
                </span>
                <span className="text-[11px] text-slate-400">
                  Activé au départ · Touche I pour couper/remettre en jeu
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-950 p-1">
                <button
                  type="button"
                  onClick={() => onAutoAimChange(false)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    !autoAim
                      ? 'bg-slate-700 text-white font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Désactivé
                </button>
                <button
                  type="button"
                  onClick={() => onAutoAimChange(true)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    autoAim
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Activé
                </button>
              </div>
            </div>
          </div>

          {/* Controls grid */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-slate-900/80 p-3.5 text-xs sm:grid-cols-3">
            <div>
              <div className="font-semibold text-white">Bus & Déplacement</div>
              <div className="text-slate-400">Espace sauter/planeur · ZQSD/WASD · Shift / U sprint</div>
            </div>
            <div>
              <div className="font-semibold text-white">Caméra & Combat</div>
              <div className="text-slate-400">Souris · Clic G tirer · O / Clic D viseur · I recalibrage</div>
            </div>
            <div>
              <div className="font-semibold text-white">Véhicules & Essence</div>
              <div className="text-slate-400">E avion/hélico/bateau/voiture · R bidon · Clic G/D armes</div>
            </div>
          </div>

          {/* Settings */}
          <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-slate-900/60 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1.5">
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
                Profil graphique
              </span>
              <div className="flex items-center gap-1.5 rounded-lg bg-slate-950 p-1">
                <button
                  type="button"
                  onClick={() => onQualityChange('imac_optimized')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    quality === 'imac_optimized'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Optimisé iMac i5
                </button>
                <button
                  type="button"
                  onClick={() => onQualityChange('high')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    quality === 'high'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Haute Qualité
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 sm:w-52">
              <div className="flex items-center justify-between text-xs text-slate-200">
                <span className="font-medium">Sensibilité souris</span>
                <span className="font-mono-num text-amber-400">{sensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.4"
                max="2.2"
                step="0.1"
                value={sensitivity}
                onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
                className="accent-amber-500 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onStart}
              className="flex flex-1 items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-6 py-3.5 font-display text-2xl font-bold tracking-wide text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <Play className="h-6 w-6 fill-current" />
              LANCER LA PARTIE ({activeSkin.name.toUpperCase()})
            </button>
            <a
              href="/horizon-royale.zip"
              download="horizon-royale.zip"
              className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-900 px-4 py-3.5 text-xs font-semibold text-slate-200 hover:border-amber-400/50 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap"
              title="Télécharger le code source du jeu en fichier ZIP"
            >
              <Download className="h-4 w-4 text-amber-400" />
              Télécharger (.zip)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps {
  characterSkin: CharacterSkinId;
  botCount: BotCountOption;
  autoAimAllowed: boolean;
  autoAimEnabled: boolean;
  quality: GraphicsQuality;
  sensitivity: number;
  onCharacterSkinChange: (skin: CharacterSkinId) => void;
  onBotCountChange: (count: BotCountOption) => void;
  onQualityChange: (q: GraphicsQuality) => void;
  onSensitivityChange: (val: number) => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnToMenu: () => void;
}

export function PauseModal({
  characterSkin,
  botCount,
  autoAimAllowed,
  autoAimEnabled,
  quality,
  sensitivity,
  onCharacterSkinChange,
  onBotCountChange,
  onQualityChange,
  onSensitivityChange,
  onResume,
  onRestart,
  onReturnToMenu,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/75 p-6">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-950/95 p-7 shadow-2xl">
        <h2 className="font-display text-3xl font-bold text-white">PARTIE EN PAUSE</h2>
        <p className="mt-1 text-xs text-slate-400">
          Ajustez vos réglages ou recommencez avec un autre personnage.
        </p>

        <div className="mt-5 flex flex-col gap-4 rounded-xl border border-white/10 bg-slate-900/70 p-4">
          <div className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2 text-xs">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Lock className="h-3.5 w-3.5 text-slate-400" />
              Recalibrage auto
            </span>
            <span
              className={`font-semibold ${
                !autoAimAllowed
                  ? 'text-slate-400'
                  : autoAimEnabled
                    ? 'text-emerald-400'
                    : 'text-amber-300'
              }`}
            >
              {!autoAimAllowed
                ? 'Désactivé (verrouillé)'
                : autoAimEnabled
                  ? 'Actif ([I] en jeu)'
                  : 'Coupé ([I] en jeu)'}
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-200">
              Personnage (prochaine partie)
            </span>
            <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-950 p-1">
              {CHARACTER_SKINS.map((skin) => (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => onCharacterSkinChange(skin.id)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    characterSkin === skin.id
                      ? skin.id === 'apex_phantom'
                        ? 'bg-cyan-400 text-slate-950 font-semibold'
                        : 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {skin.name} · {skin.role.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-200">
              Nombre de bots (prochaine partie)
            </span>
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-slate-950 p-1">
              {BOT_COUNT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onBotCountChange(opt.value)}
                  className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    botCount === opt.value
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.value === 0 ? '0 bot' : `${opt.value}`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-200">Profil graphique</span>
            <div className="flex items-center gap-1.5 rounded-lg bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => onQualityChange('imac_optimized')}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  quality === 'imac_optimized'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Optimisé iMac i5
              </button>
              <button
                type="button"
                onClick={() => onQualityChange('high')}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  quality === 'high'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Haute Qualité
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs text-slate-200">
              <span>Sensibilité souris</span>
              <span className="font-mono-num text-amber-400">{sensitivity.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.4"
              max="2.2"
              step="0.1"
              value={sensitivity}
              onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
              className="accent-amber-500 cursor-pointer"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            Reprendre la partie
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Recommencer une partie
          </button>
          <button
            type="button"
            onClick={onReturnToMenu}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-5 py-2.5 text-xs font-medium text-slate-300 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer"
          >
            Menu principal
          </button>
        </div>
      </div>
    </div>
  );
}
