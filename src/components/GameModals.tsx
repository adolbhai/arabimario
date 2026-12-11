import { ArrowRight, Home, Play, RotateCcw, Settings, Trophy } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { HudSnapshot } from '../game/types';

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onMainMenu: () => void;
}

export function PauseModal({ hud, onResume, onRestart, onOpenSettings, onMainMenu }: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80 pointer-events-auto"
    >
      <div className="w-full max-w-sm rounded-2xl bg-slate-900 border-2 border-slate-700 p-5 sm:p-6 shadow-2xl text-center max-h-[92vh] overflow-y-auto">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-1">
          World {hud.levelIndex + 1} · {hud.levelName}
        </p>
        <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mb-4">Paused</h2>

        <div className="grid grid-cols-2 gap-3 mb-5 bg-slate-950/70 rounded-xl p-3 border border-slate-800 font-mono-num">
          <div>
            <p className="text-[11px] text-slate-400">Score</p>
            <p className="text-lg font-bold text-white">{Math.round(hud.score)}</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">Star Gems</p>
            <p className="text-lg font-bold text-sky-300">
              {hud.gems}/{hud.totalGems}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-lg cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" aria-hidden="true" />
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-display font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Restart Level
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-display font-semibold cursor-pointer"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            Settings
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-display font-semibold cursor-pointer"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  hud: HudSnapshot;
  onNextLevel: () => void;
  onReplay: () => void;
  onMainMenu: () => void;
}

export function VictoryModal({ hud, onNextLevel, onReplay, onMainMenu }: VictoryModalProps) {
  const hasNext = hud.levelIndex < LEVELS.length - 1;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Level Complete"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80 pointer-events-auto"
    >
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-amber-400/70 p-5 sm:p-6 shadow-2xl text-center max-h-[92vh] overflow-y-auto">
        <div className="w-12 h-12 sm:w-14 sm:h-14 mx-auto mb-2.5 rounded-2xl bg-amber-400/15 border border-amber-400/50 flex items-center justify-center">
          <Trophy className="w-7 h-7 sm:w-8 sm:h-8 text-amber-300" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300 mb-1">
          World {hud.levelIndex + 1} Cleared
        </p>
        <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mb-4">{hud.levelName} Complete!</h2>

        <div className="grid grid-cols-3 gap-2.5 mb-6 bg-slate-950/80 rounded-xl p-3.5 border border-slate-800 font-mono-num">
          <div>
            <p className="text-[11px] text-slate-400">Score</p>
            <p className="text-lg font-bold text-amber-300">{Math.round(hud.score)}</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">Gems</p>
            <p className="text-lg font-bold text-sky-300">
              {hud.gems}/{hud.totalGems}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">Time</p>
            <p className="text-lg font-bold text-white">{Math.round(hud.elapsedSec)}s</p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {hasNext ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextLevel}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-lg cursor-pointer"
            >
              <span>Next World</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onReplay}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-lg cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
              Play Again
            </button>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-display font-semibold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Replay
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-display font-semibold text-sm cursor-pointer"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  hud: HudSnapshot;
  onRetry: () => void;
  onMainMenu: () => void;
}

export function GameOverModal({ hud, onRetry, onMainMenu }: GameOverModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Over"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/85 pointer-events-auto"
    >
      <div className="w-full max-w-sm rounded-2xl bg-slate-900 border-2 border-rose-500/60 p-5 sm:p-6 shadow-2xl text-center max-h-[92vh] overflow-y-auto">
        <p className="text-xs font-semibold uppercase tracking-wider text-rose-400 mb-1">
          {hud.defeatReason || 'Adventure Paused'}
        </p>
        <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mb-4">Game Over</h2>

        <div className="grid grid-cols-3 gap-2 mb-6 bg-slate-950/80 rounded-xl p-3 border border-slate-800 font-mono-num">
          <div>
            <p className="text-[11px] text-slate-400">Progress</p>
            <p className="text-base font-bold text-white">{Math.round(hud.progressRatio * 100)}%</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">Coins</p>
            <p className="text-base font-bold text-amber-300">{hud.coins}</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">Score</p>
            <p className="text-base font-bold text-sky-300">{Math.round(hud.score)}</p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRetry}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-lg cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
            Try Again
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-display font-semibold cursor-pointer"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
