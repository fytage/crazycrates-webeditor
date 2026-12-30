import React, { useState, useMemo } from 'react';
import {
  Plus,
  Copy,
  Trash2,
  Gift,
  Sparkles,
  ShieldAlert,
  ArrowLeft,
  ArrowRight,
  Terminal,
  Sliders,
  Megaphone,
  Package,
  Table2,
  PenLine,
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
import { createDefaultRewardItem, MMOITEMS_TYPES } from '../data/presets';
import { MinecraftItemIcon } from './MinecraftItemIcon';
import { MiniMessageText } from './MiniMessageText';
import {
  CollapsibleCard,
  ComponentChipsPicker,
  EnchantmentStringListEditor,
  MaterialInput,
  MiniMessageField,
  MultiLineListEditor,
  PotionListEditor,
  StringListEditor,
  ToggleField,
} from './FormPrimitives';

interface PrizesEditorProps {
  config: CrateConfig;
  selectedPrizeId: string | null;
  onSelectPrize: (id: string) => void;
  onAddPrize: () => void;
  onOpenAiImport: () => void;
  onDuplicatePrize: (id: string) => void;
  onDeletePrize: (id: string) => void;
  onMovePrize: (index: number, dir: -1 | 1) => void;
  onUpdatePrize: (id: string, updater: (prev: PrizeConfig) => PrizeConfig) => void;
}

const PROB_COLORS = [
  '#2eb074', '#e5ad43', '#4b9ce2', '#e07a5f', '#52b788',
  '#f2cc8f', '#60a5fa', '#e76f51', '#38bdf8', '#a3b18a',
];

type PluginBuilderKind =
  | null
  | 'ei'
  | 'mmoitems'
  | 'itemsadder'
  | 'eco'
  | 'luckperms'
  | 'cratekey'
  | 'vanilla';

const PluginCommandBuilder: React.FC<{
  crateFileName: string;
  onInsertCommand: (cmd: string, modelSync?: { namespace: string; id: string }) => void;
}> = ({ crateFileName, onInsertCommand }) => {
  const [active, setActive] = useState<PluginBuilderKind>('ei');

  // Builder field states
  const [eiId, setEiId] = useState('my_custom_sword');
  const [eiAmt, setEiAmt] = useState(1);

  const [mmoType, setMmoType] = useState<string>('SWORD');
  const [mmoId, setMmoId] = useState('DRAGON_SLAYER');
  const [mmoAmt, setMmoAmt] = useState(1);

  const [iaId, setIaId] = useState('mypack:ruby_katana');
  const [iaAmt, setIaAmt] = useState(1);
  const [iaSyncModel, setIaSyncModel] = useState(true);

  const [ecoAmount, setEcoAmount] = useState('%random%:1000-5000');
  const [lpMode, setLpMode] = useState<'permission' | 'group'>('permission');
  const [lpNode, setLpNode] = useState('essentials.fly');
  const [keyCrate, setKeyCrate] = useState(crateFileName || 'MythicCrate');
  const [keyAmt, setKeyAmt] = useState(1);
  const [vanillaMat, setVanillaMat] = useState('diamond');
  const [vanillaAmt, setVanillaAmt] = useState(16);

  const builtCommand = (() => {
    switch (active) {
      case 'ei':
        return `ei give %player% ${eiId.trim() || 'item_id'} ${eiAmt}`;
      case 'mmoitems':
        return `mmoitems give ${mmoType} ${mmoId.trim() || 'ITEM_ID'} %player% ${mmoAmt}`;
      case 'itemsadder':
        return `iagive %player% ${iaId.trim() || 'namespace:item_id'} ${iaAmt}`;
      case 'eco':
        return `eco give %player% ${ecoAmount.trim() || '1000'}`;
      case 'luckperms':
        return lpMode === 'group'
          ? `lp user %player% parent add ${lpNode.trim() || 'vip'}`
          : `lp user %player% permission set ${lpNode.trim() || 'node'} true`;
      case 'cratekey':
        return `crates give virtual ${keyCrate.trim() || crateFileName} ${keyAmt} %player%`;
      case 'vanilla':
        return `give %player% ${vanillaMat.trim() || 'diamond'} ${vanillaAmt}`;
      default:
        return '';
    }
  })();

  const handleInsert = () => {
    if (!builtCommand) return;
    if (active === 'itemsadder' && iaSyncModel && iaId.includes(':')) {
      const [ns, id] = iaId.split(':');
      onInsertCommand(builtCommand, { namespace: ns.trim(), id: id.trim() });
    } else {
      onInsertCommand(builtCommand);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="cmd-preset-bar">
        {(
          [
            ['ei', 'ExecutableItems'],
            ['mmoitems', 'MMOItems'],
            ['itemsadder', 'ItemsAdder'],
            ['eco', 'Economy'],
            ['luckperms', 'LuckPerms'],
            ['cratekey', 'Crate Key'],
            ['vanilla', 'Vanilla Give'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            id={`cmd-preset-${key}`}
            type="button"
            className={`cmd-preset-chip ${active === key ? 'active' : ''}`}
            onClick={() => setActive(active === key ? null : key)}
          >
            {label}
          </button>
        ))}
      </div>

      {active && (
        <div className="cmd-builder-box">
          <div className="cmd-builder-row">
            {active === 'ei' && (
              <>
                <div className="field" style={{ flex: 2, minWidth: 180 }}>
                  <label className="field-label">ExecutableItems ID</label>
                  <input
                    className="input input-mono"
                    value={eiId}
                    placeholder="inferno_cleaver"
                    onChange={(e) => setEiId(e.target.value)}
                  />
                </div>
                <div className="field" style={{ width: 90 }}>
                  <label className="field-label">Amount</label>
                  <input
                    type="number"
                    min={1}
                    className="input input-mono"
                    value={eiAmt}
                    onChange={(e) => setEiAmt(Math.max(1, Number(e.target.value) || 1))}
                  />
                </div>
              </>
            )}

            {active === 'mmoitems' && (
              <>
                <div className="field" style={{ flex: 1, minWidth: 130 }}>
                  <label className="field-label">MMOItems Type</label>
                  <select
                    className="select"
                    value={mmoType}
                    onChange={(e) => setMmoType(e.target.value)}
                  >
                    {MMOITEMS_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="field" style={{ flex: 2, minWidth: 160 }}>
                  <label className="field-label">MMOItems ID</label>
                  <input
                    className="input input-mono"
                    value={mmoId}
                    placeholder="DRAGON_SLAYER"
                    onChange={(e) => setMmoId(e.target.value.toUpperCase())}
                  />
                </div>
                <div className="field" style={{ width: 84 }}>
                  <label className="field-label">Amount</label>
                  <input
                    type="number"
                    min={1}
                    className="input input-mono"
                    value={mmoAmt}
                    onChange={(e) => setMmoAmt(Math.max(1, Number(e.target.value) || 1))}
                  />
                </div>
              </>
            )}

            {active === 'itemsadder' && (
              <>
                <div className="field" style={{ flex: 2, minWidth: 200 }}>
                  <label className="field-label">ItemsAdder Item (namespace:id)</label>
                  <input
                    className="input input-mono"
                    value={iaId}
                    placeholder="mypack:ruby_katana"
                    onChange={(e) => setIaId(e.target.value)}
                  />
                </div>
                <div className="field" style={{ width: 84 }}>
                  <label className="field-label">Amount</label>
                  <input
                    type="number"
                    min={1}
                    className="input input-mono"
                    value={iaAmt}
                    onChange={(e) => setIaAmt(Math.max(1, Number(e.target.value) || 1))}
                  />
                </div>
              </>
            )}

            {active === 'eco' && (
              <div className="field" style={{ flex: 1, minWidth: 200 }}>
                <label className="field-label">Amount (supports %random%:min-max)</label>
                <input
                  className="input input-mono"
                  value={ecoAmount}
                  onChange={(e) => setEcoAmount(e.target.value)}
                />
              </div>
            )}

            {active === 'luckperms' && (
              <>
                <div className="field" style={{ width: 130 }}>
                  <label className="field-label">Grant Type</label>
                  <select
                    className="select"
                    value={lpMode}
                    onChange={(e) => setLpMode(e.target.value as 'permission' | 'group')}
                  >
                    <option value="permission">Permission</option>
                    <option value="group">Rank / Group</option>
                  </select>
                </div>
                <div className="field" style={{ flex: 1, minWidth: 180 }}>
                  <label className="field-label">
                    {lpMode === 'group' ? 'Group Name' : 'Permission Node'}
                  </label>
                  <input
                    className="input input-mono"
                    value={lpNode}
                    onChange={(e) => setLpNode(e.target.value)}
                  />
                </div>
              </>
            )}

            {active === 'cratekey' && (
              <>
                <div className="field" style={{ flex: 1, minWidth: 160 }}>
                  <label className="field-label">Crate ID</label>
                  <input
                    className="input input-mono"
                    value={keyCrate}
                    onChange={(e) => setKeyCrate(e.target.value)}
                  />
                </div>
                <div className="field" style={{ width: 84 }}>
                  <label className="field-label">Keys</label>
                  <input
                    type="number"
                    min={1}
                    className="input input-mono"
                    value={keyAmt}
                    onChange={(e) => setKeyAmt(Math.max(1, Number(e.target.value) || 1))}
                  />
                </div>
              </>
            )}

            {active === 'vanilla' && (
              <>
                <div className="field" style={{ flex: 1, minWidth: 160 }}>
                  <label className="field-label">Minecraft Material</label>
                  <input
                    className="input input-mono"
                    value={vanillaMat}
                    onChange={(e) => setVanillaMat(e.target.value.toLowerCase())}
                  />
                </div>
                <div className="field" style={{ width: 84 }}>
                  <label className="field-label">Amount</label>
                  <input
                    type="number"
                    min={1}
                    className="input input-mono"
                    value={vanillaAmt}
                    onChange={(e) => setVanillaAmt(Math.max(1, Number(e.target.value) || 1))}
                  />
                </div>
              </>
            )}

            <button
              id="insert-plugin-cmd-btn"
              type="button"
              className="btn btn-primary"
              onClick={handleInsert}
            >
              <Plus size={14} /> Add Command
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <div className="cmd-preview-line" style={{ flex: 1 }}>
              {builtCommand}
            </div>
            {active === 'itemsadder' && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={iaSyncModel}
                  onChange={(e) => setIaSyncModel(e.target.checked)}
                />
                Also set Display Item Model (Namespace/Id)
              </label>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const OptionalRewardItemsEditor: React.FC<{
  items: RewardItemConfig[];
  onChange: (next: RewardItemConfig[]) => void;
}> = ({ items, onChange }) => {
  const updateItem = (idx: number, updater: (prev: RewardItemConfig) => RewardItemConfig) => {
    const next = [...items];
    next[idx] = updater(next[idx]);
    onChange(next);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="callout callout-info">
        <div>
          Most servers grant items via <strong>Commands</strong> above (ExecutableItems, MMOItems, ItemsAdder, etc.). Use <code>Items:</code> only if you want CrazyCrates to construct &amp; give a raw vanilla ItemStack directly.
        </div>
      </div>

      <div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => onChange([...items, createDefaultRewardItem(String(items.length + 1))])}
        >
          <Plus size={12} /> Add Physical ItemStack
        </button>
      </div>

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
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="spec-tag">
                Item #{item.id} · {item.material} ×{item.amount}
              </span>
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
                  label="Item Name"
                  value={item.name}
                  onChange={(name) => updateItem(idx, (p) => ({ ...p, name }))}
                />
              </div>
              <div className="field field-full">
                <MultiLineListEditor
                  label="Item Lore"
                  items={item.lore}
                  onChange={(lore) => updateItem(idx, (p) => ({ ...p, lore }))}
                  rows={2}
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
  onOpenAiImport,
  onDuplicatePrize,
  onDeletePrize,
  onMovePrize,
  onUpdatePrize,
}) => {
  const [viewMode, setViewMode] = useState<'editor' | 'table'>('editor');
  const meta = CRATE_TYPE_META_MAP[config.CrateType];
  const { totalPrizeWeight, prizeChanceMap } = useMemo(() => computeChanceStats(config), [config]);

  const selectedIndex = config.Prizes.findIndex((p) => p.id === selectedPrizeId);
  const activePrize = selectedIndex >= 0 ? config.Prizes[selectedIndex] : config.Prizes[0];

  const advancedVisualCount = activePrize
    ? (activePrize.DisplayEnchantments.length > 0 ? 1 : 0) +
      (activePrize.DisplayTrim.Pattern ? 1 : 0) +
      (activePrize.DisplayPotions.length > 0 ? 1 : 0) +
      (activePrize.DisplayPatterns.length > 0 ? 1 : 0) +
      (activePrize.Settings.CustomModelData ? 1 : 0) +
      (activePrize.Settings.Model.Namespace || activePrize.Settings.Model.Id ? 1 : 0) +
      (activePrize.Settings.colorMode !== 'none' ? 1 : 0) +
      (activePrize.flagsComponents.length > 0 ? 1 : 0) +
      (activePrize.Unbreakable ? 1 : 0)
    : 0;

  return (
    <div className="editor-container">
      {/* Header with View Switcher, AI Import, and Add Prize */}
      <div className="pane-header">
        <div>
          <h2>Prizes &amp; Odds</h2>
          <p>
            Commands-first reward editor. Click any item in the Minecraft chest or strip below to edit it.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div className="segmented" role="tablist" aria-label="Prizes view mode">
            <button
              type="button"
              className={`segmented-btn ${viewMode === 'editor' ? 'active' : ''}`}
              onClick={() => setViewMode('editor')}
            >
              <PenLine size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} />
              Editor
            </button>
            <button
              id="prizes-quick-table-btn"
              type="button"
              className={`segmented-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
            >
              <Table2 size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} />
              Quick Table
            </button>
          </div>
          <button
            id="open-ai-import-btn"
            type="button"
            className="btn btn-gold"
            onClick={onOpenAiImport}
          >
            <Sparkles size={14} /> AI Import
          </button>
          <button id="add-prize-btn" type="button" className="btn btn-primary" onClick={onAddPrize}>
            <Plus size={14} /> Add Prize
          </button>
        </div>
      </div>

      {/* Weight Distribution Strip */}
      {config.Prizes.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
            <span>{config.Prizes.length} prizes configured</span>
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
                    opacity: activePrize?.id === p.id ? 1 : 0.6,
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
        <div className="section-card" style={{ alignItems: 'center', padding: 40, textAlign: 'center' }}>
          <Gift size={30} color="var(--text-muted)" />
          <div style={{ fontWeight: 700, fontSize: 16 }}>No prizes in this crate yet</div>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5, maxWidth: 420 }}>
            Add prizes manually or paste a raw item list from your server owner into the Gemini AI Importer.
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn btn-gold" onClick={onOpenAiImport}>
              <Sparkles size={14} /> Import List with AI
            </button>
            <button type="button" className="btn btn-primary" onClick={onAddPrize}>
              <Plus size={14} /> Add Prize
            </button>
          </div>
        </div>
      ) : viewMode === 'table' ? (
        /* QUICK TABLE VIEW — Edit all prizes at once! */
        <div className="quick-table-wrap">
          <table className="quick-table">
            <thead>
              <tr>
                <th style={{ width: 42 }}></th>
                <th>Display Name</th>
                <th style={{ width: 145 }}>Material</th>
                <th style={{ width: 92 }}>Weight</th>
                <th style={{ width: 72 }}>Chance</th>
                <th>Primary Command</th>
                <th style={{ width: 72 }}></th>
              </tr>
            </thead>
            <tbody>
              {config.Prizes.map((p) => {
                const chance = prizeChanceMap[p.id] ?? 0;
                const isSel = activePrize?.id === p.id;
                return (
                  <tr
                    key={p.id}
                    className={isSel ? 'active-row' : ''}
                    onClick={() => onSelectPrize(p.id)}
                  >
                    <td>
                      <div style={{ width: 28, height: 28 }}>
                        <MinecraftItemIcon
                          material={p.DisplayItem}
                          amount={p.DisplayAmount}
                          glowing={p.Glowing === 'add_glow'}
                        />
                      </div>
                    </td>
                    <td>
                      <input
                        className="input input-mono"
                        style={{ padding: '5px 8px', fontSize: 12 }}
                        value={p.DisplayName}
                        onChange={(e) =>
                          onUpdatePrize(p.id, (prev) => ({ ...prev, DisplayName: e.target.value }))
                        }
                      />
                    </td>
                    <td>
                      <input
                        className="input input-mono"
                        style={{ padding: '5px 8px', fontSize: 12 }}
                        value={p.DisplayItem}
                        onChange={(e) =>
                          onUpdatePrize(p.id, (prev) => ({
                            ...prev,
                            DisplayItem: e.target.value.toLowerCase(),
                          }))
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step={0.5}
                        min={0.1}
                        className="input input-mono"
                        style={{ padding: '5px 8px', fontSize: 12 }}
                        value={p.Weight}
                        onChange={(e) =>
                          onUpdatePrize(p.id, (prev) => ({
                            ...prev,
                            Weight: Number(e.target.value) || 0,
                          }))
                        }
                      />
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--accent-gold)', fontWeight: 600 }}>
                      {chance.toFixed(1)}%
                    </td>
                    <td>
                      <input
                        className="input input-mono"
                        style={{ padding: '5px 8px', fontSize: 12 }}
                        placeholder="ei give %player% ..."
                        value={p.Commands[0] ?? ''}
                        onChange={(e) =>
                          onUpdatePrize(p.id, (prev) => {
                            const next = [...prev.Commands];
                            if (!e.target.value && next.length <= 1) return { ...prev, Commands: [] };
                            next[0] = e.target.value;
                            return { ...prev, Commands: next };
                          })
                        }
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-icon btn-ghost"
                          title="Edit full details"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectPrize(p.id);
                            setViewMode('editor');
                          }}
                        >
                          <PenLine size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-icon btn-danger"
                          title="Delete prize"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeletePrize(p.id);
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* SPACIOUS FULL-WIDTH PRIZE EDITOR */
        <>
          {/* Horizontal Prize Strip */}
          <div className="prize-ribbon" role="listbox" aria-label="Crate prizes">
            {config.Prizes.map((p, idx) => {
              const isSelected = activePrize?.id === p.id;
              const chance = prizeChanceMap[p.id] ?? 0;
              return (
                <button
                  key={`${p.id}-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`prize-pill ${isSelected ? 'active' : ''} ${p.Weight <= 0 ? 'invalid' : ''}`}
                  onClick={() => onSelectPrize(p.id)}
                >
                  <div style={{ width: 28, height: 28, flexShrink: 0 }}>
                    <MinecraftItemIcon
                      material={p.DisplayItem}
                      amount={p.DisplayAmount}
                      glowing={p.Glowing === 'add_glow'}
                    />
                  </div>
                  <div className="prize-pill-text">
                    <span className="prize-pill-name">
                      <MiniMessageText text={p.DisplayName || p.id} />
                    </span>
                    <span className="prize-pill-sub">
                      <span className="prize-chance-tag">{chance.toFixed(1)}%</span>
                      <span>w:{p.Weight}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {activePrize && (
            <>
              {/* CARD 1: ESSENTIALS (Display & Odds) */}
              <section className="section-card">
                <div className="section-card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        background: '#8b8b8b',
                        borderTop: '2px solid #373737',
                        borderLeft: '2px solid #373737',
                        borderRight: '2px solid #ffffff',
                        borderBottom: '2px solid #ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 4,
                      }}
                    >
                      <MinecraftItemIcon
                        material={activePrize.DisplayItem}
                        amount={activePrize.DisplayAmount}
                        glowing={activePrize.Glowing === 'add_glow'}
                      />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>
                        <MiniMessageText text={activePrize.DisplayName || activePrize.id} />
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)' }}>
                        Key: {activePrize.id} ·{' '}
                        <span style={{ color: 'var(--accent-gold)' }}>
                          {(prizeChanceMap[activePrize.id] ?? 0).toFixed(2)}% chance
                        </span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-icon btn-sm"
                      disabled={selectedIndex <= 0}
                      onClick={() => onMovePrize(selectedIndex, -1)}
                      title="Move left"
                    >
                      <ArrowLeft size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon btn-sm"
                      disabled={selectedIndex >= config.Prizes.length - 1}
                      onClick={() => onMovePrize(selectedIndex, 1)}
                      title="Move right"
                    >
                      <ArrowRight size={13} />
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

                <div className="field-grid-3">
                  <MaterialInput
                    label="Preview Icon (DisplayItem)"
                    value={activePrize.DisplayItem}
                    onChange={(DisplayItem) =>
                      onUpdatePrize(activePrize.id, (p) => ({ ...p, DisplayItem }))
                    }
                  />
                  <div className="field">
                    <label className="field-label">
                      <span>Weight</span>
                      <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-gold)' }}>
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
                    <label className="field-label">Stack Count &amp; YAML Key</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        className="input input-mono"
                        style={{ width: 70 }}
                        title="DisplayAmount (1-99)"
                        value={activePrize.DisplayAmount}
                        onChange={(e) =>
                          onUpdatePrize(activePrize.id, (p) => ({
                            ...p,
                            DisplayAmount: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
                          }))
                        }
                      />
                      <input
                        className="input input-mono"
                        title="Prize YAML Key"
                        value={activePrize.id}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          onUpdatePrize(activePrize.id, (p) => ({ ...p, id: nextId }));
                          onSelectPrize(nextId);
                        }}
                      />
                    </div>
                  </div>
                </div>

                <MiniMessageField
                  label="Display Name"
                  value={activePrize.DisplayName}
                  onChange={(DisplayName) =>
                    onUpdatePrize(activePrize.id, (p) => ({ ...p, DisplayName }))
                  }
                  placeholders={PLACEHOLDERS_BY_CONTEXT.prizePreview}
                  previewPlaceholders={{
                    '%chance%': (prizeChanceMap[activePrize.id] ?? 0).toFixed(1),
                    '%pulls%': '0',
                    '%maxpulls%': activePrize.Settings.MaxPulls > 0 ? activePrize.Settings.MaxPulls : '∞',
                  }}
                />

                <MultiLineListEditor
                  label="Display Lore (shown on hover in preview)"
                  items={activePrize.DisplayLore}
                  onChange={(DisplayLore) =>
                    onUpdatePrize(activePrize.id, (p) => ({ ...p, DisplayLore }))
                  }
                  placeholder={'<gray>Custom description here.\n\n<gray>Chance: <yellow>%chance%%'}
                  placeholders={PLACEHOLDERS_BY_CONTEXT.prizePreview}
                  rows={4}
                />

                <div className="field-grid">
                  <ToggleField
                    title="Enchantment Glint (Glowing)"
                    description="Add shimmering enchant glow to preview icon."
                    checked={activePrize.Glowing === 'add_glow'}
                    onChange={(on) =>
                      onUpdatePrize(activePrize.id, (p) => ({
                        ...p,
                        Glowing: on ? 'add_glow' : 'none',
                      }))
                    }
                  />
                  <ToggleField
                    title="Firework on Win"
                    description="Spawn a firework above the player when won."
                    checked={activePrize.Firework}
                    onChange={(Firework) =>
                      onUpdatePrize(activePrize.id, (p) => ({ ...p, Firework }))
                    }
                  />
                </div>

                {meta.requiresTiers && (
                  <div className="field">
                    <span className="field-label">Assigned Tiers ({config.CrateType})</span>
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
                  </div>
                )}
              </section>

              {/* CARD 2: REWARD COMMANDS (DEFAULT!) */}
              <section className="section-card">
                <div className="section-card-header">
                  <div>
                    <h3 className="section-card-title">
                      <Terminal size={16} color="var(--accent-primary)" /> Reward Commands
                    </h3>
                    <p className="section-card-sub">
                      Default way to grant rewards. Use the plugin quick-builder below or type any console commands directly.
                    </p>
                  </div>
                  <span className="spec-tag">{activePrize.Commands.length} cmd{activePrize.Commands.length !== 1 ? 's' : ''}</span>
                </div>

                <PluginCommandBuilder
                  crateFileName={config.fileName}
                  onInsertCommand={(cmd, modelSync) =>
                    onUpdatePrize(activePrize.id, (p) => ({
                      ...p,
                      Commands: [...p.Commands, cmd],
                      Settings: modelSync
                        ? {
                            ...p.Settings,
                            Model: { Namespace: modelSync.namespace, Id: modelSync.id },
                          }
                        : p.Settings,
                    }))
                  }
                />

                <MultiLineListEditor
                  label="Console Commands to Run on Win (no leading slash)"
                  items={activePrize.Commands}
                  onChange={(Commands) =>
                    onUpdatePrize(activePrize.id, (p) => ({ ...p, Commands }))
                  }
                  placeholder={'ei give %player% my_item 1\neco give %player% %random%:100-500'}
                  placeholders={PLACEHOLDERS_BY_CONTEXT.prizeCommands}
                  rows={3}
                />
              </section>

              {/* COLLAPSIBLE 1: ADVANCED DISPLAY DETAILS */}
              <CollapsibleCard
                title="Advanced Visuals & Custom Models"
                subtitle="1.21.4 Model, Custom-Model-Data, Enchantments, Armor Trim, Potions, Banner Patterns, Flags"
                badge={advancedVisualCount > 0 ? `${advancedVisualCount} set` : undefined}
                icon={<Sliders size={15} color="var(--text-secondary)" />}
              >
                <div className="field-grid">
                  <div className="field">
                    <label className="field-label">1.21.4+ Item Model (Namespace : Id)</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        className="input input-mono"
                        placeholder="Namespace (e.g. mypack / nexo)"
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
                        placeholder="Id (e.g. ruby_katana)"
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

                  <div className="field">
                    <label className="field-label">Custom-Model-Data</label>
                    <input
                      className="input input-mono"
                      placeholder="Leave blank to disable"
                      value={activePrize.Settings.CustomModelData}
                      onChange={(e) =>
                        onUpdatePrize(activePrize.id, (p) => ({
                          ...p,
                          Settings: { ...p.Settings, CustomModelData: e.target.value },
                        }))
                      }
                    />
                  </div>

                  <div className="field">
                    <label className="field-label">Glowing Mode</label>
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
                    <label className="field-label">Leather / Potion Color</label>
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
                      <option value="color">Named / #Hex Color</option>
                    </select>
                  </div>

                  {activePrize.Settings.colorMode === 'rgb' && (
                    <div className="field">
                      <label className="field-label">RGB ("R,G,B")</label>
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
                      <label className="field-label">Color</label>
                      <input
                        className="input input-mono"
                        placeholder="#E5A4E5"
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
                        onChange={(e) =>
                          onUpdatePrize(activePrize.id, (p) => ({ ...p, Player: e.target.value }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">HeadDatabase Skull ID</label>
                      <input
                        className="input input-mono"
                        value={activePrize.Skull}
                        onChange={(e) =>
                          onUpdatePrize(activePrize.id, (p) => ({ ...p, Skull: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                )}

                <ToggleField
                  title="Unbreakable Display Item"
                  checked={activePrize.Unbreakable}
                  onChange={(Unbreakable) =>
                    onUpdatePrize(activePrize.id, (p) => ({ ...p, Unbreakable }))
                  }
                />

                <EnchantmentStringListEditor
                  label="DisplayEnchantments"
                  entries={activePrize.DisplayEnchantments}
                  onChange={(DisplayEnchantments) =>
                    onUpdatePrize(activePrize.id, (p) => ({ ...p, DisplayEnchantments }))
                  }
                />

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
              </CollapsibleCard>

              {/* COLLAPSIBLE 2: MESSAGES, PULL CAP & BROADCAST */}
              <CollapsibleCard
                title="Winner Messages, Pull Cap & Broadcast"
                subtitle="Custom win chat messages, global Max-Pulls limit, and per-prize server broadcasts"
                badge={
                  activePrize.Messages.length > 0 ||
                  activePrize.Settings.MaxPulls > 0 ||
                  activePrize.Settings.Broadcast.Toggle
                    ? 'Configured'
                    : undefined
                }
                icon={<Megaphone size={15} color="var(--text-secondary)" />}
              >
                <MultiLineListEditor
                  label="Winner Messages (overrides crate Prize-Message when non-empty)"
                  items={activePrize.Messages}
                  onChange={(Messages) =>
                    onUpdatePrize(activePrize.id, (p) => ({ ...p, Messages }))
                  }
                  placeholder="<gray>You won %reward%!"
                  placeholders={PLACEHOLDERS_BY_CONTEXT.prizeMessages}
                  rows={2}
                />

                <div className="field">
                  <label className="field-label">Settings.Max-Pulls (-1 = unlimited)</label>
                  <input
                    type="number"
                    min={-1}
                    className="input input-mono"
                    style={{ maxWidth: 180 }}
                    value={activePrize.Settings.MaxPulls}
                    onChange={(e) =>
                      onUpdatePrize(activePrize.id, (p) => ({
                        ...p,
                        Settings: { ...p.Settings, MaxPulls: Number(e.target.value) },
                      }))
                    }
                  />
                  <span className="field-hint">Global max times this prize can be pulled server-wide.</span>
                </div>

                <ToggleField
                  title="Per-Prize Broadcast Override (Settings.Broadcast.Toggle)"
                  description="Announces this win to players (overrides crate-level broadcast)."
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
                    <MultiLineListEditor
                      label="Broadcast Messages"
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
                      rows={2}
                    />
                    <div className="field">
                      <label className="field-label">Broadcast Permission (Optional)</label>
                      <input
                        className="input input-mono"
                        placeholder="Leave blank to send to everyone"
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
                        Paper behavior: if set, only players WITH this permission see the broadcast.
                      </span>
                    </div>
                  </>
                )}
              </CollapsibleCard>

              {/* COLLAPSIBLE 3: BLACKLIST & ALTERNATIVE PRIZE */}
              <CollapsibleCard
                title="Duplicate Protection (Blacklist & Alternative Prize)"
                subtitle="Prevent winning ranks/perks twice or give fallback commands instead"
                badge={
                  activePrize.BlackListedPermissions.length > 0
                    ? `${activePrize.BlackListedPermissions.length} perm`
                    : undefined
                }
                icon={<ShieldAlert size={15} color="var(--text-secondary)" />}
              >
                <StringListEditor
                  label="BlackListed-Permissions"
                  items={activePrize.BlackListedPermissions}
                  onChange={(BlackListedPermissions) =>
                    onUpdatePrize(activePrize.id, (p) => ({ ...p, BlackListedPermissions }))
                  }
                  addLabel="Add Permission"
                  placeholder="group.vip"
                />

                <ToggleField
                  title="Award Alternative-Prize Instead of Blocking"
                  description="If enabled, players with a blacklisted permission receive the fallback commands below."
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
                    <MultiLineListEditor
                      label="Alternative-Prize Commands"
                      items={activePrize.AlternativePrize.Commands}
                      onChange={(Commands) =>
                        onUpdatePrize(activePrize.id, (p) => ({
                          ...p,
                          AlternativePrize: { ...p.AlternativePrize, Commands },
                        }))
                      }
                      placeholder="eco give %player% 25000"
                      placeholders={PLACEHOLDERS_BY_CONTEXT.prizeCommands}
                      rows={2}
                    />
                    <MultiLineListEditor
                      label="Alternative-Prize Messages"
                      items={activePrize.AlternativePrize.Messages}
                      onChange={(Messages) =>
                        onUpdatePrize(activePrize.id, (p) => ({
                          ...p,
                          AlternativePrize: { ...p.AlternativePrize, Messages },
                        }))
                      }
                      rows={2}
                    />
                  </>
                )}
              </CollapsibleCard>

              {/* COLLAPSIBLE 4: PHYSICAL ITEM GIVING (DE-EMPHASIZED / OPTIONAL) */}
              <CollapsibleCard
                title="Direct Item Giving (Items: — Optional)"
                subtitle="Rarely needed if using Commands above; builds a raw CrazyCrates ItemStack"
                badge={activePrize.Items.length > 0 ? `${activePrize.Items.length} item` : undefined}
                icon={<Package size={15} color="var(--text-muted)" />}
              >
                <OptionalRewardItemsEditor
                  items={activePrize.Items}
                  onChange={(Items) => onUpdatePrize(activePrize.id, (p) => ({ ...p, Items }))}
                />
              </CollapsibleCard>
            </>
          )}
        </>
      )}
    </div>
  );
};
