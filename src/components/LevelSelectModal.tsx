import { Check, Gem, Play, X } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { SaveData, WorldTheme } from '../game/types';

interface LevelSelectModalProps {
  saveData: SaveData;
  currentLevelIndex: number;
  onSelectLevel: (index: number) => void;
  onClose: () => void;
}

const THEME_SWATCH: Record<WorldTheme, { bg: string; border: string; label: string }> = {
  grass: { bg: 'bg-emerald-950/90', border: 'border-emerald-400/60', label: 'World 1' },
  forest: { bg: 'bg-teal-950/90', border: 'border-teal-400/60', label: 'World 2' },
  desert: { bg: 'bg-amber-950/90', border: 'border-amber-400/60', label: 'World 3' },
  snow: { bg: 'bg-sky-950/90', border: 'border-sky-300/60', label: 'World 4' },
  lava: { bg: 'bg-red-950/90', border: 'border-orange-400/60', label: 'World 5' },
};

export function LevelSelectModal({
  saveData,
  currentLevelIndex,
  onSelectLevel,
  onClose,
}: LevelSelectModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Level Select"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/85 pointer-events-auto"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-slate-900 border-2 border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display font-bold text-2xl text-white">Select World</h2>
            <p className="text-xs text-slate-400">Choose any of the 5 fantasy environments to explore</p>
          </div>
          <button
            type="button"
            aria-label="Close Level Select"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {LEVELS.map((lvl) => {
            const prog = saveData[lvl.index];
            const swatch = THEME_SWATCH[lvl.theme];
            const totalGems = lvl.coins.filter((c) => c.isGem).length;
            const isSelected = lvl.index === currentLevelIndex;

            return (
              <button
                key={lvl.index}
                type="button"
                onClick={() => onSelectLevel(lvl.index)}
                className={`text-left rounded-xl p-4 border-2 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-3 ${swatch.bg} ${
                  isSelected ? 'border-amber-400 ring-2 ring-amber-400/40' : swatch.border
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1">
                    <span>{swatch.label}</span>
                    {prog?.cleared && (
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Cleared
                      </span>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-lg text-white leading-tight">{lvl.name}</h3>
                  <p className="text-xs text-slate-300 mt-0.5">{lvl.subtitle}</p>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-200 font-mono-num">
                  <span className="inline-flex items-center gap-1">
                    <Gem className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                    {prog?.bestGems ?? 0}/{totalGems}
                  </span>
                  <span>Best {prog?.bestScore ?? 0}</span>
                  <span className="inline-flex items-center gap-1 font-display font-semibold text-amber-300">
                    <Play className="w-3.5 h-3.5 fill-amber-300" aria-hidden="true" />
                    Go
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
