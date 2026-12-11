import type React from 'react';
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
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onTouchInput(btn, false);
    },
    onLostPointerCapture: () => {
      onTouchInput(btn, false);
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 [@media(max-height:520px)]:p-2">
      {/* Top Perimeter Landscape HUD */}
      <div className="flex items-start justify-between gap-2 sm:gap-3 w-full">
        {/* Top-Left: Hearts + Lives + World */}
        <div className="flex flex-col gap-0.5 sm:gap-1 bg-slate-950/80 border border-white/15 rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 shadow-lg min-w-0">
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
            <span className="text-[11px] sm:text-xs font-mono-num font-bold text-slate-200 pl-1.5 border-l border-white/15">
              x{hud.lives}
            </span>
          </div>
          <div className="text-[11px] sm:text-xs font-display font-semibold text-amber-300 leading-none truncate">
            World {hud.levelIndex + 1} · {hud.levelName}
          </div>
        </div>

        {/* Top-Center: Coins, Gems, Score, Progress */}
        <div className="flex items-center gap-3 sm:gap-5 bg-slate-950/80 border border-white/15 rounded-xl px-3 sm:px-4 py-1.5 sm:py-2 shadow-lg shrink-0">
          <div className="flex items-center gap-1.5" aria-label={`Coins ${hud.coins}`}>
            <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" fill="#facc15" stroke="#854d0e" strokeWidth="2" />
              <rect x="10.2" y="7" width="3.6" height="10" rx="1" fill="#fef9c3" />
            </svg>
            <span className="font-mono-num font-bold text-sm sm:text-base text-white">
              {hud.coins}
            </span>
          </div>

          <div className="flex items-center gap-1.5" aria-label={`Star Gems ${hud.gems} of ${hud.totalGems}`}>
            <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true">
              <polygon
                points="12,2 21,12 12,22 3,12"
                fill="#38bdf8"
                stroke="#0c4a6e"
                strokeWidth="2"
              />
            </svg>
            <span className="font-mono-num font-bold text-sm sm:text-base text-sky-200">
              {hud.gems}/{hud.totalGems}
            </span>
          </div>

          <div className="flex flex-col items-end">
            <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-slate-400 leading-none">
              Score
            </span>
            <span className="font-mono-num font-bold text-sm sm:text-base text-amber-300 leading-tight">
              {Math.round(hud.score)}
            </span>
          </div>

          {/* Goal progress bar */}
          <div className="hidden sm:flex flex-col gap-1 w-24 md:w-28">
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
        <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
          <button
            type="button"
            tabIndex={-1}
            title="Mute / Unmute (M)"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-950/85 hover:bg-slate-800 border border-white/15 flex items-center justify-center text-white shadow cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="Restart Level (R)"
            aria-label="Restart level"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-950/85 hover:bg-slate-800 border border-white/15 flex items-center justify-center text-white shadow cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 text-sky-300" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="Pause Game (Esc / P)"
            aria-label="Pause game"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-950/85 hover:bg-slate-800 border border-white/15 flex items-center justify-center text-white shadow cursor-pointer"
          >
            <Pause className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
          </button>
        </div>
      </div>

      {/* Bottom Controls: Landscape Mobile Touch Controls OR PC Keyboard Hint */}
      {showTouchControls ? (
        <div className="flex items-end justify-between w-full px-1 sm:px-3 pb-1 sm:pb-2 pointer-events-none select-none">
          {/* Bottom-Left: Left / Right Directional Pads */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Move Left"
              {...bindTouch('left')}
              className="w-16 h-16 sm:w-[74px] sm:h-[74px] [@media(max-height:520px)]:w-14 [@media(max-height:520px)]:h-14 rounded-2xl bg-slate-950/70 active:bg-amber-400/90 active:text-slate-950 border-2 border-white/25 text-white flex items-center justify-center shadow-xl touch-none select-none cursor-pointer"
            >
              <ArrowLeft className="w-7 h-7 sm:w-8 sm:h-8 pointer-events-none" aria-hidden="true" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Move Right"
              {...bindTouch('right')}
              className="w-16 h-16 sm:w-[74px] sm:h-[74px] [@media(max-height:520px)]:w-14 [@media(max-height:520px)]:h-14 rounded-2xl bg-slate-950/70 active:bg-amber-400/90 active:text-slate-950 border-2 border-white/25 text-white flex items-center justify-center shadow-xl touch-none select-none cursor-pointer"
            >
              <ArrowRight className="w-7 h-7 sm:w-8 sm:h-8 pointer-events-none" aria-hidden="true" />
            </button>
          </div>

          {/* Bottom-Right: Primary Jump Action Button */}
          <div className="pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Jump"
              {...bindTouch('jump')}
              className="w-[74px] h-[74px] sm:w-[84px] sm:h-[84px] [@media(max-height:520px)]:w-16 [@media(max-height:520px)]:h-16 rounded-full bg-amber-400/85 active:bg-amber-300 active:scale-95 border-2 border-white/40 text-slate-950 font-display font-bold flex flex-col items-center justify-center shadow-xl touch-none select-none cursor-pointer"
            >
              <ArrowUp className="w-7 h-7 sm:w-8 sm:h-8 pointer-events-none" aria-hidden="true" />
              <span className="text-[10px] leading-none font-bold uppercase tracking-wider pointer-events-none">
                Jump
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex justify-center pb-0.5">
          <p className="text-[11px] font-medium text-slate-200/80 bg-slate-950/55 border border-white/10 rounded-lg px-3 py-1">
            A / D or Left / Right: Move · Space / W / Up: Jump · Esc / P: Pause · R: Restart · M: Mute
          </p>
        </div>
      )}
    </div>
  );
}
