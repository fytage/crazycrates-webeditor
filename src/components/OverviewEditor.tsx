import React from 'react';
import { Volume2, Megaphone, Sparkles, Compass } from 'lucide-react';
import {
  COMMON_SOUNDS,
  CRATE_TYPES_META,
  CRATE_TYPE_META_MAP,
  PLACEHOLDERS_BY_CONTEXT,
  TRIM_MATERIALS,
  TRIM_PATTERNS,
  type CrateConfig,
  type CrateType,
  type GlowingMode,
} from '../types/crate';
import {
  ComponentChipsPicker,
  EnchantmentStringListEditor,
  MaterialInput,
  MiniMessageField,
  StringListEditor,
  ToggleField,
} from './FormPrimitives';
import { createDefaultTier } from '../data/presets';

interface OverviewEditorProps {
  config: CrateConfig;
  onChange: (updater: (prev: CrateConfig) => CrateConfig) => void;
  onSwitchToMainMenuPreview: () => void;
}

export const OverviewEditor: React.FC<OverviewEditorProps> = ({
  config,
  onChange,
  onSwitchToMainMenuPreview,
}) => {
  const meta = CRATE_TYPE_META_MAP[config.CrateType];

  const handleSelectCrateType = (nextType: CrateType) => {
    const nextMeta = CRATE_TYPE_META_MAP[nextType];
    onChange((prev) => {
      const needsDefaultTiers = nextMeta.requiresTiers && prev.Tiers.length === 0;
      const defaultTiers = needsDefaultTiers
        ? [
            createDefaultTier('Basic', 20),
            createDefaultTier('UnCommon', 22),
            createDefaultTier('Rare', 24),
          ]
        : prev.Tiers;

      return {
        ...prev,
        CrateType: nextType,
        Tiers: defaultTiers,
        tierPreview: {
          ...prev.tierPreview,
          toggle: nextMeta.requiresTiers ? true : prev.tierPreview.toggle,
        },
        random:
          nextType === 'Casino' && !prev.random.types.row1 && defaultTiers.length > 0
            ? {
                ...prev.random,
                types: {
                  row1: defaultTiers[0]?.id ?? 'Basic',
                  row2: defaultTiers[1]?.id ?? defaultTiers[0]?.id ?? 'Basic',
                  row3: defaultTiers[2]?.id ?? defaultTiers[0]?.id ?? 'Basic',
                },
              }
            : prev.random,
      };
    });
  };

  return (
    <div className="editor-container">
      <div className="pane-header">
        <div>
          <h2>Overview & Crate Type</h2>
          <p>
            Configure the crate mechanics, <code style={{ fontFamily: 'var(--font-mono)' }}>/crates</code>{' '}
            menu icon, broadcasts, sounds, and default reward behavior.
          </p>
        </div>
      </div>

      {/* Crate Type Matrix */}
      <section className="section-card">
        <div className="section-card-header">
          <div>
            <h3 className="section-card-title">
              <Sparkles size={15} /> Crate Type
            </h3>
            <p className="section-card-sub">
              Determines opening animation, virtual GUI support, and required type-specific YAML sections.
            </p>
          </div>
          <span className="spec-tag">{meta.animationSize}</span>
        </div>

        <div className="crate-type-grid">
          {CRATE_TYPES_META.map((item) => {
            const selected = config.CrateType === item.type;
            return (
              <button
                key={item.type}
                id={`crate-type-${item.type.toLowerCase()}`}
                type="button"
                className={`crate-type-card ${selected ? 'selected' : ''}`}
                onClick={() => handleSelectCrateType(item.type)}
              >
                <div className="crate-type-top">
                  <span className="crate-type-name">{item.label}</span>
                  <span className="crate-type-pill">
                    {item.requiresTiers
                      ? 'Tiers'
                      : item.virtualGui
                        ? 'GUI'
                        : 'World'}
                  </span>
                </div>
                <span className="crate-type-desc">{item.summary}</span>
              </button>
            );
          })}
        </div>

        <div className="field-grid-3" style={{ paddingTop: 4 }}>
          <div className="field">
            <label className="field-label" htmlFor="starting-keys">Starting Keys</label>
            <input
              id="starting-keys"
              type="number"
              min={0}
              className="input input-mono"
              value={config.StartingKeys}
              onChange={(e) =>
                onChange((p) => ({ ...p, StartingKeys: Math.max(0, Number(e.target.value) || 0) }))
              }
            />
            <span className="field-hint">Virtual keys granted to new players.</span>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="required-keys">Required Keys</label>
            <input
              id="required-keys"
              type="number"
              min={0}
              className="input input-mono"
              value={config.RequiredKeys}
              onChange={(e) =>
                onChange((p) => ({ ...p, RequiredKeys: Math.max(0, Number(e.target.value) || 0) }))
              }
            />
            <span className="field-hint">Enforced if config.yml enables it.</span>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="max-mass-open">Max Mass-Open</label>
            <input
              id="max-mass-open"
              type="number"
              min={1}
              className="input input-mono"
              value={config.MaxMassOpen}
              onChange={(e) =>
                onChange((p) => ({ ...p, MaxMassOpen: Math.max(1, Number(e.target.value) || 1) }))
              }
            />
            <span className="field-hint">Cap for /crates mass-open.</span>
          </div>
        </div>
      </section>

      {/* Main Menu (/crates GUI) Display Item */}
      <section className="section-card">
        <div className="section-card-header">
          <div>
            <h3 className="section-card-title">
              <Compass size={15} /> Main Menu (/crates GUI) Display Item
            </h3>
            <p className="section-card-sub">
              How this crate appears inside the main menu. Also used as fallback for Preview & Animation titles.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onSwitchToMainMenuPreview}
          >
            Pick Slot in GUI
          </button>
        </div>

        <ToggleField
          id="in-gui-toggle"
          title="Show in /crates Main Menu (InGUI)"
          description={
            meta.virtualGui
              ? 'Players can open this crate virtually or preview it from /crates.'
              : `${config.CrateType} cannot open virtually — clicking in /crates opens the preview.`
          }
          checked={config.InGUI}
          onChange={(v) => onChange((p) => ({ ...p, InGUI: v, Slot: v && p.Slot < 0 ? 11 : p.Slot }))}
        />

        <div className="field-grid">
          <div className="field field-full">
            <MiniMessageField
              id="crate-name-input"
              label="Crate Name (MiniMessage)"
              value={config.Name}
              onChange={(v) => onChange((p) => ({ ...p, Name: v }))}
              placeholders={PLACEHOLDERS_BY_CONTEXT.mainMenu}
              previewPlaceholders={{ '%keys%': '3', '%crate_opened%': '12', '%player%': 'Steve' }}
            />
          </div>

          <MaterialInput
            id="crate-item-input"
            label="Menu Icon Material"
            value={config.Item}
            onChange={(v) => onChange((p) => ({ ...p, Item: v }))}
          />

          <div className="field">
            <label className="field-label" htmlFor="crate-slot-input">Menu Slot (0–53, -1 = hidden)</label>
            <input
              id="crate-slot-input"
              type="number"
              min={-1}
              max={53}
              className="input input-mono"
              value={config.Slot}
              onChange={(e) => onChange((p) => ({ ...p, Slot: Number(e.target.value) }))}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="crate-glowing">Glowing</label>
            <select
              id="crate-glowing"
              className="select"
              value={config.Glowing}
              onChange={(e) => onChange((p) => ({ ...p, Glowing: e.target.value as GlowingMode }))}
            >
              <option value="none">none (Default)</option>
              <option value="add_glow">add_glow (Enchant glint)</option>
              <option value="remove_glow">remove_glow (Suppress glint)</option>
            </select>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="crate-damage">Display Damage (-1 = off)</label>
            <input
              id="crate-damage"
              type="number"
              min={-1}
              className="input input-mono"
              value={config.DisplayDamage}
              onChange={(e) => onChange((p) => ({ ...p, DisplayDamage: Number(e.target.value) }))}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="crate-cmd">Custom-Model-Data</label>
            <input
              id="crate-cmd"
              className="input input-mono"
              placeholder="Leave blank to disable"
              value={config.CustomModelData}
              onChange={(e) => onChange((p) => ({ ...p, CustomModelData: e.target.value }))}
            />
          </div>

          <div className="field">
            <label className="field-label">1.21.4+ Item Model (Namespace : Id)</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="input input-mono"
                placeholder="nexo / minecraft"
                value={config.Model.Namespace}
                onChange={(e) =>
                  onChange((p) => ({ ...p, Model: { ...p.Model, Namespace: e.target.value } }))
                }
              />
              <input
                className="input input-mono"
                placeholder="custom_crate"
                value={config.Model.Id}
                onChange={(e) =>
                  onChange((p) => ({ ...p, Model: { ...p.Model, Id: e.target.value } }))
                }
              />
            </div>
          </div>

          {config.Item === 'player_head' && (
            <>
              <div className="field">
                <label className="field-label">Player / Texture Hash</label>
                <input
                  className="input input-mono"
                  placeholder="Username or Minecraft-Heads hash"
                  value={config.Player}
                  onChange={(e) => onChange((p) => ({ ...p, Player: e.target.value }))}
                />
              </div>
              <div className="field">
                <label className="field-label">HeadDatabase Skull ID</label>
                <input
                  className="input input-mono"
                  placeholder="e.g. 7129"
                  value={config.Skull}
                  onChange={(e) => onChange((p) => ({ ...p, Skull: e.target.value }))}
                />
              </div>
            </>
          )}

          <div className="field field-full">
            <StringListEditor
              label="Menu Icon Lore"
              items={config.Lore}
              onChange={(Lore) => onChange((p) => ({ ...p, Lore }))}
              placeholders={PLACEHOLDERS_BY_CONTEXT.mainMenu}
              showMiniMessagePreview
            />
          </div>

          <div className="field field-full">
            <EnchantmentStringListEditor
              label="Display Enchantments"
              entries={config.DisplayEnchantments}
              onChange={(DisplayEnchantments) => onChange((p) => ({ ...p, DisplayEnchantments }))}
            />
          </div>

          <div className="field">
            <label className="field-label">Armor Trim Pattern (Armor only)</label>
            <select
              className="select"
              value={config.DisplayTrim.Pattern}
              onChange={(e) =>
                onChange((p) => ({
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
              value={config.DisplayTrim.Material}
              onChange={(e) =>
                onChange((p) => ({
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
        </div>

        <ToggleField
          title="Unbreakable"
          checked={config.Unbreakable}
          onChange={(Unbreakable) => onChange((p) => ({ ...p, Unbreakable }))}
        />
        <ToggleField
          title="Hide-Flags (Required to hide DataComponentTypes below)"
          checked={config.HideFlags}
          onChange={(HideFlags) => onChange((p) => ({ ...p, HideFlags }))}
        />
        {config.HideFlags && (
          <ComponentChipsPicker
            label="Hidden Components (Components)"
            selected={config.Components}
            onChange={(Components) => onChange((p) => ({ ...p, Components }))}
          />
        )}
      </section>

      {/* Opening Broadcast, Commands & Default Prize Actions */}
      <section className="section-card">
        <h3 className="section-card-title">
          <Megaphone size={15} /> Opening Broadcast, Commands & Default Prize Rewards
        </h3>

        <ToggleField
          title="Opening Broadcast (OpeningBroadCast)"
          description="Announce to the server when a player begins opening this crate."
          checked={config.OpeningBroadCast}
          onChange={(OpeningBroadCast) => onChange((p) => ({ ...p, OpeningBroadCast }))}
        />
        {config.OpeningBroadCast && (
          <MiniMessageField
            label="Broadcast Message"
            value={config.BroadCast}
            onChange={(BroadCast) => onChange((p) => ({ ...p, BroadCast }))}
            placeholders={PLACEHOLDERS_BY_CONTEXT.openingBroadcast}
            hint={
              config.CrateType === 'Cosmic'
                ? 'Note: %crate% is not populated for Cosmic crates in v5.2.0.'
                : undefined
            }
          />
        )}

        <ToggleField
          title="Opening Console Commands (opening-command.toggle)"
          description="Run console commands immediately whenever this crate is opened."
          checked={config.openingCommand.toggle}
          onChange={(toggle) =>
            onChange((p) => ({ ...p, openingCommand: { ...p.openingCommand, toggle } }))
          }
        />
        {config.openingCommand.toggle && (
          <StringListEditor
            label="Opening Commands"
            items={config.openingCommand.commands}
            onChange={(commands) =>
              onChange((p) => ({ ...p, openingCommand: { ...p.openingCommand, commands } }))
            }
            addLabel="Add Command"
            placeholder="say %player% opened %crate%"
            placeholders={PLACEHOLDERS_BY_CONTEXT.openingCommand}
          />
        )}

        <StringListEditor
          label="Default Prize-Message (Fallback when prize has no Messages)"
          items={config.PrizeMessage}
          onChange={(PrizeMessage) => onChange((p) => ({ ...p, PrizeMessage }))}
          placeholders={PLACEHOLDERS_BY_CONTEXT.prizeMessages}
          showMiniMessagePreview
        />

        <StringListEditor
          label="Global Prize-Commands (Always runs BEFORE prize-specific Commands)"
          items={config.PrizeCommands}
          onChange={(PrizeCommands) => onChange((p) => ({ ...p, PrizeCommands }))}
          addLabel="Add Command"
          placeholder="eco give %player% 50"
          placeholders={PLACEHOLDERS_BY_CONTEXT.prizeCommands}
        />
      </section>

      {/* Sounds */}
      <section className="section-card">
        <h3 className="section-card-title">
          <Volume2 size={15} /> Crate Sounds
        </h3>
        <datalist id="mc-sounds-datalist">
          {COMMON_SOUNDS.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>

        {(
          [
            ['cycleSound', 'Cycle Sound (during spin ticks)'],
            ['clickSound', 'Click Sound (chest pick / UI click)'],
            ['stopSound', 'Stop Sound (prize reveal / win)'],
          ] as const
        ).map(([key, label]) => {
          const entry = config.sound[key];
          return (
            <div
              key={key}
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>{label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={entry.toggle}
                  className={`switch ${entry.toggle ? 'on' : ''}`}
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      sound: { ...p.sound, [key]: { ...entry, toggle: !entry.toggle } },
                    }))
                  }
                />
              </div>
              {entry.toggle && (
                <div className="field-grid-3">
                  <div className="field" style={{ gridColumn: 'span 1' }}>
                    <label className="field-label">Sound Key</label>
                    <input
                      list="mc-sounds-datalist"
                      className="input input-mono"
                      value={entry.value}
                      onChange={(e) =>
                        onChange((p) => ({
                          ...p,
                          sound: { ...p.sound, [key]: { ...entry, value: e.target.value } },
                        }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">Volume</label>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      className="input input-mono"
                      value={entry.volume}
                      onChange={(e) =>
                        onChange((p) => ({
                          ...p,
                          sound: {
                            ...p.sound,
                            [key]: { ...entry, volume: Number(e.target.value) || 0 },
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">Pitch</label>
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={2}
                      className="input input-mono"
                      value={entry.pitch}
                      onChange={(e) =>
                        onChange((p) => ({
                          ...p,
                          sound: {
                            ...p.sound,
                            [key]: { ...entry, pitch: Number(e.target.value) || 0 },
                          },
                        }))
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};
