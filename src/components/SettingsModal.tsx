import { Trash2, Volume2, X } from 'lucide-react';
import { GameSettings, GraphicsQuality, TouchControlsMode } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onChange, onResetProgress, onClose }: SettingsModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 pointer-events-auto"
    >
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border-2 border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 shrink-0">
          <h2 className="font-display font-bold text-xl sm:text-2xl text-white">Settings</h2>
          <button
            type="button"
            aria-label="Close Settings"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex flex-col gap-4">
          {/* Music Volume */}
          <div>
            <div className="flex items-center justify-between text-sm font-semibold mb-1.5">
              <label htmlFor="music-vol" className="flex items-center gap-2 text-slate-200">
                <Volume2 className="w-4 h-4 text-amber-300" aria-hidden="true" />
                Music Volume
              </label>
              <span className="font-mono-num text-slate-300">{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input
              id="music-vol"
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.musicVolume * 100)}
              onChange={(e) => onChange({ ...settings, musicVolume: Number(e.target.value) / 100 })}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>

          {/* SFX Volume */}
          <div>
            <div className="flex items-center justify-between text-sm font-semibold mb-1.5">
              <label htmlFor="sfx-vol" className="text-slate-200">
                Sound Effects
              </label>
              <span className="font-mono-num text-slate-300">{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              id="sfx-vol"
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.sfxVolume * 100)}
              onChange={(e) => onChange({ ...settings, sfxVolume: Number(e.target.value) / 100 })}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>

          {/* Graphics Quality */}
          <div>
            <p className="text-sm font-semibold text-slate-200 mb-1.5">Graphics Quality (PC &amp; Mobile)</p>
            <div className="grid grid-cols-4 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {(['auto', 'low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onChange({ ...settings, quality: q })}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
                    settings.quality === q
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* On-Screen Touch Controls */}
          <div>
            <p className="text-sm font-semibold text-slate-200 mb-1.5">On-Screen Touch Controls</p>
            <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {([
                { id: 'auto', label: 'Auto' },
                { id: 'on', label: 'Always On' },
                { id: 'off', label: 'Off (PC)' },
              ] as { id: TouchControlsMode; label: string }[]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...settings, touchControls: opt.id })}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    settings.touchControls === opt.id
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Reset Save */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={onResetProgress}
              className="inline-flex items-center gap-2 text-xs font-semibold text-rose-400 hover:text-rose-300 py-2 px-3 rounded-lg hover:bg-rose-950/40 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Reset Saved Progress
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
