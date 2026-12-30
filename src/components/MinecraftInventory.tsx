import React, { useState, useMemo } from 'react';
import {
  Grid3X3,
  Layers,
  LayoutGrid,
  Play,
  Hash,
  KeyRound,
  Sparkles,
} from 'lucide-react';
import {
  CRATE_TYPE_META_MAP,
  type CrateConfig,
  type CustomButtonFile,
  type EditorSection,
  type PotionEffectConfig,
  type PrizeConfig,
} from '../types/crate';
import { computeChanceStats, computePreviewGrid } from '../utils/yamlEngine';
import { MinecraftItemIcon } from './MinecraftItemIcon';
import { MiniMessageText } from './MiniMessageText';
import { AnimationSimulator } from './AnimationSimulator';

export type InventoryPreviewMode = 'preview' | 'tier-preview' | 'main-menu' | 'simulate';

interface MinecraftInventoryProps {
  config: CrateConfig;
  customButtons: Record<string, CustomButtonFile>;
  selectedPrizeId: string | null;
  selectedTierId: string | null;
  mode: InventoryPreviewMode;
  onModeChange: (mode: InventoryPreviewMode) => void;
  onSelectPrize: (prizeId: string) => void;
  onAddPrize: () => void;
  onReorderPrizes: (fromIndex: number, toIndex: number) => void;
  onUpdateMainSlot: (slot: number) => void;
  onUpdateTierSlot: (tierId: string, slot: number) => void;
  onSelectTier: (tierId: string) => void;
  onJumpToSection: (section: EditorSection) => void;
}

interface TooltipData {
  title: string;
  lore: string[];
  material: string;
  enchantments?: string[];
  trim?: { pattern: string; material: string };
  potions?: PotionEffectConfig[];
  unbreakable?: boolean;
  hideComponents?: string[];
  placeholders?: Record<string, string | number>;
  footer?: string;
}

function toRoman(n: number): string {
  const map: Array<[number, string]> = [
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let val = Math.max(1, Math.min(255, n));
  if (val > 20) return String(val);
  let out = '';
  for (const [numVal, sym] of map) {
    while (val >= numVal) {
      out += sym;
      val -= numVal;
    }
  }
  return out;
}

function formatMcId(id: string): string {
  return id
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function parseRgbOrHex(colorMode: 'none' | 'color' | 'rgb', color: string, rgb: string): string | undefined {
  if (colorMode === 'rgb' && rgb) {
    const parts = rgb.split(',').map((n) => Number(n.trim()));
    if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
      return `rgb(${parts[0]}, ${parts[1]}, ${parts[2]})`;
    }
  }
  if (colorMode === 'color' && color) {
    return color;
  }
  return undefined;
}

export const MinecraftInventory: React.FC<MinecraftInventoryProps> = ({
  config,
  customButtons,
  selectedPrizeId,
  selectedTierId,
  mode,
  onModeChange,
  onSelectPrize,
  onAddPrize,
  onReorderPrizes,
  onUpdateMainSlot,
  onUpdateTierSlot,
  onSelectTier,
  onJumpToSection,
}) => {
  const meta = CRATE_TYPE_META_MAP[config.CrateType];
  const [page, setPage] = useState(1);
  const [showSlotIndices, setShowSlotIndices] = useState(false);
  const [dragPrizeIdx, setDragPrizeIdx] = useState<number | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<{ data: TooltipData; x: number; y: number } | null>(null);

  const { prizeChanceMap, tierChanceMap } = useMemo(() => computeChanceStats(config), [config]);
  const previewGrid = useMemo(
    () => computePreviewGrid(config, customButtons, page, true),
    [config, customButtons, page]
  );

  const handleMouseMove = (e: React.MouseEvent, data: TooltipData) => {
    setTooltip({ data, x: e.clientX, y: e.clientY });
  };

  const handleMouseLeave = () => setTooltip(null);

  const buildPrizeTooltip = (prize: PrizeConfig, slot: number): TooltipData => {
    const chanceStr = (prizeChanceMap[prize.id] ?? 0).toFixed(2).replace(/\.00$/, '');
    const maxPulls = prize.Settings.MaxPulls > 0 ? prize.Settings.MaxPulls : '∞';
    return {
      title: prize.DisplayName || `<white>${formatMcId(prize.DisplayItem)}`,
      lore: prize.DisplayLore,
      material: prize.DisplayItem,
      enchantments: prize.DisplayEnchantments,
      trim:
        prize.DisplayTrim.Pattern || prize.DisplayTrim.Material
          ? { pattern: prize.DisplayTrim.Pattern, material: prize.DisplayTrim.Material }
          : undefined,
      potions: prize.DisplayPotions,
      unbreakable: prize.Unbreakable,
      hideComponents: prize.flagsComponents,
      placeholders: {
        '%chance%': chanceStr,
        '%pulls%': 0,
        '%maxpulls%': maxPulls,
      },
      footer: `ID: ${prize.id} · Slot #${slot} · Weight: ${prize.Weight} (${chanceStr}%) · Click to edit / drag to reorder`,
    };
  };

  // Tier preview grid computation (Spec Section 7.3)
  const tierPreviewRows = Math.max(3, Math.min(6, config.tierPreview.rows));
  const tierPreviewSlots = tierPreviewRows * 9;

  // Compute tooltip position clamped inside viewport
  const tooltipStyle: React.CSSProperties | undefined = tooltip
    ? {
        left: Math.min(tooltip.x + 16, window.innerWidth - 325),
        top: Math.max(12, Math.min(tooltip.y - 12, window.innerHeight - 240)),
      }
    : undefined;

  return (
    <aside className="preview-pane" aria-label="Interactive Minecraft Inventory Preview">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
          Interactive Minecraft GUI
        </span>
        <button
          id="toggle-slot-indices-btn"
          type="button"
          className={`btn btn-sm ${showSlotIndices ? 'btn-primary' : ''}`}
          onClick={() => setShowSlotIndices((v) => !v)}
          title="Toggle 0-indexed slot numbers"
        >
          <Hash size={12} /> Slots
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="preview-mode-tabs" role="tablist">
        <button
          id="preview-mode-chest"
          type="button"
          role="tab"
          aria-selected={mode === 'preview'}
          className={`preview-mode-tab ${mode === 'preview' ? 'active' : ''}`}
          onClick={() => onModeChange('preview')}
        >
          <Grid3X3 size={12} /> Preview
        </button>
        <button
          id="preview-mode-tiers"
          type="button"
          role="tab"
          aria-selected={mode === 'tier-preview'}
          disabled={!meta.requiresTiers}
          className={`preview-mode-tab ${mode === 'tier-preview' ? 'active' : ''}`}
          onClick={() => onModeChange('tier-preview')}
          title={meta.requiresTiers ? 'Tier Preview GUI' : 'Only available for Cosmic & Casino'}
        >
          <Layers size={12} /> Tiers
        </button>
        <button
          id="preview-mode-menu"
          type="button"
          role="tab"
          aria-selected={mode === 'main-menu'}
          className={`preview-mode-tab ${mode === 'main-menu' ? 'active' : ''}`}
          onClick={() => onModeChange('main-menu')}
        >
          <LayoutGrid size={12} /> /crates
        </button>
        <button
          id="preview-mode-simulate"
          type="button"
          role="tab"
          aria-selected={mode === 'simulate'}
          className={`preview-mode-tab ${mode === 'simulate' ? 'active' : ''}`}
          onClick={() => onModeChange('simulate')}
        >
          <Play size={12} /> Test Open
        </button>
      </div>

      {/* MODE 1: CRATE PREVIEW GUI */}
      {mode === 'preview' && (
        <>
          <div className="mc-chest-frame">
            <div className="mc-chest-header">
              <div className="mc-chest-title">
                <MiniMessageText
                  text={config.Preview.Name || config.Name || 'Crate Preview'}
                  defaultColor="#3F3F3F"
                />
              </div>
              <span className="mc-page-badge">
                Pg {previewGrid.page}/{previewGrid.maxPages}
              </span>
            </div>

            <div className="mc-grid">
              {previewGrid.slots.map((cell) => {
                if (cell.kind === 'prize') {
                  const isSelected = cell.prize.id === selectedPrizeId;
                  const tint = parseRgbOrHex(
                    cell.prize.Settings.colorMode,
                    cell.prize.Settings.Color,
                    cell.prize.Settings.RGB
                  );
                  return (
                    <div
                      key={cell.slot}
                      draggable
                      className={`mc-slot ${isSelected ? 'selected-slot' : ''} ${
                        dragOverSlot === cell.slot ? 'drag-over' : ''
                      }`}
                      onClick={() => onSelectPrize(cell.prize.id)}
                      onDragStart={() => setDragPrizeIdx(cell.prizeIndex)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverSlot(cell.slot);
                      }}
                      onDragLeave={() => setDragOverSlot(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverSlot(null);
                        if (dragPrizeIdx !== null && dragPrizeIdx !== cell.prizeIndex) {
                          onReorderPrizes(dragPrizeIdx, cell.prizeIndex);
                        }
                        setDragPrizeIdx(null);
                      }}
                      onDragEnd={() => {
                        setDragPrizeIdx(null);
                        setDragOverSlot(null);
                      }}
                      onMouseMove={(e) => handleMouseMove(e, buildPrizeTooltip(cell.prize, cell.slot))}
                      onMouseLeave={handleMouseLeave}
                    >
                      {showSlotIndices && <span className="mc-slot-index">{cell.slot}</span>}
                      <MinecraftItemIcon
                        material={cell.prize.DisplayItem}
                        amount={cell.prize.DisplayAmount}
                        glowing={cell.prize.Glowing === 'add_glow'}
                        damage={cell.prize.DisplayDamage}
                        tintColor={tint}
                      />
                    </div>
                  );
                }

                if (cell.kind === 'glass') {
                  return (
                    <div
                      key={cell.slot}
                      className="mc-slot"
                      onClick={() => onJumpToSection('preview')}
                      onMouseMove={(e) =>
                        handleMouseMove(e, {
                          title: cell.name.trim() ? cell.name : '<gray>Preview Border Glass',
                          lore: ['<dark_gray>Click to edit Preview.Glass settings'],
                          material: cell.material,
                          footer: `Slot #${cell.slot} · Preview.Glass`,
                        })
                      }
                      onMouseLeave={handleMouseLeave}
                    >
                      {showSlotIndices && <span className="mc-slot-index">{cell.slot}</span>}
                      <MinecraftItemIcon material={cell.material} />
                    </div>
                  );
                }

                if (cell.kind === 'button') {
                  const btn = cell.buttonFile;
                  const mat = btn?.item.material || 'red_stained_glass_pane';
                  return (
                    <div
                      key={cell.slot}
                      className="mc-slot"
                      onClick={() => onJumpToSection('preview')}
                      onMouseMove={(e) =>
                        handleMouseMove(e, {
                          title: btn?.item.name || `<gold>Custom Button: ${cell.buttonKey}`,
                          lore: btn?.item.lore ?? ['<gray>Static custom button placement'],
                          material: mat,
                          footer: `Slot #${cell.slot} · buttons/${cell.buttonKey}.yml`,
                        })
                      }
                      onMouseLeave={handleMouseLeave}
                    >
                      {showSlotIndices && <span className="mc-slot-index">{cell.slot}</span>}
                      <MinecraftItemIcon
                        material={mat}
                        amount={btn?.item.amount ?? 1}
                        glowing={btn?.item.settings.glowing ?? false}
                      />
                    </div>
                  );
                }

                if (cell.kind === 'nav') {
                  const navMat =
                    cell.navType === 'menu' ? 'compass' : 'arrow';
                  const navTitle =
                    cell.navType === 'back'
                      ? '<yellow><bold>« Previous Page</bold>'
                      : cell.navType === 'next'
                        ? '<yellow><bold>Next Page »</bold>'
                        : '<gold><bold>Main Menu</bold>';
                  return (
                    <div
                      key={cell.slot}
                      className="mc-slot"
                      onClick={() => {
                        if (cell.navType === 'back') setPage((p) => Math.max(1, p - 1));
                        else if (cell.navType === 'next')
                          setPage((p) => Math.min(previewGrid.maxPages, p + 1));
                        else onModeChange('main-menu');
                      }}
                      onMouseMove={(e) =>
                        handleMouseMove(e, {
                          title: navTitle,
                          lore: [
                            cell.navType === 'menu'
                              ? '<gray>Click to preview /crates Main Menu'
                              : '<gray>Click to switch preview page',
                          ],
                          material: navMat,
                          footer: `Slot #${cell.slot} · Global Navigation`,
                        })
                      }
                      onMouseLeave={handleMouseLeave}
                    >
                      {showSlotIndices && <span className="mc-slot-index">{cell.slot}</span>}
                      <MinecraftItemIcon material={navMat} />
                    </div>
                  );
                }

                if (cell.kind === 'air_reserved') {
                  return (
                    <div
                      key={cell.slot}
                      className="mc-slot reserved-air"
                      onClick={() => onJumpToSection('preview')}
                      onMouseMove={(e) =>
                        handleMouseMove(e, {
                          title: '<gray>Reserved Navigation Row (AIR)',
                          lore: ['<dark_gray>Set Settings.Border.Glass-Border.Air: false to unlock'],
                          material: 'air',
                          footer: `Slot #${cell.slot}`,
                        })
                      }
                      onMouseLeave={handleMouseLeave}
                    >
                      {showSlotIndices && <span className="mc-slot-index">{cell.slot}</span>}
                    </div>
                  );
                }

                // Empty usable prize slot
                return (
                  <div
                    key={cell.slot}
                    className="mc-slot"
                    onClick={onAddPrize}
                    onMouseMove={(e) =>
                      handleMouseMove(e, {
                        title: '<green>+ Empty Prize Slot',
                        lore: ['<gray>Click to add a new prize to this crate'],
                        material: 'air',
                        footer: `Slot #${cell.slot} · Available`,
                      })
                    }
                    onMouseLeave={handleMouseLeave}
                  >
                    {showSlotIndices && <span className="mc-slot-index">{cell.slot}</span>}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="preview-info-bar">
            <span>
              {previewGrid.rows} rows · {previewGrid.openSlotsPerPage} prize slots/page
            </span>
            <span>Click item to edit · Drag to reorder</span>
          </div>
        </>
      )}

      {/* MODE 2: TIER PREVIEW GUI (Cosmic & Casino) */}
      {mode === 'tier-preview' && meta.requiresTiers && (
        <>
          <div className="mc-chest-frame">
            <div className="mc-chest-header">
              <div className="mc-chest-title">
                <MiniMessageText
                  text={config.Preview.Name || config.Name || 'Tier Preview'}
                  defaultColor="#3F3F3F"
                />
              </div>
              <span className="mc-page-badge">Tier GUI</span>
            </div>

            <div className="mc-grid">
              {Array.from({ length: tierPreviewSlots }, (_, slot) => {
                const isBorderRow =
                  config.tierPreview.glass.toggle &&
                  (slot < 9 || slot >= (tierPreviewRows - 1) * 9);
                const tier = config.Tiers.find((t) => t.Slot === slot);
                const isMenuBtn = slot === tierPreviewSlots - 5;

                if (tier) {
                  const chance = (tierChanceMap[tier.id] ?? 0).toFixed(1);
                  const isSel = tier.id === selectedTierId;
                  return (
                    <div
                      key={slot}
                      className={`mc-slot ${isSel ? 'selected-slot' : ''}`}
                      onClick={() => {
                        onSelectTier(tier.id);
                        onJumpToSection('type-settings');
                      }}
                      onMouseMove={(e) =>
                        handleMouseMove(e, {
                          title: tier.Name || `<gold>${tier.id}`,
                          lore: tier.Lore,
                          material: tier.Item,
                          placeholders: { '%chance%': chance },
                          footer: `Tier "${tier.id}" · Slot #${slot} · Weight ${tier.Weight} (${chance}%)`,
                        })
                      }
                      onMouseLeave={handleMouseLeave}
                    >
                      {showSlotIndices && <span className="mc-slot-index">{slot}</span>}
                      <MinecraftItemIcon material={tier.Item} />
                    </div>
                  );
                }

                if (isMenuBtn) {
                  return (
                    <div
                      key={slot}
                      className="mc-slot"
                      onClick={() => onModeChange('main-menu')}
                    >
                      {showSlotIndices && <span className="mc-slot-index">{slot}</span>}
                      <MinecraftItemIcon material="compass" />
                    </div>
                  );
                }

                if (isBorderRow) {
                  return (
                    <div
                      key={slot}
                      className="mc-slot"
                      onClick={() => {
                        if (selectedTierId) onUpdateTierSlot(selectedTierId, slot);
                      }}
                    >
                      {showSlotIndices && <span className="mc-slot-index">{slot}</span>}
                      <MinecraftItemIcon
                        material={config.tierPreview.glass.item || 'gray_stained_glass_pane'}
                      />
                    </div>
                  );
                }

                return (
                  <div
                    key={slot}
                    className="mc-slot"
                    onClick={() => {
                      const targetId = selectedTierId ?? config.Tiers[0]?.id;
                      if (targetId) onUpdateTierSlot(targetId, slot);
                    }}
                    onMouseMove={(e) =>
                      handleMouseMove(e, {
                        title: '<gray>Empty Tier Slot',
                        lore: [
                          selectedTierId
                            ? `<yellow>Click to move tier "${selectedTierId}" to Slot #${slot}`
                            : '<gray>Select a tier to move it here',
                        ],
                        material: 'air',
                        footer: `Slot #${slot}`,
                      })
                    }
                    onMouseLeave={handleMouseLeave}
                  >
                    {showSlotIndices && <span className="mc-slot-index">{slot}</span>}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="preview-info-bar">
            <span>{tierPreviewRows} rows · {config.Tiers.length} tiers</span>
            <span>Click any slot to move selected tier</span>
          </div>
        </>
      )}

      {/* MODE 3: MAIN MENU (/crates) */}
      {mode === 'main-menu' && (
        <>
          <div className="mc-chest-frame">
            <div className="mc-chest-header">
              <div className="mc-chest-title">/crates Main Menu</div>
              <span className="mc-page-badge">
                {config.InGUI ? `Slot #${config.Slot}` : 'Hidden'}
              </span>
            </div>

            <div className="mc-grid">
              {Array.from({ length: 54 }, (_, slot) => {
                const isCrateHere = config.InGUI && config.Slot === slot;
                return (
                  <div
                    key={slot}
                    className={`mc-slot ${isCrateHere ? 'selected-slot' : ''}`}
                    onClick={() => onUpdateMainSlot(slot)}
                    onMouseMove={(e) => {
                      if (isCrateHere) {
                        handleMouseMove(e, {
                          title: config.Name || config.fileName,
                          lore: config.Lore,
                          material: config.Item,
                          enchantments: config.DisplayEnchantments,
                          trim:
                            config.DisplayTrim.Pattern || config.DisplayTrim.Material
                              ? {
                                  pattern: config.DisplayTrim.Pattern,
                                  material: config.DisplayTrim.Material,
                                }
                              : undefined,
                          unbreakable: config.Unbreakable,
                          hideComponents: config.HideFlags ? config.Components : [],
                          placeholders: {
                            '%keys%': '3',
                            '%keys_physical%': '1',
                            '%keys_total%': '4',
                            '%crate_opened%': '12',
                            '%keys_raw%': '3',
                            '%keys_physical_raw%': '1',
                            '%keys_total_raw%': '4',
                            '%crate_opened_raw%': '12',
                            '%player%': 'Steve',
                          },
                          footer: `Main Menu Slot #${slot} · Click any other slot to move`,
                        });
                      } else {
                        handleMouseMove(e, {
                          title: `<gray>Main Menu Slot #${slot}`,
                          lore: ['<green>Click to move this crate icon here'],
                          material: 'air',
                        });
                      }
                    }}
                    onMouseLeave={handleMouseLeave}
                  >
                    {showSlotIndices && <span className="mc-slot-index">{slot}</span>}
                    {isCrateHere && (
                      <MinecraftItemIcon
                        material={config.Item}
                        glowing={config.Glowing === 'add_glow'}
                        damage={config.DisplayDamage}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="preview-info-bar">
            <span>{meta.virtualGui ? 'Virtual opening enabled' : 'Opens preview on click'}</span>
            <span>Click any slot to place crate</span>
          </div>
        </>
      )}

      {/* MODE 4: INTERACTIVE ANIMATION SIMULATOR */}
      {mode === 'simulate' && (
        <AnimationSimulator
          key={`${config.CrateType}-${config.fileName}`}
          config={config}
          onSelectPrize={onSelectPrize}
        />
      )}

      {/* COMPANION CARDS: Physical Key + Floating Hologram */}
      <div className="preview-companion-grid">
        <div className="companion-box">
          <div className="companion-head">
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <KeyRound size={12} /> Physical Key
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ height: 22, padding: '0 6px', fontSize: 11 }}
              onClick={() => onJumpToSection('key-hologram')}
            >
              Edit
            </button>
          </div>
          <div className="key-showcase">
            <div
              className="key-slot-box"
              onClick={() => onJumpToSection('key-hologram')}
              onMouseMove={(e) =>
                handleMouseMove(e, {
                  title: config.PhysicalKey.Name || 'Crate Key',
                  lore: config.PhysicalKey.Lore,
                  material: config.PhysicalKey.Item,
                  placeholders: {
                    '%keys%': '3',
                    '%keys_physical%': '1',
                    '%keys_total%': '4',
                    '%crate_opened%': '12',
                  },
                  footer: `PhysicalKey · ${config.PhysicalKey.Item}`,
                })
              }
              onMouseLeave={handleMouseLeave}
            >
              <MinecraftItemIcon
                material={config.PhysicalKey.Item}
                glowing={config.PhysicalKey.Glowing === 'add_glow'}
                tintColor={parseRgbOrHex(
                  config.PhysicalKey.colorMode,
                  config.PhysicalKey.Color,
                  config.PhysicalKey.RGB
                )}
              />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontFamily: 'var(--font-mc)', fontSize: 11.5, marginBottom: 3 }}>
                <MiniMessageText text={config.PhysicalKey.Name || 'Unnamed Key'} />
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
                {config.PhysicalKey.Item} · StartingKeys: {config.StartingKeys}
              </div>
            </div>
          </div>
        </div>

        {config.Hologram.Toggle && (
          <div className="companion-box">
            <div className="companion-head">
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={12} /> Hologram Preview
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, fontWeight: 500 }}>
                Y+{config.Hologram.Height} · {config.Hologram.Range}m
              </span>
            </div>
            <div
              className="hologram-stage"
              onClick={() => onJumpToSection('key-hologram')}
              style={{ cursor: 'pointer' }}
            >
              {(config.Hologram.Message.length > 0
                ? config.Hologram.Message
                : ['<gray>(No hologram lines)']
              ).map((line, i) => (
                <div
                  key={i}
                  className="holo-line"
                  style={{
                    background:
                      config.Hologram.Color && config.Hologram.Color !== 'transparent'
                        ? config.Hologram.Color
                        : 'rgba(0,0,0,0.42)',
                    textShadow: config.Hologram.TextShadow
                      ? '1.5px 1.5px 0 rgba(0,0,0,0.9)'
                      : 'none',
                  }}
                >
                  <MiniMessageText text={line} />
                </div>
              ))}
              <div className="holo-crate-block">
                <MinecraftItemIcon material="chest" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* AUTHENTIC MINECRAFT FLOATING TOOLTIP */}
      {tooltip && (
        <div className="mc-tooltip-portal" style={tooltipStyle}>
          <div className="mc-tooltip-line">
            <MiniMessageText
              text={tooltip.data.title}
              placeholders={tooltip.data.placeholders}
            />
          </div>

          {tooltip.data.enchantments &&
            tooltip.data.enchantments.length > 0 &&
            !tooltip.data.hideComponents?.includes('enchantments') && (
              <div className="mc-tooltip-enchants">
                {tooltip.data.enchantments.map((ench, idx) => {
                  const [name, lvl] = ench.split(':');
                  return (
                    <div key={idx} className="mc-tooltip-line" style={{ color: '#AAAAAA' }}>
                      {formatMcId(name || ench)} {lvl ? toRoman(Number(lvl)) : ''}
                    </div>
                  );
                })}
              </div>
            )}

          {tooltip.data.trim &&
            (tooltip.data.trim.pattern || tooltip.data.trim.material) &&
            !tooltip.data.hideComponents?.includes('trim') && (
              <div style={{ marginTop: 3 }}>
                <div className="mc-tooltip-line" style={{ color: '#AAAAAA' }}>
                  Upgrade:
                </div>
                <div className="mc-tooltip-line" style={{ color: '#5555FF', paddingLeft: 6 }}>
                  {formatMcId(tooltip.data.trim.pattern || 'sentry')} Armor Trim
                </div>
                <div className="mc-tooltip-line" style={{ color: '#5555FF', paddingLeft: 6 }}>
                  {formatMcId(tooltip.data.trim.material || 'quartz')} Material
                </div>
              </div>
            )}

          {tooltip.data.potions &&
            tooltip.data.potions.length > 0 &&
            !tooltip.data.hideComponents?.includes('potion_contents') && (
              <div style={{ marginTop: 3 }}>
                {tooltip.data.potions.map((pot) => (
                  <div key={pot.id} className="mc-tooltip-line" style={{ color: '#5555FF' }}>
                    {formatMcId(pot.type)} {toRoman(pot.level)} ({formatDuration(pot.duration)})
                  </div>
                ))}
              </div>
            )}

          {tooltip.data.lore.length > 0 && (
            <div style={{ marginTop: 4 }}>
              {tooltip.data.lore.map((line, idx) => (
                <div key={idx} className="mc-tooltip-line">
                  <MiniMessageText
                    text={line}
                    placeholders={tooltip.data.placeholders}
                    defaultColor="#AA00AA"
                    defaultItalic={false}
                  />
                </div>
              ))}
            </div>
          )}

          {tooltip.data.unbreakable && !tooltip.data.hideComponents?.includes('unbreakable') && (
            <div className="mc-tooltip-line" style={{ color: '#5555FF', marginTop: 3 }}>
              Unbreakable
            </div>
          )}

          {tooltip.data.footer && <div className="mc-tooltip-meta">{tooltip.data.footer}</div>}
        </div>
      )}
    </aside>
  );
};
