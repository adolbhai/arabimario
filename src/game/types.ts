export type WorldTheme = 'grass' | 'forest' | 'desert' | 'snow' | 'lava';

export type GameScreenState = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type GraphicsQuality = 'auto' | 'low' | 'medium' | 'high';
export type TouchControlsMode = 'auto' | 'on' | 'off';

export interface GameSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  quality: GraphicsQuality;
  touchControls: TouchControlsMode;
}

export interface LevelProgress {
  cleared: boolean;
  bestScore: number;
  bestCoins: number;
  bestGems: number;
  bestTimeSec: number | null;
}

export type SaveData = Record<number, LevelProgress>;

export type PlatformKind = 'ground' | 'floating' | 'bridge' | 'moving' | 'bouncy';

export interface PlatformDef {
  id: string;
  x: number;
  y: number; // Top surface Y
  width: number;
  height: number;
  depth?: number;
  kind: PlatformKind;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  movePhase?: number;
  iceFriction?: boolean;
}

export type BlockKind = 'mystery' | 'brick' | 'hidden_gem';

export interface BlockDef {
  id: string;
  x: number;
  y: number;
  kind: BlockKind;
  reward: 'coin' | 'heart' | 'gem' | 'multi_coin';
}

export interface CoinDef {
  id: string;
  x: number;
  y: number;
  isGem?: boolean; // Hidden star gem reward
}

export type EnemyKind = 'patrol' | 'hopper' | 'flyer' | 'charger';

export interface EnemyDef {
  id: string;
  x: number;
  y: number;
  kind: EnemyKind;
  minX: number;
  maxX: number;
  speed: number;
  baseY?: number;
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
}

export interface HazardDef {
  id: string;
  x: number;
  y: number;
  width: number;
  kind: 'spikes' | 'lava_jet';
}

export interface LevelDef {
  index: number; // 0..4
  name: string;
  subtitle: string;
  theme: WorldTheme;
  length: number;
  fallLimitY: number;
  spawnX: number;
  spawnY: number;
  goalX: number;
  goalY: number;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  accentColor: string;
  platforms: PlatformDef[];
  blocks: BlockDef[];
  coins: CoinDef[];
  enemies: EnemyDef[];
  checkpoints: CheckpointDef[];
  hazards: HazardDef[];
}

export interface HudSnapshot {
  screen: GameScreenState;
  levelIndex: number;
  levelName: string;
  theme: WorldTheme;
  hp: number;
  maxHp: number;
  lives: number;
  coins: number;
  totalCoins: number;
  gems: number;
  totalGems: number;
  score: number;
  elapsedSec: number;
  checkpointReached: boolean;
  combo: number;
  progressRatio: number;
  defeatReason?: string;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
}
