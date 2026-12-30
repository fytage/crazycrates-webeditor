import React, { useState, useMemo } from 'react';
import {
  Plus,
  Copy,
  Trash2,
  Gift,
  Sparkles,
  ShieldAlert,
  ArrowUp,
  ArrowDown,
  Wand2,
} from 'lucide-react';
import {
  BANNER_PATTERNS,
  CRATE_TYPE_META_MAP,
  DYE_COLORS,
  PLACEHOLDERS_BY_CONTEXT,
  TRIM_MATERIALS,
  TRIM_PATTERNS,
  type CrateConfig,
  type GlowingMode,
  type PrizeConfig,
  type RewardItemConfig,
} from '../types/crate';
import { computeChanceStats } from '../utils/yamlEngine';
import { createDefaultRewardItem } from '../data/presets';
import { MinecraftItemIcon } from './MinecraftItemIcon';
import { MiniMessageText } from './MiniMessageText';
import {
  ComponentChipsPicker,
  EnchantmentStringListEditor,
  MaterialInput,
  MiniMessageField,
  PotionListEditor,
  StringListEditor,
  ToggleField,
} from './FormPrimitives';

interface PrizesEditorProps {
  config: CrateConfig;
  selectedPrizeId: string | null;
  onSelectPrize: (id: string) => void;
  onAddPrize: () => void;
  onDuplicatePrize: (id: string) => void;
  onDeletePrize: (id: string) => void;
  onMovePrize: (index: number, dir: -1 | 1) => void;
  onUpdatePrize: (id: string, updater: (prev: PrizeConfig) => PrizeConfig) => void;
}

const PROB_COLORS = [
  '#2ea86f', '#e0a83e', '#4b9ce2', '#e07a5f', '#52b788',
  '#f2cc8f', '#60a5fa', '#e76f51', '#38bdf8', '#a3b18a',
];

const RewardItemsEditor: React.FC<{
  items: RewardItemConfig[];
  onChange: (next: RewardItemConfig[]) => void;
  onCloneFromDisplay?: () => void;
}> = ({ items, onChange, onCloneFromDisplay }) => {
  const updateItem = (idx: number, updater: (prev: RewardItemConfig) => RewardItemConfig) => {
    const next = [...items];
    next[idx] = updater(next[idx]);
    onChange(next);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <span className="field-label">Physical Reward Items (Modern YAML Map Format)</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {onCloneFromDisplay && (
            <button type="button" className="btn btn-sm" onClick={onCloneFromDisplay}>
              <Wand2 size={12} /> Copy From Display Item
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => onChange([...items, createDefaultRewardItem(String(items.length + 1))])}
          >
            <Plus size={12} /> Add Reward Item
          </button>
        </div>
      </div>

      {items.length === 0 && (
        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          No physical items granted (command-only reward if Commands are configured).
        </div>
      )}

      {items.map((item, idx) => {
        const enchantEntries = Object.entries(item.enchantments).map(([k, v]) => `${k}:${v}`);
        return (
          <div
            key={`${item.id}-${idx}`}
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="spec-tag">Item #{item.id}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)' }}>
                  {item.material} ×{item.amount}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
              >
                <Trash2 size={12} /> Remove
              </button>
            </div>

            <div className="field-grid">
              <MaterialInput
                label="Material"
                value={item.material}
                onChange={(material) => updateItem(idx, (p) => ({ ...p, material }))}
              />
              <div className="field">
                <label className="field-label">Amount</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  className="input input-mono"
                  value={item.amount}
                  onChange={(e) =>
                    updateItem(idx, (p) => ({ ...p, amount: Math.max(1, Number(e.target.value) || 1) }))
                  }
                />
              </div>

              <div className="field field-full">
                <MiniMessageField
                  label="Item Name (leave blank for vanilla name)"
                  value={item.name}
                  onChange={(name) => updateItem(idx, (p) => ({ ...p, name }))}
                />
              </div>

              <div className="field">
                <label className="field-label">Glowing</label>
                <select
                  className="select"
                  value={item.settings.glowing}
                  onChange={(e) =>
                    updateItem(idx, (p) => ({
                      ...p,
                      settings: { ...p.settings, glowing: e.target.value as GlowingMode },
                    }))
                  }
                >
                  <option value="none">none</option>
                  <option value="add_glow">add_glow</option>
                  <option value="remove_glow">remove_glow</option>
                </select>
              </div>

              <div className="field">
                <label className="field-label">Damage (-1 = off)</label>
                <input
                  type="number"
                  min={-1}
                  className="input input-mono"
                  value={item.settings.damage}
                  onChange={(e) =>
                    updateItem(idx, (p) => ({
                      ...p,
                      settings: { ...p.settings, damage: Number(e.target.value) },
                    }))
                  }
                />
              </div>

              <div className="field">
                <label className="field-label">Custom-Model-Data</label>
                <input
                  className="input input-mono"
                  placeholder="Optional"
                  value={item.customModelData}
                  onChange={(e) => updateItem(idx, (p) => ({ ...p, customModelData: e.target.value }))}
                />
              </div>

              <div className="field">
                <label className="field-label">1.21.4+ Model (namespace : id)</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="input input-mono"
                    placeholder="namespace"
                    value={item.model.namespace}
                    onChange={(e) =>
                      updateItem(idx, (p) => ({ ...p, model: { ...p.model, namespace: e.target.value } }))
                    }
                  />
                  <input
                    className="input input-mono"
                    placeholder="id"
                    value={item.model.id}
                    onChange={(e) =>
                      updateItem(idx, (p) => ({ ...p, model: { ...p.model, id: e.target.value } }))
                    }
                  />
                </div>
              </div>

              <div className="field field-full">
                <StringListEditor
                  label="Item Lore"
                  items={item.lore}
                  onChange={(lore) => updateItem(idx, (p) => ({ ...p, lore }))}
                  showMiniMessagePreview
                />
              </div>

              <div className="field field-full">
                <EnchantmentStringListEditor
                  label="Enchantments"
                  entries={enchantEntries}
                  onChange={(entries) => {
                    const map: Record<string, number> = {};
                    for (const e of entries) {
                      const [k, v] = e.split(':');
                      if (k) map[k] = Number(v) || 1;
                    }
                    updateItem(idx, (p) => ({ ...p, enchantments: map }));
                  }}
                />
              </div>

              <div className="field">
                <label className="field-label">Trim Pattern</label>
                <select
                  className="select"
                  value={item.settings.trim.pattern}
                  onChange={(e) =>
                    updateItem(idx, (p) => ({
                      ...p,
                      settings: { ...p.settings, trim: { ...p.settings.trim, pattern: e.target.value } },
                    }))
                  }
                >
                  <option value="">None</option>
                  {TRIM_PATTERNS.map((pat) => (
                    <option key={pat} value={pat}>{pat}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="field-label">Trim Material</label>
                <select
                  className="select"
                  value={item.settings.trim.material}
                  onChange={(e) =>
                    updateItem(idx, (p) => ({
                      ...p,
                      settings: { ...p.settings, trim: { ...p.settings.trim, material: e.target.value } },
                    }))
                  }
                >
                  <option value="">None</option>
                  {TRIM_MATERIALS.map((mat) => (
                    <option key={mat} value={mat}>{mat}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12.5 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={item.unbreakableItem}
                  onChange={(e) => updateItem(idx, (p) => ({ ...p, unbreakableItem: e.target.checked }))}
                />
                unbreakable-item
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={item.hideToolTip}
                  onChange={(e) => updateItem(idx, (p) => ({ ...p, hideToolTip: e.target.checked }))}
                />
                hide-tool-tip
              </label>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const PrizesEditor: React.FC<PrizesEditorProps> = ({
  config,
  selectedPrizeId,
  onSelectPrize,
  onAddPrize,
  onDuplicatePrize,
  onDeletePrize,
  onMovePrize,
  onUpdatePrize,
}) => {
  const [subTab, setSubTab] = useState<'display' | 'rewards' | 'blacklist'>('display');
  const meta = CRATE_TYPE_META_MAP[config.CrateType];
  const { totalPrizeWeight, prizeChanceMap } = useMemo(() => computeChanceStats(config), [config]);

  const selectedIndex = config.Prizes.findIndex((p) => p.id === selectedPrizeId);
  const activePrize = selectedIndex >= 0 ? config.Prizes[selectedIndex] : config.Prizes[0];

  const handleCloneDisplayToReward = () => {
    if (!activePrize) return;
    const enchantMap: Record<string, number> = {};
    for (const entry of activePrize.DisplayEnchantments) {
      const [k, v] = entry.split(':');
      if (k) enchantMap[k] = Number(v) || 1;
    }
    const patterns = activePrize.DisplayPatterns.map((entry) => {
      const [pattern, color] = entry.split(':');
      return { pattern: pattern || 'base', color: color || 'white' };
    });

    const cloned: RewardItemConfig = {
      id: String(activePrize.Items.length + 1),
      material: activePrize.DisplayItem || 'stone',
      name: activePrize.DisplayName,
      lore: activePrize.DisplayLore.filter((l) => !l.includes('%chance%') && !l.includes('%pulls%')),
      amount: activePrize.DisplayAmount,
      customModelData: activePrize.Settings.CustomModelData,
      model: {
        namespace: activePrize.Settings.Model.Namespace,
        id: activePrize.Settings.Model.Id,
      },
      hideToolTip: false,
      hiddenComponents: [...activePrize.flagsComponents],
      unbreakableItem: activePrize.Unbreakable,
      enchantments: enchantMap,
      settings: {
        glowing: activePrize.Glowing,
        damage: activePrize.DisplayDamage,
        player: activePrize.Player,
        skull: activePrize.Skull,
        colorMode: activePrize.Settings.colorMode,
        color: activePrize.Settings.Color,
        rgb: activePrize.Settings.RGB,
        trim: {
          pattern: activePrize.DisplayTrim.Pattern,
          material: activePrize.DisplayTrim.Material,
        },
        patterns,
        potions: activePrize.DisplayPotions.map((pot) => ({ ...pot, style: { ...pot.style } })),
      },
    };
    onUpdatePrize(activePrize.id, (p) => ({ ...p, Items: [...p.Items, cloned] }));
  };

  return (
    <div className="editor-container" style={{ maxWidth: 940 }}>
      <div className="pane-header">
        <div>
          <h2>Prizes & Odds</h2>
          <p>
            Design reward items, weights, MiniMessage lore, commands, and duplicate protection. Click any slot in the Minecraft preview to jump directly to a prize.
          </p>
        </div>
        <button id="add-prize-btn" type="button" className="btn btn-primary" onClick={onAddPrize}>
          <Plus size={14} /> Add Prize
        </button>
      </div>

      {/* Probability Distribution Strip */}
      {config.Prizes.length > 0 && (
        <div className="section-card" style={{ padding: '12px 16px', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
              Weight Distribution ({config.Prizes.length} prizes)
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-gold)' }}>
              Total Weight: {totalPrizeWeight.toFixed(1)}
            </span>
          </div>
          <div className="prob-bar-track">
            {config.Prizes.map((p, idx) => {
              const pct = totalPrizeWeight > 0 && p.Weight > 0 ? (p.Weight / totalPrizeWeight) * 100 : 0;
              return (
                <div
                  key={p.id}
                  className="prob-bar-seg"
                  style={{
                    width: `${pct}%`,
                    background: PROB_COLORS[idx % PROB_COLORS.length],
                    opacity: activePrize?.id === p.id ? 1 : 0.65,
                    cursor: 'pointer',
                  }}
                  title={`${p.id}: Weight ${p.Weight} (${pct.toFixed(1)}%)`}
                  onClick={() => onSelectPrize(p.id)}
                />
              );
            })}
          </div>
        </div>
      )}

      {config.Prizes.length === 0 ? (
        <div className="section-card" style={{ alignItems: 'center', padding: 36, textAlign: 'center' }}>
          <Gift size={28} color="var(--text-muted)" />
          <div style={{ fontWeight: 700, fontSize: 15 }}>No prizes yet</div>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13 }}>
            CrazyCrates requires at least one prize with Weight &gt; 0 to load this crate.
          </p>
          <button type="button" className="btn btn-primary" onClick={onAddPrize}>
            <Plus size={14} /> Create First Prize
          </button>
        </div>
      ) : (
        <div className="prize-workspace">
          {/* Left Prize List */}
          <div className="prize-list-panel">
            <div className="prize-list-head">
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                PRIZES ({config.Prizes.length})
              </span>
              <button type="button" className="btn btn-sm" onClick={onAddPrize}>
                <Plus size={12} /> New
              </button>
            </div>
            <div className="prize-list-items">
              {config.Prizes.map((p, idx) => {
                const isSelected = activePrize?.id === p.id;
                const chance = prizeChanceMap[p.id] ?? 0;
                return (
                  <button
                    key={`${p.id}-${idx}`}
                    type="button"
                    className={`prize-row ${isSelected ? 'active' : ''} ${p.Weight <= 0 ? 'invalid' : ''}`}
                    onClick={() => onSelectPrize(p.id)}
                  >
                    <div style={{ width: 28, height: 28, flexShrink: 0 }}>
                      <MinecraftItemIcon
                        material={p.DisplayItem}
                        amount={p.DisplayAmount}
                        glowing={p.Glowing === 'add_glow'}
                      />
                    </div>
                    <div className="prize-row-meta">
                      <div className="prize-row-name">
                        <MiniMessageText text={p.DisplayName || p.id} />
                      </div>
                      <div className="prize-row-sub">
                        <span>{p.id}</span>
                        <span className="prize-chance-tag">{chance.toFixed(1)}%</span>
                        <span>w:{p.Weight}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Prize Inspector */}
          {activePrize && (
            <div className="section-card">
              <div className="section-card-header" style={{ flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      background: '#8b8b8b',
                      borderTop: '2px solid #373737',
                      borderLeft: '2px solid #373737',
                      borderRight: '2px solid #ffffff',
                      borderBottom: '2px solid #ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 3,
                    }}
                  >
                    <MinecraftItemIcon
                      material={activePrize.DisplayItem}
                      amount={activePrize.DisplayAmount}
                      glowing={activePrize.Glowing === 'add_glow'}
                    />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>
                      <MiniMessageText text={activePrize.DisplayName || activePrize.id} />
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--text-muted)' }}>
                      Key: {activePrize.id} · Chance: {(prizeChanceMap[activePrize.id] ?? 0).toFixed(2)}%
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 5 }}>
                  <button
                    type="button"
                    className="btn btn-icon btn-sm"
                    disabled={selectedIndex <= 0}
                    onClick={() => onMovePrize(selectedIndex, -1)}
                    title="Move earlier in preview"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-icon btn-sm"
                    disabled={selectedIndex >= config.Prizes.length - 1}
                    onClick={() => onMovePrize(selectedIndex, 1)}
                    title="Move later in preview"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onDuplicatePrize(activePrize.id)}
                  >
                    <Copy size={12} /> Duplicate
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => onDeletePrize(activePrize.id)}
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>

              <div className="subtab-bar">
                <button
                  type="button"
                  className={`subtab ${subTab === 'display' ? 'active' : ''}`}
                  onClick={() => setSubTab('display')}
                >
                  <Sparkles size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} />
                  Display & Odds
                </button>
                <button
                  type="button"
                  className={`subtab ${subTab === 'rewards' ? 'active' : ''}`}
                  onClick={() => setSubTab('rewards')}
                >
                  <Gift size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} />
                  Rewards ({activePrize.Items.length} items, {activePrize.Commands.length} cmds)
                </button>
                <button
                  type="button"
                  className={`subtab ${subTab === 'blacklist' ? 'active' : ''}`}
                  onClick={() => setSubTab('blacklist')}
                >
                  <ShieldAlert size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} />
                  Blacklist & Alt Prize
                </button>
              </div>

              {/* SUBTAB 1: DISPLAY & ODDS */}
              {subTab === 'display' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="field-grid-3">
                    <div className="field">
                      <label className="field-label">Prize YAML Key</label>
                      <input
                        className="input input-mono"
                        value={activePrize.id}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          onUpdatePrize(activePrize.id, (p) => ({ ...p, id: nextId }));
                          onSelectPrize(nextId);
                        }}
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">
                        <span>Weight (&gt; 0 required)</span>
                        <span style={{ color: 'var(--accent-gold)', fontFamily: 'var(--font-mono)' }}>
                          {(prizeChanceMap[activePrize.id] ?? 0).toFixed(1)}%
                        </span>
                      </label>
                      <input
                        type="number"
                        step={0.5}
                        min={0.1}
                        className="input input-mono"
                        value={activePrize.Weight}
                        onChange={(e) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            Weight: Number(e.target.value) || 0,
                          }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">Display Amount (1–99)</label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        className="input input-mono"
                        value={activePrize.DisplayAmount}
                        onChange={(e) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            DisplayAmount: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
                          }))
                        }
                      />
                    </div>
                  </div>

                  {meta.requiresTiers && (
                    <div className="field">
                      <span className="field-label">Assigned Tiers ({config.CrateType})</span>
                      {config.Tiers.length === 0 ? (
                        <span className="field-hint">Define Tiers in Crate-Specific & Settings first.</span>
                      ) : (
                        <div className="chip-row">
                          {config.Tiers.map((t) => {
                            const active = activePrize.Tiers.includes(t.id);
                            return (
                              <button
                                key={t.id}
                                type="button"
                                className="chip"
                                style={
                                  active
                                    ? {
                                        background: 'var(--accent-primary-soft)',
                                        borderColor: 'var(--accent-primary)',
                                        color: '#76e8af',
                                      }
                                    : undefined
                                }
                                onClick={() =>
                                  onUpdatePrize(activePrize.id, (p) => ({
                                    ...p,
                                    Tiers: active
                                      ? p.Tiers.filter((x) => x !== t.id)
                                      : [...p.Tiers, t.id],
                                  }))
                                }
                              >
                                {t.id}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  <MiniMessageField
                    label="DisplayName"
                    value={activePrize.DisplayName}
                    onChange={(DisplayName) => onUpdatePrize(activePrize.id, (p) => ({ ...p, DisplayName }))}
                    placeholders={PLACEHOLDERS_BY_CONTEXT.prizePreview}
                    previewPlaceholders={{
                      '%chance%': (prizeChanceMap[activePrize.id] ?? 0).toFixed(1),
                      '%pulls%': '0',
                      '%maxpulls%': activePrize.Settings.MaxPulls > 0 ? activePrize.Settings.MaxPulls : '∞',
                    }}
                  />

                  <div className="field-grid">
                    <MaterialInput
                      label="DisplayItem"
                      value={activePrize.DisplayItem}
                      onChange={(DisplayItem) => onUpdatePrize(activePrize.id, (p) => ({ ...p, DisplayItem }))}
                    />
                    <div className="field">
                      <label className="field-label">Glowing</label>
                      <select
                        className="select"
                        value={activePrize.Glowing}
                        onChange={(e) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            Glowing: e.target.value as GlowingMode,
                          }))
                        }
                      >
                        <option value="none">none</option>
                        <option value="add_glow">add_glow</option>
                        <option value="remove_glow">remove_glow</option>
                      </select>
                    </div>
                    <div className="field">
                      <label className="field-label">DisplayDamage (-1 = off)</label>
                      <input
                        type="number"
                        min={-1}
                        className="input input-mono"
                        value={activePrize.DisplayDamage}
                        onChange={(e) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            DisplayDamage: Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">Custom-Model-Data</label>
                      <input
                        className="input input-mono"
                        placeholder="Optional"
                        value={activePrize.Settings.CustomModelData}
                        onChange={(e) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            Settings: { ...p.Settings, CustomModelData: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="field field-full">
                      <label className="field-label">1.21.4+ Item Model (Namespace : Id)</label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input
                          className="input input-mono"
                          placeholder="Namespace (e.g. nexo)"
                          value={activePrize.Settings.Model.Namespace}
                          onChange={(e) =>
                            onUpdatePrize(activePrize.id, (p) => ({
                              ...p,
                              Settings: {
                                ...p.Settings,
                                Model: { ...p.Settings.Model, Namespace: e.target.value },
                              },
                            }))
                          }
                        />
                        <input
                          className="input input-mono"
                          placeholder="Id (e.g. mythic_sword)"
                          value={activePrize.Settings.Model.Id}
                          onChange={(e) =>
                            onUpdatePrize(activePrize.id, (p) => ({
                              ...p,
                              Settings: {
                                ...p.Settings,
                                Model: { ...p.Settings.Model, Id: e.target.value },
                              },
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <StringListEditor
                    label="DisplayLore (Preview GUI)"
                    items={activePrize.DisplayLore}
                    onChange={(DisplayLore) => onUpdatePrize(activePrize.id, (p) => ({ ...p, DisplayLore }))}
                    placeholders={PLACEHOLDERS_BY_CONTEXT.prizePreview}
                    showMiniMessagePreview
                  />

                  <div className="field-grid">
                    <ToggleField
                      title="Firework on Win"
                      description="Launch a celebration firework."
                      checked={activePrize.Firework}
                      onChange={(Firework) => onUpdatePrize(activePrize.id, (p) => ({ ...p, Firework }))}
                    />
                    <ToggleField
                      title="Unbreakable"
                      description="Marks display item unbreakable."
                      checked={activePrize.Unbreakable}
                      onChange={(Unbreakable) => onUpdatePrize(activePrize.id, (p) => ({ ...p, Unbreakable }))}
                    />
                  </div>

                  <EnchantmentStringListEditor
                    label="DisplayEnchantments"
                    entries={activePrize.DisplayEnchantments}
                    onChange={(DisplayEnchantments) =>
                      onUpdatePrize(activePrize.id, (p) => ({ ...p, DisplayEnchantments }))
                    }
                  />

                  <div className="field-grid">
                    <div className="field">
                      <label className="field-label">Armor Trim Pattern</label>
                      <select
                        className="select"
                        value={activePrize.DisplayTrim.Pattern}
                        onChange={(e) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            DisplayTrim: { ...p.DisplayTrim, Pattern: e.target.value },
                          }))
                        }
                      >
                        <option value="">None</option>
                        {TRIM_PATTERNS.map((pat) => (
                          <option key={pat} value={pat}>{pat}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label className="field-label">Armor Trim Material</label>
                      <select
                        className="select"
                        value={activePrize.DisplayTrim.Material}
                        onChange={(e) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            DisplayTrim: { ...p.DisplayTrim, Material: e.target.value },
                          }))
                        }
                      >
                        <option value="">None</option>
                        {TRIM_MATERIALS.map((mat) => (
                          <option key={mat} value={mat}>{mat}</option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label className="field-label">Leather / Potion Color Mode</label>
                      <select
                        className="select"
                        value={activePrize.Settings.colorMode}
                        onChange={(e) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            Settings: {
                              ...p.Settings,
                              colorMode: e.target.value as 'none' | 'color' | 'rgb',
                            },
                          }))
                        }
                      >
                        <option value="none">None</option>
                        <option value="rgb">RGB (R,G,B)</option>
                        <option value="color">Named / Hex Color</option>
                      </select>
                    </div>
                    {activePrize.Settings.colorMode === 'rgb' && (
                      <div className="field">
                        <label className="field-label">RGB Value ("R,G,B")</label>
                        <input
                          className="input input-mono"
                          placeholder="229,164,229"
                          value={activePrize.Settings.RGB}
                          onChange={(e) =>
                            onUpdatePrize(activePrize.id, (p) => ({
                              ...p,
                              Settings: { ...p.Settings, RGB: e.target.value },
                            }))
                          }
                        />
                      </div>
                    )}
                    {activePrize.Settings.colorMode === 'color' && (
                      <div className="field">
                        <label className="field-label">Color Value (Named or #Hex)</label>
                        <input
                          className="input input-mono"
                          placeholder="#E5A4E5 or red"
                          value={activePrize.Settings.Color}
                          onChange={(e) =>
                            onUpdatePrize(activePrize.id, (p) => ({
                              ...p,
                              Settings: { ...p.Settings, Color: e.target.value },
                            }))
                          }
                        />
                      </div>
                    )}
                  </div>

                  {activePrize.DisplayItem === 'player_head' && (
                    <div className="field-grid">
                      <div className="field">
                        <label className="field-label">Player Name / Texture Hash</label>
                        <input
                          className="input input-mono"
                          value={activePrize.Player}
                          onChange={(e) => onUpdatePrize(activePrize.id, (p) => ({ ...p, Player: e.target.value }))}
                        />
                      </div>
                      <div className="field">
                        <label className="field-label">HeadDatabase Skull ID</label>
                        <input
                          className="input input-mono"
                          value={activePrize.Skull}
                          onChange={(e) => onUpdatePrize(activePrize.id, (p) => ({ ...p, Skull: e.target.value }))}
                        />
                      </div>
                    </div>
                  )}

                  {(activePrize.DisplayItem.includes('potion') ||
                    activePrize.DisplayItem === 'tipped_arrow' ||
                    activePrize.DisplayPotions.length > 0) && (
                    <PotionListEditor
                      label="DisplayPotions"
                      potions={activePrize.DisplayPotions}
                      onChange={(DisplayPotions) =>
                        onUpdatePrize(activePrize.id, (p) => ({ ...p, DisplayPotions }))
                      }
                    />
                  )}

                  {(activePrize.DisplayItem.includes('banner') ||
                    activePrize.DisplayItem === 'shield' ||
                    activePrize.DisplayPatterns.length > 0) && (
                    <div className="field">
                      <div className="field-label">
                        <span>DisplayPatterns (Banner / Shield)</span>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() =>
                            onUpdatePrize(activePrize.id, (p) => ({
                              ...p,
                              DisplayPatterns: [...p.DisplayPatterns, 'base:white'],
                            }))
                          }
                        >
                          <Plus size={12} /> Add Pattern
                        </button>
                      </div>
                      <div className="string-list">
                        {activePrize.DisplayPatterns.map((entry, idx) => {
                          const [pat, col] = entry.split(':');
                          return (
                            <div key={idx} className="string-list-row">
                              <select
                                className="select"
                                value={pat || 'base'}
                                onChange={(e) => {
                                  const next = [...activePrize.DisplayPatterns];
                                  next[idx] = `${e.target.value}:${col || 'white'}`;
                                  onUpdatePrize(activePrize.id, (p) => ({ ...p, DisplayPatterns: next }));
                                }}
                              >
                                {BANNER_PATTERNS.map((bp) => (
                                  <option key={bp} value={bp}>{bp}</option>
                                ))}
                              </select>
                              <select
                                className="select"
                                value={col || 'white'}
                                onChange={(e) => {
                                  const next = [...activePrize.DisplayPatterns];
                                  next[idx] = `${pat || 'base'}:${e.target.value}`;
                                  onUpdatePrize(activePrize.id, (p) => ({ ...p, DisplayPatterns: next }));
                                }}
                              >
                                {DYE_COLORS.map((dc) => (
                                  <option key={dc} value={dc}>{dc}</option>
                                ))}
                              </select>
                              <button
                                type="button"
                                className="btn btn-icon btn-danger"
                                onClick={() =>
                                  onUpdatePrize(activePrize.id, (p) => ({
                                    ...p,
                                    DisplayPatterns: p.DisplayPatterns.filter((_, i) => i !== idx),
                                  }))
                                }
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <ComponentChipsPicker
                    label="Hidden Components (flags.components)"
                    selected={activePrize.flagsComponents}
                    onChange={(flagsComponents) =>
                      onUpdatePrize(activePrize.id, (p) => ({ ...p, flagsComponents }))
                    }
                  />
                </div>
              )}

              {/* SUBTAB 2: REWARDS, COMMANDS, LIMITS & BROADCAST */}
              {subTab === 'rewards' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <RewardItemsEditor
                    items={activePrize.Items}
                    onChange={(Items) => onUpdatePrize(activePrize.id, (p) => ({ ...p, Items }))}
                    onCloneFromDisplay={handleCloneDisplayToReward}
                  />

                  <StringListEditor
                    label="Console Commands (runs AFTER crate-level Prize-Commands)"
                    items={activePrize.Commands}
                    onChange={(Commands) => onUpdatePrize(activePrize.id, (p) => ({ ...p, Commands }))}
                    addLabel="Add Command"
                    placeholder="eco give %player% %random%:100-500"
                    placeholders={PLACEHOLDERS_BY_CONTEXT.prizeCommands}
                  />

                  <StringListEditor
                    label="Winner Messages (overrides crate-level Prize-Message when non-empty)"
                    items={activePrize.Messages}
                    onChange={(Messages) => onUpdatePrize(activePrize.id, (p) => ({ ...p, Messages }))}
                    placeholders={PLACEHOLDERS_BY_CONTEXT.prizeMessages}
                    showMiniMessagePreview
                  />

                  <div className="field-grid">
                    <div className="field">
                      <label className="field-label">Settings.Max-Pulls (-1 = unlimited)</label>
                      <input
                        type="number"
                        min={-1}
                        className="input input-mono"
                        value={activePrize.Settings.MaxPulls}
                        onChange={(e) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            Settings: { ...p.Settings, MaxPulls: Number(e.target.value) },
                          }))
                        }
                      />
                      <span className="field-hint">Global server-wide pull cap (bypassed by OP).</span>
                    </div>
                  </div>

                  <ToggleField
                    title="Per-Prize Broadcast Override (Settings.Broadcast.Toggle)"
                    description="Overrides crate-level Settings.Broadcast when this prize is won."
                    checked={activePrize.Settings.Broadcast.Toggle}
                    onChange={(Toggle) =>
                      onUpdatePrize(activePrize.id, (p) => ({
                        ...p,
                        Settings: {
                          ...p.Settings,
                          Broadcast: { ...p.Settings.Broadcast, Toggle },
                        },
                      }))
                    }
                  />

                  {activePrize.Settings.Broadcast.Toggle && (
                    <>
                      <StringListEditor
                        label="Per-Prize Broadcast Messages"
                        items={activePrize.Settings.Broadcast.Messages}
                        onChange={(Messages) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            Settings: {
                              ...p.Settings,
                              Broadcast: { ...p.Settings.Broadcast, Messages },
                            },
                          }))
                        }
                        placeholders={PLACEHOLDERS_BY_CONTEXT.prizeBroadcast}
                        showMiniMessagePreview
                      />
                      <div className="field">
                        <label className="field-label">Broadcast Permission (Optional)</label>
                        <input
                          className="input input-mono"
                          placeholder="Leave blank to broadcast to everyone"
                          value={activePrize.Settings.Broadcast.Permission}
                          onChange={(e) =>
                            onUpdatePrize(activePrize.id, (p) => ({
                              ...p,
                              Settings: {
                                ...p.Settings,
                                Broadcast: { ...p.Settings.Broadcast, Permission: e.target.value },
                              },
                            }))
                          }
                        />
                        <span className="field-hint">
                          Paper behavior: if non-empty, ONLY players WITH this permission receive the broadcast.
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* SUBTAB 3: BLACKLIST & ALTERNATIVE PRIZE */}
              {subTab === 'blacklist' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="callout callout-info">
                    <div>
                      <strong>How BlackListed-Permissions work (v5.2.0):</strong> If a non-OP player has any listed permission and <code>Alternative-Prize.Toggle</code> is <strong>false</strong>, they cannot roll this prize. If <strong>true</strong>, they can roll it and receive the Alternative Prize instead.
                    </div>
                  </div>

                  <StringListEditor
                    label="BlackListed-Permissions"
                    items={activePrize.BlackListedPermissions}
                    onChange={(BlackListedPermissions) =>
                      onUpdatePrize(activePrize.id, (p) => ({ ...p, BlackListedPermissions }))
                    }
                    addLabel="Add Permission"
                    placeholder="crazycrates.blacklist.warlord"
                  />

                  <ToggleField
                    title="Enable Alternative-Prize (Alternative-Prize.Toggle)"
                    description="Award fallback items/commands/messages instead of excluding the prize."
                    checked={activePrize.AlternativePrize.Toggle}
                    onChange={(Toggle) =>
                      onUpdatePrize(activePrize.id, (p) => ({
                        ...p,
                        AlternativePrize: { ...p.AlternativePrize, Toggle },
                      }))
                    }
                  />

                  {activePrize.AlternativePrize.Toggle && (
                    <>
                      <StringListEditor
                        label="Alternative-Prize Messages"
                        items={activePrize.AlternativePrize.Messages}
                        onChange={(Messages) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            AlternativePrize: { ...p.AlternativePrize, Messages },
                          }))
                        }
                        showMiniMessagePreview
                      />
                      <StringListEditor
                        label="Alternative-Prize Commands"
                        items={activePrize.AlternativePrize.Commands}
                        onChange={(Commands) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            AlternativePrize: { ...p.AlternativePrize, Commands },
                          }))
                        }
                        addLabel="Add Command"
                        placeholder="give %player% gold_nugget 16"
                        placeholders={PLACEHOLDERS_BY_CONTEXT.prizeCommands}
                      />
                      <RewardItemsEditor
                        items={activePrize.AlternativePrize.Items}
                        onChange={(Items) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            AlternativePrize: { ...p.AlternativePrize, Items },
                          }))
                        }
                      />
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
