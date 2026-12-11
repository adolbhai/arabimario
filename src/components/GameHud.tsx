import { ArrowLeft, ArrowRight, ArrowUp, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  showTouchControls: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onTouchInput: (btn: 'left' | 'right' | 'jump', pressed: boolean) => void;
}

export function GameHud({
  hud,
  muted,
  showTouchControls,
  onToggleMute,
  onPause,
  onRestart,
  onTouchInput,
}: GameHudProps) {
  const bindTouch = (btn: 'left' | 'right' | 'jump') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      onTouchInput(btn, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onTouchInput(btn, false);
    },
    onPointerCancel: () => onTouchInput(btn, false),
    onPointerLeave: () => onTouchInput(btn, false),
  });

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2 sm:p-4">
      {/* Top Perimeter HUD */}
      <div className="flex items-start justify-between gap-1.5 sm:gap-2 w-full">
        {/* Top-Left: Hearts + Lives + World */}
        <div className="flex flex-col gap-0.5 sm:gap-1 bg-slate-950/80 border border-white/15 rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 shadow-lg min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-0.5 sm:gap-1" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
              {Array.from({ length: hud.maxHp }).map((_, i) => {
                const full = i < hud.hp;
                return (
                  <svg key={i} viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true">
                    <path
                      d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                      fill={full ? '#f43f5e' : '#334155'}
                      stroke="#0f172a"
                      strokeWidth="2"
                    />
                  </svg>
                );
              })}
            </div>
            <span className="text-[11px] sm:text-xs font-mono-num font-bold text-slate-200 pl-1 border-l border-white/15">
              x{hud.lives}
            </span>
          </div>
          <div className="text-[10px] sm:text-xs font-display font-semibold text-amber-300 leading-none truncate max-w-[112px] sm:max-w-none">
            World {hud.levelIndex + 1} · {hud.levelName}
          </div>
        </div>

        {/* Top-Center: Coins, Gems, Score, Progress */}
        <div className="flex items-center gap-2 sm:gap-5 bg-slate-950/80 border border-white/15 rounded-xl px-2.5 py-1.5 sm:px-3.5 sm:py-2 shadow-lg shrink-0">
          <div className="flex items-center gap-1 sm:gap-1.5" aria-label={`Coins ${hud.coins}`}>
            <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" fill="#facc15" stroke="#854d0e" strokeWidth="2" />
              <rect x="10.2" y="7" width="3.6" height="10" rx="1" fill="#fef9c3" />
            </svg>
            <span className="font-mono-num font-bold text-xs sm:text-base text-white">
              {hud.coins}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5" aria-label={`Star Gems ${hud.gems} of ${hud.totalGems}`}>
            <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true">
              <polygon
                points="12,2 21,12 12,22 3,12"
                fill="#38bdf8"
                stroke="#0c4a6e"
                strokeWidth="2"
              />
            </svg>
            <span className="font-mono-num font-bold text-xs sm:text-base text-sky-200">
              {hud.gems}/{hud.totalGems}
            </span>
          </div>

          <div className="hidden sm:flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 leading-none">Score</span>
            <span className="font-mono-num font-bold text-base text-amber-300 leading-tight">
              {Math.round(hud.score)}
            </span>
          </div>

          {/* Goal progress bar */}
          <div className="hidden md:flex flex-col gap-1 w-24">
            <div className="flex justify-between text-[10px] text-slate-400 leading-none">
              <span>Goal</span>
              <span className="font-mono-num">{Math.round(hud.progressRatio * 100)}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-transform duration-100 origin-left"
                style={{ transform: `scaleX(${hud.progressRatio})` }}
              />
            </div>
          </div>
        </div>

        {/* Top-Right: Utility Icon Buttons */}
        <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-slate-950/85 hover:bg-slate-800 border border-white/15 flex items-center justify-center text-white shadow cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart level"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-slate-950/85 hover:bg-slate-800 border border-white/15 flex items-center justify-center text-white shadow cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 text-sky-300" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause game"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-slate-950/85 hover:bg-slate-800 border border-white/15 flex items-center justify-center text-white shadow cursor-pointer"
          >
            <Pause className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
          </button>
        </div>
      </div>

      {/* Bottom Touch Controls (Mobile-friendly Left, Right, Jump buttons) */}
      {showTouchControls && (
        <div className="flex items-end justify-between w-full pb-2 px-1">
          <div className="flex items-center gap-3 pointer-events-auto">
            <button
              type="button"
              aria-label="Move Left"
              {...bindTouch('left')}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-950/75 active:bg-amber-400 active:text-slate-950 border-2 border-white/25 text-white flex items-center justify-center shadow-xl touch-none select-none cursor-pointer"
            >
              <ArrowLeft className="w-7 h-7" />
            </button>
            <button
              type="button"
              aria-label="Move Right"
              {...bindTouch('right')}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-950/75 active:bg-amber-400 active:text-slate-950 border-2 border-white/25 text-white flex items-center justify-center shadow-xl touch-none select-none cursor-pointer"
            >
              <ArrowRight className="w-7 h-7" />
            </button>
          </div>

          <div className="pointer-events-auto">
            <button
              type="button"
              aria-label="Jump"
              {...bindTouch('jump')}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-amber-400/90 active:bg-amber-300 border-4 border-slate-950 text-slate-950 font-display font-bold flex flex-col items-center justify-center shadow-xl touch-none select-none cursor-pointer"
            >
              <ArrowUp className="w-7 h-7 stroke-[2.75]" />
              <span className="text-[10px] leading-none tracking-wide">JUMP</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
