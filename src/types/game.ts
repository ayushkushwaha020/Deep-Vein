export type PovMode = 'first' | 'second' | 'third';

export type MinerId =
  | 'flint_digger'
  | 'sapphire_delver'
  | 'magma_forger'
  | 'diamond_striker';

export interface MinerDef {
  id: MinerId;
  name: string;
  tagline: string;
  shirtBase: string;
  shirtDark: string;
  shirtAccent: string;
  overallsColor: number;
  helmetColor: number;
  lampColor: number;
  skinColor: number;
  packColor: number;
  swatchHex: string;
}

export type ToolId =
  | 'iron_pick'
  | 'steel_mattock'
  | 'jackhammer'
  | 'plasma_drill'
  | 'diamond_rig';

export interface ToolDef {
  id: ToolId;
  name: string;
  cost: number;
  minePower: number;
  swingRadius: number;
  moveSpeed: number;
  isMotorized: boolean;
  tagline: string;
  color: string;
}

export type OreKind =
  | 'coal'
  | 'copper'
  | 'gold_ore'
  | 'crystal'
  | 'mythril'
  | 'star_geode';

export type UpgradeId = 'pick_edge' | 'reach' | 'satchel' | 'refinery' | 'boots';
export type FoundryUpgradeId = 'bellows' | 'rail_boost' | 'ingot_press';
export type CrewUpgradeId = 'cart_speed' | 'cart_cap';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  tagline: string;
  baseCost: number;
  costScale: number;
  maxLevel: number;
}

export interface FoundryUpgradeDef {
  id: FoundryUpgradeId;
  name: string;
  tagline: string;
  cost: number;
  bonusText: string;
}

export interface SkillDef {
  id: string;
  branch: 'Mining' | 'Haul' | 'Hazard' | 'Foundry';
  name: string;
  description: string;
  cost: number;
  requires?: string;
}

export interface RelicDef {
  id: string;
  name: string;
  zoneReq: number;
  rewardCash: number;
  rewardXp: number;
  lore: string;
}

export interface SmelterContractSnapshot {
  title: string;
  progress: number;
  target: number;
  timeLeft: number;
  rewardCash: number;
  rewardXp: number;
}

export interface TargetOreSnapshot {
  kind: OreKind;
  name: string;
  hp: number;
  maxHp: number;
  value: number;
}

export interface AdaptiveProfileSnapshot {
  styleLabel: string;
  skillRating: number; // 0..100 learned score
  rareSpawnBoostPct: number;
  veinRushActive: boolean;
  autopilotEnabled: boolean;
}

export interface GameStatsSnapshot {
  cash: number;
  totalEarned: number;
  totalOresSmelted: number;
  level: number;
  xp: number;
  xpToNext: number;
  skillPoints: number;
  minerId: MinerId;
  equippedTool: ToolId;
  unlockedTools: ToolId[];
  upgrades: Record<UpgradeId, number>;
  foundryUpgrades: Record<FoundryUpgradeId, number>;
  bagCount: number;
  bagCapacity: number;
  bagValue: number;
  currentDepthZone: number;
  unlockedZone: number;
  zoneClearedPct: number;
  bestChainBlast: number;
  skills: string[];
  foundRelics: string[];
  crewActive: boolean;
  crewUpgrades: Record<CrewUpgradeId, number>;
  cartFleet: Record<CrewUpgradeId, number>[];
  feverMult: number;
  feverProgress: number;
  surgeReady: boolean;
  surgeCooldown: number;
  povMode: PovMode;
  pointerLocked: boolean;
  hasInteracted: boolean;
  isTouchDevice: boolean;
  stunnedTimer: number;
  caveInAlertActive: boolean;
  geyserActive: boolean;
  targetOre: TargetOreSnapshot | null;
  contract: SmelterContractSnapshot | null;
  adaptive: AdaptiveProfileSnapshot;
}

export interface ToastItem {
  id: number;
  title: string;
  subtitle?: string;
  tone: 'emerald' | 'amber' | 'sky' | 'rose';
}
