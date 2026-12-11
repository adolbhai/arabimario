import { Info, Map, Play, Settings } from 'lucide-react';

interface MainMenuProps {
  onPlay: () => void;
  onOpenLevelSelect: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  totalStars: number;
  maxStars: number;
}

export const MENU_HERO_IMAGE = '/assets/aistudio/file_00000000eaf08211bcbc4aa7d4403773_f0cd5d77.png';

export function MainMenu({
  onPlay,
  onOpenLevelSelect,
  onOpenSettings,
  onOpenAbout,
  totalStars,
  maxStars,
}: MainMenuProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none bg-gradient-to-r from-slate-950/75 via-slate-950/25 to-transparent">
      <main className="flex-1 flex flex-col md:flex-row items-center justify-between max-w-6xl w-full mx-auto px-6 md:px-12 py-6 md:py-10 gap-6">
        {/* Left Zone: Title Emblem & 4 Main Menu Actions */}
        <section className="flex flex-col items-center md:items-start text-center md:text-left max-w-md w-full pointer-events-auto z-10">
          {/* Bespoke Inline SVG Title Lockup */}
          <div className="mb-3 select-none">
            <svg
              viewBox="0 0 420 118"
              className="w-[300px] sm:w-[370px] md:w-[410px] h-auto drop-shadow-[0_6px_14px_rgba(15,23,42,0.75)]"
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

          <p className="text-slate-100 text-sm sm:text-base font-medium mb-5 max-w-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
            Run, leap, and conquer five vibrant 3D worlds from lush meadows to volcanic peaks.
            {totalStars > 0 && (
              <span className="ml-2 text-amber-300 font-semibold font-mono-num">
                · {totalStars}/{maxStars} Gems
              </span>
            )}
          </p>

          {/* Primary + Secondary Menu Buttons */}
          <div className="flex flex-col gap-3 w-full max-w-xs">
            <button
              type="button"
              data-start="true"
              onClick={onPlay}
              className="group flex items-center justify-center gap-3 w-full py-3.5 px-6 rounded-xl bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-slate-950 font-display font-bold text-xl tracking-wide shadow-[0_6px_0_#b45309,0_12px_24px_rgba(0,0,0,0.45)] transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
            >
              <Play className="w-6 h-6 fill-slate-950 shrink-0" aria-hidden="true" />
              <span>PLAY</span>
            </button>

            <button
              type="button"
              onClick={onOpenLevelSelect}
              className="flex items-center justify-center gap-2.5 w-full py-3 px-5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border-2 border-slate-600/80 text-white font-display font-semibold text-base tracking-wide shadow-lg transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap"
            >
              <Map className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>LEVEL SELECT</span>
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onOpenSettings}
                className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border-2 border-slate-600/80 text-white font-display font-semibold text-sm tracking-wide shadow-lg transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap"
              >
                <Settings className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>SETTINGS</span>
              </button>

              <button
                type="button"
                onClick={onOpenAbout}
                className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border-2 border-slate-600/80 text-white font-display font-semibold text-sm tracking-wide shadow-lg transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap"
              >
                <Info className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>ABOUT</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Zone: Main Menu Character Artwork (Image 1 - Standing with crossed arms) */}
        <section className="relative flex items-end justify-center h-[230px] sm:h-[320px] md:h-[460px] lg:h-[540px] w-full md:w-[46%] pointer-events-none">
          {/* Subtle glowing platform halo behind the hero */}
          <div
            aria-hidden="true"
            className="absolute bottom-4 w-56 sm:w-72 h-14 rounded-full bg-amber-400/35 border-2 border-amber-300/60 shadow-[0_0_40px_rgba(250,204,21,0.45)]"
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
      <footer className="pb-4 px-6 text-center pointer-events-none">
        <p className="text-xs sm:text-sm font-medium text-slate-200/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          A / D or Arrows Move · Space Jump · Esc Pause · Enter to Start
        </p>
      </footer>
    </div>
  );
}
