export type CrateType =
  | 'CSGO'
  | 'Casino'
  | 'Cosmic'
  | 'Roulette'
  | 'Wheel'
  | 'Wonder'
  | 'War'
  | 'QuickCrate'
  | 'CrateOnTheGo'
  | 'FireCracker'
  | 'QuadCrate';

export type GlowingMode = 'none' | 'add_glow' | 'remove_glow';

export interface ItemModelConfig {
  Namespace: string;
  Id: string;
}

export interface ArmorTrimConfig {
  Pattern: string;
  Material: string;
}

export interface PotionEffectConfig {
  id: string;
  type: string;
  duration: number;
  level: number;
  style: {
    icon: boolean;
    ambient: boolean;
    particles: boolean;
  };
}

export interface SoundEntryConfig {
  toggle: boolean;
  value: string;
  volume: number;
  pitch: number;
}

export interface BroadcastConfig {
  Toggle: boolean;
  Messages: string[];
  Permission: string;
}

export interface FrameItemConfig {
  id: string;
  name: string;
  lore: string[];
  material: string;
  amount: number;
}

export interface StaticButtonPlacement {
  id: string;
  key: string;
  slots: number[];
}

export interface RewardItemConfig {
  id: string;
  material: string;
  data?: string;
  name: string;
  lore: string[];
  amount: number;
  customModelData: string;
  model: {
    namespace: string;
    id: string;
  };
  hideToolTip: boolean;
  hiddenComponents: string[];
  unbreakableItem: boolean;
  enchantments: Record<string, number>;
  settings: {
    glowing: GlowingMode;
    damage: number;
    player: string;
    skull: string;
    colorMode: 'none' | 'color' | 'rgb';
    color: string;
    rgb: string;
    trim: {
      pattern: string;
      material: string;
    };
    patterns: Array<{ pattern: string; color: string }>;
    potions: PotionEffectConfig[];
  };
}

export interface AlternativePrizeConfig {
  Toggle: boolean;
  Messages: string[];
  Commands: string[];
  Items: RewardItemConfig[];
}

export interface PrizeConfig {
  id: string;
  DisplayName: string;
  DisplayItem: string;
  DisplayData?: string;
  DisplayAmount: number;
  DisplayLore: string[];
  Glowing: GlowingMode;
  DisplayDamage: number;
  Unbreakable: boolean;
  DisplayEnchantments: string[];
  DisplayTrim: ArmorTrimConfig;
  DisplayPatterns: string[];
  DisplayPotions: PotionEffectConfig[];
  Player: string;
  Skull: string;
  flagsComponents: string[];
  Weight: number;
  Firework: boolean;
  Tiers: string[];
  Settings: {
    CustomModelData: string;
    Model: ItemModelConfig;
    colorMode: 'none' | 'color' | 'rgb';
    RGB: string;
    Color: string;
    MaxPulls: number;
    Broadcast: BroadcastConfig;
  };
  Messages: string[];
  Commands: string[];
  Items: RewardItemConfig[];
  EditorItems?: unknown[];
  BlackListedPermissions: string[];
  AlternativePrize: AlternativePrizeConfig;
}

export interface TierConfig {
  id: string;
  Name: string;
  Lore: string[];
  Item: string;
  CustomModelData: string;
  Model: ItemModelConfig;
  flagsComponents: string[];
  Weight: number;
  Slot: number;
}

export interface CosmicCrateItemConfig {
  Item: string;
  Name: string;
  Lore: string[];
  CustomModelData: string;
  Model: ItemModelConfig;
  flagsComponents: string[];
}

export interface CrateConfig {
  fileName: string;
  CrateType: CrateType;
  StartingKeys: number;
  RequiredKeys: number;
  MaxMassOpen: number;

  // Main menu (/crates GUI)
  InGUI: boolean;
  Slot: number;
  Name: string;
  Item: string;
  Lore: string[];
  Glowing: GlowingMode;
  DisplayDamage: number;
  Unbreakable: boolean;
  HideFlags: boolean;
  Components: string[];
  CustomModelData: string;
  Model: ItemModelConfig;
  Skull: string;
  Player: string;
  DisplayEnchantments: string[];
  DisplayTrim: ArmorTrimConfig;

  // Opening broadcast & commands
  OpeningBroadCast: boolean;
  BroadCast: string;
  openingCommand: {
    toggle: boolean;
    commands: string[];
  };

  // Sounds
  sound: {
    cycleSound: SoundEntryConfig;
    clickSound: SoundEntryConfig;
    stopSound: SoundEntryConfig;
  };

  // Default prize messages & commands
  PrizeMessage: string[];
  PrizeCommands: string[];

  // Global settings
  Settings: {
    TrackingCrateOpening: boolean;
    KnockBack: boolean;
    DisabledWorlds: string[];
    KeySoundToggle: boolean;
    KeySoundName: string;
    QuadCrateTimer: number;
    CSGOCycleMaterial: string;
    CSGOFinishedMaterial: string;
    GlassBorderAir: boolean;
    Broadcast: BroadcastConfig;
    Rewards: {
      ReRollSpin: boolean;
      PermissionToggle: boolean;
      PermissionPersist: boolean;
      PermissionMaxCap: number;
    };
  };

  // Animation
  Animation: {
    Name: string;
    GlassFrame: {
      Toggle: boolean;
      Items: FrameItemConfig[];
      RandomToggle: boolean;
      RandomItems: FrameItemConfig[];
    };
  };

  // Preview GUI
  Preview: {
    Name: string;
    Toggle: boolean;
    Rows: number;
    Glass: {
      Toggle: boolean;
      Name: string;
      Item: string;
      CustomModelData: string;
      Model: ItemModelConfig;
      flagsComponents: string[];
    };
  };

  // Static custom buttons
  buttons: StaticButtonPlacement[];

  // Physical Key (REQUIRED)
  PhysicalKey: {
    Name: string;
    Lore: string[];
    Item: string;
    Data?: string;
    Glowing: GlowingMode;
    CustomModelData: string;
    Model: ItemModelConfig;
    colorMode: 'none' | 'color' | 'rgb';
    Color: string;
    RGB: string;
    flagsComponents: string[];
  };

  // Hologram
  Hologram: {
    Toggle: boolean;
    Height: number;
    Range: number;
    UpdateInterval: number;
    Color: string;
    TextShadow: boolean;
    Message: string[];
  };

  // QuadCrate-only
  structure: {
    random: boolean;
    file: string;
  };
  particles: {
    type: string;
    color: string;
  };

  // Cosmic & Casino-only
  tierPreview: {
    toggle: boolean;
    rows: number;
    glass: {
      toggle: boolean;
      name: string;
      item: string;
      customModelData: string;
      model: {
        namespace: string;
        id: string;
      };
      flagsComponents: string[];
    };
  };
  random: {
    toggle: boolean;
    types: {
      row1: string;
      row2: string;
      row3: string;
    };
  };
  CrateTypeSettings: {
    TotalPrizeAmount: number;
    MysteryCrate: CosmicCrateItemConfig;
    PickedCrate: CosmicCrateItemConfig;
  };
  Tiers: TierConfig[];

  // Prizes (REQUIRED)
  Prizes: PrizeConfig[];
}

export interface CustomButtonFile {
  key: string;
  enabled: boolean;
  item: {
    material: string;
    data?: string;
    name: string;
    lore: string[];
    amount: number;
    customModelData: string;
    hideToolTip: boolean;
    hiddenComponents: string[];
    unbreakableItem: boolean;
    enchantments: Record<string, number>;
    potions: PotionEffectConfig[];
    patterns: Array<{ pattern: string; color: string }>;
    settings: {
      glowing: boolean;
      damage: number;
      player: string;
      skull: string;
      colorMode: 'none' | 'color' | 'rgb';
      rgb: string;
      color: string;
      trim: {
        pattern: string;
        material: string;
      };
    };
  };
  commands: string[];
  messages: string[];
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  field: string;
  message: string;
  section: EditorSection;
  prizeId?: string;
}

export type EditorSection =
  | 'overview'
  | 'prizes'
  | 'preview'
  | 'key-hologram'
  | 'type-settings'
  | 'yaml';

export interface CrateTypeMeta {
  type: CrateType;
  label: string;
  summary: string;
  virtualGui: boolean;
  physicalBlock: string;
  animationSize: string;
  animationRows: number;
  requiresTiers: boolean;
  supportsRespin: boolean;
  hasGlassBorder: boolean;
}

export const CRATE_TYPES_META: CrateTypeMeta[] = [
  {
    type: 'CSGO',
    label: 'CSGO',
    summary: 'Horizontal scrolling ribbon across a 3-row chest with top/bottom pointers.',
    virtualGui: true,
    physicalBlock: 'Yes',
    animationSize: '27 slots (3 rows)',
    animationRows: 3,
    requiresTiers: false,
    supportsRespin: true,
    hasGlassBorder: true,
  },
  {
    type: 'Casino',
    label: 'Casino',
    summary: '3-column slot machine awarding 3 prizes (slots 11, 13, 15) drawn by tier.',
    virtualGui: true,
    physicalBlock: 'Yes',
    animationSize: '27 slots (3 rows) — 3 prizes',
    animationRows: 3,
    requiresTiers: true,
    supportsRespin: false,
    hasGlassBorder: true,
  },
  {
    type: 'Cosmic',
    label: 'Cosmic',
    summary: 'Interactive mystery chest picker where players choose N hidden tier chests.',
    virtualGui: true,
    physicalBlock: 'Yes',
    animationSize: '27 slots (3 rows) — pick chests',
    animationRows: 3,
    requiresTiers: true,
    supportsRespin: false,
    hasGlassBorder: false,
  },
  {
    type: 'Roulette',
    label: 'Roulette',
    summary: 'Single center slot (slot 13) cycles through prizes surrounded by glass.',
    virtualGui: true,
    physicalBlock: 'Yes',
    animationSize: '27 slots (3 rows)',
    animationRows: 3,
    requiresTiers: false,
    supportsRespin: true,
    hasGlassBorder: true,
  },
  {
    type: 'Wheel',
    label: 'Wheel',
    summary: '6-row chest with an 18-slot perimeter ring illuminating around the edge.',
    virtualGui: true,
    physicalBlock: 'Yes',
    animationSize: '54 slots (6 rows) — 18-slot ring',
    animationRows: 6,
    requiresTiers: false,
    supportsRespin: true,
    hasGlassBorder: true,
  },
  {
    type: 'Wonder',
    label: 'Wonder',
    summary: '5-row chest closing inward from slots 0 & 44 toward the final prize.',
    virtualGui: true,
    physicalBlock: 'Yes',
    animationSize: '45 slots (5 rows)',
    animationRows: 5,
    requiresTiers: false,
    supportsRespin: true,
    hasGlassBorder: true,
  },
  {
    type: 'War',
    label: 'War',
    summary: '1-row rapid flash followed by picking 1 hidden glass pane to reveal a prize.',
    virtualGui: true,
    physicalBlock: 'Yes',
    animationSize: '9 slots (1 row)',
    animationRows: 1,
    requiresTiers: false,
    supportsRespin: false,
    hasGlassBorder: false,
  },
  {
    type: 'QuickCrate',
    label: 'QuickCrate',
    summary: 'Instant physical chest opening with floating reward item & shift mass-open.',
    virtualGui: false,
    physicalBlock: 'Yes (physical only)',
    animationSize: 'World chest animation',
    animationRows: 0,
    requiresTiers: false,
    supportsRespin: true,
    hasGlassBorder: false,
  },
  {
    type: 'CrateOnTheGo',
    label: 'CrateOnTheGo',
    summary: 'Right-click the physical key anywhere in the world for an instant reward.',
    virtualGui: false,
    physicalBlock: 'Right-click key anywhere',
    animationSize: 'Instant reward',
    animationRows: 0,
    requiresTiers: false,
    supportsRespin: true,
    hasGlassBorder: false,
  },
  {
    type: 'FireCracker',
    label: 'FireCracker',
    summary: 'Launches an in-world firework rocket above the crate before awarding prize.',
    virtualGui: false,
    physicalBlock: 'Yes (physical only)',
    animationSize: 'Firework animation',
    animationRows: 0,
    requiresTiers: false,
    supportsRespin: true,
    hasGlassBorder: false,
  },
  {
    type: 'QuadCrate',
    label: 'QuadCrate',
    summary: 'Spawns an .nbt schematic structure with 4 interactive chests & particles.',
    virtualGui: false,
    physicalBlock: 'Yes (physical only)',
    animationSize: 'World structure + 4 chests',
    animationRows: 0,
    requiresTiers: false,
    supportsRespin: false,
    hasGlassBorder: false,
  },
];

export const CRATE_TYPE_META_MAP: Record<CrateType, CrateTypeMeta> = Object.fromEntries(
  CRATE_TYPES_META.map((m) => [m.type, m])
) as Record<CrateType, CrateTypeMeta>;

export const COMMON_MATERIALS = [
  // Crates & Containers
  'chest', 'ender_chest', 'trapped_chest', 'barrel', 'shulker_box', 'beacon', 'respawn_anchor',
  // Keys & Valuables
  'tripwire_hook', 'diamond', 'emerald', 'gold_ingot', 'iron_ingot', 'netherite_ingot',
  'nether_star', 'amethyst_shard', 'echo_shard', 'gold_nugget', 'iron_nugget', 'copper_ingot',
  'lapis_lazuli', 'redstone', 'quartz', 'prismarine_shard', 'heart_of_the_sea', 'dragon_egg',
  // Weapons & Tools
  'netherite_sword', 'diamond_sword', 'golden_sword', 'iron_sword', 'mace', 'trident', 'bow', 'crossbow',
  'netherite_pickaxe', 'diamond_pickaxe', 'netherite_axe', 'diamond_axe', 'netherite_shovel', 'diamond_shovel',
  'fishing_rod', 'shield', 'totem_of_undying', 'elytra',
  // Armor
  'netherite_helmet', 'netherite_chestplate', 'netherite_leggings', 'netherite_boots',
  'diamond_helmet', 'diamond_chestplate', 'diamond_leggings', 'diamond_boots',
  'golden_helmet', 'golden_chestplate', 'golden_leggings', 'golden_boots',
  'leather_helmet', 'leather_chestplate', 'leather_leggings', 'leather_boots',
  // Consumables & Magic
  'enchanted_golden_apple', 'golden_apple', 'golden_carrot', 'cooked_beef', 'cake',
  'potion', 'splash_potion', 'lingering_potion', 'tipped_arrow', 'experience_bottle',
  'enchanted_book', 'book', 'paper', 'name_tag', 'saddle', 'firework_rocket', 'ender_pearl', 'ender_eye',
  // Dyes & Heads
  'lime_dye', 'red_dye', 'cyan_dye', 'yellow_dye', 'orange_dye', 'magenta_dye', 'light_blue_dye', 'purple_dye',
  'player_head', 'dragon_head', 'wither_skeleton_skull', 'zombie_head', 'creeper_head',
  // Glass Panes (for borders & buttons)
  'gray_stained_glass_pane', 'black_stained_glass_pane', 'white_stained_glass_pane', 'light_gray_stained_glass_pane',
  'red_stained_glass_pane', 'orange_stained_glass_pane', 'yellow_stained_glass_pane', 'lime_stained_glass_pane',
  'green_stained_glass_pane', 'cyan_stained_glass_pane', 'light_blue_stained_glass_pane', 'blue_stained_glass_pane',
  'purple_stained_glass_pane', 'magenta_stained_glass_pane', 'pink_stained_glass_pane', 'brown_stained_glass_pane',
  'glass_pane', 'iron_bars', 'barrier', 'arrow', 'spectral_arrow', 'compass', 'clock', 'spyglass',
  // Banners & Blocks
  'white_banner', 'red_banner', 'blue_banner', 'black_banner', 'yellow_banner', 'purple_banner',
  'diamond_block', 'emerald_block', 'gold_block', 'netherite_block', 'iron_block', 'obsidian', 'crying_obsidian',
  'red_terracotta', 'spawner', 'anvil', 'enchanting_table', 'brewing_stand', 'tnt', 'blaze_rod', 'breeze_rod',
];

export const ENCHANTMENTS = [
  'sharpness', 'smite', 'bane_of_arthropods', 'knockback', 'fire_aspect', 'looting', 'sweeping_edge',
  'efficiency', 'silk_touch', 'unbreaking', 'fortune', 'mending', 'vanishing_curse', 'binding_curse',
  'protection', 'fire_protection', 'feather_falling', 'blast_protection', 'projectile_protection',
  'respiration', 'aqua_affinity', 'thorns', 'depth_strider', 'frost_walker', 'soul_speed', 'swift_sneak',
  'power', 'punch', 'flame', 'infinity', 'luck_of_the_sea', 'lure',
  'loyalty', 'impaling', 'riptide', 'channeling', 'multishot', 'quick_charge', 'piercing',
  'density', 'breach', 'wind_burst',
];

export const TRIM_PATTERNS = [
  'sentry', 'dune', 'coast', 'wild', 'ward', 'eye', 'vex', 'tide', 'snout', 'rib',
  'spire', 'wayfinder', 'raiser', 'shaper', 'host', 'silence', 'flow', 'bolt',
];

export const TRIM_MATERIALS = [
  'quartz', 'iron', 'netherite', 'redstone', 'copper', 'gold', 'emerald', 'diamond', 'lapis', 'amethyst', 'resin',
];

export const DYE_COLORS = [
  'white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray',
  'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black',
];

export const BANNER_PATTERNS = [
  'base', 'square_bottom_left', 'square_bottom_right', 'square_top_left', 'square_top_right',
  'stripe_bottom', 'stripe_top', 'stripe_left', 'stripe_right', 'stripe_center', 'stripe_middle',
  'stripe_downright', 'stripe_downleft', 'small_stripes', 'cross', 'straight_cross',
  'triangle_bottom', 'triangle_top', 'triangles_bottom', 'triangles_top',
  'diagonal_left', 'diagonal_up_right', 'diagonal_up_left', 'diagonal_right',
  'circle', 'rhombus', 'half_vertical', 'half_horizontal', 'half_vertical_right', 'half_horizontal_bottom',
  'border', 'curly_border', 'gradient', 'gradient_up', 'bricks', 'globe', 'creeper', 'skull',
  'flower', 'mojang', 'piglin', 'flow', 'guster',
];

export const POTION_EFFECTS = [
  'speed', 'slowness', 'haste', 'mining_fatigue', 'strength', 'instant_health', 'instant_damage',
  'jump_boost', 'nausea', 'regeneration', 'resistance', 'fire_resistance', 'water_breathing',
  'invisibility', 'blindness', 'night_vision', 'hunger', 'weakness', 'poison', 'wither',
  'health_boost', 'absorption', 'saturation', 'glowing', 'levitation', 'luck', 'unluck',
  'slow_falling', 'conduit_power', 'dolphins_grace', 'hero_of_the_village',
];

export const DATA_COMPONENTS = [
  'enchantments', 'attribute_modifiers', 'trim', 'unbreakable', 'dyed_color',
  'potion_contents', 'banner_patterns', 'stored_enchantments', 'can_break', 'can_place_on',
  'fireworks', 'jukebox_playable', 'ominous_bottle_amplifier',
];

export const COMMON_SOUNDS = [
  'block.note_block.xylophone', 'block.note_block.pling', 'block.note_block.hat',
  'block.note_block.bass', 'block.note_block.bell', 'block.note_block.chime',
  'ui.button.click', 'entity.player.levelup', 'entity.villager.no',
  'entity.experience_orb.pickup', 'entity.firework_rocket.launch', 'entity.firework_rocket.blast',
  'block.chest.open', 'block.ender_chest.open', 'ui.toast.challenge_complete',
  'entity.wither.spawn', 'entity.ender_dragon.growl', 'block.anvil.land',
];

export const COMMON_PARTICLES = [
  'dust', 'crimson_spore', 'warped_spore', 'flame', 'soul_fire_flame', 'enchant',
  'end_rod', 'happy_villager', 'heart', 'portal', 'totem_of_undying', 'dragon_breath',
  'firework', 'electric_spark', 'cherry_leaves', 'witch', 'crit', 'lava', 'snowflake',
];

export const DEFAULT_SCHEMATICS = [
  'classic.nbt', 'nether.nbt', 'outdoors.nbt', 'sea.nbt', 'soul.nbt', 'wooden.nbt',
];

export const PLACEHOLDERS_BY_CONTEXT = {
  mainMenu: [
    '%keys%', '%keys_physical%', '%keys_total%', '%crate_opened%',
    '%keys_raw%', '%keys_physical_raw%', '%keys_total_raw%', '%crate_opened_raw%', '%player%',
  ],
  physicalKey: [
    '%keys%', '%keys_physical%', '%keys_total%', '%crate_opened%',
    '%keys_raw%', '%keys_physical_raw%', '%keys_total_raw%',
  ],
  openingBroadcast: ['%prefix%', '%player%', '%crate%'],
  openingCommand: ['%prefix%', '%player%', '%crate%'],
  prizePreview: ['%chance%', '%pulls%', '%maxpulls%'],
  prizeMessages: ['%player%', '%reward%', '%reward_stripped%', '%crate%', '%maxpulls%', '%pulls%', '%chance%', '%weight%'],
  prizeCommands: ['%player%', '%reward%', '%reward_stripped%', '%crate_fancy%', '%crate%', '%maxpulls%', '%pulls%', '%weight%', '%random%:100-500'],
  prizeBroadcast: ['%player%', '%crate%', '%reward%', '%reward_stripped%', '%maxpulls%', '%pulls%'],
  tierLore: ['%chance%'],
  cosmicMystery: ['%Slot%'],
  cosmicPicked: ['%slot%'],
  customButton: ['{player}', '{crate}'],
} as const;
