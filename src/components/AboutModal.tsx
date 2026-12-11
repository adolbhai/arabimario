import { X } from 'lucide-react';

interface AboutModalProps {
  onClose: () => void;
}

const CHAR_POSES = [
  {
    src: '/assets/aistudio/file_00000000eaf08211bcbc4aa7d4403773_f0cd5d77.png',
    title: 'Main Menu & Idle',
    desc: 'Standing hero sprite with crossed arms.',
  },
  {
    src: '/assets/aistudio/file_000000002ba08211b95f27c5cf2ea1b3_cafb42b0.png',
    title: 'Running Sprite',
    desc: '2D side-running sprite when moving left or right.',
  },
  {
    src: '/assets/aistudio/file_0000000098a08211a9d5fae92ce03f86_797df636.png',
    title: 'Jumping Sprite',
    desc: '2D crouching jump sprite when leaping in the air.',
  },
];

export function AboutModal({ onClose }: AboutModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="About WonderStride 3D"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/85 pointer-events-auto"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border-2 border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="font-display font-bold text-2xl text-white">About WonderStride 3D</h2>
          <button
            type="button"
            aria-label="Close About"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex flex-col gap-5 text-sm text-slate-300">
          <p className="leading-relaxed">
            Guide your character across five realistic 3D worlds—Verdant Meadows, Whispering Woods,
            Sunstone Dunes, Frostpeak Ridge, and Ember Caldera. Stomp enemies from above, bump mystery blocks,
            activate mid-level checkpoints, and track down all three hidden Star Gems in every world.
          </p>

          <div>
            <h3 className="font-display font-bold text-base text-white mb-2">PC &amp; Mobile Landscape Controls</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-950/80 p-3.5 rounded-xl border border-slate-800">
              <div>
                <p className="font-semibold text-amber-300 mb-1">PC Keyboard</p>
                <p>A / D or Left / Right Arrow: Move</p>
                <p>Space / W / Up Arrow: Jump (hold for higher jump)</p>
                <p>Esc / P: Pause · R: Restart · M: Mute</p>
              </div>
              <div>
                <p className="font-semibold text-sky-300 mb-1">Mobile Landscape Touch</p>
                <p>Left / Right Buttons: Move (Bottom-Left)</p>
                <p>Jump Button: Jump (Bottom-Right)</p>
                <p>Top-Right Icons: Mute, Restart &amp; Pause</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-display font-bold text-base text-white mb-2">Character Reference Poses</h3>
            <div className="grid grid-cols-3 gap-3">
              {CHAR_POSES.map((pose) => (
                <div
                  key={pose.title}
                  className="bg-slate-950/70 rounded-xl border border-slate-800 p-2.5 flex flex-col items-center text-center"
                >
                  <img
                    src={pose.src}
                    alt={pose.title}
                    referrerPolicy="no-referrer"
                    className="h-28 w-auto object-contain mb-2"
                  />
                  <p className="font-semibold text-xs text-white">{pose.title}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{pose.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="py-2 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              Back to Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
