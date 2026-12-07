import {
  CrewUpgradeId,
  FoundryUpgradeDef,
  MinerDef,
  MinerId,
  OreKind,
  RelicDef,
  SkillDef,
  ToolDef,
  ToolId,
  UpgradeDef,
} from '../types/game';

export const SAVE_KEY = 'deep_vein_save_v1';
export const TOTAL_DEPTH_ZONES = 6;
export const MINE_CART_CREW_COST = 240;

export const MINERS: MinerDef[] = [
  {
    id: 'flint_digger',
    name: 'Steve Flint',
    tagline: 'Classic cyan wool tunic, indigo work pants & bright yellow hard-hat headlamp.',
    shirtBase: '#0e7490',
    shirtDark: '#164e63',
    shirtAccent: '#22d3ee',
    overallsColor: 0x1e3a8a,
    helmetColor: 0xfacc15,
    lampColor: 0xfef08a,
    skinColor: 0xe6b48a,
    packColor: 0x78350f,
    swatchHex: '#06b6d4',
  },
  {
    id: 'sapphire_delver',
    name: 'Lyra Crystalvein',
    tagline: 'Cobalt mining jacket, obsidian boots & pulsing amethyst headlamp visor.',
    shirtBase: '#312e81',
    shirtDark: '#1e1b4b',
    shirtAccent: '#818cf8',
    overallsColor: 0x334155,
    helmetColor: 0xa855f7,
    lampColor: 0xe879f9,
    skinColor: 0xf3cbb0,
    packColor: 0x4c1d95,
    swatchHex: '#a855f7',
  },
  {
    id: 'magma_forger',
    name: 'Bram Magmaforge',
    tagline: 'Basalt-orange smithing vest, charred iron armor & molten visor torch.',
    shirtBase: '#9a3412',
    shirtDark: '#431407',
    shirtAccent: '#fb923c',
    overallsColor: 0x292524,
    helmetColor: 0xf97316,
    lampColor: 0xfde047,
    skinColor: 0xd99b72,
    packColor: 0x7c2d12,
    swatchHex: '#f97316',
  },
  {
    id: 'diamond_striker',
    name: 'Nova Diamondback',
    tagline: 'Emerald-plaid cavern suit, gilded knee-guards & blazing diamond lantern.',
    shirtBase: '#065f46',
    shirtDark: '#064e3b',
    shirtAccent: '#34d399',
    overallsColor: 0x3f3f46,
    helmetColor: 0x38bdf8,
    lampColor: 0xa5f3fc,
    skinColor: 0xf0c4a0,
    packColor: 0xb45309,
    swatchHex: '#34d399',
  },
];

export const MINER_MAP: Record<MinerId, MinerDef> = Object.fromEntries(
  MINERS.map((m) => [m.id, m]),
) as Record<MinerId, MinerDef>;

export const TOOLS: ToolDef[] = [
  {
    id: 'iron_pick',
    name: 'Iron Pickaxe',
    cost: 0,
    minePower: 14,
    swingRadius: 2.3,
    moveSpeed: 9.2,
    isMotorized: false,
    tagline: 'Crisp forged Minecraft-style pickaxe built for shallow slate veins.',
    color: '#94a3b8',
  },
  {
    id: 'steel_mattock',
    name: 'Emerald Heavy Pick',
    cost: 180,
    minePower: 30,
    swingRadius: 2.65,
    moveSpeed: 9.8,
    isMotorized: false,
    tagline: 'Weighted emerald-edged pickaxe that cracks copper & gold rapidly.',
    color: '#34d399',
  },
  {
    id: 'jackhammer',
    name: 'Pneumatic Hammer',
    cost: 620,
    minePower: 64,
    swingRadius: 3.1,
    moveSpeed: 10.4,
    isMotorized: true,
    tagline: 'Continuous rapid-piston quarry breaker with glowing exhaust sparks.',
    color: '#fb923c',
  },
  {
    id: 'plasma_drill',
    name: 'Amethyst Auger Drill',
    cost: 1750,
    minePower: 135,
    swingRadius: 3.6,
    moveSpeed: 11.2,
    isMotorized: true,
    tagline: 'Spinning amethyst crystal drill head tearing through dense crystal vaults.',
    color: '#c084fc',
  },
  {
    id: 'diamond_rig',
    name: 'Diamond Bore Titan',
    cost: 4600,
    minePower: 290,
    swingRadius: 4.3,
    moveSpeed: 12.2,
    isMotorized: true,
    tagline: 'Apex dual-turbine diamond boring rig forged for Mythril & Core veins.',
    color: '#38bdf8',
  },
];

export const TOOL_MAP: Record<ToolId, ToolDef> = Object.fromEntries(
  TOOLS.map((t) => [t.id, t]),
) as Record<ToolId, ToolDef>;

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'pick_edge',
    name: 'Carbide Tip Edge',
    tagline: '+22% Mining Power per level',
    baseCost: 45,
    costScale: 1.55,
    maxLevel: 10,
  },
  {
    id: 'reach',
    name: 'Quarry Cleave Reach',
    tagline: '+0.35m Swing Reach per level',
    baseCost: 55,
    costScale: 1.65,
    maxLevel: 6,
  },
  {
    id: 'satchel',
    name: 'Ore Satchel Capacity',
    tagline: '+3 Carried Ore Chunks per level',
    baseCost: 50,
    costScale: 1.52,
    maxLevel: 10,
  },
  {
    id: 'refinery',
    name: 'Purity Assay',
    tagline: '+18% Ore Smelt Value per level',
    baseCost: 65,
    costScale: 1.6,
    maxLevel: 10,
  },
  {
    id: 'boots',
    name: 'Spelunker Boots',
    tagline: '+8% Cavern Sprint Speed per level',
    baseCost: 40,
    costScale: 1.5,
    maxLevel: 8,
  },
];

export const FOUNDRY_UPGRADES: FoundryUpgradeDef[] = [
  {
    id: 'bellows',
    name: 'Magma Blast Bellows',
    tagline: '+25% Smelter value bonus on all delivered & carted ores.',
    cost: 360,
    bonusText: '+25% Value',
  },
  {
    id: 'rail_boost',
    name: 'Turbo Mine-Cart Booster',
    tagline: 'Doubles loop track mine-cart speed & widens rail toss catch magnet.',
    cost: 780,
    bonusText: '2x Cart Speed',
  },
  {
    id: 'ingot_press',
    name: 'Royal Ingot Press',
    tagline: '+35% Extra Cash & +50% XP from timed Smelter Contracts.',
    cost: 1450,
    bonusText: '+35% Value & Contracts',
  },
];

export const SKILLS: SkillDef[] = [
  {
    id: 'chain1',
    branch: 'Mining',
    name: 'Chain-Blast I',
    description: 'Fracturing an ore block blasts +1 nearest adjacent vein (2 total).',
    cost: 1,
  },
  {
    id: 'chain2',
    branch: 'Mining',
    name: 'Chain-Blast II',
    description: 'Upgrade Chain-Blast to shatter +2 adjacent veins cleanly (3 total).',
    cost: 1,
    requires: 'chain1',
  },
  {
    id: 'chain3',
    branch: 'Mining',
    name: 'Chain-Blast III',
    description: 'Master blast shatters +3 surrounding ores along your aim cone (4 total).',
    cost: 2,
    requires: 'chain2',
  },
  {
    id: 'seismic_surge',
    branch: 'Mining',
    name: 'Seismic Surge [Q]',
    description: 'Unlocks Seismic Shockwave [Q] (+120% swing speed & blast wave for 8s).',
    cost: 1,
  },
  {
    id: 'cart_arc',
    branch: 'Haul',
    name: 'Long Rail Toss',
    description: '+65% Toss range when lobbing carried ores [G] onto looping Mine-Cart rails.',
    cost: 1,
  },
  {
    id: 'auto_scoop',
    branch: 'Haul',
    name: 'Magnetic Ore Belt',
    description: 'Widens automatic ore pickup radius around dropped stone chips.',
    cost: 1,
  },
  {
    id: 'hard_helm',
    branch: 'Hazard',
    name: 'Reinforced Helmet',
    description: 'Halves cave-in stalactite stun duration and awards +25 Cash on evasion.',
    cost: 1,
  },
  {
    id: 'geyser_tamer',
    branch: 'Hazard',
    name: 'Thermal Sealant',
    description: 'Sealing magma geyser vents grants +45 Cash, +20 XP & resets Fever timer.',
    cost: 1,
  },
  {
    id: 'geode_radar',
    branch: 'Foundry',
    name: 'Crystal Resonance',
    description: 'Increases Star-Geode spawn rate & awards +18% Smelter XP.',
    cost: 1,
  },
];

export const RELICS: RelicDef[] = [
  {
    id: 'trilobite_slab',
    name: 'Obsidian Trilobite',
    zoneReq: 1,
    rewardCash: 90,
    rewardXp: 25,
    lore: 'Preserved inside the first slate strata.',
  },
  {
    id: 'dwarf_compass',
    name: 'Brass Vein Compass',
    zoneReq: 2,
    rewardCash: 165,
    rewardXp: 40,
    lore: 'Needle still pulls toward high-purity copper.',
  },
  {
    id: 'amber_prism',
    name: 'Frozen Sunlight Shard',
    zoneReq: 3,
    rewardCash: 280,
    rewardXp: 60,
    lore: 'Refracts cavern torchlight into golden arcs.',
  },
  {
    id: 'magma_crown',
    name: 'Volcanic Forging Core',
    zoneReq: 4,
    rewardCash: 460,
    rewardXp: 90,
    lore: 'Warm to the touch even centuries after eruption.',
  },
  {
    id: 'mythril_idol',
    name: 'Runic Mythril Pickhead',
    zoneReq: 5,
    rewardCash: 750,
    rewardXp: 130,
    lore: 'Etched by deep-shaft pioneers.',
  },
  {
    id: 'core_heart',
    name: 'Starlight Geode Heart',
    zoneReq: 6,
    rewardCash: 1200,
    rewardXp: 200,
    lore: 'Hums with living crystal harmonics.',
  },
];

export const ORE_META: Record<
  OreKind,
  { name: string; hpBase: number; valueBase: number; xpBase: number; colorHex: number }
> = {
  coal: { name: 'Coal Seam', hpBase: 28, valueBase: 11, xpBase: 6, colorHex: 0x3f3f46 },
  copper: { name: 'Copper Ore', hpBase: 55, valueBase: 22, xpBase: 10, colorHex: 0xf97316 },
  gold_ore: { name: 'Gilded Quartz', hpBase: 105, valueBase: 44, xpBase: 18, colorHex: 0xfacc15 },
  crystal: { name: 'Amethyst Crystal', hpBase: 185, valueBase: 82, xpBase: 30, colorHex: 0xa855f7 },
  mythril: { name: 'Mythril Block', hpBase: 320, valueBase: 165, xpBase: 52, colorHex: 0x38bdf8 },
  star_geode: { name: 'Starlight Geode', hpBase: 95, valueBase: 210, xpBase: 68, colorHex: 0x34d399 },
};

export interface CartUpgradeDef {
  id: CrewUpgradeId;
  name: string;
  tagline: string;
  baseCost: number;
  costScale: number;
  maxLevel: number;
  unitLabel: (lvl: number) => string;
}

export const CART_UPGRADES: CartUpgradeDef[] = [
  {
    id: 'cart_speed',
    name: 'Cart Drive Motors',
    tagline: '+2.0 m/s auto-cart travel speed per level.',
    baseCost: 85,
    costScale: 1.72,
    maxLevel: 6,
    unitLabel: (lvl) => `${(7.5 + lvl * 2).toFixed(1)} m/s`,
  },
  {
    id: 'cart_cap',
    name: 'Ore Hopper Capacity',
    tagline: '+2 ores hauled per smelter trip per level.',
    baseCost: 110,
    costScale: 1.82,
    maxLevel: 6,
    unitLabel: (lvl) => `${4 + lvl * 2} ores/trip`,
  },
];

export const CART_UPGRADE_MAP: Record<CrewUpgradeId, CartUpgradeDef> = Object.fromEntries(
  CART_UPGRADES.map((u) => [u.id, u]),
) as Record<CrewUpgradeId, CartUpgradeDef>;

export function getUpgradeCost(
  baseCost: number,
  scale: number,
  level: number,
  fleetScale = 1,
): number {
  return Math.round(baseCost * Math.pow(scale, level) * fleetScale);
}

export function getZoneUnlockCost(zone: number): number {
  const costs = [0, 0, 260, 720, 1850, 4200, 9500];
  return costs[zone] ?? 9500;
}

export function xpNeededForLevel(level: number): number {
  return Math.round(45 * Math.pow(1.36, Math.max(0, level - 1)));
}
