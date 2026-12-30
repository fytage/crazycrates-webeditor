import React, { useState } from 'react';

interface MinecraftItemIconProps {
  material: string;
  amount?: number;
  glowing?: boolean;
  damage?: number;
  tintColor?: string;
  size?: number;
}

const GLASS_COLORS: Record<string, string> = {
  white: '#f4f6f8',
  orange: '#e58330',
  magenta: '#c557bd',
  light_blue: '#62a9d9',
  yellow: '#ebd346',
  lime: '#7bc72f',
  pink: '#ea93af',
  gray: '#545960',
  light_gray: '#9ea2a6',
  cyan: '#2d939e',
  purple: '#8842b8',
  blue: '#3b51b8',
  brown: '#7a5233',
  green: '#5a7a2b',
  red: '#b53430',
  black: '#23252a',
};

const MATERIAL_ACCENTS: Array<[RegExp, string, string]> = [
  [/netherite/, '#4b454b', '#8d7a8c'],
  [/diamond/, '#3ed8d4', '#a7f8f5'],
  [/emerald/, '#25c261', '#9bf7b8'],
  [/gold|golden|bell|blaze/, '#efc332', '#fff099'],
  [/iron|anvil|chain|shears/, '#c7cbd1', '#ffffff'],
  [/copper/, '#cf744c', '#f2a885'],
  [/redstone|crimson|tnt|apple/, '#d63732', '#ff8d8a'],
  [/amethyst|shulker|portal|ender_eye|ender_chest/, '#8e5ad1', '#d6b5ff'],
  [/lapis|water|heart_of_the_sea/, '#2d5ecf', '#88b2ff'],
  [/obsidian/, '#261b33', '#5a4375'],
  [/chest|barrel|wood|oak|spruce|sign|book|bowl|stick|bow|crossbow|fishing/, '#a8743c', '#d8a66b'],
  [/potion|bottle/, '#d94862', '#ff9db0'],
  [/star|quartz|bone|paper|feather|arrow/, '#e8e8e2', '#ffffff'],
  [/totem/, '#e7c148', '#33c96e'],
  [/elytra/, '#8d8c9e', '#d2d1e0'],
  [/mace|breeze/, '#79a3b8', '#d5edf7'],
  [/head|skull/, '#c99b72', '#6a4b35'],
];

function getFallbackStyle(material: string, tintColor?: string): { primary: string; secondary: string; shape: 'pane' | 'sword' | 'chest' | 'potion' | 'armor' | 'orb' | 'block' } {
  const mat = (material || 'stone').toLowerCase().replace(/^minecraft:/, '');

  if (mat.includes('glass_pane') || mat === 'glass') {
    for (const [colorName, hex] of Object.entries(GLASS_COLORS)) {
      if (mat.startsWith(colorName + '_')) {
        return { primary: hex, secondary: '#ffffff', shape: 'pane' };
      }
    }
    return { primary: '#9db9c9', secondary: '#ffffff', shape: 'pane' };
  }

  let primary = '#7f8794';
  let secondary = '#c4cbd6';
  for (const [re, p, s] of MATERIAL_ACCENTS) {
    if (re.test(mat)) {
      primary = p;
      secondary = s;
      break;
    }
  }
  if (tintColor) primary = tintColor;

  if (/sword|axe|pickaxe|shovel|hoe|trident|mace|blaze_rod|breeze_rod|tripwire_hook/.test(mat)) {
    return { primary, secondary, shape: 'sword' };
  }
  if (/chest|barrel|shulker/.test(mat)) {
    return { primary, secondary, shape: 'chest' };
  }
  if (/potion|bottle/.test(mat)) {
    return { primary, secondary, shape: 'potion' };
  }
  if (/helmet|chestplate|leggings|boots|elytra|shield/.test(mat)) {
    return { primary, secondary, shape: 'armor' };
  }
  if (/diamond|emerald|ingot|nugget|star|apple|pearl|eye|dye|shard|dust|totem|paper|book|arrow|compass|clock/.test(mat)) {
    return { primary, secondary, shape: 'orb' };
  }
  return { primary, secondary, shape: 'block' };
}

const SPECIAL_TEXTURE_PATHS: Record<string, string> = {
  tripwire_hook: 'block/tripwire_hook.png',
  compass: 'item/compass_16.png',
  recovery_compass: 'item/recovery_compass_16.png',
  clock: 'item/clock_00.png',
  enchanted_golden_apple: 'item/golden_apple.png',
  crossbow: 'item/crossbow_standby.png',
  barrier: 'item/barrier.png',
  iron_bars: 'block/iron_bars.png',
  spawner: 'block/spawner.png',
  tnt: 'block/tnt_side.png',
  anvil: 'block/anvil.png',
  enchanting_table: 'block/enchanting_table_top.png',
  beacon: 'block/beacon.png',
  respawn_anchor: 'block/respawn_anchor_top.png',
  barrel: 'block/barrel_side.png',
  diamond_block: 'block/diamond_block.png',
  emerald_block: 'block/emerald_block.png',
  gold_block: 'block/gold_block.png',
  netherite_block: 'block/netherite_block.png',
  iron_block: 'block/iron_block.png',
  obsidian: 'block/obsidian.png',
  crying_obsidian: 'block/crying_obsidian.png',
  red_terracotta: 'block/red_terracotta.png',
};

function getTextureCandidates(material: string): string[] {
  const mat = (material || 'stone').toLowerCase().replace(/^minecraft:/, '').trim();
  if (!mat || mat === 'air') return [];

  const base = 'https://assets.mcasset.cloud/1.21.4/assets/minecraft/textures';
  if (SPECIAL_TEXTURE_PATHS[mat]) {
    return [`${base}/${SPECIAL_TEXTURE_PATHS[mat]}`];
  }
  if (mat.endsWith('_stained_glass_pane')) {
    const glassName = mat.replace(/_pane$/, '');
    return [`${base}/block/${glassName}.png`];
  }
  if (mat === 'glass_pane') {
    return [`${base}/block/glass.png`];
  }
  if (
    mat === 'chest' ||
    mat === 'trapped_chest' ||
    mat === 'ender_chest' ||
    mat === 'player_head' ||
    mat === 'shield' ||
    mat.endsWith('_banner') ||
    mat.endsWith('_head') ||
    mat.endsWith('_skull') ||
    mat.endsWith('shulker_box')
  ) {
    return [];
  }
  return [`${base}/item/${mat}.png`, `${base}/block/${mat}.png`];
}

const FallbackPixelIcon: React.FC<{ material: string; tintColor?: string }> = ({
  material,
  tintColor,
}) => {
  const mat = (material || 'stone').toLowerCase();
  const { primary, secondary, shape } = getFallbackStyle(mat, tintColor);

  if (mat === 'air') return null;

  if (shape === 'pane') {
    return (
      <svg viewBox="0 0 16 16" className="mc-item-img" shapeRendering="crispEdges">
        <rect x="2" y="2" width="12" height="12" fill={primary} fillOpacity="0.65" />
        <rect x="2" y="2" width="12" height="1" fill={primary} />
        <rect x="2" y="13" width="12" height="1" fill={primary} />
        <rect x="2" y="2" width="1" height="12" fill={primary} />
        <rect x="13" y="2" width="1" height="12" fill={primary} />
        <rect x="4" y="4" width="2" height="2" fill="#ffffff" fillOpacity="0.55" />
        <rect x="10" y="10" width="2" height="1" fill="#ffffff" fillOpacity="0.35" />
      </svg>
    );
  }

  if (shape === 'chest') {
    const isEnder = mat.includes('ender');
    const body = isEnder ? '#1f3634' : '#a87032';
    const trim = isEnder ? '#0e1918' : '#573612';
    const latch = isEnder ? '#5eead4' : '#e8c456';
    return (
      <svg viewBox="0 0 16 16" className="mc-item-img" shapeRendering="crispEdges">
        <rect x="2" y="3" width="12" height="11" fill={trim} />
        <rect x="3" y="4" width="10" height="3" fill={body} />
        <rect x="3" y="8" width="10" height="5" fill={body} />
        <rect x="3" y="7" width="10" height="1" fill={trim} />
        <rect x="7" y="6" width="2" height="3" fill={latch} />
      </svg>
    );
  }

  if (shape === 'sword') {
    return (
      <svg viewBox="0 0 16 16" className="mc-item-img" shapeRendering="crispEdges">
        <rect x="11" y="2" width="3" height="3" fill={secondary} />
        <rect x="9" y="4" width="3" height="3" fill={primary} />
        <rect x="7" y="6" width="3" height="3" fill={primary} />
        <rect x="5" y="8" width="3" height="3" fill={primary} />
        <rect x="3" y="8" width="2" height="2" fill="#593d25" />
        <rect x="6" y="11" width="2" height="2" fill="#593d25" />
        <rect x="2" y="12" width="3" height="2" fill="#825a34" />
      </svg>
    );
  }

  if (shape === 'potion') {
    return (
      <svg viewBox="0 0 16 16" className="mc-item-img" shapeRendering="crispEdges">
        <rect x="6" y="2" width="4" height="2" fill="#9a7248" />
        <rect x="6" y="4" width="4" height="2" fill="#c7dce8" />
        <rect x="4" y="6" width="8" height="7" fill="#c7dce8" />
        <rect x="5" y="7" width="6" height="5" fill={primary} />
        <rect x="6" y="8" width="2" height="2" fill={secondary} />
        <rect x="5" y="13" width="6" height="1" fill="#9bb4c2" />
      </svg>
    );
  }

  if (shape === 'armor') {
    return (
      <svg viewBox="0 0 16 16" className="mc-item-img" shapeRendering="crispEdges">
        <rect x="4" y="3" width="8" height="10" fill={primary} />
        <rect x="2" y="4" width="2" height="5" fill={primary} />
        <rect x="12" y="4" width="2" height="5" fill={primary} />
        <rect x="6" y="3" width="4" height="2" fill="#1b1d22" />
        <rect x="5" y="6" width="6" height="2" fill={secondary} fillOpacity="0.65" />
      </svg>
    );
  }

  if (shape === 'orb') {
    return (
      <svg viewBox="0 0 16 16" className="mc-item-img" shapeRendering="crispEdges">
        <rect x="5" y="2" width="6" height="12" fill={primary} />
        <rect x="3" y="4" width="10" height="8" fill={primary} />
        <rect x="5" y="4" width="3" height="3" fill={secondary} />
        <rect x="4" y="11" width="8" height="1" fill="#000000" fillOpacity="0.25" />
      </svg>
    );
  }

  // Block / generic cube
  return (
    <svg viewBox="0 0 16 16" className="mc-item-img" shapeRendering="crispEdges">
      <rect x="2" y="2" width="12" height="12" fill={primary} />
      <rect x="2" y="2" width="12" height="3" fill={secondary} fillOpacity="0.4" />
      <rect x="2" y="11" width="12" height="3" fill="#000000" fillOpacity="0.28" />
      <rect x="2" y="2" width="12" height="1" fill="#000000" fillOpacity="0.35" />
      <rect x="2" y="13" width="12" height="1" fill="#000000" fillOpacity="0.45" />
    </svg>
  );
};

export const MinecraftItemIcon: React.FC<MinecraftItemIconProps> = ({
  material,
  amount = 1,
  glowing = false,
  damage = -1,
  tintColor,
  size,
}) => {
  const candidates = getTextureCandidates(material);
  const [failedState, setFailedState] = useState<{ mat: string; idx: number }>({
    mat: material,
    idx: 0,
  });

  const candidateIdx = failedState.mat === material ? failedState.idx : 0;
  const currentUrl = candidates[candidateIdx];
  const durabilityPct =
    damage >= 0 ? Math.max(8, Math.min(100, 100 - Math.min(92, damage))) : null;

  return (
    <div
      className={`mc-item-wrap ${glowing ? 'mc-item-glint' : ''}`}
      style={size ? { width: size, height: size } : undefined}
    >
      {currentUrl ? (
        <img
          src={currentUrl}
          alt={material}
          className="mc-item-img"
          draggable={false}
          onError={() => setFailedState({ mat: material, idx: candidateIdx + 1 })}
        />
      ) : (
        <FallbackPixelIcon material={material} tintColor={tintColor} />
      )}

      {amount > 1 && <span className="mc-item-count">{amount}</span>}

      {durabilityPct !== null && (
        <div className="mc-durability-track">
          <div
            className="mc-durability-fill"
            style={{
              width: `${durabilityPct}%`,
              background:
                durabilityPct > 50 ? '#35e835' : durabilityPct > 25 ? '#f0c929' : '#e03c3c',
            }}
          />
        </div>
      )}
    </div>
  );
};
