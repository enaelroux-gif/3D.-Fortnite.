import { useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { MainMenu, PauseModal } from './components/GameScreens';
import { BattleRoyaleEngine } from './game/engine';
import {
  AIR_COMBAT_BOT_OPTIONS,
  BATTLE_ROYALE_BOT_OPTIONS,
  type AirplaneVariant,
  type BotCountOption,
  type CharacterSkinId,
  type GameMode,
  type GraphicsQuality,
  type HudSnapshot,
} from './game/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BattleRoyaleEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const [engineNonce, setEngineNonce] = useState<number>(0);
  const [gameMode, setGameMode] = useState<GameMode>('battle_royale');
  const [characterSkin, setCharacterSkin] = useState<CharacterSkinId>('horizon_scout');
  const [airplaneVariant, setAirplaneVariant] = useState<AirplaneVariant>('jet_blue');
  const [botCount, setBotCount] = useState<BotCountOption>(50);
  const [autoAim, setAutoAim] = useState<boolean>(false);
  const [quality, setQuality] = useState<GraphicsQuality>('imac_optimized');
  const [sensitivity, setSensitivity] = useState<number>(1.0);
  const [muted, setMuted] = useState<boolean>(false);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    setInitError(null);
    let engine: BattleRoyaleEngine | null = null;
    try {
      engine = new BattleRoyaleEngine(container, (snapshot) => {
        setHud(snapshot);
      });
      engineRef.current = engine;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Impossible d’initialiser le moteur 3D WebGL.';
      setInitError(message);
      engineRef.current = null;
    }

    return () => {
      if (engine) {
        engine.dispose();
      }
      engineRef.current = null;
    };
  }, [engineNonce]);

  const handleGameModeChange = (mode: GameMode) => {
    setGameMode(mode);
    if (mode === 'air_combat' && !AIR_COMBAT_BOT_OPTIONS.includes(botCount)) {
      setBotCount(100);
      engineRef.current?.setBotCount(100);
    } else if (mode === 'battle_royale' && !BATTLE_ROYALE_BOT_OPTIONS.includes(botCount)) {
      setBotCount(100);
      engineRef.current?.setBotCount(100);
    }
    engineRef.current?.setGameMode(mode);
  };

  const handleCharacterSkinChange = (skin: CharacterSkinId) => {
    setCharacterSkin(skin);
    engineRef.current?.setCharacterSkin(skin);
  };

  const handleAirplaneVariantChange = (variant: AirplaneVariant) => {
    setAirplaneVariant(variant);
    engineRef.current?.setAirplaneVariant(variant);
  };

  const handleBotCountChange = (count: BotCountOption) => {
    setBotCount(count);
    engineRef.current?.setBotCount(count);
  };

  const handleAutoAimChange = (enabled: boolean) => {
    setAutoAim(enabled);
    engineRef.current?.setAutoAim(enabled);
  };

  const handleQualityChange = (q: GraphicsQuality) => {
    setQuality(q);
    engineRef.current?.setQuality(q);
  };

  const handleSensitivityChange = (val: number) => {
    setSensitivity(val);
    engineRef.current?.setSensitivity(val);
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    engineRef.current?.sound.setMuted(next);
  };

  const handleStart = () => {
    engineRef.current?.startNewGame(
      botCount,
      autoAim,
      characterSkin,
      gameMode,
      airplaneVariant,
    );
  };

  const handleReturnToMenu = () => {
    engineRef.current?.returnToMenu();
  };

  const handlePause = () => {
    engineRef.current?.pauseGame();
  };

  const handleResume = () => {
    engineRef.current?.resumeGame();
  };

  const handleRequestLock = () => {
    engineRef.current?.requestPointerLockSafe();
  };

  const handleToggleEngine = () => {
    engineRef.current?.toggleVehicleEngine();
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      {/* Isolated WebGL canvas mount container */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* Styled Loading State before first HUD snapshot */}
      {!hud && !initError && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/92 p-6">
          <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl border border-white/15 bg-slate-900/95 p-7 text-center shadow-2xl">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-amber-500/25 border-t-amber-400" />
            <div>
              <div className="font-display text-2xl font-bold tracking-wide text-white">
                HORIZON ROYALE
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Préparation de l’île 3D et des personnages…
              </p>
            </div>
          </div>
        </div>
      )}

      {/* WebGL Initialization Error Fallback */}
      {initError && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/95 p-6">
          <div className="w-full max-w-md rounded-2xl border border-rose-400/35 bg-slate-900 p-7 text-center shadow-2xl">
            <div className="font-display text-2xl font-bold text-white">
              Erreur d’affichage 3D (WebGL)
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {initError}
            </p>
            <button
              type="button"
              onClick={() => setEngineNonce((n) => n + 1)}
              className="mt-5 w-full rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
            >
              Réessayer le chargement
            </button>
          </div>
        </div>
      )}

      {/* Game HUD & Screens */}
      {hud && hud.phase === 'menu' && (
        <MainMenu
          gameMode={gameMode}
          characterSkin={characterSkin}
          airplaneVariant={airplaneVariant}
          botCount={botCount}
          autoAim={autoAim}
          quality={quality}
          sensitivity={sensitivity}
          lastMatchResult={hud.lastMatchResult}
          onGameModeChange={handleGameModeChange}
          onCharacterSkinChange={handleCharacterSkinChange}
          onAirplaneVariantChange={handleAirplaneVariantChange}
          onBotCountChange={handleBotCountChange}
          onAutoAimChange={handleAutoAimChange}
          onQualityChange={handleQualityChange}
          onSensitivityChange={handleSensitivityChange}
          onStart={handleStart}
        />
      )}

      {hud && hud.phase === 'playing' && (
        <GameHUD
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onRequestLock={handleRequestLock}
          onToggleEngine={handleToggleEngine}
        />
      )}

      {hud && hud.phase === 'paused' && (
        <PauseModal
          gameMode={gameMode}
          characterSkin={characterSkin}
          airplaneVariant={airplaneVariant}
          botCount={botCount}
          autoAimAllowed={hud.autoAimAllowed}
          autoAimEnabled={hud.autoAimEnabled}
          quality={quality}
          sensitivity={sensitivity}
          onGameModeChange={handleGameModeChange}
          onCharacterSkinChange={handleCharacterSkinChange}
          onAirplaneVariantChange={handleAirplaneVariantChange}
          onBotCountChange={handleBotCountChange}
          onQualityChange={handleQualityChange}
          onSensitivityChange={handleSensitivityChange}
          onResume={handleResume}
          onRestart={handleStart}
          onReturnToMenu={handleReturnToMenu}
        />
      )}
    </div>
  );
}
