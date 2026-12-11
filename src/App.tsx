import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { GameHud } from './components/GameHud';
import { GameOverModal, PauseModal, VictoryModal } from './components/GameModals';
import { LevelSelectModal } from './components/LevelSelectModal';
import { MainMenu } from './components/MainMenu';
import { SettingsModal } from './components/SettingsModal';
import { GameEngine } from './game/GameEngine';
import { LEVELS } from './game/levels';
import { GameScreenState, GameSettings, HudSnapshot, SaveData } from './game/types';

const SETTINGS_KEY = 'wonderstride_settings_v1';
const SAVE_KEY = 'wonderstride_save_v1';

const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 0.45,
  sfxVolume: 0.75,
  quality: 'auto',
  touchControls: 'auto',
};

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      musicVolume:
        typeof parsed.musicVolume === 'number' ? parsed.musicVolume : DEFAULT_SETTINGS.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : DEFAULT_SETTINGS.sfxVolume,
      quality:
        parsed.quality === 'auto' ||
        parsed.quality === 'high' ||
        parsed.quality === 'medium' ||
        parsed.quality === 'low'
          ? parsed.quality
          : DEFAULT_SETTINGS.quality,
      touchControls:
        parsed.touchControls === 'auto' ||
        parsed.touchControls === 'on' ||
        parsed.touchControls === 'off'
          ? parsed.touchControls
          : DEFAULT_SETTINGS.touchControls,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SaveData;
  } catch {
    return {};
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [activeModal, setActiveModal] = useState<'none' | 'levels' | 'settings' | 'about'>('none');
  const [muted, setMuted] = useState(false);
  const [isTouchViewport, setIsTouchViewport] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [portraitTipDismissed, setPortraitTipDismissed] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    screen: 'title',
    levelIndex: 0,
    levelName: LEVELS[0].name,
    theme: LEVELS[0].theme,
    hp: 3,
    maxHp: 3,
    lives: 3,
    coins: 0,
    totalCoins: LEVELS[0].coins.filter((c) => !c.isGem).length,
    gems: 0,
    totalGems: LEVELS[0].coins.filter((c) => c.isGem).length,
    score: 0,
    elapsedSec: 0,
    checkpointReached: false,
    combo: 0,
    progressRatio: 0,
  }));

  const hudRef = useRef(hud);
  hudRef.current = hud;


  // Detect touch/mobile viewport (including mobile landscape) & portrait orientation
  useEffect(() => {
    const check = () => {
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsTouchViewport(hasTouch || w < 960 || h < 540);
      setIsPortraitMobile(h > w && w < 768);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  // Sync document.body.dataset.state as required by game state machine
  useEffect(() => {
    const mapped =
      hud.screen === 'victory' || hud.screen === 'gameover' ? 'gameover' : hud.screen;
    document.body.dataset.state = mapped;
  }, [hud.screen]);

  const handleVictory = useCallback((snapshot: HudSnapshot) => {
    setSaveData((prev) => {
      const existing = prev[snapshot.levelIndex];
      const next: SaveData = {
        ...prev,
        [snapshot.levelIndex]: {
          cleared: true,
          bestScore: Math.max(existing?.bestScore ?? 0, Math.round(snapshot.score)),
          bestCoins: Math.max(existing?.bestCoins ?? 0, snapshot.coins),
          bestGems: Math.max(existing?.bestGems ?? 0, snapshot.gems),
          bestTimeSec:
            existing?.bestTimeSec != null
              ? Math.min(existing.bestTimeSec, Math.round(snapshot.elapsedSec))
              : Math.round(snapshot.elapsedSec),
        },
      };
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handlePauseToggle = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (hudRef.current.screen === 'playing') {
      eng.setScreenState('paused');
    } else if (hudRef.current.screen === 'paused') {
      setActiveModal('none');
      eng.setScreenState('playing');
    }
  }, []);

  const startPlay = useCallback((levelIndex?: number) => {
    const eng = engineRef.current;
    if (!eng) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    setActiveModal('none');
    document.body.dataset.state = 'playing';
    try {
      const orient = screen.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
      };
      if (isTouchViewport && orient?.lock) {
        void orient.lock('landscape').catch(() => {});
      }
    } catch {
      // ignore orientation lock rejections in non-fullscreen browsers
    }
    eng.setScreenState('playing', levelIndex);
  }, [isTouchViewport]);

  const startRef = useRef(startPlay);
  startRef.current = startPlay;
  const victoryRef = useRef(handleVictory);
  victoryRef.current = handleVictory;
  const pauseRef = useRef(handlePauseToggle);
  pauseRef.current = handlePauseToggle;

  // Initialize Three.js WebGL GameEngine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const eng = new GameEngine(container, settings, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onLevelVictory: (snap) => victoryRef.current(snap),
      onPauseToggle: () => pauseRef.current(),
      onStartKeyInTitle: () => startRef.current(0),
    });
    engineRef.current = eng;

    // Support ?autostart=1 query param
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const worldParam = Number(params.get('world') ?? '0');
      const idx = Number.isFinite(worldParam) ? Math.max(0, Math.min(LEVELS.length - 1, worldParam)) : 0;
      document.body.dataset.state = 'playing';
      eng.setScreenState('playing', idx);
    }

    return () => {
      eng.dispose();
      engineRef.current = null;
    };
    // Mount WebGL once cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSettings = (next: GameSettings) => {
    setSettings(next);
    engineRef.current?.updateSettings(next);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const resetProgress = () => {
    setSaveData({});
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
  };

  const handleToggleMute = () => {
    if (!engineRef.current) return;
    setMuted(engineRef.current.toggleMute());
  };

  const handleMainMenu = () => {
    setActiveModal('none');
    engineRef.current?.setScreenState('title', 0);
  };

  const handleSetScreen = (s: GameScreenState, levelIdx?: number) => {
    setActiveModal('none');
    engineRef.current?.setScreenState(s, levelIdx);
  };

  const totalGemsEarned = useMemo(
    () => Object.values(saveData).reduce((sum, p) => sum + (p?.bestGems ?? 0), 0),
    [saveData]
  );
  const maxTotalGems = useMemo(
    () => LEVELS.reduce((sum, l) => sum + l.coins.filter((c) => c.isGem).length, 0),
    []
  );

  const showTouchControls =
    settings.touchControls === 'on' || (settings.touchControls === 'auto' && isTouchViewport);

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={mountRef}
        data-testid="game-canvas-container"
        className="absolute inset-0 w-full h-full"
      />

      {/* Non-blocking Mobile Portrait Tip */}
      {isPortraitMobile && !portraitTipDismissed && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 bg-slate-900/95 border border-amber-400/60 text-amber-100 text-xs font-medium px-3.5 py-2 rounded-xl shadow-xl pointer-events-auto max-w-[90vw]">
          <span>Rotate phone to Landscape for the best view</span>
          <button
            type="button"
            aria-label="Dismiss rotate suggestion"
            onClick={() => setPortraitTipDismissed(true)}
            className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {/* Main Menu Screen */}
      {hud.screen === 'title' && activeModal === 'none' && (
        <MainMenu
          onPlay={() => startPlay(hud.levelIndex)}
          onOpenLevelSelect={() => setActiveModal('levels')}
          onOpenSettings={() => setActiveModal('settings')}
          onOpenAbout={() => setActiveModal('about')}
          totalStars={totalGemsEarned}
          maxStars={maxTotalGems}
          showTouchHint={showTouchControls}
        />
      )}

      {/* Playing HUD */}
      {hud.screen === 'playing' && (
        <GameHud
          hud={hud}
          muted={muted}
          showTouchControls={showTouchControls}
          onToggleMute={handleToggleMute}
          onPause={() => handleSetScreen('paused')}
          onRestart={() => engineRef.current?.restartCurrentLevel()}
          onTouchInput={(btn, pressed) => engineRef.current?.setTouchButton(btn, pressed)}
        />
      )}

      {/* Pause / Victory / Game Over Modals */}
      {hud.screen === 'paused' && activeModal === 'none' && (
        <PauseModal
          hud={hud}
          onResume={() => startPlay()}
          onRestart={() => engineRef.current?.restartCurrentLevel()}
          onOpenSettings={() => setActiveModal('settings')}
          onMainMenu={handleMainMenu}
        />
      )}

      {hud.screen === 'victory' && (
        <VictoryModal
          hud={hud}
          onNextLevel={() => startPlay(Math.min(LEVELS.length - 1, hud.levelIndex + 1))}
          onReplay={() => engineRef.current?.restartCurrentLevel()}
          onMainMenu={handleMainMenu}
        />
      )}

      {hud.screen === 'gameover' && (
        <GameOverModal
          hud={hud}
          onRetry={() => engineRef.current?.restartCurrentLevel()}
          onMainMenu={handleMainMenu}
        />
      )}

      {/* Menu / Pause Sub-Modals */}
      {activeModal === 'levels' && (
        <LevelSelectModal
          saveData={saveData}
          currentLevelIndex={hud.levelIndex}
          onSelectLevel={(idx) => startPlay(idx)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          onChange={updateSettings}
          onResetProgress={resetProgress}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'about' && <AboutModal onClose={() => setActiveModal('none')} />}
    </div>
  );
}
