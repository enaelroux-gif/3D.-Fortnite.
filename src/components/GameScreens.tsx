import { Car, Check, Crosshair, Crown, Download, Lock, Plane, Play, RotateCcw, ShieldAlert, SlidersHorizontal, Sparkles, UserCheck, Users } from 'lucide-react';
import {
  AIR_COMBAT_BOT_OPTIONS,
  AIRPLANE_CLASSES,
  BATTLE_ROYALE_BOT_OPTIONS,
  CHARACTER_SKINS,
  GAME_MODES,
  type AirplaneVariant,
  type BotCountOption,
  type CharacterSkinId,
  type GameMode,
  type GraphicsQuality,
  type LastMatchResult,
} from '../game/types';

function getBotOptionsForMode(mode: GameMode): { value: BotCountOption; label: string; tag?: string }[] {
  if (mode === 'air_combat') {
    return AIR_COMBAT_BOT_OPTIONS.map((value) => ({
      value,
      label: `${value} bots`,
      tag: value >= 400 ? '×3' : undefined,
    }));
  }
  return BATTLE_ROYALE_BOT_OPTIONS.map((value) => ({
    value,
    label: value === 0 ? 'Sans bots' : `${value} bots`,
  }));
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

function CharacterEmblem({ skinId }: { skinId: CharacterSkinId }) {
  if (skinId === 'valkyrie_prime') {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-12 w-12 shrink-0 rounded-xl border border-purple-400/50 bg-slate-950 p-1"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="valkPearl" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="valkPlasma" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9333ea" />
            <stop offset="50%" stopColor="#e879f9" />
            <stop offset="100%" stopColor="#9333ea" />
          </linearGradient>
        </defs>
        {/* Golden swept Valkyrie wings */}
        <path d="M18 22 L4 8 L10 26 L18 28 Z" fill="#fbbf24" />
        <path d="M46 22 L60 8 L54 26 L46 28 Z" fill="#fbbf24" />
        {/* Pearl aero helmet */}
        <path
          d="M20 17 C20 9, 44 9, 44 17 L45 29 C45 34, 39 36, 32 36 C25 36, 19 34, 19 29 Z"
          fill="url(#valkPearl)"
          stroke="#fbbf24"
          strokeWidth="1.2"
        />
        {/* Crown gem & plasma violet visor */}
        <polygon points="32,11 35,16 32,20 29,16" fill="#c084fc" />
        <path d="M21 21 L32 25 L43 21 L42 27 L32 29.5 L22 27 Z" fill="url(#valkPlasma)" />
        {/* Pearl & gold cuirass */}
        <path d="M12 41 L21 36 L43 36 L52 41 L47 59 L17 59 Z" fill="url(#valkPearl)" />
        <path d="M21 37 L32 45 L43 37" fill="none" stroke="#fbbf24" strokeWidth="2.4" strokeLinecap="round" />
        <polygon points="32,44 36,49 32,54 28,49" fill="#c084fc" />
      </svg>
    );
  }

  if (skinId === 'f1_racer') {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-12 w-12 shrink-0 rounded-xl border border-rose-500/45 bg-slate-950 p-1"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="f1Helmet" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#991b1b" />
          </linearGradient>
          <linearGradient id="f1Visor" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="50%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
        </defs>
        {/* HANS carbon collar */}
        <path d="M15 39 C15 32, 49 32, 49 39 L45 46 L19 46 Z" fill="#18181b" stroke="#52525b" strokeWidth="1.1" />
        {/* Aero F1 helmet + white stripe */}
        <path
          d="M20 18 C20 9, 44 9, 44 18 L45 29 C45 34, 39 36, 32 36 C25 36, 19 34, 19 29 Z"
          fill="url(#f1Helmet)"
          stroke="#ffffff"
          strokeWidth="1.2"
        />
        <path d="M29.5 11 L34.5 11 L33.5 19 L30.5 19 Z" fill="#f8fafc" />
        {/* Carbon Zylon brow + gold iridium visor */}
        <path d="M21 19.5 L43 19.5 L42.5 22 L21.5 22 Z" fill="#111827" />
        <path d="M21.5 22 L42.5 22 L41.5 28 L32 29.5 L22.5 28 Z" fill="url(#f1Visor)" />
        {/* Red & white GP suit + 6-point harness + silver cam-lock */}
        <path d="M13 41 L21 37 L43 37 L51 41 L47 59 L17 59 Z" fill="#dc2626" />
        <path d="M22 38 L25 59 L28 59 L25 38 Z" fill="#f8fafc" />
        <path d="M42 38 L39 59 L36 59 L39 38 Z" fill="#f8fafc" />
        <path d="M25 37 L29 58 M39 37 L35 58" stroke="#18181b" strokeWidth="2.6" />
        <circle cx="32" cy="49" r="3.2" fill="#e2e8f0" stroke="#18181b" strokeWidth="1" />
      </svg>
    );
  }

  if (skinId === 'apex_phantom') {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-12 w-12 shrink-0 rounded-xl border border-cyan-400/35 bg-slate-950 p-1"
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
        {/* Crimson tactical cloak */}
        <path d="M12 36 L5 60 L28 58 L28 38 Z" fill="#be123c" />
        {/* Swept cyber-katana horn blades */}
        <path d="M23 15 L14 4 L27 12 Z" fill="#fbbf24" />
        <path d="M41 15 L50 4 L37 12 Z" fill="#fbbf24" />
        {/* Sculpted samurai-cyber helmet */}
        <path
          d="M21 16 C21 9, 43 9, 43 16 L45 28 C45 33, 39 36, 32 36 C25 36, 19 33, 19 28 Z"
          fill="url(#phantomArmor)"
          stroke="#fbbf24"
          strokeWidth="1.3"
        />
        {/* Sharp dual-slant cyber V-visor */}
        <path d="M22 20 L32 24.5 L42 20 L41 24.5 L32 28.5 L23 24.5 Z" fill="url(#phantomVisor)" />
        {/* Armored chest & pauldrons */}
        <path d="M12 41 L20 35 L44 35 L52 41 L47 59 L17 59 Z" fill="url(#phantomArmor)" stroke="#334155" strokeWidth="1.2" />
        <path d="M12 40 L21 35 L23 41 L14 44 Z" fill="#fbbf24" opacity="0.9" />
        <path d="M52 40 L43 35 L41 41 L50 44 Z" fill="#fbbf24" opacity="0.9" />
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

function AirplaneEmblem({ variant }: { variant: AirplaneVariant }) {
  if (variant === 'stealth_black') {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-12 w-12 shrink-0 rounded-xl border border-cyan-400/50 bg-slate-950 p-1"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="stealthBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
        </defs>
        <line x1="27" y1="53" x2="27" y2="61" stroke="#22d3ee" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
        <line x1="37" y1="53" x2="37" y2="61" stroke="#22d3ee" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
        <polygon points="32,4 37,19 59,41 55,48 41,44 38,56 32,51 26,56 23,44 9,48 5,41 27,19" fill="url(#stealthBody)" stroke="#22d3ee" strokeWidth="1.4" />
        <polygon points="32,9 35,23 32,29 29,23" fill="#0891b2" stroke="#67e8f9" strokeWidth="0.7" />
        <line x1="15" y1="39" x2="26" y2="27" stroke="#22d3ee" strokeWidth="0.9" opacity="0.55" />
        <line x1="49" y1="39" x2="38" y2="27" stroke="#22d3ee" strokeWidth="0.9" opacity="0.55" />
      </svg>
    );
  }
  if (variant === 'jet_red') {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-12 w-12 shrink-0 rounded-xl border border-rose-400/50 bg-slate-950 p-1"
        aria-hidden="true"
      >
        <line x1="28" y1="52" x2="28" y2="61" stroke="#fb923c" strokeWidth="3" strokeLinecap="round" />
        <line x1="36" y1="52" x2="36" y2="61" stroke="#fb923c" strokeWidth="3" strokeLinecap="round" />
        {/* Wingtip missiles */}
        <line x1="7" y1="34" x2="7" y2="48" stroke="#f8fafc" strokeWidth="1.9" strokeLinecap="round" />
        <line x1="57" y1="34" x2="57" y2="48" stroke="#f8fafc" strokeWidth="1.9" strokeLinecap="round" />
        {/* Forward swept canards */}
        <polygon points="32,16 44,23 41,26 32,22 23,26 20,23" fill="#dc2626" stroke="#fca5a5" strokeWidth="0.7" />
        {/* Main swept wings + crimson stripes */}
        <polygon points="32,24 57,39 55,44 36,39 36,48 45,54 43,57 32,52 21,57 19,54 28,48 28,39 9,44 7,39" fill="#f8fafc" stroke="#b91c1c" strokeWidth="1.2" />
        <polygon points="32,4 36,24 35,54 32,56 29,54 28,24" fill="#b91c1c" />
        <ellipse cx="32" cy="18" rx="2.5" ry="5.5" fill="#fde047" stroke="#78350f" strokeWidth="0.6" />
        <line x1="32" y1="24" x2="32" y2="52" stroke="#fde047" strokeWidth="0.9" opacity="0.7" />
      </svg>
    );
  }
  if (variant === 'bush_gold') {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-12 w-12 shrink-0 rounded-xl border border-amber-400/55 bg-slate-950 p-1"
        aria-hidden="true"
      >
        <line x1="32" y1="53" x2="32" y2="61" stroke="#fbbf24" strokeWidth="3.2" strokeLinecap="round" />
        {/* Spinning prop arc */}
        <line x1="17" y1="8" x2="47" y2="8" stroke="#fde047" strokeWidth="2.6" strokeLinecap="round" />
        {/* Wingtip speed pods */}
        <rect x="4" y="29" width="3.5" height="10" rx="1.75" fill="#d97706" />
        <rect x="56.5" y="29" width="3.5" height="10" rx="1.75" fill="#d97706" />
        {/* Broad rounded aerobatic wings */}
        <path d="M32 21 L57 29 Q60 33 56 38 L35 34 L35 48 L44 54 L42 57 L32 53 L22 57 L20 54 L29 48 L29 34 L8 38 Q4 33 7 29 Z" fill="#fef3c7" stroke="#d97706" strokeWidth="1.4" />
        {/* Gold fuselage */}
        <polygon points="32,8 36,21 35,53 32,56 29,53 28,21" fill="#d97706" stroke="#fde68a" strokeWidth="0.7" />
        <ellipse cx="32" cy="21" rx="2.6" ry="4.8" fill="#0f172a" />
      </svg>
    );
  }
  if (variant === 'interceptor_emerald') {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-12 w-12 shrink-0 rounded-xl border border-emerald-400/50 bg-slate-950 p-1"
        aria-hidden="true"
      >
        <line x1="27" y1="53" x2="27" y2="61" stroke="#34d399" strokeWidth="3" strokeLinecap="round" />
        <line x1="37" y1="53" x2="37" y2="61" stroke="#34d399" strokeWidth="3" strokeLinecap="round" />
        {/* Luminous wingtip laser rails */}
        <line x1="6" y1="31" x2="6" y2="49" stroke="#6ee7b7" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="58" y1="31" x2="58" y2="49" stroke="#6ee7b7" strokeWidth="2.4" strokeLinecap="round" />
        {/* Swept arrow emerald wings */}
        <polygon points="32,20 57,38 55,44 37,39 39,52 46,56 44,58 32,52 20,58 18,56 25,52 27,39 9,44 7,38" fill="#059669" stroke="#6ee7b7" strokeWidth="1.2" />
        {/* Triple vertical tail booms */}
        <line x1="23" y1="43" x2="23" y2="55" stroke="#a7f3d0" strokeWidth="1.8" />
        <line x1="41" y1="43" x2="41" y2="55" stroke="#a7f3d0" strokeWidth="1.8" />
        {/* Titanium fuselage */}
        <polygon points="32,5 36,22 35,54 32,57 29,54 28,22" fill="#cbd5e1" stroke="#065f46" strokeWidth="0.7" />
        <ellipse cx="32" cy="18" rx="2.4" ry="5" fill="#064e3b" stroke="#6ee7b7" strokeWidth="0.8" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-12 w-12 shrink-0 rounded-xl border border-sky-400/50 bg-slate-950 p-1"
      aria-hidden="true"
    >
      <line x1="28" y1="53" x2="28" y2="61" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
      <line x1="36" y1="53" x2="36" y2="61" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
      <line x1="7" y1="34" x2="7" y2="48" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="57" y1="34" x2="57" y2="48" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
      <polygon points="32,22 57,39 55,44 36,39 36,49 45,55 43,58 32,53 21,58 19,55 28,49 28,39 9,44 7,39" fill="#e2e8f0" stroke="#1d4ed8" strokeWidth="1.3" />
      <polygon points="32,5 36,23 35,54 32,57 29,54 28,23" fill="#1d4ed8" stroke="#fbbf24" strokeWidth="0.6" />
      <ellipse cx="32" cy="18" rx="2.4" ry="5.2" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="0.6" />
    </svg>
  );
}

interface MainMenuProps {
  gameMode: GameMode;
  characterSkin: CharacterSkinId;
  airplaneVariant: AirplaneVariant;
  botCount: BotCountOption;
  autoAim: boolean;
  quality: GraphicsQuality;
  sensitivity: number;
  lastMatchResult: LastMatchResult | null;
  onGameModeChange: (mode: GameMode) => void;
  onCharacterSkinChange: (skin: CharacterSkinId) => void;
  onAirplaneVariantChange: (variant: AirplaneVariant) => void;
  onBotCountChange: (count: BotCountOption) => void;
  onAutoAimChange: (enabled: boolean) => void;
  onQualityChange: (q: GraphicsQuality) => void;
  onSensitivityChange: (val: number) => void;
  onStart: () => void;
}

export function MainMenu({
  gameMode,
  characterSkin,
  airplaneVariant,
  botCount,
  autoAim,
  quality,
  sensitivity,
  lastMatchResult,
  onGameModeChange,
  onCharacterSkinChange,
  onAirplaneVariantChange,
  onBotCountChange,
  onAutoAimChange,
  onQualityChange,
  onSensitivityChange,
  onStart,
}: MainMenuProps) {
  const activeSkin =
    CHARACTER_SKINS.find((s) => s.id === characterSkin) ?? CHARACTER_SKINS[0];
  const activePlane =
    AIRPLANE_CLASSES.find((a) => a.id === airplaneVariant) ?? AIRPLANE_CLASSES[0];
  const isAirOnly = gameMode === 'air_combat';
  const isNoVehicles = gameMode === 'no_vehicles';

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-gradient-to-r from-slate-950/10 via-slate-950/45 to-slate-950/85 p-4 sm:p-6 md:justify-end md:pr-8 lg:pr-12">
      {/* Live 3D Hero Showcase Badge on the left side (desktop) */}
      <div className="pointer-events-none hidden md:flex fixed bottom-7 left-8 z-20 flex-col gap-1 rounded-xl border border-white/15 bg-slate-950/85 px-4 py-3 shadow-xl">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
          <Sparkles className="h-3.5 w-3.5" />
          Aperçu 3D en direct
        </div>
        <div className="font-display text-xl font-bold text-white leading-tight">
          {isAirOnly ? (
            <>
              {activePlane.name} · <span className="text-sky-400">{activePlane.role}</span>
            </>
          ) : (
            <>
              {activeSkin.name} · <span className="text-amber-400">{activeSkin.role}</span>
            </>
          )}
        </div>
        <div className="text-xs text-slate-300">
          {isAirOnly
            ? `${activePlane.maxHp} PV · Vitesse ${Math.round(activePlane.boostSpeed * 3.6)} km/h · Prêt au décollage`
            : 'Modèle prêt pour le saut du bus volant'}
        </div>
      </div>

      <div className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/94 shadow-2xl">
        <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-5 sm:p-7">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-amber-400">
              <span>{isAirOnly ? 'Combat Aérien 3D' : 'Battle Royale 3D'}</span>
              <span aria-hidden="true">·</span>
              <span>{botCount === 0 ? 'Vol libre' : `${botCount} ${isAirOnly ? 'Avions IA' : 'Bots IA'}`}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Plane className="h-3.5 w-3.5" />
                {isAirOnly ? (
                  'Avions uniquement'
                ) : (
                  <>
                    Avions, Hélicos, Bateaux &
                    <Car className="h-3.5 w-3.5" />
                    Voitures
                  </>
                )}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              HORIZON ROYALE
            </h1>
            <p className="max-w-xl text-xs sm:text-sm leading-relaxed text-slate-300">
              {isAirOnly
                ? `Démarrez directement en plein vol aux commandes d’un avion dans un ciel infini parsemé de nuages et de morceaux de terre flottants${botCount >= 400 ? ' (carte agrandie ×3)' : ''} — et affrontez ${botCount} avions IA avec radar avant/arrière et missile autoguidé.`
                : isNoVehicles
                  ? `Choisissez votre combattant, sautez du bus volant et survivez sur l’île entièrement à pied — sans voitures, F1, hélicos, bateaux ni avions — face à ${botCount === 0 ? 'le terrain en solo' : `jusqu’à ${botCount} bots IA`}.`
                  : `Choisissez votre combattant, sautez du bus volant, pilotez avions, hélicoptères, bateaux et voitures, et affrontez ${botCount === 0 ? 'le terrain en solo' : `jusqu’à ${botCount} bots IA`}.`}
            </p>
          </div>

          {/* Game mode selector */}
          <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-slate-900/75 p-3.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Plane className="h-3.5 w-3.5 text-sky-400" />
              Mode de jeu
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {GAME_MODES.map((m) => {
                const selected = gameMode === m.id;
                const airCard = m.id === 'air_combat';
                const footCard = m.id === 'no_vehicles';
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onGameModeChange(m.id)}
                    className={`flex flex-col gap-1 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                      selected
                        ? airCard
                          ? 'border-sky-400 bg-sky-950/55 ring-1 ring-sky-400/75'
                          : footCard
                            ? 'border-emerald-400 bg-emerald-950/50 ring-1 ring-emerald-400/75'
                            : 'border-amber-400 bg-amber-950/45 ring-1 ring-amber-400/75'
                        : 'border-white/10 bg-slate-950/75 hover:border-white/25 hover:bg-slate-900/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-white leading-none">
                        {m.label}
                      </span>
                      {selected && (
                        <Check
                          className={`h-4 w-4 ${
                            airCard
                              ? 'text-sky-300'
                              : footCard
                                ? 'text-emerald-300'
                                : 'text-amber-300'
                          }`}
                        />
                      )}
                    </div>
                    <span className="text-[11px] leading-snug text-slate-400">
                      {m.description}
                    </span>
                  </button>
                );
              })}
            </div>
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

          {/* Mode 2: 5 Airplane Models OR Mode 1: Character Skins */}
          {isAirOnly ? (
            <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-slate-900/75 p-3.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                  <Plane className="h-3.5 w-3.5 text-sky-400" />
                  Choix de l’avion (5 modèles)
                </span>
                <span className="text-[11px] text-slate-400">
                  Cliquez pour changer l’avion 3D
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {AIRPLANE_CLASSES.map((plane) => {
                  const selected = airplaneVariant === plane.id;
                  return (
                    <button
                      key={plane.id}
                      type="button"
                      onClick={() => onAirplaneVariantChange(plane.id)}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-sky-400 bg-sky-950/50 ring-1 ring-sky-400/75'
                          : 'border-white/10 bg-slate-950/75 hover:border-white/25 hover:bg-slate-900/90'
                      }`}
                    >
                      <AirplaneEmblem variant={plane.id} />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-display text-base font-bold text-white leading-none truncate">
                            {plane.name}
                          </span>
                          <span
                            className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                              selected
                                ? 'bg-sky-400/20 text-sky-200 border border-sky-400/50'
                                : 'bg-slate-800 text-slate-300 border border-white/10'
                            }`}
                          >
                            {selected && <Check className="h-2.5 w-2.5" />}
                            {plane.badge}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-sky-300 truncate">
                          {plane.role}
                        </span>
                        <span className="text-[10px] leading-snug text-slate-400">
                          {plane.description}
                        </span>
                        <div className="mt-1 flex items-center gap-2 font-mono-num text-[10px] text-slate-300">
                          <span>PV {plane.maxHp}</span>
                          <span aria-hidden="true">·</span>
                          <span>Vit. {Math.round(plane.boostSpeed * 3.6)} km/h</span>
                          <span aria-hidden="true">·</span>
                          <span>Agil. {plane.agilityRating}/5</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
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
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {CHARACTER_SKINS.map((skin) => {
                  const selected = characterSkin === skin.id;
                  const isPhantom = skin.id === 'apex_phantom';
                  const isF1 = skin.id === 'f1_racer';
                  const isValkyrie = skin.id === 'valkyrie_prime';
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => onCharacterSkinChange(skin.id)}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        selected
                          ? isValkyrie
                            ? 'border-purple-400 bg-purple-950/45 ring-1 ring-purple-400/75'
                            : isF1
                              ? 'border-rose-400 bg-rose-950/45 ring-1 ring-rose-400/75'
                              : isPhantom
                                ? 'border-cyan-400 bg-cyan-950/45 ring-1 ring-cyan-400/70'
                                : 'border-sky-400 bg-sky-950/45 ring-1 ring-sky-400/70'
                          : 'border-white/10 bg-slate-950/75 hover:border-white/25 hover:bg-slate-900/90'
                      }`}
                    >
                      <CharacterEmblem skinId={skin.id} />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-display text-base font-bold text-white leading-none truncate">
                            {skin.name}
                          </span>
                          <span
                            className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                              isValkyrie
                                ? 'bg-purple-500/25 text-purple-200 border border-purple-400/50'
                                : isF1
                                  ? 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
                                  : isPhantom
                                    ? 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/40'
                                    : 'bg-slate-800 text-slate-300 border border-white/10'
                            }`}
                          >
                            {selected && <Check className="h-2.5 w-2.5" />}
                            {skin.badge}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-semibold truncate ${
                            isValkyrie
                              ? 'text-purple-300'
                              : isF1
                                ? 'text-rose-300'
                                : isPhantom
                                  ? 'text-amber-300'
                                  : 'text-sky-300'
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
          )}

          {/* Bot mode (Mode 2 hides auto-aim selector) */}
          <div className={`grid grid-cols-1 gap-3 ${isAirOnly ? '' : 'sm:grid-cols-2'}`}>
            <div className="flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/75 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                  <Users className="h-3.5 w-3.5 text-sky-400" />
                  Nombre de bots
                </span>
                {isAirOnly && (
                  <span className="text-[10px] font-semibold text-emerald-300">
                    {botCount >= 400 ? 'Carte ×3 active' : '400+ = Carte ×3'}
                  </span>
                )}
              </div>
              <div
                className={`grid gap-1.5 rounded-lg bg-slate-950 p-1 ${
                  isAirOnly ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-3'
                }`}
              >
                {getBotOptionsForMode(gameMode).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onBotCountChange(opt.value)}
                    className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      botCount === opt.value
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {opt.label}
                    {opt.tag && (
                      <span
                        className={`ml-1 text-[10px] font-bold ${
                          botCount === opt.value ? 'text-slate-900' : 'text-emerald-300'
                        }`}
                      >
                        {opt.tag}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {!isAirOnly && (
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
            )}
          </div>

          {/* Controls grid */}
          {isAirOnly ? (
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-slate-900/80 p-3.5 text-xs sm:grid-cols-3">
              <div>
                <div className="font-semibold text-white">Pilotage Cockpit</div>
                <div className="text-slate-400">Souris / Q·D Piloter · Z/S Vitesse · Espace Monter · C/Ctrl Piqué</div>
              </div>
              <div>
                <div className="font-semibold text-white">Lasers & Missile Auto</div>
                <div className="text-slate-400">Clic G Lasers avant (&lt; 100 m) · Clic D Missile autoguidé (10s blocage · 15s récup.)</div>
              </div>
              <div>
                <div className="font-semibold text-white">Manœuvres & Turbo</div>
                <div className="text-slate-400">X Boucle verticale · V Virage 180° en hauteur · Shift/U Turbo · M Moteur</div>
              </div>
            </div>
          ) : isNoVehicles ? (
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
                <div className="font-semibold text-white">Combat à pied</div>
                <div className="text-slate-400">E ouvrir coffre/ramasser · R recharger · 1/2/3 armes</div>
              </div>
            </div>
          ) : (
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
          )}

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

        </div>

        <div className="shrink-0 border-t border-white/10 bg-slate-950/98 px-5 py-3.5 sm:px-7">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onStart}
              className="flex flex-1 items-center justify-center gap-2.5 rounded-xl bg-amber-500 px-6 py-3.5 font-display text-2xl font-bold tracking-wide text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <Play className="h-6 w-6 fill-current" />
              {isAirOnly
                ? `LANCER LE VOL (${activePlane.name.toUpperCase()})`
                : `LANCER LA PARTIE (${activeSkin.name.toUpperCase()})`}
            </button>
            <a
              href={`${import.meta.env.BASE_URL}horizon-royale.zip`}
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
  gameMode: GameMode;
  characterSkin: CharacterSkinId;
  airplaneVariant: AirplaneVariant;
  botCount: BotCountOption;
  autoAimAllowed: boolean;
  autoAimEnabled: boolean;
  quality: GraphicsQuality;
  sensitivity: number;
  onGameModeChange: (mode: GameMode) => void;
  onCharacterSkinChange: (skin: CharacterSkinId) => void;
  onAirplaneVariantChange: (variant: AirplaneVariant) => void;
  onBotCountChange: (count: BotCountOption) => void;
  onQualityChange: (q: GraphicsQuality) => void;
  onSensitivityChange: (val: number) => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnToMenu: () => void;
}

export function PauseModal({
  gameMode,
  characterSkin,
  airplaneVariant,
  botCount,
  autoAimAllowed,
  autoAimEnabled,
  quality,
  sensitivity,
  onGameModeChange,
  onCharacterSkinChange,
  onAirplaneVariantChange,
  onBotCountChange,
  onQualityChange,
  onSensitivityChange,
  onResume,
  onRestart,
  onReturnToMenu,
}: PauseModalProps) {
  const isAirOnly = gameMode === 'air_combat';

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/75 p-6">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/95 p-7 shadow-2xl">
        <h2 className="font-display text-3xl font-bold text-white">PARTIE EN PAUSE</h2>
        <p className="mt-1 text-xs text-slate-400">
          {isAirOnly
            ? 'Ajustez vos réglages ou recommencez avec un autre mode ou avion.'
            : 'Ajustez vos réglages ou recommencez avec un autre mode ou personnage.'}
        </p>

        <div className="mt-5 flex flex-col gap-4 rounded-xl border border-white/10 bg-slate-900/70 p-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-200">
              Mode de jeu (prochaine partie)
            </span>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950 p-1">
              {GAME_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onGameModeChange(m.id)}
                  className={`rounded-md px-1.5 py-1.5 text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    gameMode === m.id
                      ? m.id === 'air_combat'
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : m.id === 'no_vehicles'
                          ? 'bg-emerald-500 text-slate-950 font-semibold'
                          : 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.shortLabel}
                </button>
              ))}
            </div>
          </div>
          {!isAirOnly && (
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
          )}

          {isAirOnly ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-slate-200">
                Avion (prochaine partie)
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950 p-1">
                {AIRPLANE_CLASSES.map((plane) => (
                  <button
                    key={plane.id}
                    type="button"
                    onClick={() => onAirplaneVariantChange(plane.id)}
                    className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      airplaneVariant === plane.id
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {plane.name}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-slate-200">
                Personnage (prochaine partie)
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950 p-1">
                {CHARACTER_SKINS.map((skin) => (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => onCharacterSkinChange(skin.id)}
                    className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      characterSkin === skin.id
                        ? skin.id === 'valkyrie_prime'
                          ? 'bg-purple-500 text-white font-semibold'
                          : skin.id === 'f1_racer'
                            ? 'bg-rose-500 text-white font-semibold'
                            : skin.id === 'apex_phantom'
                              ? 'bg-cyan-400 text-slate-950 font-semibold'
                              : 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {skin.name} · {skin.id === 'f1_racer' ? 'F1' : skin.id === 'valkyrie_prime' ? 'Valkyrie' : skin.role.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-200">
                Nombre de bots (prochaine partie)
              </span>
              {gameMode === 'air_combat' && (
                <span className="text-[10px] font-semibold text-emerald-300">
                  {botCount >= 400 ? 'Carte ×3' : '400+ = ×3'}
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950 p-1">
              {getBotOptionsForMode(gameMode).map((opt) => (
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
                  {opt.value === 0 ? '0 bot' : `${opt.value} bots`}
                  {opt.tag && (
                    <span
                      className={`ml-1 text-[9px] font-bold ${
                        botCount === opt.value ? 'text-slate-900' : 'text-emerald-300'
                      }`}
                    >
                      {opt.tag}
                    </span>
                  )}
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
