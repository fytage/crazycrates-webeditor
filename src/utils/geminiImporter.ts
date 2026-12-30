import type { CrateConfig, GlowingMode, PrizeConfig } from '../types/crate';
import { createDefaultPrize } from '../data/presets';

export interface GeminiModelOption {
  id: string;
  label: string;
  note: string;
}

export const GEMINI_MODELS: GeminiModelOption[] = [
  {
    id: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash',
    note: 'Newest & smartest Flash (Recommended)',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    note: 'Fastest & lowest cost',
  },
  {
    id: 'gemini-helium',
    label: 'Gemini Helium',
    note: 'General-purpose default',
  },
  {
    id: 'gemini-3-flash-preview',
    label: 'Gemini 3 Flash Preview',
    note: 'Previous Flash preview',
  },
];

export type TargetPluginHint =
  | 'auto'
  | 'executableitems'
  | 'mmoitems'
  | 'itemsadder'
  | 'vanilla';

interface RawAiPrize {
  id?: string;
  DisplayName?: string;
  DisplayItem?: string;
  DisplayAmount?: number;
  DisplayLore?: string[];
  Glowing?: string;
  Weight?: number;
  Firework?: boolean;
  Commands?: string[];
  Messages?: string[];
  Tiers?: string[];
  ModelNamespace?: string;
  ModelId?: string;
  CustomModelData?: string | number;
  DisplayEnchantments?: string[];
}

export async function generatePrizesWithGemini(params: {
  apiKey: string;
  model: string;
  rawInput: string;
  pluginHint: TargetPluginHint;
  crate: CrateConfig;
  styleWithMiniMessage: boolean;
}): Promise<PrizeConfig[]> {
  const { apiKey, model, rawInput, pluginHint, crate, styleWithMiniMessage } = params;

  const cleanKey = apiKey.trim();
  const cleanModel = model.trim() || 'gemini-3.8-flash';
  if (!cleanKey) {
    throw new Error('Please enter your Gemini API key.');
  }
  if (!rawInput.trim()) {
    throw new Error('Please paste a list of items or rewards to import.');
  }

  const pluginInstructions: Record<TargetPluginHint, string> = {
    auto: `Detect the appropriate command syntax for each item:
- ExecutableItems: "ei give %player% <item_id> <amount>"
- MMOItems: "mmoitems give <TYPE> <ITEM_ID> %player% <amount>" (common types: SWORD, ARMOR, BOW, STAFF, TOOL, CONSUMABLE, ACCESSORY, GEM_STONE, MATERIAL)
- ItemsAdder: "iagive %player% <namespace:item_id> <amount>" (also set ModelNamespace & ModelId if a namespace:id is given)
- Money / Economy: "eco give %player% <amount>" (or %random%:min-max for ranges)
- Ranks / Permissions: "lp user %player% parent add <group>" or "lp user %player% permission set <perm> true"
- Crate Keys: "crates give virtual <CrateName> <amount> %player%"
- Vanilla items: "give %player% <minecraft_material> <amount>"`,
    executableitems: `Format item rewards using ExecutableItems console commands: "ei give %player% <item_id> <amount>" (derive clean snake_case item_id if only a name is given, or keep the exact ID if provided). Still use eco give / lp / crates give for money, ranks, or keys if present in the list.`,
    mmoitems: `Format item rewards using MMOItems console commands: "mmoitems give <TYPE> <UPPER_SNAKE_ID> %player% <amount>" where TYPE is one of SWORD, ARMOR, BOW, CROSSBOW, STAFF, TOOL, CONSUMABLE, ACCESSORY, GEM_STONE, MATERIAL, SHIELD, MISCELLANEOUS. Keep exact TYPE and ID if provided.`,
    itemsadder: `Format item rewards using ItemsAdder console commands: "iagive %player% <namespace:item_id> <amount>". Also populate ModelNamespace and ModelId from the namespace and item_id when applicable.`,
    vanilla: `Format item rewards using standard commands: "give %player% <material> <amount>", "eco give %player% <amount>", "lp user %player% ...".`,
  };

  const tierContext =
    crate.Tiers.length > 0
      ? `This is a ${crate.CrateType} crate with defined Tiers: [${crate.Tiers.map((t) => t.id).join(', ')}]. Assign each prize to 1 matching tier key in its "Tiers" array.`
      : `This is a ${crate.CrateType} crate (no Tiers needed; leave "Tiers" empty).`;

  const systemPrompt = `You are a CrazyCrates v5.2.0 (Paper/Folia, Minecraft 1.21.4+) configuration generator.
Convert the user's messy list of rewards into a clean JSON object with a single key "prizes" containing an array of prize objects.

STRICT RULES:
1. ALWAYS grant rewards via console "Commands" (never raw physical ItemStacks). Every prize should have at least 1 command in "Commands".
2. ${pluginInstructions[pluginHint]}
3. Use Adventure MiniMessage tags ONLY (e.g. "<bold><gold>Dragon Blade</bold>", "<gray>", "<yellow>", "<gradient:#ef4444:#f97316>Title</gradient>"). NEVER use legacy & color codes.
4. ${styleWithMiniMessage ? 'Give every prize a clean, appealing MiniMessage DisplayName and 2-4 concise DisplayLore lines ending with "<gray>Chance: <yellow>%chance%%".' : 'Keep DisplayName and DisplayLore minimal and plain with "<gray>Chance: <yellow>%chance%%".'}
5. "DisplayItem" MUST be a valid lowercase Minecraft 1.21.4 material ID WITHOUT "minecraft:" prefix (e.g. "netherite_sword", "diamond_helmet", "emerald", "paper", "potion", "tripwire_hook", "nether_star", "breeze_rod"). Pick an icon that visually fits the reward.
6. "Weight" MUST be a positive number (> 0). If the user gives percentages (e.g. 2%, 5%, 30%), use those exact numbers as Weight. If they give rarity words (Mythic, Legendary, Rare, Common), assign proportional positive weights (e.g. Common=40, Uncommon=25, Rare=15, Epic=8, Legendary/Mythic=3).
7. "id" MUST be a unique lowercase alphanumeric/underscore slug (e.g. "dragon_blade", "money_50k").
8. Set "Firework": true and "Glowing": "add_glow" for rare/jackpot items; "none" for common ones.
9. ${tierContext}

Return ONLY valid JSON matching:
{
  "prizes": [
    {
      "id": "string",
      "DisplayName": "string (MiniMessage)",
      "DisplayItem": "string (lowercase minecraft material)",
      "DisplayAmount": 1,
      "DisplayLore": ["string"],
      "Glowing": "none" | "add_glow",
      "Weight": 10,
      "Firework": false,
      "Commands": ["string"],
      "Messages": [],
      "Tiers": [],
      "ModelNamespace": "",
      "ModelId": "",
      "CustomModelData": "",
      "DisplayEnchantments": []
    }
  ]
}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:generateContent`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cleanKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Crate name: ${crate.fileName || 'Crate'}\n\nConvert this list into CrazyCrates v5.2.0 prizes:\n\n${rawInput.trim()}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.3,
      },
    }),
  });

  if (!response.ok) {
    let errDetail = `HTTP ${response.status}`;
    try {
      const errJson = await response.json();
      if (errJson?.error?.message) errDetail = errJson.error.message;
    } catch {
      // ignore json parse failure
    }
    throw new Error(`Gemini API error (${cleanModel}): ${errDetail}`);
  }

  const data = await response.json();
  const rawText: string | undefined = data?.candidates?.[0]?.content?.parts
    ?.map((p: { text?: string }) => p.text ?? '')
    .join('');

  if (!rawText) {
    throw new Error('Gemini returned an empty response. Try again or check your prompt.');
  }

  // Strip code fences if present
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');

  let parsed: { prizes?: RawAiPrize[] } | RawAiPrize[];
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('Could not parse JSON from Gemini response. Please try again.');
  }

  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.prizes) ? parsed.prizes : [];
  if (list.length === 0) {
    throw new Error('No prizes were extracted from your input.');
  }

  const usedIds = new Set<string>();
  const validTierIds = new Set(crate.Tiers.map((t) => t.id));

  return list.map((raw, idx) => {
    let slug = (raw.id || `ai_prize_${idx + 1}`)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
    if (!slug) slug = `ai_prize_${idx + 1}`;
    let finalId = slug;
    let counter = 2;
    while (usedIds.has(finalId)) {
      finalId = `${slug}_${counter++}`;
    }
    usedIds.add(finalId);

    const base = createDefaultPrize(finalId);
    const weight = typeof raw.Weight === 'number' && raw.Weight > 0 ? raw.Weight : 10;
    const glowing: GlowingMode =
      raw.Glowing === 'add_glow' || raw.Glowing === 'true'
        ? 'add_glow'
        : raw.Glowing === 'remove_glow'
          ? 'remove_glow'
          : 'none';

    const tiers = Array.isArray(raw.Tiers)
      ? raw.Tiers.filter((t) => validTierIds.has(String(t)))
      : [];

    return {
      ...base,
      id: finalId,
      DisplayName: raw.DisplayName ? String(raw.DisplayName) : base.DisplayName,
      DisplayItem: raw.DisplayItem
        ? String(raw.DisplayItem).toLowerCase().replace(/^minecraft:/, '').trim()
        : 'diamond',
      DisplayAmount: Math.max(1, Math.min(99, Number(raw.DisplayAmount) || 1)),
      DisplayLore:
        Array.isArray(raw.DisplayLore) && raw.DisplayLore.length > 0
          ? raw.DisplayLore.map(String)
          : base.DisplayLore,
      Glowing: glowing,
      Weight: weight,
      Firework: Boolean(raw.Firework),
      DisplayEnchantments: Array.isArray(raw.DisplayEnchantments)
        ? raw.DisplayEnchantments.map(String)
        : [],
      Tiers: tiers.length > 0 ? tiers : crate.Tiers.length > 0 ? [crate.Tiers[0].id] : [],
      Commands: Array.isArray(raw.Commands)
        ? raw.Commands.map(String).filter((c) => c.trim().length > 0)
        : [],
      Messages: Array.isArray(raw.Messages)
        ? raw.Messages.map(String).filter((m) => m.trim().length > 0)
        : [],
      Items: [],
      Settings: {
        ...base.Settings,
        CustomModelData:
          raw.CustomModelData !== undefined &&
          raw.CustomModelData !== null &&
          String(raw.CustomModelData) !== '-1'
            ? String(raw.CustomModelData)
            : '',
        Model: {
          Namespace: raw.ModelNamespace ? String(raw.ModelNamespace) : '',
          Id: raw.ModelId ? String(raw.ModelId) : '',
        },
      },
    };
  });
}
