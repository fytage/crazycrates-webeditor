import React, { useMemo } from 'react';
import { Layers, Sliders, Plus, Trash2, Flame, RefreshCw, Shield } from 'lucide-react';
import {
  COMMON_PARTICLES,
  COMMON_SOUNDS,
  CRATE_TYPE_META_MAP,
  DEFAULT_SCHEMATICS,
  PLACEHOLDERS_BY_CONTEXT,
  type CrateConfig,
  type FrameItemConfig,
  type TierConfig,
} from '../types/crate';
import { createDefaultTier } from '../data/presets';
import { computeChanceStats } from '../utils/yamlEngine';
import {
  MaterialInput,
  MiniMessageField,
  StringListEditor,
  ToggleField,
} from './FormPrimitives';

interface TypeSettingsEditorProps {
  config: CrateConfig;
  selectedTierId: string | null;
  onSelectTier: (id: string) => void;
  onChange: (updater: (prev: CrateConfig) => CrateConfig) => void;
  onOpenTierPreview: () => void;
}

const FrameItemsList: React.FC<{
  title: string;
  items: FrameItemConfig[];
  onChange: (items: FrameItemConfig[]) => void;
}> = ({ title, items, onChange }) => (
  <div className="field">
    <div className="field-label">
      <span>{title}</span>
      <button
        type="button"
        className="btn btn-sm"
        onClick={() =>
          onChange([
            ...items,
            {
              id: String(items.length + 1),
              name: ' ',
              lore: [],
              material: 'yellow_stained_glass_pane',
              amount: 1,
            },
          ])
        }
      >
        <Plus size={12} /> Add Frame Item
      </button>
    </div>
    <div className="string-list">
      {items.map((item, idx) => (
        <div
          key={`${item.id}-${idx}`}
          style={{
            display: 'grid',
            gridTemplateColumns: '64px 1fr 1fr auto',
            gap: 8,
            alignItems: 'center',
            background: 'var(--bg-input)',
            padding: 8,
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <input
            className="input input-mono"
            value={item.id}
            onChange={(e) => {
              const next = [...items];
              next[idx] = { ...item, id: e.target.value };
              onChange(next);
            }}
          />
          <input
            className="input input-mono"
            placeholder="material"
            value={item.material}
            onChange={(e) => {
              const next = [...items];
              next[idx] = { ...item, material: e.target.value.toLowerCase() };
              onChange(next);
            }}
          />
          <input
            className="input input-mono"
            placeholder="Display name"
            value={item.name}
            onChange={(e) => {
              const next = [...items];
              next[idx] = { ...item, name: e.target.value };
              onChange(next);
            }}
          />
          <button
            type="button"
            className="btn btn-icon btn-danger"
            onClick={() => onChange(items.filter((_, i) => i !== idx))}
          >
            <Trash2 size={13} />
          </button>
        </div>
      ))}
    </div>
  </div>
);

export const TypeSettingsEditor: React.FC<TypeSettingsEditorProps> = ({
  config,
  selectedTierId,
  onSelectTier,
  onChange,
  onOpenTierPreview,
}) => {
  const meta = CRATE_TYPE_META_MAP[config.CrateType];
  const { tierChanceMap } = useMemo(() => computeChanceStats(config), [config]);

  const updateTier = (idx: number, updater: (prev: TierConfig) => TierConfig) => {
    onChange((p) => {
      const next = [...p.Tiers];
      next[idx] = updater(next[idx]);
      return { ...p, Tiers: next };
    });
  };

  return (
    <div className="editor-container">
      <div className="pane-header">
        <div>
          <h2>{config.CrateType} & Global Settings</h2>
          <p>
            Type-specific sections for <strong>{config.CrateType}</strong>, animation chrome, global broadcasts, and Re-Roll-Spin permissions.
          </p>
        </div>
      </div>

      {/* Animation Settings (for GUI crates) */}
      {meta.animationRows > 0 && (
        <section className="section-card">
          <h3 className="section-card-title">
            <Sliders size={15} /> Animation Settings ({config.CrateType})
          </h3>

          <MiniMessageField
            label="Animation GUI Title (Animation.Name)"
            value={config.Animation.Name}
            onChange={(Name) =>
              onChange((p) => ({ ...p, Animation: { ...p.Animation, Name } }))
            }
            hint="Falls back to Crate.Name if blank."
          />

          {meta.hasGlassBorder && (
            <ToggleField
              title="Animated Glass Frame (Animation.Glass-Frame.Toggle)"
              description="Cycle colorful glass panes around the border while rolling. Exported via Animation.Glass-Frame.Toggle to avoid the legacy /crates migrate quirk."
              checked={config.Animation.GlassFrame.Toggle}
              onChange={(Toggle) =>
                onChange((p) => ({
                  ...p,
                  Animation: {
                    ...p.Animation,
                    GlassFrame: { ...p.Animation.GlassFrame, Toggle },
                  },
                }))
              }
            />
          )}

          {config.CrateType === 'CSGO' && (
            <>
              <div className="field-grid">
                <MaterialInput
                  label="CSGO Cycle Pointer (slots 4 & 22)"
                  value={config.Settings.CSGOCycleMaterial}
                  onChange={(CSGOCycleMaterial) =>
                    onChange((p) => ({
                      ...p,
                      Settings: { ...p.Settings, CSGOCycleMaterial },
                    }))
                  }
                  hint='Leave blank "" to fill with border glass.'
                />
                <MaterialInput
                  label="CSGO Finished Pointer (slots 4 & 22)"
                  value={config.Settings.CSGOFinishedMaterial}
                  onChange={(CSGOFinishedMaterial) =>
                    onChange((p) => ({
                      ...p,
                      Settings: { ...p.Settings, CSGOFinishedMaterial },
                    }))
                  }
                  hint='Leave blank "" for gray_stained_glass.'
                />
              </div>

              <ToggleField
                title="Randomize CSGO Frame from Custom Items (Glass-Frame.Random.Toggle)"
                description="When enabled with items below, picks randomly from Random.Items each tick instead of default colored glass."
                checked={config.Animation.GlassFrame.RandomToggle}
                onChange={(RandomToggle) =>
                  onChange((p) => ({
                    ...p,
                    Animation: {
                      ...p.Animation,
                      GlassFrame: { ...p.Animation.GlassFrame, RandomToggle },
                    },
                  }))
                }
              />

              {config.Animation.GlassFrame.Toggle ? (
                <FrameItemsList
                  title="Animation.Glass-Frame.Random.Items"
                  items={config.Animation.GlassFrame.RandomItems}
                  onChange={(RandomItems) =>
                    onChange((p) => ({
                      ...p,
                      Animation: {
                        ...p.Animation,
                        GlassFrame: { ...p.Animation.GlassFrame, RandomItems },
                      },
                    }))
                  }
                />
              ) : (
                <FrameItemsList
                  title="Static Animation.Glass-Frame.Items"
                  items={config.Animation.GlassFrame.Items}
                  onChange={(Items) =>
                    onChange((p) => ({
                      ...p,
                      Animation: {
                        ...p.Animation,
                        GlassFrame: { ...p.Animation.GlassFrame, Items },
                      },
                    }))
                  }
                />
              )}
            </>
          )}
        </section>
      )}

      {/* COSMIC & CASINO TIERS */}
      {meta.requiresTiers && (
        <>
          <section className="section-card">
            <div className="section-card-header">
              <div>
                <h3 className="section-card-title">
                  <Layers size={15} /> Tiers ({config.CrateType} — Required)
                </h3>
                <p className="section-card-sub">
                  Each tier needs Weight &gt; 0 and a Slot in the Tier Preview GUI. Click a tier then click a slot in the right-hand Tier Preview to place it.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="btn btn-sm" onClick={onOpenTierPreview}>
                  Open Tier GUI
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    const id = `Tier${config.Tiers.length + 1}`;
                    onChange((p) => ({
                      ...p,
                      Tiers: [...p.Tiers, createDefaultTier(id, 20 + p.Tiers.length * 2)],
                    }));
                    onSelectTier(id);
                  }}
                >
                  <Plus size={12} /> Add Tier
                </button>
              </div>
            </div>

            {config.Tiers.map((tier, idx) => {
              const isSelected = tier.id === selectedTierId;
              const chance = (tierChanceMap[tier.id] ?? 0).toFixed(1);
              return (
                <div
                  key={`${tier.id}-${idx}`}
                  onClick={() => onSelectTier(tier.id)}
                  style={{
                    background: 'var(--bg-input)',
                    border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                    borderRadius: 'var(--radius-md)',
                    padding: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="spec-tag">{tier.id}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--accent-gold)' }}>
                        {chance}% · Slot #{tier.Slot}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        onChange((p) => ({
                          ...p,
                          Tiers: p.Tiers.filter((_, i) => i !== idx),
                        }));
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  <div className="field-grid-3">
                    <div className="field">
                      <label className="field-label">Tier ID</label>
                      <input
                        className="input input-mono"
                        value={tier.id}
                        onChange={(e) => updateTier(idx, (t) => ({ ...t, id: e.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">Weight (&gt; 0)</label>
                      <input
                        type="number"
                        step={0.5}
                        min={0.1}
                        className="input input-mono"
                        value={tier.Weight}
                        onChange={(e) =>
                          updateTier(idx, (t) => ({ ...t, Weight: Number(e.target.value) || 0 }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">Tier Preview Slot</label>
                      <input
                        type="number"
                        min={0}
                        max={53}
                        className="input input-mono"
                        value={tier.Slot}
                        onChange={(e) =>
                          updateTier(idx, (t) => ({ ...t, Slot: Number(e.target.value) || 0 }))
                        }
                      />
                    </div>
                  </div>

                  <div className="field-grid">
                    <MaterialInput
                      label="Tier Icon Material"
                      value={tier.Item}
                      onChange={(Item) => updateTier(idx, (t) => ({ ...t, Item }))}
                    />
                    <MiniMessageField
                      label="Tier Display Name"
                      value={tier.Name}
                      onChange={(Name) => updateTier(idx, (t) => ({ ...t, Name }))}
                    />
                  </div>

                  <StringListEditor
                    label="Tier Lore"
                    items={tier.Lore}
                    onChange={(Lore) => updateTier(idx, (t) => ({ ...t, Lore }))}
                    placeholders={PLACEHOLDERS_BY_CONTEXT.tierLore}
                    showMiniMessagePreview
                  />
                </div>
              );
            })}
          </section>

          {/* Tier Preview GUI settings */}
          <section className="section-card">
            <h3 className="section-card-title">Tier Preview GUI (tier-preview)</h3>
            <ToggleField
              title="Enable Tier Preview (tier-preview.toggle)"
              description={
                config.CrateType === 'Casino'
                  ? 'Note: Casino always opens tier preview regardless of this toggle.'
                  : 'Shows tier selection chests before individual tier prize previews.'
              }
              checked={config.tierPreview.toggle}
              onChange={(toggle) =>
                onChange((p) => ({ ...p, tierPreview: { ...p.tierPreview, toggle } }))
              }
            />
            <div className="field-grid">
              <div className="field">
                <label className="field-label">
                  <span>Rows (3–6)</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{config.tierPreview.rows} rows</span>
                </label>
                <input
                  type="range"
                  min={3}
                  max={6}
                  value={config.tierPreview.rows}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      tierPreview: { ...p.tierPreview, rows: Number(e.target.value) },
                    }))
                  }
                />
              </div>
              <ToggleField
                title="Top & Bottom Glass Border"
                checked={config.tierPreview.glass.toggle}
                onChange={(toggle) =>
                  onChange((p) => ({
                    ...p,
                    tierPreview: {
                      ...p.tierPreview,
                      glass: { ...p.tierPreview.glass, toggle },
                    },
                  }))
                }
              />
            </div>
            {config.tierPreview.glass.toggle && (
              <MaterialInput
                label="Tier Preview Border Glass Material"
                value={config.tierPreview.glass.item}
                onChange={(item) =>
                  onChange((p) => ({
                    ...p,
                    tierPreview: {
                      ...p.tierPreview,
                      glass: { ...p.tierPreview.glass, item },
                    },
                  }))
                }
              />
            )}
          </section>

          {/* Casino-only random.types */}
          {config.CrateType === 'Casino' && (
            <section className="section-card">
              <h3 className="section-card-title">Casino 3-Column Reel Mapping (random)</h3>
              <ToggleField
                title="Randomize Tiers Across All Slots (random.toggle)"
                description="If false, each vertical reel column uses the explicit tier selected below."
                checked={config.random.toggle}
                onChange={(toggle) =>
                  onChange((p) => ({ ...p, random: { ...p.random, toggle } }))
                }
              />
              {!config.random.toggle && (
                <div className="field-grid-3">
                  {(
                    [
                      ['row1', 'Left Column (slot 11)'],
                      ['row2', 'Center Column (slot 13)'],
                      ['row3', 'Right Column (slot 15)'],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key} className="field">
                      <label className="field-label">{label}</label>
                      <select
                        className="select"
                        value={config.random.types[key]}
                        onChange={(e) =>
                          onChange((p) => ({
                            ...p,
                            random: {
                              ...p.random,
                              types: { ...p.random.types, [key]: e.target.value },
                            },
                          }))
                        }
                      >
                        <option value="">-- Select Tier --</option>
                        {config.Tiers.map((t) => (
                          <option key={t.id} value={t.id}>{t.id}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Cosmic-only Crate-Type-Settings */}
          {config.CrateType === 'Cosmic' && (
            <section className="section-card">
              <h3 className="section-card-title">Cosmic Mystery Picker (Crate-Type-Settings)</h3>
              <div className="field">
                <label className="field-label">Total-Prize-Amount (Chests player picks)</label>
                <input
                  type="number"
                  min={1}
                  max={27}
                  className="input input-mono"
                  style={{ maxWidth: 160 }}
                  value={config.CrateTypeSettings.TotalPrizeAmount}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      CrateTypeSettings: {
                        ...p.CrateTypeSettings,
                        TotalPrizeAmount: Math.max(1, Math.min(27, Number(e.target.value) || 4)),
                      },
                    }))
                  }
                />
              </div>

              <div className="field-grid">
                <MaterialInput
                  label="Mystery-Crate Item"
                  value={config.CrateTypeSettings.MysteryCrate.Item}
                  onChange={(Item) =>
                    onChange((p) => ({
                      ...p,
                      CrateTypeSettings: {
                        ...p.CrateTypeSettings,
                        MysteryCrate: { ...p.CrateTypeSettings.MysteryCrate, Item },
                      },
                    }))
                  }
                />
                <MiniMessageField
                  label="Mystery-Crate Name (%Slot%)"
                  value={config.CrateTypeSettings.MysteryCrate.Name}
                  onChange={(Name) =>
                    onChange((p) => ({
                      ...p,
                      CrateTypeSettings: {
                        ...p.CrateTypeSettings,
                        MysteryCrate: { ...p.CrateTypeSettings.MysteryCrate, Name },
                      },
                    }))
                  }
                  placeholders={PLACEHOLDERS_BY_CONTEXT.cosmicMystery}
                />
                <MaterialInput
                  label="Picked-Crate Item"
                  value={config.CrateTypeSettings.PickedCrate.Item}
                  onChange={(Item) =>
                    onChange((p) => ({
                      ...p,
                      CrateTypeSettings: {
                        ...p.CrateTypeSettings,
                        PickedCrate: { ...p.CrateTypeSettings.PickedCrate, Item },
                      },
                    }))
                  }
                />
                <MiniMessageField
                  label="Picked-Crate Name (%slot%)"
                  value={config.CrateTypeSettings.PickedCrate.Name}
                  onChange={(Name) =>
                    onChange((p) => ({
                      ...p,
                      CrateTypeSettings: {
                        ...p.CrateTypeSettings,
                        PickedCrate: { ...p.CrateTypeSettings.PickedCrate, Name },
                      },
                    }))
                  }
                  placeholders={PLACEHOLDERS_BY_CONTEXT.cosmicPicked}
                />
              </div>
            </section>
          )}
        </>
      )}

      {/* QUADCRATE-ONLY SECTIONS */}
      {config.CrateType === 'QuadCrate' && (
        <section className="section-card">
          <h3 className="section-card-title">
            <Flame size={15} /> QuadCrate Structure, Particles & Timer
          </h3>

          <ToggleField
            title="Random Schematic (structure.random)"
            description="Pick a random .nbt file from plugins/CrazyCrates/schematics/."
            checked={config.structure.random}
            onChange={(random) =>
              onChange((p) => ({ ...p, structure: { ...p.structure, random } }))
            }
          />

          <div className="field-grid-3">
            {!config.structure.random && (
              <div className="field">
                <label className="field-label">Schematic File (.nbt)</label>
                <input
                  list="quad-schematics-list"
                  className="input input-mono"
                  value={config.structure.file}
                  onChange={(e) =>
                    onChange((p) => ({ ...p, structure: { ...p.structure, file: e.target.value } }))
                  }
                />
                <datalist id="quad-schematics-list">
                  {DEFAULT_SCHEMATICS.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>
            )}

            <div className="field">
              <label className="field-label">Particle Type</label>
              <input
                list="quad-particles-list"
                className="input input-mono"
                value={config.particles.type}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    particles: { ...p.particles, type: e.target.value.toLowerCase() },
                  }))
                }
              />
              <datalist id="quad-particles-list">
                {COMMON_PARTICLES.map((pt) => (
                  <option key={pt} value={pt} />
                ))}
              </datalist>
            </div>

            {config.particles.type === 'dust' && (
              <div className="field">
                <label className="field-label">Dust RGB Color ("R,G,B")</label>
                <input
                  className="input input-mono"
                  value={config.particles.color}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      particles: { ...p.particles, color: e.target.value },
                    }))
                  }
                />
              </div>
            )}

            <div className="field">
              <label className="field-label">Session Timer (seconds)</label>
              <input
                type="number"
                min={10}
                className="input input-mono"
                value={config.Settings.QuadCrateTimer}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    Settings: { ...p.Settings, QuadCrateTimer: Math.max(10, Number(e.target.value) || 300) },
                  }))
                }
              />
            </div>
          </div>
        </section>
      )}

      {/* RE-ROLL SPIN SETTINGS */}
      {meta.supportsRespin && (
        <section className="section-card">
          <h3 className="section-card-title">
            <RefreshCw size={15} /> Re-Roll Spin & Respin Permissions (Settings.Rewards)
          </h3>

          <ToggleField
            title="Enable Re-Roll Spin (Settings.Rewards.Re-Roll-Spin)"
            description="Shows guis/respin-gui.yml asking the player to keep or respin their rolled prize."
            checked={config.Settings.Rewards.ReRollSpin}
            onChange={(ReRollSpin) =>
              onChange((p) => ({
                ...p,
                Settings: { ...p.Settings, Rewards: { ...p.Settings.Rewards, ReRollSpin } },
              }))
            }
          />

          {config.Settings.Rewards.ReRollSpin && (
            <>
              <ToggleField
                title="Enforce Permission Respin Cap (Permission.Toggle)"
                description={`Auto-registers crazycrates.respin.${config.fileName || '<CrateId>'}.1..${config.Settings.Rewards.PermissionMaxCap}`}
                checked={config.Settings.Rewards.PermissionToggle}
                onChange={(PermissionToggle) =>
                  onChange((p) => ({
                    ...p,
                    Settings: {
                      ...p.Settings,
                      Rewards: { ...p.Settings.Rewards, PermissionToggle },
                    },
                  }))
                }
              />
              {config.Settings.Rewards.PermissionToggle && (
                <div className="field-grid">
                  <ToggleField
                    title="Persist Respin Count (Permission.Persist)"
                    description="Keep respin count across restarts / openings."
                    checked={config.Settings.Rewards.PermissionPersist}
                    onChange={(PermissionPersist) =>
                      onChange((p) => ({
                        ...p,
                        Settings: {
                          ...p.Settings,
                          Rewards: { ...p.Settings.Rewards, PermissionPersist },
                        },
                      }))
                    }
                  />
                  <div className="field">
                    <label className="field-label">Max-Cap (N)</label>
                    <input
                      type="number"
                      min={1}
                      className="input input-mono"
                      value={config.Settings.Rewards.PermissionMaxCap}
                      onChange={(e) =>
                        onChange((p) => ({
                          ...p,
                          Settings: {
                            ...p.Settings,
                            Rewards: {
                              ...p.Settings.Rewards,
                              PermissionMaxCap: Math.max(1, Number(e.target.value) || 20),
                            },
                          },
                        }))
                      }
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* GLOBAL CRATE SETTINGS */}
      <section className="section-card">
        <h3 className="section-card-title">
          <Shield size={15} /> Global Crate Settings (Crate.Settings)
        </h3>

        <div className="field-grid">
          <ToggleField
            title="Track Crate Openings"
            description="Record per-player & total openings."
            checked={config.Settings.TrackingCrateOpening}
            onChange={(TrackingCrateOpening) =>
              onChange((p) => ({ ...p, Settings: { ...p.Settings, TrackingCrateOpening } }))
            }
          />
          <ToggleField
            title="Knock-Back Without Key"
            description="Push players back from physical crate if lacking a key."
            checked={config.Settings.KnockBack}
            onChange={(KnockBack) =>
              onChange((p) => ({ ...p, Settings: { ...p.Settings, KnockBack } }))
            }
          />
        </div>

        <div className="field-grid">
          <ToggleField
            title="Missing Key Sound (Requirements.Key.Sound)"
            checked={config.Settings.KeySoundToggle}
            onChange={(KeySoundToggle) =>
              onChange((p) => ({ ...p, Settings: { ...p.Settings, KeySoundToggle } }))
            }
          />
          {config.Settings.KeySoundToggle && (
            <div className="field">
              <label className="field-label">Key Denial Sound</label>
              <input
                list="key-denial-sounds"
                className="input input-mono"
                value={config.Settings.KeySoundName}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    Settings: { ...p.Settings, KeySoundName: e.target.value },
                  }))
                }
              />
              <datalist id="key-denial-sounds">
                {COMMON_SOUNDS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
          )}
        </div>

        <StringListEditor
          label="Disabled-Worlds (case-insensitive world names)"
          items={config.Settings.DisabledWorlds}
          onChange={(DisabledWorlds) =>
            onChange((p) => ({ ...p, Settings: { ...p.Settings, DisabledWorlds } }))
          }
          addLabel="Add World"
          placeholder="world_nether"
        />

        <ToggleField
          title="Crate-Wide Win Broadcast (Settings.Broadcast.Toggle)"
          description="Broadcasts whenever any prize is won (unless overridden per prize)."
          checked={config.Settings.Broadcast.Toggle}
          onChange={(Toggle) =>
            onChange((p) => ({
              ...p,
              Settings: {
                ...p.Settings,
                Broadcast: { ...p.Settings.Broadcast, Toggle },
              },
            }))
          }
        />

        {config.Settings.Broadcast.Toggle && (
          <>
            <StringListEditor
              label="Broadcast Messages"
              items={config.Settings.Broadcast.Messages}
              onChange={(Messages) =>
                onChange((p) => ({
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
                placeholder="Blank = broadcast to all players"
                value={config.Settings.Broadcast.Permission}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    Settings: {
                      ...p.Settings,
                      Broadcast: { ...p.Settings.Broadcast, Permission: e.target.value },
                    },
                  }))
                }
              />
              <span className="field-hint">
                Paper behavior: only players WITH this permission receive the broadcast when set.
              </span>
            </div>
          </>
        )}
      </section>
    </div>
  );
};
