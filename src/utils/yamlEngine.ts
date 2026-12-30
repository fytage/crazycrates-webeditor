import * as yaml from 'js-yaml';
import {
  CRATE_TYPE_META_MAP,
  type CrateConfig,
  type CrateType,
  type CustomButtonFile,
  type FrameItemConfig,
  type GlowingMode,
  type PotionEffectConfig,
  type PrizeConfig,
  type RewardItemConfig,
  type StaticButtonPlacement,
  type TierConfig,
  type ValidationIssue,
  ENCHANTMENTS,
  BANNER_PATTERNS,
} from '../types/crate';
import { hasLegacyColorCodes } from './minimessage';

type AnyRecord = Record<string, unknown>;

const VALID_CRATE_TYPES = new Set<CrateType>([
  'CSGO',
  'Casino',
  'Cosmic',
  'Roulette',
  'Wheel',
  'Wonder',
  'War',
  'QuickCrate',
  'CrateOnTheGo',
  'FireCracker',
  'QuadCrate',
]);

function isRecord(v: unknown): v is AnyRecord {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function str(v: unknown, fallback = ''): string {
  if (v === undefined || v === null) return fallback;
  return String(v);
}

function num(v: unknown, fallback: number): number {
  if (typeof v === 'number' && !Number.isNaN(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const parsed = Number(v);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

function bool(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') {
    if (v.toLowerCase() === 'true') return true;
    if (v.toLowerCase() === 'false') return false;
  }
  return fallback;
}

function strList(v: unknown, fallback: string[] = []): string[] {
  if (Array.isArray(v)) return v.map((x) => String(x));
  return fallback;
}

function normalizeGlowing(v: unknown): GlowingMode {
  if (v === true) return 'add_glow';
  if (v === false) return 'remove_glow';
  const s = str(v, 'none').toLowerCase().trim();
  if (s === 'add_glow' || s === 'true') return 'add_glow';
  if (s === 'remove_glow' || s === 'false') return 'remove_glow';
  return 'none';
}

function normalizeCrateType(raw: unknown): CrateType {
  const s = str(raw, 'CSGO').trim().toLowerCase();
  for (const t of VALID_CRATE_TYPES) {
    if (t.toLowerCase() === s) return t;
  }
  return 'CSGO';
}

function parseCmd(v: unknown): string {
  if (v === undefined || v === null || v === -1 || v === '-1' || v === '') return '';
  return String(v);
}

function parsePotions(raw: unknown): PotionEffectConfig[] {
  if (!isRecord(raw)) return [];
  return Object.entries(raw).map(([key, val]) => {
    const rec = isRecord(val) ? val : {};
    const style = isRecord(rec.style) ? rec.style : {};
    return {
      id: key,
      type: str(rec.type, key),
      duration: num(rec.duration, 10),
      level: num(rec.level, 1),
      style: {
        icon: bool(style.icon, false),
        ambient: bool(style.ambient, false),
        particles: bool(style.particles, false),
      },
    };
  });
}

function serializePotions(potions: PotionEffectConfig[]): AnyRecord | undefined {
  if (!potions.length) return undefined;
  const out: AnyRecord = {};
  for (const p of potions) {
    const key = p.id.trim() || p.type || 'effect';
    out[key] = {
      type: p.type,
      duration: p.duration,
      level: p.level,
      style: {
        icon: p.style.icon,
        ambient: p.style.ambient,
        particles: p.style.particles,
      },
    };
  }
  return out;
}

const ENCHANT_SET = new Set(ENCHANTMENTS);
const PATTERN_SET = new Set(BANNER_PATTERNS);

/** Parse CrazyCrates legacy string item format: "Item:diamond_sword, Amount:1, ..." */
export function parseLegacyItemString(raw: string, id: string): RewardItemConfig {
  const item: RewardItemConfig = {
    id,
    material: 'stone',
    name: '',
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

  const tokens = raw.split(', ');
  for (const token of tokens) {
    const colonIdx = token.indexOf(':');
    if (colonIdx === -1) continue;
    const key = token.slice(0, colonIdx).trim().toLowerCase();
    const val = token.slice(colonIdx + 1).trim();

    switch (key) {
      case 'item':
        item.material = val.toLowerCase();
        break;
      case 'data':
        item.data = val;
        break;
      case 'name':
        item.name = val;
        break;
      case 'glowing':
        item.settings.glowing = normalizeGlowing(val);
        break;
      case 'amount':
        item.amount = Math.max(1, num(val, 1));
        break;
      case 'damage':
        item.settings.damage = num(val, -1);
        break;
      case 'lore':
        item.lore = val.split(',').map((l) => l.trim());
        break;
      case 'player':
        item.settings.player = val;
        break;
      case 'skull':
        item.settings.skull = val;
        break;
      case 'custom-model-data':
        item.customModelData = parseCmd(val);
        break;
      case 'unbreakable-item':
        item.unbreakableItem = bool(val, false);
        break;
      case 'hide-tool-tip':
        item.hideToolTip = bool(val, false);
        break;
      case 'components':
        item.hiddenComponents = val.split(',').map((c) => c.trim()).filter(Boolean);
        break;
      case 'trim': {
        const [pat, mat] = val.split(';');
        item.settings.trim = { pattern: pat?.trim() ?? '', material: mat?.trim() ?? '' };
        break;
      }
      case 'rgb':
        if (item.settings.colorMode === 'none' && val) {
          item.settings.colorMode = 'rgb';
          item.settings.rgb = val;
        }
        break;
      case 'color':
        if (val) {
          item.settings.colorMode = 'color';
          item.settings.color = val;
        }
        break;
      default:
        if (ENCHANT_SET.has(key) || !Number.isNaN(Number(val))) {
          const lvl = num(val, -1);
          if (lvl > 0) item.enchantments[key] = lvl;
        } else if (PATTERN_SET.has(key)) {
          item.settings.patterns.push({ pattern: key, color: val });
        }
        break;
    }
  }
  return item;
}

function parseModernRewardItem(id: string, raw: AnyRecord): RewardItemConfig {
  const settings = isRecord(raw.settings) ? raw.settings : {};
  const model = isRecord(raw.model) ? raw.model : {};
  const flags = isRecord(raw.flags) ? raw.flags : {};
  const trim = isRecord(settings.trim) ? settings.trim : {};

  // Spec 8.2: In Prizes.*.Items.*.settings, color wins over rgb
  const colorVal = str(settings.color, '');
  const rgbVal = str(settings.rgb, '');
  const colorMode: 'none' | 'color' | 'rgb' = colorVal
    ? 'color'
    : rgbVal
      ? 'rgb'
      : 'none';

  const enchantments: Record<string, number> = {};
  if (isRecord(raw.enchantments)) {
    for (const [eKey, eVal] of Object.entries(raw.enchantments)) {
      enchantments[eKey.toLowerCase()] = num(eVal, 1);
    }
  }

  const patterns: Array<{ pattern: string; color: string }> = [];
  if (isRecord(settings.patterns)) {
    for (const [pKey, pVal] of Object.entries(settings.patterns)) {
      patterns.push({ pattern: pKey, color: str(pVal, 'white') });
    }
  }

  return {
    id,
    material: str(raw.material, 'stone').toLowerCase(),
    data: raw.data ? str(raw.data) : undefined,
    name: str(raw.name, ''),
    lore: strList(raw.lore, []),
    amount: Math.max(1, num(raw.amount, 1)),
    customModelData: parseCmd(raw['custom-model-data']),
    model: {
      namespace: str(model.namespace, ''),
      id: str(model.id, ''),
    },
    hideToolTip: bool(raw['hide-tool-tip'], false),
    hiddenComponents: strList(raw['hidden-components'], strList(flags.components, [])),
    unbreakableItem: bool(raw['unbreakable-item'], false),
    enchantments,
    settings: {
      glowing: normalizeGlowing(settings.glowing),
      damage: num(settings.damage, -1),
      player: str(settings.player, ''),
      skull: str(settings.skull, ''),
      colorMode,
      color: colorVal,
      rgb: rgbVal,
      trim: {
        pattern: str(trim.pattern, ''),
        material: str(trim.material, ''),
      },
      patterns,
      potions: parsePotions(settings.potions),
    },
  };
}

function parseRewardItems(raw: unknown): RewardItemConfig[] {
  if (Array.isArray(raw)) {
    return raw.map((entry, idx) => parseLegacyItemString(str(entry), String(idx + 1)));
  }
  if (isRecord(raw)) {
    return Object.entries(raw).map(([id, val]) =>
      parseModernRewardItem(id, isRecord(val) ? val : {})
    );
  }
  return [];
}

function serializeRewardItems(items: RewardItemConfig[]): AnyRecord | undefined {
  if (!items.length) return undefined;
  const out: AnyRecord = {};
  for (const item of items) {
    const key = item.id.trim() || '1';
    const obj: AnyRecord = {
      material: item.material || 'stone',
    };
    if (item.data) obj.data = item.data;
    if (item.name) obj.name = item.name;
    if (item.lore.length > 0) obj.lore = item.lore;
    if (item.amount !== 1) obj.amount = item.amount;
    if (item.customModelData) {
      const asNum = Number(item.customModelData);
      obj['custom-model-data'] = Number.isNaN(asNum) ? item.customModelData : asNum;
    }
    if (item.model.namespace || item.model.id) {
      obj.model = { namespace: item.model.namespace, id: item.model.id };
    }
    if (item.hideToolTip) obj['hide-tool-tip'] = true;
    if (item.hiddenComponents.length > 0) obj['hidden-components'] = item.hiddenComponents;
    if (item.unbreakableItem) obj['unbreakable-item'] = true;
    if (Object.keys(item.enchantments).length > 0) obj.enchantments = item.enchantments;

    const settings: AnyRecord = {};
    if (item.settings.glowing !== 'none') settings.glowing = item.settings.glowing;
    if (item.settings.damage >= 0) settings.damage = item.settings.damage;
    if (item.settings.player) settings.player = item.settings.player;
    if (item.settings.skull) settings.skull = item.settings.skull;
    // Spec 8.2: only write one of color or rgb
    if (item.settings.colorMode === 'color' && item.settings.color) {
      settings.color = item.settings.color;
    } else if (item.settings.colorMode === 'rgb' && item.settings.rgb) {
      settings.rgb = item.settings.rgb;
    }
    if (item.settings.trim.pattern || item.settings.trim.material) {
      settings.trim = {
        pattern: item.settings.trim.pattern || 'sentry',
        material: item.settings.trim.material || 'quartz',
      };
    }
    if (item.settings.patterns.length > 0) {
      const patMap: AnyRecord = {};
      for (const p of item.settings.patterns) {
        if (p.pattern) patMap[p.pattern] = p.color || 'white';
      }
      if (Object.keys(patMap).length > 0) settings.patterns = patMap;
    }
    const potionsObj = serializePotions(item.settings.potions);
    if (potionsObj) settings.potions = potionsObj;

    if (Object.keys(settings).length > 0) obj.settings = settings;
    out[key] = obj;
  }
  return out;
}

function parseFrameItems(raw: unknown): FrameItemConfig[] {
  if (!isRecord(raw)) return [];
  return Object.entries(raw).map(([id, val]) => {
    const rec = isRecord(val) ? val : {};
    return {
      id,
      name: str(rec.name, ' '),
      lore: strList(rec.lore, []),
      material: str(rec.material, 'gray_stained_glass_pane').toLowerCase(),
      amount: Math.max(1, num(rec.amount, 1)),
    };
  });
}

function serializeFrameItems(items: FrameItemConfig[]): AnyRecord {
  const out: AnyRecord = {};
  for (const item of items) {
    out[item.id || '1'] = {
      name: item.name,
      lore: item.lore,
      material: item.material || 'gray_stained_glass_pane',
      amount: item.amount || 1,
    };
  }
  return out;
}

export function parseCrateYaml(yamlText: string, fileName = 'MyCrate'): CrateConfig {
  const doc = yaml.load(yamlText);
  if (!isRecord(doc) || !isRecord(doc.Crate)) {
    throw new Error('YAML must contain a top-level "Crate:" section.');
  }
  const c = doc.Crate;
  const crateType = normalizeCrateType(c.CrateType);

  const model = isRecord(c.Model) ? c.Model : {};
  const flags = isRecord(c.flags) ? c.flags : {};
  const displayTrim = isRecord(c.DisplayTrim) ? c.DisplayTrim : {};
  const openingCommand = isRecord(c['opening-command']) ? c['opening-command'] : {};
  const sound = isRecord(c.sound) ? c.sound : {};
  const cycleSound = isRecord(sound['cycle-sound']) ? sound['cycle-sound'] : {};
  const clickSound = isRecord(sound['click-sound']) ? sound['click-sound'] : {};
  const stopSound = isRecord(sound['stop-sound']) ? sound['stop-sound'] : {};

  const settings = isRecord(c.Settings) ? c.Settings : {};
  const reqs = isRecord(settings.Requirements) ? settings.Requirements : {};
  const reqKey = isRecord(reqs.Key) ? reqs.Key : {};
  const reqKeySound = isRecord(reqKey.Sound) ? reqKey.Sound : {};
  const quadCrate = isRecord(settings['Quad-Crate']) ? settings['Quad-Crate'] : {};
  const csgoSettings = isRecord(settings.CSGO) ? settings.CSGO : {};
  const border = isRecord(settings.Border) ? settings.Border : {};
  const glassBorder = isRecord(border['Glass-Border']) ? border['Glass-Border'] : {};
  const broadcast = isRecord(settings.Broadcast) ? settings.Broadcast : {};
  const rewards = isRecord(settings.Rewards) ? settings.Rewards : {};
  const rewardsPerm = isRecord(rewards.Permission) ? rewards.Permission : {};

  const animation = isRecord(c.Animation) ? c.Animation : {};
  const glassFrame = isRecord(animation['Glass-Frame']) ? animation['Glass-Frame'] : {};
  const gfRandom = isRecord(glassFrame.Random) ? glassFrame.Random : {};

  // Spec 8.1: Settings.Border.Glass-Border.Toggle overrides Animation.Glass-Frame.Toggle
  const glassFrameToggle =
    glassBorder.Toggle !== undefined
      ? bool(glassBorder.Toggle, true)
      : bool(glassFrame.Toggle, true);

  const preview = isRecord(c.Preview) ? c.Preview : {};
  const previewGlass = isRecord(preview.Glass) ? preview.Glass : {};
  const previewGlassModel = isRecord(previewGlass.Model) ? previewGlass.Model : {};
  const previewGlassFlags = isRecord(previewGlass.flags) ? previewGlass.flags : {};

  // Spec 8.1: Preview.ChestLines overrides Preview.Rows
  const rawRows =
    preview.ChestLines !== undefined ? num(preview.ChestLines, 6) : num(preview.Rows, 6);

  const buttons: StaticButtonPlacement[] = [];
  if (isRecord(c.buttons)) {
    for (const [bId, bVal] of Object.entries(c.buttons)) {
      if (!isRecord(bVal)) continue;
      const rawSlot = bVal.slot;
      const slots = Array.isArray(rawSlot)
        ? rawSlot.map((s) => num(s, -1)).filter((s) => s >= 0)
        : num(rawSlot, -1) >= 0
          ? [num(rawSlot, -1)]
          : [];
      buttons.push({
        id: bId,
        key: str(bVal.key, ''),
        slots,
      });
    }
  }

  const pk = isRecord(c.PhysicalKey) ? c.PhysicalKey : {};
  const pkModel = isRecord(pk.Model) ? pk.Model : {};
  const pkSettings = isRecord(pk.Settings) ? pk.Settings : {};
  const pkFlags = isRecord(pk.flags) ? pk.flags : {};
  const pkColor = str(pkSettings.Color, '');
  const pkRgb = str(pkSettings.RGB, '');

  const holo = isRecord(c.Hologram) ? c.Hologram : {};
  const structure = isRecord(c.structure) ? c.structure : {};
  const particles = isRecord(c.particles) ? c.particles : {};

  const tierPreview = isRecord(c['tier-preview']) ? c['tier-preview'] : {};
  const tpGlass = isRecord(tierPreview.glass) ? tierPreview.glass : {};
  const tpGlassModel = isRecord(tpGlass.model) ? tpGlass.model : {};
  const tpGlassFlags = isRecord(tpGlass.flags) ? tpGlass.flags : {};

  const randomSec = isRecord(c.random) ? c.random : {};
  const randomTypes = isRecord(randomSec.types) ? randomSec.types : {};

  const cts = isRecord(c['Crate-Type-Settings']) ? c['Crate-Type-Settings'] : {};
  const mystery = isRecord(cts['Mystery-Crate']) ? cts['Mystery-Crate'] : {};
  const mysteryModel = isRecord(mystery.Model) ? mystery.Model : {};
  const mysteryFlags = isRecord(mystery.flags) ? mystery.flags : {};
  const picked = isRecord(cts['Picked-Crate']) ? cts['Picked-Crate'] : {};
  const pickedModel = isRecord(picked.Model) ? picked.Model : {};
  const pickedFlags = isRecord(picked.flags) ? picked.flags : {};

  const tiers: TierConfig[] = [];
  if (isRecord(c.Tiers)) {
    for (const [tId, tVal] of Object.entries(c.Tiers)) {
      if (!isRecord(tVal)) continue;
      const tModel = isRecord(tVal.Model) ? tVal.Model : {};
      const tFlags = isRecord(tVal.flags) ? tVal.flags : {};
      tiers.push({
        id: tId,
        Name: str(tVal.Name, ''),
        Lore: strList(tVal.Lore, []),
        Item: str(tVal.Item, 'chest').toLowerCase(),
        CustomModelData: parseCmd(tVal['Custom-Model-Data']),
        Model: {
          Namespace: str(tModel.Namespace, ''),
          Id: str(tModel.Id, ''),
        },
        flagsComponents: strList(tFlags.components, []),
        Weight: num(tVal.Weight, 10),
        Slot: num(tVal.Slot, 0),
      });
    }
  }

  const prizes: PrizeConfig[] = [];
  if (isRecord(c.Prizes)) {
    for (const [pId, pVal] of Object.entries(c.Prizes)) {
      if (!isRecord(pVal)) continue;
      const pTrim = isRecord(pVal.DisplayTrim) ? pVal.DisplayTrim : {};
      const pFlags = isRecord(pVal.flags) ? pVal.flags : {};
      const pSettings = isRecord(pVal.Settings) ? pVal.Settings : {};
      const pModel = isRecord(pSettings.Model) ? pSettings.Model : {};
      const pBroadcast = isRecord(pSettings.Broadcast) ? pSettings.Broadcast : {};
      const alt = isRecord(pVal['Alternative-Prize']) ? pVal['Alternative-Prize'] : {};

      // Spec 8.1: Prizes.*.Lore overrides Prizes.*.DisplayLore
      const lore =
        pVal.Lore !== undefined ? strList(pVal.Lore, []) : strList(pVal.DisplayLore, []);
      // Legacy Patterns alias
      const patterns =
        pVal.DisplayPatterns !== undefined
          ? strList(pVal.DisplayPatterns, [])
          : strList(pVal.Patterns, []);

      // Spec 8.2: In Prizes.*.Settings, RGB wins over Color
      const pRgb = str(pSettings.RGB, '');
      const pColor = str(pSettings.Color, '');
      const pColorMode: 'none' | 'color' | 'rgb' = pRgb
        ? 'rgb'
        : pColor
          ? 'color'
          : 'none';

      prizes.push({
        id: pId,
        DisplayName: str(pVal.DisplayName, ''),
        DisplayItem: str(pVal.DisplayItem, 'red_terracotta').toLowerCase(),
        DisplayData: pVal.DisplayData ? str(pVal.DisplayData) : undefined,
        DisplayAmount: Math.max(1, Math.min(99, num(pVal.DisplayAmount, 1))),
        DisplayLore: lore,
        Glowing: normalizeGlowing(pVal.Glowing),
        DisplayDamage: num(pVal.DisplayDamage, -1),
        Unbreakable: bool(pVal.Unbreakable, false),
        DisplayEnchantments: strList(pVal.DisplayEnchantments, []),
        DisplayTrim: {
          Pattern: str(pTrim.Pattern, ''),
          Material: str(pTrim.Material, ''),
        },
        DisplayPatterns: patterns,
        DisplayPotions: parsePotions(pVal.DisplayPotions),
        Player: str(pVal.Player, ''),
        Skull: str(pVal.Skull, ''),
        flagsComponents: strList(pFlags.components, []),
        Weight: num(pVal.Weight, 10),
        Firework: bool(pVal.Firework, false),
        Tiers: strList(pVal.Tiers, []),
        Settings: {
          CustomModelData: parseCmd(pSettings['Custom-Model-Data']),
          Model: {
            Namespace: str(pModel.Namespace, ''),
            Id: str(pModel.Id, ''),
          },
          colorMode: pColorMode,
          RGB: pRgb,
          Color: pColor,
          MaxPulls: num(pSettings['Max-Pulls'], -1),
          Broadcast: {
            Toggle: bool(pBroadcast.Toggle, false),
            Messages: strList(pBroadcast.Messages, []),
            Permission: str(pBroadcast.Permission, ''),
          },
        },
        Messages: strList(pVal.Messages, []),
        Commands: strList(pVal.Commands, []),
        Items: parseRewardItems(pVal.Items),
        EditorItems: Array.isArray(pVal['Editor-Items']) ? pVal['Editor-Items'] : undefined,
        BlackListedPermissions: strList(pVal['BlackListed-Permissions'], []),
        AlternativePrize: {
          Toggle: bool(alt.Toggle, false),
          Messages: strList(alt.Messages, []),
          Commands: strList(alt.Commands, []),
          Items: parseRewardItems(alt.Items),
        },
      });
    }
  }

  return {
    fileName,
    CrateType: crateType,
    StartingKeys: num(c.StartingKeys, 0),
    RequiredKeys: num(c.RequiredKeys, 0),
    MaxMassOpen: num(c['Max-Mass-Open'], 10),

    InGUI: bool(c.InGUI, false),
    Slot: num(c.Slot, -1),
    Name: str(c.Name, ' '),
    Item: str(c.Item, 'chest').toLowerCase(),
    Lore: strList(c.Lore, []),
    Glowing: normalizeGlowing(c.Glowing),
    DisplayDamage: num(c.DisplayDamage, -1),
    Unbreakable: bool(c.Unbreakable, false),
    HideFlags: bool(c['Hide-Flags'], false),
    Components: strList(c.Components, strList(flags.components, [])),
    CustomModelData: parseCmd(c['Custom-Model-Data']),
    Model: {
      Namespace: str(model.Namespace, ''),
      Id: str(model.Id, ''),
    },
    Skull: str(c.Skull, ''),
    Player: str(c.Player, ''),
    DisplayEnchantments: strList(c.DisplayEnchantments, []),
    DisplayTrim: {
      Pattern: str(displayTrim.Pattern, ''),
      Material: str(displayTrim.Material, ''),
    },

    OpeningBroadCast: bool(c.OpeningBroadCast, false),
    BroadCast: str(c.BroadCast, ''),
    openingCommand: {
      toggle: bool(openingCommand.toggle, false),
      commands: strList(openingCommand.commands, []),
    },

    sound: {
      cycleSound: {
        toggle: bool(cycleSound.toggle, false),
        value: str(cycleSound.value, 'block.note_block.xylophone'),
        volume: num(cycleSound.volume, 1.0),
        pitch: num(cycleSound.pitch, 1.0),
      },
      clickSound: {
        toggle: bool(clickSound.toggle, false),
        value: str(clickSound.value, 'ui.button.click'),
        volume: num(clickSound.volume, 1.0),
        pitch: num(clickSound.pitch, 1.0),
      },
      stopSound: {
        toggle: bool(stopSound.toggle, false),
        value: str(stopSound.value, 'entity.player.levelup'),
        volume: num(stopSound.volume, 1.0),
        pitch: num(stopSound.pitch, 1.0),
      },
    },

    PrizeMessage: strList(c['Prize-Message'], []),
    PrizeCommands: strList(c['Prize-Commands'], []),

    Settings: {
      TrackingCrateOpening: bool(settings['Tracking-Crate-Opening'], false),
      KnockBack: bool(settings['Knock-Back'], true),
      DisabledWorlds: strList(settings['Disabled-Worlds'], []),
      KeySoundToggle: bool(reqKeySound.Toggle, true),
      KeySoundName: str(reqKeySound.Name, 'entity.villager.no'),
      QuadCrateTimer: num(quadCrate.Timer, 300),
      CSGOCycleMaterial: str(csgoSettings['Cycle-Material'], 'gold_ingot'),
      CSGOFinishedMaterial: str(csgoSettings['Finished-Material'], 'iron_ingot'),
      GlassBorderAir: bool(glassBorder.Air, true),
      Broadcast: {
        Toggle: bool(broadcast.Toggle, false),
        Messages: strList(broadcast.Messages, []),
        Permission: str(broadcast.Permission, ''),
      },
      Rewards: {
        ReRollSpin: bool(rewards['Re-Roll-Spin'], false),
        PermissionToggle: bool(rewardsPerm.Toggle, false),
        PermissionPersist: bool(rewardsPerm.Persist, false),
        PermissionMaxCap: num(rewardsPerm['Max-Cap'], 20),
      },
    },

    Animation: {
      Name: str(animation.Name, ''),
      GlassFrame: {
        Toggle: glassFrameToggle,
        Items: parseFrameItems(glassFrame.Items),
        RandomToggle: bool(gfRandom.Toggle, true),
        RandomItems: parseFrameItems(gfRandom.Items),
      },
    },

    Preview: {
      Name: str(preview.Name, ''),
      Toggle: bool(preview.Toggle, true),
      Rows: Math.max(1, Math.min(6, rawRows)),
      Glass: {
        Toggle: bool(previewGlass.Toggle, false),
        Name: str(previewGlass.Name, ' '),
        Item: str(previewGlass.Item, 'gray_stained_glass_pane').toLowerCase(),
        CustomModelData: parseCmd(previewGlass['Custom-Model-Data']),
        Model: {
          Namespace: str(previewGlassModel.Namespace, ''),
          Id: str(previewGlassModel.Id, ''),
        },
        flagsComponents: strList(previewGlassFlags.components, []),
      },
    },

    buttons,

    PhysicalKey: {
      Name: str(pk.Name, ''),
      Lore: strList(pk.Lore, []),
      Item: str(pk.Item, 'tripwire_hook').toLowerCase(),
      Data: pk.Data ? str(pk.Data) : undefined,
      Glowing: normalizeGlowing(pk.Glowing),
      CustomModelData: parseCmd(pk['Custom-Model-Data']),
      Model: {
        Namespace: str(pkModel.Namespace, ''),
        Id: str(pkModel.Id, ''),
      },
      colorMode: pkColor ? 'color' : pkRgb ? 'rgb' : 'none',
      Color: pkColor,
      RGB: pkRgb,
      flagsComponents: strList(pkFlags.components, []),
    },

    Hologram: {
      Toggle: bool(holo.Toggle, false),
      Height: num(holo.Height, 1.5),
      Range: num(holo.Range, 8),
      UpdateInterval: num(holo['Update-Interval'], -1),
      Color: str(holo.Color, 'transparent'),
      TextShadow: bool(holo.TextShadow, false),
      Message: strList(holo.Message, []),
    },

    structure: {
      random: bool(structure.random, true),
      file: str(structure.file, 'classic.nbt'),
    },
    particles: {
      type: str(particles.type, 'dust'),
      color: str(particles.color, '235,64,52'),
    },

    tierPreview: {
      toggle: bool(tierPreview.toggle, crateType === 'Casino' || crateType === 'Cosmic'),
      rows: Math.max(3, Math.min(6, num(tierPreview.rows, 5))),
      glass: {
        toggle: bool(tpGlass.toggle, true),
        name: str(tpGlass.name, ' '),
        item: str(tpGlass.item, 'gray_stained_glass_pane').toLowerCase(),
        customModelData: parseCmd(tpGlass['custom-model-data']),
        model: {
          namespace: str(tpGlassModel.namespace, ''),
          id: str(tpGlassModel.id, ''),
        },
        flagsComponents: strList(tpGlassFlags.components, []),
      },
    },

    random: {
      toggle: bool(randomSec.toggle, false),
      types: {
        row1: str(randomTypes['row-1'], ''),
        row2: str(randomTypes['row-2'], ''),
        row3: str(randomTypes['row-3'], ''),
      },
    },

    CrateTypeSettings: {
      TotalPrizeAmount: Math.max(1, num(cts['Total-Prize-Amount'], 4)),
      MysteryCrate: {
        Item: str(mystery.Item, 'chest').toLowerCase(),
        Name: str(mystery.Name, '<bold><white>???</bold>'),
        Lore: strList(mystery.Lore, ['<gray>You may choose 4 crates.']),
        CustomModelData: parseCmd(mystery['Custom-Model-Data']),
        Model: {
          Namespace: str(mysteryModel.Namespace, ''),
          Id: str(mysteryModel.Id, ''),
        },
        flagsComponents: strList(mysteryFlags.components, []),
      },
      PickedCrate: {
        Item: str(picked.Item, 'gray_stained_glass_pane').toLowerCase(),
        Name: str(picked.Name, '<bold><white>???</bold>'),
        Lore: strList(picked.Lore, ['<gray>You have chosen #%slot%.']),
        CustomModelData: parseCmd(picked['Custom-Model-Data']),
        Model: {
          Namespace: str(pickedModel.Namespace, ''),
          Id: str(pickedModel.Id, ''),
        },
        flagsComponents: strList(pickedFlags.components, []),
      },
    },

    Tiers: tiers,
    Prizes: prizes,
  };
}

function cmdValue(v: string): string | number {
  const n = Number(v);
  return !Number.isNaN(n) && v.trim() !== '' ? n : v;
}

export function serializeCrateYaml(config: CrateConfig): string {
  const meta = CRATE_TYPE_META_MAP[config.CrateType];
  const crate: AnyRecord = {
    CrateType: config.CrateType,
    StartingKeys: config.StartingKeys,
    RequiredKeys: config.RequiredKeys,
    'Max-Mass-Open': config.MaxMassOpen,

    InGUI: config.InGUI,
    Slot: config.Slot,
    Name: config.Name,
    Item: config.Item || 'chest',
    Lore: config.Lore,
  };

  if (config.Glowing !== 'none') crate.Glowing = config.Glowing;
  if (config.DisplayDamage >= 0) crate.DisplayDamage = config.DisplayDamage;
  if (config.Unbreakable) crate.Unbreakable = true;
  if (config.HideFlags) {
    crate['Hide-Flags'] = true;
    if (config.Components.length > 0) crate.Components = config.Components;
  }
  if (config.CustomModelData) crate['Custom-Model-Data'] = cmdValue(config.CustomModelData);
  if (config.Model.Namespace || config.Model.Id) {
    crate.Model = { Namespace: config.Model.Namespace, Id: config.Model.Id };
  }
  if (config.Skull) crate.Skull = config.Skull;
  if (config.Player) crate.Player = config.Player;
  if (config.DisplayEnchantments.length > 0) {
    crate.DisplayEnchantments = config.DisplayEnchantments;
  }
  if (config.DisplayTrim.Pattern || config.DisplayTrim.Material) {
    crate.DisplayTrim = {
      Pattern: config.DisplayTrim.Pattern || 'sentry',
      Material: config.DisplayTrim.Material || 'quartz',
    };
  }

  crate.OpeningBroadCast = config.OpeningBroadCast;
  crate.BroadCast = config.BroadCast;

  crate['opening-command'] = {
    toggle: config.openingCommand.toggle,
    commands: config.openingCommand.commands,
  };

  crate.sound = {
    'cycle-sound': { ...config.sound.cycleSound },
    'click-sound': { ...config.sound.clickSound },
    'stop-sound': { ...config.sound.stopSound },
  };

  crate['Prize-Message'] = config.PrizeMessage;
  if (config.PrizeCommands.length > 0) {
    crate['Prize-Commands'] = config.PrizeCommands;
  }

  // Settings (Spec 8.8: omit Settings.Border.Glass-Border.Toggle so /crates migrate doesn't wipe Air)
  const settingsObj: AnyRecord = {
    'Tracking-Crate-Opening': config.Settings.TrackingCrateOpening,
    'Knock-Back': config.Settings.KnockBack,
    'Disabled-Worlds': config.Settings.DisabledWorlds,
    Requirements: {
      Key: {
        Sound: {
          Toggle: config.Settings.KeySoundToggle,
          Name: config.Settings.KeySoundName || 'entity.villager.no',
        },
      },
    },
  };

  if (config.CrateType === 'QuadCrate') {
    settingsObj['Quad-Crate'] = { Timer: config.Settings.QuadCrateTimer };
  }

  if (config.CrateType === 'CSGO') {
    settingsObj.CSGO = {
      'Cycle-Material': config.Settings.CSGOCycleMaterial,
      'Finished-Material': config.Settings.CSGOFinishedMaterial,
    };
  }

  if (!config.Settings.GlassBorderAir) {
    settingsObj.Border = {
      'Glass-Border': {
        Air: false,
      },
    };
  }

  settingsObj.Broadcast = {
    Toggle: config.Settings.Broadcast.Toggle,
    Messages: config.Settings.Broadcast.Messages,
    Permission: config.Settings.Broadcast.Permission,
  };

  if (meta.supportsRespin) {
    settingsObj.Rewards = {
      'Re-Roll-Spin': config.Settings.Rewards.ReRollSpin,
      Permission: {
        Toggle: config.Settings.Rewards.PermissionToggle,
        Persist: config.Settings.Rewards.PermissionPersist,
        'Max-Cap': config.Settings.Rewards.PermissionMaxCap,
      },
    };
  }

  crate.Settings = settingsObj;

  // Animation
  const animObj: AnyRecord = {};
  if (config.Animation.Name) animObj.Name = config.Animation.Name;
  if (meta.hasGlassBorder) {
    const gf: AnyRecord = {
      Toggle: config.Animation.GlassFrame.Toggle,
    };
    if (config.CrateType === 'CSGO') {
      if (config.Animation.GlassFrame.Items.length > 0) {
        gf.Items = serializeFrameItems(config.Animation.GlassFrame.Items);
      }
      gf.Random = {
        Toggle: config.Animation.GlassFrame.RandomToggle,
        ...(config.Animation.GlassFrame.RandomItems.length > 0
          ? { Items: serializeFrameItems(config.Animation.GlassFrame.RandomItems) }
          : {}),
      };
    }
    animObj['Glass-Frame'] = gf;
  }
  if (Object.keys(animObj).length > 0) crate.Animation = animObj;

  // Preview
  const previewGlassObj: AnyRecord = {
    Toggle: config.Preview.Glass.Toggle,
    Name: config.Preview.Glass.Name,
    Item: config.Preview.Glass.Item || 'gray_stained_glass_pane',
  };
  if (config.Preview.Glass.CustomModelData) {
    previewGlassObj['Custom-Model-Data'] = cmdValue(config.Preview.Glass.CustomModelData);
  }
  if (config.Preview.Glass.Model.Namespace || config.Preview.Glass.Model.Id) {
    previewGlassObj.Model = { ...config.Preview.Glass.Model };
  }
  if (config.Preview.Glass.flagsComponents.length > 0) {
    previewGlassObj.flags = { components: config.Preview.Glass.flagsComponents };
  }

  crate.Preview = {
    ...(config.Preview.Name ? { Name: config.Preview.Name } : {}),
    Toggle: config.Preview.Toggle,
    Rows: config.Preview.Rows,
    Glass: previewGlassObj,
  };

  // Static custom buttons
  if (config.buttons.length > 0) {
    const btnObj: AnyRecord = {};
    for (const b of config.buttons) {
      if (!b.key) continue;
      btnObj[b.id || '1'] = {
        key: b.key,
        slot: b.slots.length === 1 ? b.slots[0] : b.slots,
      };
    }
    if (Object.keys(btnObj).length > 0) crate.buttons = btnObj;
  }

  // PhysicalKey (REQUIRED)
  const pkObj: AnyRecord = {
    Name: config.PhysicalKey.Name,
    Lore: config.PhysicalKey.Lore,
    Item: config.PhysicalKey.Item || 'tripwire_hook',
  };
  if (config.PhysicalKey.Data) pkObj.Data = config.PhysicalKey.Data;
  if (config.PhysicalKey.Glowing !== 'none') pkObj.Glowing = config.PhysicalKey.Glowing;
  if (config.PhysicalKey.CustomModelData) {
    pkObj['Custom-Model-Data'] = cmdValue(config.PhysicalKey.CustomModelData);
  }
  if (config.PhysicalKey.Model.Namespace || config.PhysicalKey.Model.Id) {
    pkObj.Model = { ...config.PhysicalKey.Model };
  }
  if (config.PhysicalKey.colorMode === 'color' && config.PhysicalKey.Color) {
    pkObj.Settings = { Color: config.PhysicalKey.Color };
  } else if (config.PhysicalKey.colorMode === 'rgb' && config.PhysicalKey.RGB) {
    pkObj.Settings = { RGB: config.PhysicalKey.RGB };
  }
  if (config.PhysicalKey.flagsComponents.length > 0) {
    pkObj.flags = { components: config.PhysicalKey.flagsComponents };
  }
  crate.PhysicalKey = pkObj;

  // Hologram
  crate.Hologram = {
    Toggle: config.Hologram.Toggle,
    Height: config.Hologram.Height,
    Range: config.Hologram.Range,
    'Update-Interval': config.Hologram.UpdateInterval,
    Color: config.Hologram.Color || 'transparent',
    TextShadow: config.Hologram.TextShadow,
    Message: config.Hologram.Message,
  };

  // QuadCrate-only sections
  if (config.CrateType === 'QuadCrate') {
    crate.structure = {
      random: config.structure.random,
      file: config.structure.file || 'classic.nbt',
    };
    crate.particles = {
      type: config.particles.type || 'dust',
      ...(config.particles.type === 'dust' ? { color: config.particles.color || '235,64,52' } : {}),
    };
  }

  // Cosmic & Casino-only sections
  if (meta.requiresTiers) {
    const tpGlassObj: AnyRecord = {
      toggle: config.tierPreview.glass.toggle,
      name: config.tierPreview.glass.name,
      item: config.tierPreview.glass.item || 'gray_stained_glass_pane',
    };
    if (config.tierPreview.glass.customModelData) {
      tpGlassObj['custom-model-data'] = cmdValue(config.tierPreview.glass.customModelData);
    }
    if (config.tierPreview.glass.model.namespace || config.tierPreview.glass.model.id) {
      tpGlassObj.model = { ...config.tierPreview.glass.model };
    }
    if (config.tierPreview.glass.flagsComponents.length > 0) {
      tpGlassObj.flags = { components: config.tierPreview.glass.flagsComponents };
    }

    crate['tier-preview'] = {
      toggle: config.tierPreview.toggle,
      rows: config.tierPreview.rows,
      glass: tpGlassObj,
    };

    if (config.CrateType === 'Casino') {
      crate.random = {
        toggle: config.random.toggle,
        types: {
          'row-1': config.random.types.row1,
          'row-2': config.random.types.row2,
          'row-3': config.random.types.row3,
        },
      };
    }

    if (config.CrateType === 'Cosmic') {
      const serCosmicItem = (ci: CrateConfig['CrateTypeSettings']['MysteryCrate']): AnyRecord => {
        const o: AnyRecord = {
          Item: ci.Item,
          Name: ci.Name,
          Lore: ci.Lore,
        };
        if (ci.CustomModelData) o['Custom-Model-Data'] = cmdValue(ci.CustomModelData);
        if (ci.Model.Namespace || ci.Model.Id) o.Model = { ...ci.Model };
        if (ci.flagsComponents.length > 0) o.flags = { components: ci.flagsComponents };
        return o;
      };
      crate['Crate-Type-Settings'] = {
        'Total-Prize-Amount': config.CrateTypeSettings.TotalPrizeAmount,
        'Mystery-Crate': serCosmicItem(config.CrateTypeSettings.MysteryCrate),
        'Picked-Crate': serCosmicItem(config.CrateTypeSettings.PickedCrate),
      };
    }

    const tiersObj: AnyRecord = {};
    for (const t of config.Tiers) {
      const tObj: AnyRecord = {
        Name: t.Name,
        Lore: t.Lore,
        Item: t.Item || 'chest',
        Weight: t.Weight,
        Slot: t.Slot,
      };
      if (t.CustomModelData) tObj['Custom-Model-Data'] = cmdValue(t.CustomModelData);
      if (t.Model.Namespace || t.Model.Id) tObj.Model = { ...t.Model };
      if (t.flagsComponents.length > 0) tObj.flags = { components: t.flagsComponents };
      tiersObj[t.id || 'Basic'] = tObj;
    }
    crate.Tiers = tiersObj;
  }

  // Prizes (REQUIRED)
  const prizesObj: AnyRecord = {};
  for (const p of config.Prizes) {
    const pObj: AnyRecord = {
      DisplayName: p.DisplayName,
      DisplayItem: p.DisplayItem || 'red_terracotta',
      DisplayAmount: p.DisplayAmount,
      DisplayLore: p.DisplayLore,
    };
    if (p.DisplayData) pObj.DisplayData = p.DisplayData;
    if (p.Glowing !== 'none') pObj.Glowing = p.Glowing;
    if (p.DisplayDamage >= 0) pObj.DisplayDamage = p.DisplayDamage;
    if (p.Unbreakable) pObj.Unbreakable = true;
    if (p.DisplayEnchantments.length > 0) pObj.DisplayEnchantments = p.DisplayEnchantments;
    if (p.DisplayTrim.Pattern || p.DisplayTrim.Material) {
      pObj.DisplayTrim = {
        Pattern: p.DisplayTrim.Pattern || 'sentry',
        Material: p.DisplayTrim.Material || 'quartz',
      };
    }
    if (p.DisplayPatterns.length > 0) pObj.DisplayPatterns = p.DisplayPatterns;
    const pPotions = serializePotions(p.DisplayPotions);
    if (pPotions) pObj.DisplayPotions = pPotions;
    if (p.Player) pObj.Player = p.Player;
    if (p.Skull) pObj.Skull = p.Skull;
    if (p.flagsComponents.length > 0) pObj.flags = { components: p.flagsComponents };

    pObj.Weight = p.Weight;
    if (p.Firework) pObj.Firework = true;
    if (meta.requiresTiers && p.Tiers.length > 0) pObj.Tiers = p.Tiers;

    const psObj: AnyRecord = {};
    if (p.Settings.CustomModelData) {
      psObj['Custom-Model-Data'] = cmdValue(p.Settings.CustomModelData);
    }
    if (p.Settings.Model.Namespace || p.Settings.Model.Id) {
      psObj.Model = { ...p.Settings.Model };
    }
    if (p.Settings.colorMode === 'rgb' && p.Settings.RGB) {
      psObj.RGB = p.Settings.RGB;
    } else if (p.Settings.colorMode === 'color' && p.Settings.Color) {
      psObj.Color = p.Settings.Color;
    }
    if (p.Settings.MaxPulls > 0) psObj['Max-Pulls'] = p.Settings.MaxPulls;
    if (p.Settings.Broadcast.Toggle) {
      psObj.Broadcast = {
        Toggle: true,
        Messages: p.Settings.Broadcast.Messages,
        ...(p.Settings.Broadcast.Permission ? { Permission: p.Settings.Broadcast.Permission } : {}),
      };
    }
    if (Object.keys(psObj).length > 0) pObj.Settings = psObj;

    if (p.Messages.length > 0) pObj.Messages = p.Messages;
    if (p.Commands.length > 0) pObj.Commands = p.Commands;

    const serItems = serializeRewardItems(p.Items);
    if (serItems) pObj.Items = serItems;
    if (p.EditorItems && p.EditorItems.length > 0) pObj['Editor-Items'] = p.EditorItems;

    if (p.BlackListedPermissions.length > 0) {
      pObj['BlackListed-Permissions'] = p.BlackListedPermissions;
    }
    if (p.AlternativePrize.Toggle) {
      const altObj: AnyRecord = {
        Toggle: true,
      };
      if (p.AlternativePrize.Messages.length > 0) altObj.Messages = p.AlternativePrize.Messages;
      if (p.AlternativePrize.Commands.length > 0) altObj.Commands = p.AlternativePrize.Commands;
      const altItems = serializeRewardItems(p.AlternativePrize.Items);
      if (altItems) altObj.Items = altItems;
      pObj['Alternative-Prize'] = altObj;
    }

    prizesObj[p.id || '1'] = pObj;
  }
  crate.Prizes = prizesObj;

  const header = `# CrazyCrates v5.2.0 — plugins/CrazyCrates/crates/${config.fileName || 'Crate'}.yml\n`;
  return (
    header +
    yaml.dump(
      { Crate: crate },
      {
        indent: 2,
        lineWidth: 120,
        noRefs: true,
      }
    )
  );
}

/** Custom Button YAML (plugins/CrazyCrates/buttons/<key>.yml) — Spec Section 5 & 8.7 */
export function serializeButtonYaml(btn: CustomButtonFile): string {
  const itemObj: AnyRecord = {
    material: btn.item.material || 'red_stained_glass_pane',
    name: btn.item.name,
    lore: btn.item.lore,
    amount: btn.item.amount || 1,
  };
  if (btn.item.data) itemObj.data = btn.item.data;
  if (btn.item.customModelData) itemObj['custom-model-data'] = btn.item.customModelData;
  // Spec 8.7: NodeUtils checks hasChild("hide-tool-tip") regardless of value — MUST omit when false!
  if (btn.item.hideToolTip) itemObj['hide-tool-tip'] = true;
  if (btn.item.hiddenComponents.length > 0) {
    itemObj['hidden-components'] = btn.item.hiddenComponents;
  }
  if (btn.item.unbreakableItem) itemObj['unbreakable-item'] = true;
  if (Object.keys(btn.item.enchantments).length > 0) {
    itemObj.enchantments = btn.item.enchantments;
  }
  // Spec 5: potions directly under item (NOT settings)
  const potionsObj = serializePotions(btn.item.potions);
  if (potionsObj) itemObj.potions = potionsObj;

  const settingsObj: AnyRecord = {
    glowing: btn.item.settings.glowing,
  };
  if (btn.item.settings.damage >= 0) settingsObj.damage = btn.item.settings.damage;
  if (btn.item.settings.player) settingsObj.player = btn.item.settings.player;
  if (btn.item.settings.skull) settingsObj.skull = btn.item.settings.skull;
  if (btn.item.settings.colorMode === 'rgb' && btn.item.settings.rgb) {
    settingsObj.rgb = btn.item.settings.rgb;
  } else if (btn.item.settings.colorMode === 'color' && btn.item.settings.color) {
    settingsObj.color = btn.item.settings.color;
  }
  if (btn.item.settings.trim.pattern || btn.item.settings.trim.material) {
    settingsObj.trim = { ...btn.item.settings.trim };
  }
  if (btn.item.patterns.length > 0) {
    const patMap: AnyRecord = {};
    for (const p of btn.item.patterns) {
      if (p.pattern) patMap[p.pattern] = p.color || 'white';
    }
    if (Object.keys(patMap).length > 0) {
      itemObj.patterns = patMap;
      settingsObj.patterns = patMap;
    }
  }
  itemObj.settings = settingsObj;

  const doc = {
    button: {
      display: {
        enabled: btn.enabled,
        item: itemObj,
      },
      commands: btn.commands,
      messages: btn.messages,
    },
  };

  return (
    `# plugins/CrazyCrates/buttons/${btn.key}.yml\n` +
    yaml.dump(doc, { indent: 2, lineWidth: 120, noRefs: true })
  );
}

/** Validate CrateConfig against CrazyCrates v5.2.0 rules (Spec Sections 1, 2, 7, 8) */
export function validateCrate(
  config: CrateConfig,
  customButtons: Record<string, CustomButtonFile>
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const meta = CRATE_TYPE_META_MAP[config.CrateType];

  if (!config.fileName.trim()) {
    issues.push({
      severity: 'error',
      field: 'fileName',
      message: 'Crate filename ID cannot be empty.',
      section: 'overview',
    });
  }

  if (config.Prizes.length === 0) {
    issues.push({
      severity: 'error',
      field: 'Crate.Prizes',
      message: 'At least one prize is required (hard load requirement).',
      section: 'prizes',
    });
  }

  const positivePrizes = config.Prizes.filter((p) => p.Weight > 0);
  if (config.Prizes.length > 0 && positivePrizes.length === 0) {
    issues.push({
      severity: 'error',
      field: 'Crate.Prizes',
      message: 'At least one prize must have Weight > 0 to be winnable.',
      section: 'prizes',
    });
  }

  const seenPrizeIds = new Set<string>();
  const tierIds = new Set(config.Tiers.map((t) => t.id));

  for (const p of config.Prizes) {
    if (!p.id.trim()) {
      issues.push({
        severity: 'error',
        field: 'Prizes',
        message: 'A prize has an empty key/ID.',
        section: 'prizes',
        prizeId: p.id,
      });
    } else if (seenPrizeIds.has(p.id)) {
      issues.push({
        severity: 'error',
        field: `Prizes.${p.id}`,
        message: `Duplicate prize ID "${p.id}". Keys in Crate.Prizes must be unique.`,
        section: 'prizes',
        prizeId: p.id,
      });
    }
    seenPrizeIds.add(p.id);

    if (p.Weight <= 0) {
      issues.push({
        severity: 'error',
        field: `Prizes.${p.id}.Weight`,
        message: `Prize "${p.id}" has Weight <= 0 and will be silently skipped by CrazyCrates.`,
        section: 'prizes',
        prizeId: p.id,
      });
    }

    if (meta.requiresTiers) {
      if (p.Tiers.length === 0) {
        issues.push({
          severity: 'warning',
          field: `Prizes.${p.id}.Tiers`,
          message: `Prize "${p.id}" has no Tiers assigned (won't roll in ${config.CrateType}).`,
          section: 'prizes',
          prizeId: p.id,
        });
      } else {
        for (const t of p.Tiers) {
          if (!tierIds.has(t)) {
            issues.push({
              severity: 'error',
              field: `Prizes.${p.id}.Tiers`,
              message: `Prize "${p.id}" references undefined tier "${t}".`,
              section: 'prizes',
              prizeId: p.id,
            });
          }
        }
      }
    }

    if (
      hasLegacyColorCodes(p.DisplayName) ||
      p.DisplayLore.some(hasLegacyColorCodes) ||
      p.Messages.some(hasLegacyColorCodes)
    ) {
      issues.push({
        severity: 'warning',
        field: `Prizes.${p.id}`,
        message: `Prize "${p.id}" contains legacy & color codes. CrazyCrates v5.2.0 uses Adventure MiniMessage (<red>, <bold>, etc.).`,
        section: 'prizes',
        prizeId: p.id,
      });
    }
  }

  // Tiers validation for Cosmic & Casino
  if (meta.requiresTiers) {
    if (config.Tiers.length === 0) {
      issues.push({
        severity: 'error',
        field: 'Crate.Tiers',
        message: `${config.CrateType} crates require at least 1 tier in Crate.Tiers (hard load requirement).`,
        section: 'type-settings',
      });
    }
    const tpSlots = config.tierPreview.rows * 9;
    for (const t of config.Tiers) {
      if (t.Weight <= 0) {
        issues.push({
          severity: 'error',
          field: `Tiers.${t.id}.Weight`,
          message: `Tier "${t.id}" must have Weight > 0.`,
          section: 'type-settings',
        });
      }
      if (t.Slot < 0 || t.Slot >= tpSlots) {
        issues.push({
          severity: 'warning',
          field: `Tiers.${t.id}.Slot`,
          message: `Tier "${t.id}" Slot (${t.Slot}) is outside tier-preview bounds (0–${tpSlots - 1}).`,
          section: 'type-settings',
        });
      }
    }

    if (config.CrateType === 'Casino' && !config.random.toggle) {
      for (const [label, key] of [
        ['row-1', config.random.types.row1],
        ['row-2', config.random.types.row2],
        ['row-3', config.random.types.row3],
      ]) {
        if (!key || !tierIds.has(key)) {
          issues.push({
            severity: 'error',
            field: `random.types.${label}`,
            message: `Casino ${label} references "${key || '(empty)'}", which is not defined in Crate.Tiers.`,
            section: 'type-settings',
          });
        }
      }
    }
  }

  // Virtual GUI warning for physical-only types
  if (config.InGUI && !meta.virtualGui) {
    issues.push({
      severity: 'warning',
      field: 'Crate.InGUI',
      message: `${config.CrateType} cannot be opened virtually — clicking it in /crates opens the preview instead.`,
      section: 'overview',
    });
  }

  if (config.InGUI && (config.Slot < 0 || config.Slot > 53)) {
    issues.push({
      severity: 'warning',
      field: 'Crate.Slot',
      message: `InGUI is true, but Slot (${config.Slot}) is outside 0–53.`,
      section: 'overview',
    });
  }

  if (hasLegacyColorCodes(config.Name) || config.Lore.some(hasLegacyColorCodes) || hasLegacyColorCodes(config.BroadCast)) {
    issues.push({
      severity: 'warning',
      field: 'Crate.Name',
      message: 'Legacy & color codes detected in Crate metadata. Use Adventure MiniMessage tags instead.',
      section: 'overview',
    });
  }

  if (hasLegacyColorCodes(config.PhysicalKey.Name) || config.PhysicalKey.Lore.some(hasLegacyColorCodes)) {
    issues.push({
      severity: 'warning',
      field: 'PhysicalKey',
      message: 'Legacy & color codes detected in PhysicalKey. Use Adventure MiniMessage tags.',
      section: 'key-hologram',
    });
  }

  // Preview rows warning when glass toggle forces min 3 rows
  if (config.Preview.Glass.Toggle && config.Preview.Rows < 3) {
    issues.push({
      severity: 'warning',
      field: 'Preview.Rows',
      message: 'Preview.Glass.Toggle is true, so CrazyCrates forces Preview.Rows to at least 3.',
      section: 'preview',
    });
  }

  // Custom button key check
  for (const b of config.buttons) {
    if (b.key && !customButtons[b.key]) {
      issues.push({
        severity: 'warning',
        field: `buttons.${b.id}`,
        message: `Static button "${b.key}" has no companion buttons/${b.key}.yml configured in the editor yet.`,
        section: 'preview',
      });
    }
  }

  return issues;
}

/** Exact chance math from Spec Section 8.4 */
export function computeChanceStats(config: CrateConfig) {
  const meta = CRATE_TYPE_META_MAP[config.CrateType];
  const totalPrizeWeight = config.Prizes.reduce((sum, p) => sum + (p.Weight > 0 ? p.Weight : 0), 0);
  const totalTierWeight = config.Tiers.reduce((sum, t) => sum + (t.Weight > 0 ? t.Weight : 0), 0);

  const prizeChanceMap: Record<string, number> = {};
  for (const p of config.Prizes) {
    if (p.Weight <= 0) {
      prizeChanceMap[p.id] = 0;
    } else if (meta.requiresTiers && totalTierWeight > 0) {
      // Spec 8.4: Cosmic/Casino %chance% placeholder divides prize.Weight by tierSum
      prizeChanceMap[p.id] = (p.Weight / totalTierWeight) * 100;
    } else if (totalPrizeWeight > 0) {
      prizeChanceMap[p.id] = (p.Weight / totalPrizeWeight) * 100;
    } else {
      prizeChanceMap[p.id] = 0;
    }
  }

  const tierChanceMap: Record<string, number> = {};
  for (const t of config.Tiers) {
    tierChanceMap[t.id] = t.Weight > 0 && totalTierWeight > 0 ? (t.Weight / totalTierWeight) * 100 : 0;
  }

  return { totalPrizeWeight, totalTierWeight, prizeChanceMap, tierChanceMap };
}

export type PreviewSlotContent =
  | { kind: 'empty'; slot: number }
  | { kind: 'glass'; slot: number; material: string; name: string }
  | { kind: 'air_reserved'; slot: number }
  | { kind: 'button'; slot: number; placementId: string; buttonKey: string; buttonFile?: CustomButtonFile }
  | { kind: 'prize'; slot: number; prize: PrizeConfig; prizeIndex: number }
  | { kind: 'nav'; slot: number; navType: 'back' | 'menu' | 'next' };

export interface PreviewGridResult {
  rows: number;
  totalSlots: number;
  openSlotsPerPage: number;
  page: number;
  maxPages: number;
  slots: PreviewSlotContent[];
}

/** Exact Section 7 CratePreviewMenu slot allocation math */
export function computePreviewGrid(
  config: CrateConfig,
  customButtons: Record<string, CustomButtonFile>,
  requestedPage: number,
  showMenuButton = true
): PreviewGridResult {
  let rows = Math.min(Math.max(1, config.Preview.Rows), 6);
  if (config.Preview.Glass.Toggle && rows < 3) rows = 3;
  const totalSlots = rows * 9;

  const baseSlots: PreviewSlotContent[] = Array.from({ length: totalSlots }, (_, slot) => ({
    kind: 'empty',
    slot,
  }));

  // Step 1 — Border / Air Filler
  if (config.Preview.Glass.Toggle) {
    for (let s = 0; s < 9; s++) {
      baseSlots[s] = {
        kind: 'glass',
        slot: s,
        material: config.Preview.Glass.Item || 'gray_stained_glass_pane',
        name: config.Preview.Glass.Name ?? ' ',
      };
    }
    for (let s = (rows - 1) * 9; s < totalSlots; s++) {
      baseSlots[s] = {
        kind: 'glass',
        slot: s,
        material: config.Preview.Glass.Item || 'gray_stained_glass_pane',
        name: config.Preview.Glass.Name ?? ' ',
      };
    }
  } else if (config.Settings.GlassBorderAir) {
    for (let s = (rows - 1) * 9; s < totalSlots; s++) {
      baseSlots[s] = { kind: 'air_reserved', slot: s };
    }
  }

  // Step 2 — Static buttons
  for (const btn of config.buttons) {
    for (const s of btn.slots) {
      if (s >= 0 && s < totalSlots) {
        baseSlots[s] = {
          kind: 'button',
          slot: s,
          placementId: btn.id,
          buttonKey: btn.key,
          buttonFile: customButtons[btn.key],
        };
      }
    }
  }

  // Count open slots per page
  const openSlotIndices: number[] = [];
  for (let s = 0; s < totalSlots; s++) {
    if (baseSlots[s].kind === 'empty') openSlotIndices.push(s);
  }
  const openSlotsPerPage = openSlotIndices.length;
  const maxPages =
    openSlotsPerPage > 0 ? Math.max(1, Math.ceil(config.Prizes.length / openSlotsPerPage)) : 1;
  const page = Math.min(Math.max(1, requestedPage), maxPages);

  // Step 3 — Place prizes for current page
  const startIdx = (page - 1) * openSlotsPerPage;
  for (let i = 0; i < openSlotIndices.length; i++) {
    const pIdx = startIdx + i;
    if (pIdx < config.Prizes.length) {
      const slot = openSlotIndices[i];
      baseSlots[slot] = {
        kind: 'prize',
        slot,
        prize: config.Prizes[pIdx],
        prizeIndex: pIdx,
      };
    }
  }

  // Step 4 — Global Navigation Buttons on bottom row
  if (rows >= 1 && (config.Preview.Glass.Toggle || config.Settings.GlassBorderAir)) {
    const backSlot = rows * 9 - 6;
    const menuSlot = rows * 9 - 5;
    const nextSlot = rows * 9 - 4;
    if (page > 1 && backSlot >= 0) {
      baseSlots[backSlot] = { kind: 'nav', slot: backSlot, navType: 'back' };
    }
    if (showMenuButton && menuSlot >= 0) {
      baseSlots[menuSlot] = { kind: 'nav', slot: menuSlot, navType: 'menu' };
    }
    if (page < maxPages && nextSlot >= 0) {
      baseSlots[nextSlot] = { kind: 'nav', slot: nextSlot, navType: 'next' };
    }
  }

  return {
    rows,
    totalSlots,
    openSlotsPerPage,
    page,
    maxPages,
    slots: baseSlots,
  };
}
