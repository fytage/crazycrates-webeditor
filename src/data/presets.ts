import type {
  CrateConfig,
  CustomButtonFile,
  PrizeConfig,
  RewardItemConfig,
  TierConfig,
} from '../types/crate';

export const MMOITEMS_TYPES = [
  'SWORD',
  'ARMOR',
  'BOW',
  'CROSSBOW',
  'STAFF',
  'TOOL',
  'CONSUMABLE',
  'ACCESSORY',
  'GEM_STONE',
  'MATERIAL',
  'CATALYST',
  'DAGGER',
  'SPEAR',
  'HAMMER',
  'SHIELD',
  'MISCELLANEOUS',
] as const;

export function createDefaultRewardItem(id = '1'): RewardItemConfig {
  return {
    id,
    material: 'diamond',
    name: '<aqua>Reward Item',
    lore: [],
    amount: 1,
    customModelData: '',
    model: { namespace: '', id: '' },
    hideToolTip: false,
    hiddenComponents: [],
    unbreakableItem: false,
    enchantments: {},
    settings: {
      glowing: 'none',
      damage: -1,
      player: '',
      skull: '',
      colorMode: 'none',
      color: '',
      rgb: '',
      trim: { pattern: '', material: '' },
      patterns: [],
      potions: [],
    },
  };
}

/** Command-first default prize (no unused raw physical ItemStack cluttering YAML) */
export function createDefaultPrize(id: string): PrizeConfig {
  return {
    id,
    DisplayName: `<gold>New Prize #${id}`,
    DisplayItem: 'diamond',
    DisplayAmount: 1,
    DisplayLore: [
      '<gray>A special crate reward.',
      '',
      '<gray>Chance: <yellow>%chance%%',
    ],
    Glowing: 'none',
    DisplayDamage: -1,
    Unbreakable: false,
    DisplayEnchantments: [],
    DisplayTrim: { Pattern: '', Material: '' },
    DisplayPatterns: [],
    DisplayPotions: [],
    Player: '',
    Skull: '',
    flagsComponents: [],
    Weight: 20,
    Firework: false,
    Tiers: [],
    Settings: {
      CustomModelData: '',
      Model: { Namespace: '', Id: '' },
      colorMode: 'none',
      RGB: '',
      Color: '',
      MaxPulls: -1,
      Broadcast: {
        Toggle: false,
        Messages: ['<gold>%player% <gray>won <yellow>%reward%!'],
        Permission: '',
      },
    },
    Messages: [],
    Commands: ['eco give %player% 1000'],
    Items: [],
    BlackListedPermissions: [],
    AlternativePrize: {
      Toggle: false,
      Messages: ['<gray>You already own that, enjoy $2,500 instead!'],
      Commands: ['eco give %player% 2500'],
      Items: [],
    },
  };
}

export function createDefaultTier(id: string, slot = 22): TierConfig {
  return {
    id,
    Name: `<gold>${id} Tier`,
    Lore: [
      `<gray>Contains ${id.toLowerCase()} rewards.`,
      '<gray>Chance: <yellow>%chance%%',
    ],
    Item: 'chest',
    CustomModelData: '',
    Model: { Namespace: '', Id: '' },
    flagsComponents: [],
    Weight: 25,
    Slot: slot,
  };
}

export function createDefaultButton(key: string): CustomButtonFile {
  return {
    key,
    enabled: true,
    item: {
      material: 'book',
      name: '<gold><bold>Crate Odds & Info</bold>',
      lore: [
        '<gray>All prizes use weighted probability.',
        '<gray>Hover any item to inspect its odds.',
      ],
      amount: 1,
      customModelData: '',
      hideToolTip: false,
      hiddenComponents: [],
      unbreakableItem: false,
      enchantments: {},
      potions: [],
      patterns: [],
      settings: {
        glowing: true,
        damage: -1,
        player: '',
        skull: '',
        colorMode: 'none',
        rgb: '',
        color: '',
        trim: { pattern: '', material: '' },
      },
    },
    commands: [],
    messages: ['<gray>Viewing crate <gold>{crate}</gold>!'],
  };
}

function makePrize(overrides: Partial<PrizeConfig> & { id: string }): PrizeConfig {
  const base = createDefaultPrize(overrides.id);
  return {
    ...base,
    ...overrides,
    DisplayTrim: overrides.DisplayTrim ?? base.DisplayTrim,
    Settings: {
      ...base.Settings,
      ...(overrides.Settings ?? {}),
      Model: overrides.Settings?.Model ?? base.Settings.Model,
      Broadcast: overrides.Settings?.Broadcast ?? base.Settings.Broadcast,
    },
    AlternativePrize: overrides.AlternativePrize ?? base.AlternativePrize,
  };
}

export interface CratePreset {
  id: string;
  label: string;
  badge: string;
  config: CrateConfig;
  buttons?: Record<string, CustomButtonFile>;
}

const csgoPreset: CrateConfig = {
  fileName: 'MythicCrate',
  CrateType: 'CSGO',
  StartingKeys: 1,
  RequiredKeys: 1,
  MaxMassOpen: 10,

  InGUI: true,
  Slot: 13,
  Name: '<bold><gradient:#f59e0b:#fde047>Mythic Arsenal Crate</gradient></bold>',
  Item: 'nether_star',
  Lore: [
    '<gray>Custom gear, server perks, and economy drops.',
    '',
    '<gray>Virtual Keys: <gold>%keys%',
    '<gray>Times Opened: <yellow>%crate_opened%',
    '',
    '<green>Left-click to open <dark_gray>| <gray>Right-click to preview',
  ],
  Glowing: 'add_glow',
  DisplayDamage: -1,
  Unbreakable: false,
  HideFlags: true,
  Components: ['enchantments'],
  CustomModelData: '',
  Model: { Namespace: '', Id: '' },
  Skull: '',
  Player: '',
  DisplayEnchantments: [],
  DisplayTrim: { Pattern: '', Material: '' },

  OpeningBroadCast: true,
  BroadCast: '%prefix%<bold><gold>%player%</bold><reset> <gray>is opening a <bold><yellow>Mythic Arsenal Crate</yellow></bold>!',
  openingCommand: {
    toggle: false,
    commands: ['say %player% opened %crate%'],
  },

  sound: {
    cycleSound: { toggle: true, value: 'block.note_block.xylophone', volume: 1.0, pitch: 1.0 },
    clickSound: { toggle: true, value: 'ui.button.click', volume: 1.0, pitch: 1.0 },
    stopSound: { toggle: true, value: 'entity.player.levelup', volume: 1.0, pitch: 1.0 },
  },

  PrizeMessage: ['<gray>You won %reward% <gray>from %crate% <dark_gray>(<yellow>%chance%%<dark_gray>)'],
  PrizeCommands: [],

  Settings: {
    TrackingCrateOpening: true,
    KnockBack: true,
    DisabledWorlds: [],
    KeySoundToggle: true,
    KeySoundName: 'entity.villager.no',
    QuadCrateTimer: 300,
    CSGOCycleMaterial: 'gold_ingot',
    CSGOFinishedMaterial: 'emerald',
    GlassBorderAir: true,
    Broadcast: {
      Toggle: false,
      Messages: ['<gold>%player% <gray>just won %reward%<gray>!'],
      Permission: '',
    },
    Rewards: {
      ReRollSpin: true,
      PermissionToggle: false,
      PermissionPersist: false,
      PermissionMaxCap: 5,
    },
  },

  Animation: {
    Name: '<bold><gold>Rolling Mythic Crate...</bold>',
    GlassFrame: {
      Toggle: true,
      Items: [{ id: '1', name: ' ', lore: [], material: 'black_stained_glass_pane', amount: 1 }],
      RandomToggle: true,
      RandomItems: [
        { id: '1', name: ' ', lore: [], material: 'yellow_stained_glass_pane', amount: 1 },
        { id: '2', name: ' ', lore: [], material: 'orange_stained_glass_pane', amount: 1 },
        { id: '3', name: ' ', lore: [], material: 'gray_stained_glass_pane', amount: 1 },
      ],
    },
  },

  Preview: {
    Name: '<bold><gold>Mythic Arsenal Preview</bold>',
    Toggle: true,
    Rows: 5,
    Glass: {
      Toggle: true,
      Name: ' ',
      Item: 'black_stained_glass_pane',
      CustomModelData: '',
      Model: { Namespace: '', Id: '' },
      flagsComponents: [],
    },
  },

  buttons: [{ id: '1', key: 'crate_info', slots: [4] }],

  PhysicalKey: {
    Name: '<bold><gradient:#f59e0b:#fef08a>Mythic Crate Key</gradient></bold>',
    Lore: [
      '<gray>Right-click a <gold>Mythic Crate</gold>',
      '<gray>at spawn to claim a legendary prize.',
    ],
    Item: 'tripwire_hook',
    Glowing: 'add_glow',
    CustomModelData: '',
    Model: { Namespace: '', Id: '' },
    colorMode: 'none',
    Color: '',
    RGB: '',
    flagsComponents: [],
  },

  Hologram: {
    Toggle: true,
    Height: 1.8,
    Range: 10,
    UpdateInterval: -1,
    Color: 'transparent',
    TextShadow: true,
    Message: [
      '<bold><gradient:#f59e0b:#fde047>Mythic Crate</gradient></bold>',
      '<gray>Right-click with a <gold>Key</gold> to open',
      '<dark_gray>Left-click to preview rewards',
    ],
  },

  structure: { random: true, file: 'classic.nbt' },
  particles: { type: 'flame', color: '245,158,11' },

  tierPreview: {
    toggle: false,
    rows: 5,
    glass: {
      toggle: true,
      name: ' ',
      item: 'gray_stained_glass_pane',
      customModelData: '',
      model: { namespace: '', id: '' },
      flagsComponents: [],
    },
  },
  random: { toggle: false, types: { row1: '', row2: '', row3: '' } },
  CrateTypeSettings: {
    TotalPrizeAmount: 4,
    MysteryCrate: {
      Item: 'chest',
      Name: '<bold><white>???</bold>',
      Lore: ['<gray>Pick 4 mystery chests.'],
      CustomModelData: '',
      Model: { Namespace: '', Id: '' },
      flagsComponents: [],
    },
    PickedCrate: {
      Item: 'lime_stained_glass_pane',
      Name: '<bold><green>Chosen #%slot%</bold>',
      Lore: ['<gray>You picked slot #%slot%.'],
      CustomModelData: '',
      Model: { Namespace: '', Id: '' },
      flagsComponents: [],
    },
  },
  Tiers: [],

  Prizes: [
    makePrize({
      id: 'warlord_blade',
      DisplayName: '<bold><gradient:#ef4444:#f97316>Warlord\'s Netherite Blade</gradient></bold>',
      DisplayItem: 'netherite_sword',
      DisplayLore: [
        '<gray>Tempered in ancient bastion embers.',
        '',
        '<gray>Rarity: <red>Mythic',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Unbreakable: true,
      DisplayEnchantments: ['sharpness:5', 'fire_aspect:2', 'looting:3'],
      Weight: 5,
      Firework: true,
      Settings: {
        ...createDefaultPrize('warlord_blade').Settings,
        MaxPulls: 25,
        Broadcast: {
          Toggle: true,
          Messages: ['<gold><bold>JACKPOT!</bold> <white>%player% <gray>pulled %reward%<gray>!'],
          Permission: '',
        },
      },
      Messages: ['<red><bold>JACKPOT!</bold> <gray>You claimed %reward%<gray>!'],
      Commands: ['ei give %player% warlord_blade 1'],
    }),
    makePrize({
      id: 'vip_voucher',
      DisplayName: '<bold><yellow>VIP Rank Voucher</bold>',
      DisplayItem: 'paper',
      DisplayLore: [
        '<gray>Unlocks the <yellow>VIP</yellow> rank permanently.',
        '<dark_gray>Converts to $25,000 if already owned.',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Weight: 6,
      Firework: true,
      Commands: ['lp user %player% parent add vip'],
      BlackListedPermissions: ['group.vip'],
      AlternativePrize: {
        Toggle: true,
        Messages: ['<gray>You already have VIP — received <green>$25,000</green> instead!'],
        Commands: ['eco give %player% 25000'],
        Items: [],
      },
    }),
    makePrize({
      id: 'sentinel_helm',
      DisplayName: '<bold><aqua>Sentinel\'s Trimmed Helm</bold>',
      DisplayItem: 'netherite_helmet',
      DisplayLore: [
        '<gray>Adorned with redstone sentry trim.',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      DisplayEnchantments: ['protection:4', 'respiration:3', 'unbreaking:3'],
      DisplayTrim: { Pattern: 'sentry', Material: 'redstone' },
      Weight: 12,
      Firework: true,
      Commands: ['mmoitems give ARMOR SENTINEL_HELM %player% 1'],
    }),
    makePrize({
      id: 'treasury_pouch',
      DisplayName: '<green><bold>Royal Treasury Pouch</bold>',
      DisplayItem: 'emerald',
      DisplayLore: [
        '<gray>Awards <green>$1,000 – $5,000</green> in balance.',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Weight: 35,
      Commands: ['eco give %player% %random%:1000-5000'],
    }),
    makePrize({
      id: 'diamond_cache',
      DisplayName: '<aqua><bold>Diamond Cache</bold> <gray>x16',
      DisplayItem: 'diamond',
      DisplayAmount: 16,
      DisplayLore: [
        '<gray>A gleaming stack of pure diamonds.',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Weight: 30,
      Commands: ['give %player% diamond 16'],
    }),
    makePrize({
      id: 'golden_feast',
      DisplayName: '<gold><bold>Enchanted Golden Apples</bold> <gray>x4',
      DisplayItem: 'enchanted_golden_apple',
      DisplayAmount: 4,
      DisplayLore: [
        '<gray>Four radiant apples for boss fights.',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Weight: 22,
      Commands: ['give %player% enchanted_golden_apple 4'],
    }),
    makePrize({
      id: 'bonus_keys',
      DisplayName: '<yellow><bold>2× Bonus Mythic Keys</bold>',
      DisplayItem: 'tripwire_hook',
      DisplayAmount: 2,
      DisplayLore: [
        '<gray>Two free virtual keys for another spin!',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Weight: 18,
      Commands: ['crates give virtual MythicCrate 2 %player%'],
    }),
  ],
};

/** ExecutableItems Dedicated Preset */
const executableItemsPreset: CrateConfig = {
  ...csgoPreset,
  fileName: 'ExecutableCrate',
  CrateType: 'CSGO',
  Slot: 12,
  Name: '<bold><gradient:#f97316:#facc15>ExecutableItems Arsenal</gradient></bold>',
  Item: 'blaze_rod',
  Preview: {
    ...csgoPreset.Preview,
    Name: '<bold><gold>ExecutableItems Crate Preview</bold>',
    Rows: 4,
    Glass: { ...csgoPreset.Preview.Glass, Item: 'orange_stained_glass_pane' },
  },
  PhysicalKey: {
    ...csgoPreset.PhysicalKey,
    Name: '<bold><gold>ExecutableItems Key</bold>',
    Item: 'blaze_rod',
  },
  Hologram: {
    ...csgoPreset.Hologram,
    Message: [
      '<bold><gold>ExecutableItems Crate</bold>',
      '<gray>Win custom ability items!',
    ],
  },
  buttons: [],
  Prizes: [
    makePrize({
      id: 'ei_inferno_blade',
      DisplayName: '<bold><red>Inferno Cleaver</bold>',
      DisplayItem: 'netherite_sword',
      DisplayLore: [
        '<gray>Right-click to unleash a ring of fire.',
        '<dark_gray>Plugin: ExecutableItems',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Weight: 8,
      Firework: true,
      Commands: ['ei give %player% inferno_cleaver 1'],
    }),
    makePrize({
      id: 'ei_grappling_hook',
      DisplayName: '<bold><aqua>Skyline Grappling Hook</bold>',
      DisplayItem: 'fishing_rod',
      DisplayLore: [
        '<gray>Launch yourself across terrain with 5s cooldown.',
        '<dark_gray>Plugin: ExecutableItems',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Weight: 18,
      Commands: ['ei give %player% grappling_hook 1'],
    }),
    makePrize({
      id: 'ei_3x3_pickaxe',
      DisplayName: '<bold><yellow>Trench 3×3 Pickaxe</bold>',
      DisplayItem: 'diamond_pickaxe',
      DisplayLore: [
        '<gray>Mines a full 3×3 tunnel in one swing.',
        '<dark_gray>Plugin: ExecutableItems',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Weight: 15,
      Commands: ['ei give %player% trench_pickaxe 1'],
    }),
    makePrize({
      id: 'ei_sell_wand',
      DisplayName: '<bold><green>2× Multiplier Sell Wand</bold>',
      DisplayItem: 'stick',
      DisplayLore: [
        '<gray>Right-click any chest to sell its contents for 2×.',
        '<dark_gray>Plugin: ExecutableItems',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Weight: 22,
      Commands: ['ei give %player% sell_wand_2x 1'],
    }),
    makePrize({
      id: 'ei_chunk_buster',
      DisplayName: '<bold><gold>Chunk Buster</bold> <gray>x2',
      DisplayItem: 'beacon',
      DisplayAmount: 2,
      DisplayLore: [
        '<gray>Clears an entire claimed chunk down to bedrock.',
        '<dark_gray>Plugin: ExecutableItems',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Weight: 25,
      Commands: ['ei give %player% chunk_buster 2'],
    }),
    makePrize({
      id: 'ei_healing_totem',
      DisplayName: '<bold><light_purple>Phoenix Elixir</bold> <gray>x3',
      DisplayItem: 'potion',
      DisplayAmount: 3,
      DisplayLore: [
        '<gray>Instant full heal + 10s absorption.',
        '<dark_gray>Plugin: ExecutableItems',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Weight: 32,
      Commands: ['ei give %player% phoenix_elixir 3'],
    }),
  ],
};

/** MMOItems Dedicated Preset */
const mmoItemsPreset: CrateConfig = {
  ...csgoPreset,
  fileName: 'MMOLootCrate',
  CrateType: 'CSGO',
  Slot: 14,
  Name: '<bold><gradient:#38bdf8:#34d399>MMOItems RPG Loot Crate</gradient></bold>',
  Item: 'diamond_sword',
  Preview: {
    ...csgoPreset.Preview,
    Name: '<bold><aqua>MMOItems RPG Loot Preview</bold>',
    Rows: 4,
    Glass: { ...csgoPreset.Preview.Glass, Item: 'cyan_stained_glass_pane' },
  },
  PhysicalKey: {
    ...csgoPreset.PhysicalKey,
    Name: '<bold><aqua>RPG Dungeon Key</bold>',
    Item: 'prismarine_shard',
  },
  Hologram: {
    ...csgoPreset.Hologram,
    Message: [
      '<bold><aqua>MMOItems RPG Crate</bold>',
      '<gray>Weapons, armor sets & gem stones',
    ],
  },
  buttons: [],
  Prizes: [
    makePrize({
      id: 'mmo_dragon_slayer',
      DisplayName: '<bold><red>Dragon Slayer Greatsword</bold>',
      DisplayItem: 'netherite_sword',
      DisplayLore: [
        '<gray>Type: <white>SWORD <dark_gray>· <gold>Mythic',
        '<gray>High crit strike & bleed damage.',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Weight: 6,
      Firework: true,
      Commands: ['mmoitems give SWORD DRAGON_SLAYER %player% 1'],
    }),
    makePrize({
      id: 'mmo_arcane_staff',
      DisplayName: '<bold><aqua>Astral Conduit Staff</bold>',
      DisplayItem: 'breeze_rod',
      DisplayLore: [
        '<gray>Type: <white>STAFF <dark_gray>· <aqua>Epic',
        '<gray>+25% Magic Damage & Mana Regen.',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Weight: 12,
      Firework: true,
      Commands: ['mmoitems give STAFF ASTRAL_CONDUIT %player% 1'],
    }),
    makePrize({
      id: 'mmo_warden_plate',
      DisplayName: '<bold><dark_aqua>Warden\'s Chestplate</bold>',
      DisplayItem: 'netherite_chestplate',
      DisplayLore: [
        '<gray>Type: <white>ARMOR <dark_gray>· <aqua>Epic',
        '<gray>+40 Max Health & Knockback Resist.',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      DisplayTrim: { Pattern: 'ward', Material: 'diamond' },
      Weight: 14,
      Commands: ['mmoitems give ARMOR WARDEN_CHESTPLATE %player% 1'],
    }),
    makePrize({
      id: 'mmo_ruby_gem',
      DisplayName: '<bold><red>Flawless Attack Gem</bold>',
      DisplayItem: 'redstone',
      DisplayLore: [
        '<gray>Type: <white>GEM_STONE',
        '<gray>Socket into any weapon for +8% Damage.',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Weight: 26,
      Commands: ['mmoitems give GEM_STONE FLAWLESS_ATTACK_GEM %player% 1'],
    }),
    makePrize({
      id: 'mmo_dungeon_scroll',
      DisplayName: '<bold><yellow>Scroll of Identification</bold> <gray>x3',
      DisplayItem: 'paper',
      DisplayAmount: 3,
      DisplayLore: [
        '<gray>Type: <white>CONSUMABLE',
        '<gray>Reveals unidentified dungeon drops.',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Weight: 35,
      Commands: ['mmoitems give CONSUMABLE IDENTIFY_SCROLL %player% 3'],
    }),
  ],
};

/** ItemsAdder Dedicated Preset */
const itemsAdderPreset: CrateConfig = {
  ...csgoPreset,
  fileName: 'ItemsAdderCrate',
  CrateType: 'CSGO',
  Slot: 15,
  Name: '<bold><gradient:#34d399:#fbbf24>ItemsAdder Custom Pack Crate</gradient></bold>',
  Item: 'emerald',
  Preview: {
    ...csgoPreset.Preview,
    Name: '<bold><green>ItemsAdder Custom Crate</bold>',
    Rows: 4,
    Glass: { ...csgoPreset.Preview.Glass, Item: 'lime_stained_glass_pane' },
  },
  PhysicalKey: {
    ...csgoPreset.PhysicalKey,
    Name: '<bold><green>Custom Pack Key</bold>',
    Item: 'lime_dye',
    Model: { Namespace: 'mypack', Id: 'crate_key' },
  },
  Hologram: {
    ...csgoPreset.Hologram,
    Message: [
      '<bold><green>ItemsAdder Crate</bold>',
      '<gray>Custom textured weapons, hats & furniture!',
    ],
  },
  buttons: [],
  Prizes: [
    makePrize({
      id: 'ia_ruby_katana',
      DisplayName: '<bold><red>Ruby Katana</bold>',
      DisplayItem: 'diamond_sword',
      DisplayLore: [
        '<gray>Custom 3D textured blade.',
        '<dark_gray>ItemsAdder: mypack:ruby_katana',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Glowing: 'add_glow',
      Weight: 8,
      Firework: true,
      Settings: {
        ...createDefaultPrize('ia_ruby_katana').Settings,
        Model: { Namespace: 'mypack', Id: 'ruby_katana' },
      },
      Commands: ['iagive %player% mypack:ruby_katana 1'],
    }),
    makePrize({
      id: 'ia_crown_hat',
      DisplayName: '<bold><gold>Royal Cosmetic Crown</bold>',
      DisplayItem: 'golden_helmet',
      DisplayLore: [
        '<gray>Wearable custom 3D cosmetic hat.',
        '<dark_gray>ItemsAdder: mypack:royal_crown',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Weight: 14,
      Firework: true,
      Settings: {
        ...createDefaultPrize('ia_crown_hat').Settings,
        Model: { Namespace: 'mypack', Id: 'royal_crown' },
      },
      Commands: ['iagive %player% mypack:royal_crown 1'],
    }),
    makePrize({
      id: 'ia_emerald_pick',
      DisplayName: '<bold><green>Emerald Vein Pickaxe</bold>',
      DisplayItem: 'diamond_pickaxe',
      DisplayLore: [
        '<gray>Custom ItemsAdder mining tool.',
        '<dark_gray>ItemsAdder: mypack:emerald_pickaxe',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Weight: 20,
      Settings: {
        ...createDefaultPrize('ia_emerald_pick').Settings,
        Model: { Namespace: 'mypack', Id: 'emerald_pickaxe' },
      },
      Commands: ['iagive %player% mypack:emerald_pickaxe 1'],
    }),
    makePrize({
      id: 'ia_plushie',
      DisplayName: '<bold><aqua>Dragon Plushie Furniture</bold>',
      DisplayItem: 'dragon_head',
      DisplayLore: [
        '<gray>Placeable decorative plushie for your base.',
        '<dark_gray>ItemsAdder: mypack:dragon_plushie',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Weight: 28,
      Settings: {
        ...createDefaultPrize('ia_plushie').Settings,
        Model: { Namespace: 'mypack', Id: 'dragon_plushie' },
      },
      Commands: ['iagive %player% mypack:dragon_plushie 1'],
    }),
    makePrize({
      id: 'ia_coins',
      DisplayName: '<bold><yellow>Server Coin Bundle</bold> <gray>x5',
      DisplayItem: 'gold_nugget',
      DisplayAmount: 5,
      DisplayLore: [
        '<gray>Spendable at the custom ItemsAdder shop.',
        '<dark_gray>ItemsAdder: mypack:gold_coin',
        '',
        '<gray>Chance: <yellow>%chance%%',
      ],
      Weight: 35,
      Settings: {
        ...createDefaultPrize('ia_coins').Settings,
        Model: { Namespace: 'mypack', Id: 'gold_coin' },
      },
      Commands: ['iagive %player% mypack:gold_coin 5'],
    }),
  ],
};

const cosmicPreset: CrateConfig = {
  ...csgoPreset,
  fileName: 'CosmicVault',
  CrateType: 'Cosmic',
  Slot: 15,
  Name: '<bold><gradient:#38bdf8:#818cf8>Celestial Cosmic Vault</gradient></bold>',
  Item: 'ender_chest',
  BroadCast: '%prefix%<gold>%player% <gray>is unlocking a <aqua>Celestial Cosmic Vault</aqua>!',
  Animation: {
    ...csgoPreset.Animation,
    Name: '<bold><aqua>Pick 4 Mystery Chests</bold>',
  },
  Preview: {
    ...csgoPreset.Preview,
    Name: '<bold><aqua>Cosmic Vault Prizes</bold>',
    Rows: 4,
    Glass: { ...csgoPreset.Preview.Glass, Item: 'blue_stained_glass_pane' },
  },
  buttons: [],
  PhysicalKey: {
    ...csgoPreset.PhysicalKey,
    Name: '<bold><aqua>Cosmic Vault Key</bold>',
    Item: 'amethyst_shard',
  },
  Hologram: {
    ...csgoPreset.Hologram,
    Message: [
      '<bold><aqua>Cosmic Vault</bold>',
      '<gray>Pick <yellow>4 mystery chests</yellow>!',
    ],
  },
  tierPreview: {
    toggle: true,
    rows: 5,
    glass: {
      toggle: true,
      name: ' ',
      item: 'blue_stained_glass_pane',
      customModelData: '',
      model: { namespace: '', id: '' },
      flagsComponents: [],
    },
  },
  CrateTypeSettings: {
    TotalPrizeAmount: 4,
    MysteryCrate: {
      Item: 'chest',
      Name: '<bold><white>Mystery Chest #%Slot%</bold>',
      Lore: ['<gray>Click to select this chest.', '<yellow>Pick 4 total!'],
      CustomModelData: '',
      Model: { Namespace: '', Id: '' },
      flagsComponents: [],
    },
    PickedCrate: {
      Item: 'cyan_stained_glass_pane',
      Name: '<bold><aqua>Picked Chest #%slot%</bold>',
      Lore: ['<gray>Selected! Awaiting reveal...'],
      CustomModelData: '',
      Model: { Namespace: '', Id: '' },
      flagsComponents: [],
    },
  },
  Tiers: [
    {
      id: 'Common',
      Name: '<gray><bold>Common Tier</bold>',
      Lore: ['<gray>Reliable everyday supplies.', '<gray>Tier Chance: <yellow>%chance%%'],
      Item: 'chest',
      CustomModelData: '',
      Model: { Namespace: '', Id: '' },
      flagsComponents: [],
      Weight: 55,
      Slot: 20,
    },
    {
      id: 'Rare',
      Name: '<aqua><bold>Rare Tier</bold>',
      Lore: ['<aqua>Enchanted tools & combat gear.', '<gray>Tier Chance: <yellow>%chance%%'],
      Item: 'trapped_chest',
      CustomModelData: '',
      Model: { Namespace: '', Id: '' },
      flagsComponents: [],
      Weight: 30,
      Slot: 22,
    },
    {
      id: 'Celestial',
      Name: '<gold><bold>Celestial Tier</bold>',
      Lore: ['<gold>Ultra-rare server relics!', '<gray>Tier Chance: <yellow>%chance%%'],
      Item: 'ender_chest',
      CustomModelData: '',
      Model: { Namespace: '', Id: '' },
      flagsComponents: [],
      Weight: 15,
      Slot: 24,
    },
  ],
  Prizes: csgoPreset.Prizes.map((p, i) => ({
    ...p,
    Tiers: i < 2 ? ['Celestial'] : i < 4 ? ['Rare'] : ['Common'],
  })),
};

const casinoPreset: CrateConfig = {
  ...cosmicPreset,
  fileName: 'RoyalCasino',
  CrateType: 'Casino',
  Slot: 11,
  Name: '<bold><gradient:#facc15:#ef4444>Royal Jackpot Casino</gradient></bold>',
  Item: 'gold_block',
  Animation: {
    ...csgoPreset.Animation,
    Name: '<bold><gold>Spinning 3-Reel Jackpot...</bold>',
  },
  Preview: {
    ...csgoPreset.Preview,
    Name: '<bold><gold>Royal Casino Prizes</bold>',
    Glass: { ...csgoPreset.Preview.Glass, Item: 'red_stained_glass_pane' },
  },
  tierPreview: {
    toggle: true,
    rows: 5,
    glass: {
      toggle: true,
      name: ' ',
      item: 'red_stained_glass_pane',
      customModelData: '',
      model: { namespace: '', id: '' },
      flagsComponents: [],
    },
  },
  random: {
    toggle: false,
    types: { row1: 'Common', row2: 'Rare', row3: 'Celestial' },
  },
  PhysicalKey: {
    ...csgoPreset.PhysicalKey,
    Name: '<bold><gold>Casino Chip Token</bold>',
    Item: 'gold_nugget',
  },
};

const quadPreset: CrateConfig = {
  ...csgoPreset,
  fileName: 'AncientQuad',
  CrateType: 'QuadCrate',
  InGUI: false,
  Slot: -1,
  Name: '<bold><green>Ancient Ruin QuadCrate</bold>',
  Item: 'beacon',
  buttons: [],
  Settings: {
    ...csgoPreset.Settings,
    QuadCrateTimer: 180,
    Rewards: { ...csgoPreset.Settings.Rewards, ReRollSpin: false },
  },
  structure: { random: false, file: 'nether.nbt' },
  particles: { type: 'crimson_spore', color: '235,64,52' },
  PhysicalKey: {
    ...csgoPreset.PhysicalKey,
    Name: '<bold><red>Nether Ruin Key</bold>',
    Item: 'blaze_rod',
  },
};

export const CRATE_PRESETS: CratePreset[] = [
  {
    id: 'csgo',
    label: 'Mythic CSGO Crate',
    badge: 'CSGO',
    config: csgoPreset,
    buttons: { crate_info: createDefaultButton('crate_info') },
  },
  {
    id: 'executableitems',
    label: 'ExecutableItems Arsenal',
    badge: 'ExecutableItems',
    config: executableItemsPreset,
  },
  {
    id: 'mmoitems',
    label: 'MMOItems RPG Loot',
    badge: 'MMOItems',
    config: mmoItemsPreset,
  },
  {
    id: 'itemsadder',
    label: 'ItemsAdder Custom Pack',
    badge: 'ItemsAdder',
    config: itemsAdderPreset,
  },
  { id: 'cosmic', label: 'Celestial Cosmic', badge: 'Cosmic', config: cosmicPreset },
  { id: 'casino', label: 'Royal 3-Reel Casino', badge: 'Casino', config: casinoPreset },
  { id: 'quad', label: 'Ancient QuadCrate', badge: 'QuadCrate', config: quadPreset },
];
