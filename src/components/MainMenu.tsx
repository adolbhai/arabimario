import { Info, Map, Play, Settings } from 'lucide-react';

interface MainMenuProps {
  onPlay: () => void;
  onOpenLevelSelect: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  totalStars: number;
  maxStars: number;
  showTouchHint: boolean;
}

export const MENU_HERO_IMAGE = '/assets/aistudio/file_00000000eaf08211bcbc4aa7d4403773_f0cd5d77.png';

export function MainMenu({
  onPlay,
  onOpenLevelSelect,
  onOpenSettings,
  onOpenAbout,
  totalStars,
  maxStars,
  showTouchHint,
}: MainMenuProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none bg-gradient-to-r from-slate-950/75 via-slate-950/25 to-transparent overflow-y-auto">
      <main className="flex-1 flex flex-row [@media(max-width:600px)_and_(orientation:portrait)]:flex-col items-center justify-between max-w-6xl w-full mx-auto px-5 sm:px-8 lg:px-12 py-3 sm:py-5 lg:py-10 [@media(max-height:520px)]:py-2 gap-4 lg:gap-6">
        {/* Left Zone: Title Emblem & 4 Main Menu Actions */}
        <section className="flex flex-col items-start [@media(max-width:600px)_and_(orientation:portrait)]:items-center [@media(max-width:600px)_and_(orientation:portrait)]:text-center text-left max-w-md w-[54%] [@media(max-width:600px)_and_(orientation:portrait)]:w-full pointer-events-auto z-10">
          {/* Bespoke Inline SVG Title Lockup */}
          <div className="mb-2 sm:mb-3 [@media(max-height:520px)]:mb-1.5 select-none">
            <svg
              viewBox="0 0 420 118"
              className="w-[230px] sm:w-[300px] lg:w-[410px] [@media(max-height:520px)]:w-[220px] h-auto drop-shadow-[0_6px_14px_rgba(15,23,42,0.75)]"
              role="img"
              aria-label="WonderStride 3D"
            >
              <defs>
                <linearGradient id="wsTitleGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fde047" />
                  <stop offset="55%" stopColor="#facc15" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
              </defs>
              {/* Decorative Emblem Star */}
              <polygon
                points="28,12 34,26 49,27 38,37 41,52 28,44 15,52 18,37 7,27 22,26"
                fill="#facc15"
                stroke="#0f172a"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <text
                x="58"
                y="56"
                fontFamily="Fredoka, sans-serif"
                fontWeight="700"
                fontSize="50"
                fill="url(#wsTitleGrad)"
                stroke="#0f172a"
                strokeWidth="7"
                paintOrder="stroke fill"
                letterSpacing="0.5"
              >
                WonderStride
              </text>
              <rect
                x="60"
                y="72"
                width="172"
                height="32"
                rx="8"
                fill="#0ea5e9"
                stroke="#0f172a"
                strokeWidth="3.5"
              />
              <text
                x="146"
                y="94"
                textAnchor="middle"
                fontFamily="Fredoka, sans-serif"
                fontWeight="700"
                fontSize="18"
                fill="#ffffff"
                letterSpacing="1.4"
              >
                3D ADVENTURE
              </text>
            </svg>
          </div>

          <p className="text-slate-100 text-xs sm:text-sm lg:text-base font-medium mb-3 sm:mb-4 [@media(max-height:520px)]:mb-2 max-w-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
            Run, leap, and conquer five vibrant 3D worlds from lush meadows to volcanic peaks.
            {totalStars > 0 && (
              <span className="ml-2 text-amber-300 font-semibold font-mono-num">
                · {totalStars}/{maxStars} Gems
              </span>
            )}
          </p>

          {/* Primary + Secondary Menu Buttons */}
          <div className="flex flex-col gap-2 sm:gap-2.5 lg:gap-3 w-full max-w-[270px] sm:max-w-xs [@media(max-height:520px)]:gap-1.5">
            <button
              type="button"
              data-start="true"
              onClick={onPlay}
              className="group flex items-center justify-center gap-2.5 w-full py-2.5 sm:py-3 lg:py-3.5 [@media(max-height:520px)]:py-2 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-slate-950 font-display font-bold text-lg sm:text-xl [@media(max-height:520px)]:text-base tracking-wide shadow-[0_5px_0_#b45309,0_10px_20px_rgba(0,0,0,0.45)] transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
            >
              <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-slate-950 shrink-0" aria-hidden="true" />
              <span>PLAY</span>
            </button>

            <button
              type="button"
              onClick={onOpenLevelSelect}
              className="flex items-center justify-center gap-2 w-full py-2 sm:py-2.5 lg:py-3 [@media(max-height:520px)]:py-1.5 px-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border-2 border-slate-600/80 text-white font-display font-semibold text-sm sm:text-base [@media(max-height:520px)]:text-sm tracking-wide shadow-lg transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap"
            >
              <Map className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>LEVEL SELECT</span>
            </button>

            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onOpenSettings}
                className="flex items-center justify-center gap-1.5 py-2 sm:py-2.5 [@media(max-height:520px)]:py-1.5 px-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border-2 border-slate-600/80 text-white font-display font-semibold text-xs sm:text-sm tracking-wide shadow-lg transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap"
              >
                <Settings className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>SETTINGS</span>
              </button>

              <button
                type="button"
                onClick={onOpenAbout}
                className="flex items-center justify-center gap-1.5 py-2 sm:py-2.5 [@media(max-height:520px)]:py-1.5 px-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border-2 border-slate-600/80 text-white font-display font-semibold text-xs sm:text-sm tracking-wide shadow-lg transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap"
              >
                <Info className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>ABOUT</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Zone: Main Menu Character Artwork (Image 1 - Standing with crossed arms) */}
        <section className="relative flex items-end justify-center h-[min(66vh,520px)] [@media(max-height:520px)]:h-[min(74vh,290px)] [@media(max-width:600px)_and_(orientation:portrait)]:h-[240px] w-[44%] [@media(max-width:600px)_and_(orientation:portrait)]:w-full pointer-events-none">
          {/* Subtle glowing platform halo behind the hero */}
          <div
            aria-hidden="true"
            className="absolute bottom-3 w-44 sm:w-56 lg:w-72 h-11 lg:h-14 rounded-full bg-amber-400/35 border-2 border-amber-300/60 shadow-[0_0_40px_rgba(250,204,21,0.45)]"
            style={{ transform: 'perspective(300px) rotateX(62deg)' }}
          />
          <img
            src={MENU_HERO_IMAGE}
            alt="Main adventure character standing ready with crossed arms"
            referrerPolicy="no-referrer"
            className="relative z-10 h-full w-auto max-w-full object-contain drop-shadow-[0_14px_24px_rgba(15,23,42,0.75)]"
          />
        </section>
      </main>

      {/* Clean Single-Line Bottom Control Hint */}
      <footer className="pb-2.5 sm:pb-4 [@media(max-height:520px)]:pb-1.5 px-6 text-center pointer-events-none shrink-0">
        <p className="text-[11px] sm:text-sm font-medium text-slate-200/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          {showTouchHint
            ? 'Landscape Touch Controls (Left · Right · Jump) or PC Keyboard (A/D/Arrows + Space)'
            : 'A / D or Arrows Move · Space Jump · Esc Pause · Enter to Start'}
        </p>
      </footer>
    </div>
  );
}
