import React from 'react';
import { KeyRound, Sparkles } from 'lucide-react';
import {
  PLACEHOLDERS_BY_CONTEXT,
  type CrateConfig,
  type GlowingMode,
} from '../types/crate';
import {
  ComponentChipsPicker,
  MaterialInput,
  MiniMessageField,
  StringListEditor,
  ToggleField,
} from './FormPrimitives';

interface KeyHologramEditorProps {
  config: CrateConfig;
  onChange: (updater: (prev: CrateConfig) => CrateConfig) => void;
}

export const KeyHologramEditor: React.FC<KeyHologramEditorProps> = ({ config, onChange }) => {
  return (
    <div className="editor-container">
      <div className="pane-header">
        <div>
          <h2>Physical Key & Hologram</h2>
          <p>
            Configure the required <code style={{ fontFamily: 'var(--font-mono)' }}>PhysicalKey</code> item and the floating hologram displayed above placed physical crates.
          </p>
        </div>
      </div>

      {/* Physical Key */}
      <section className="section-card">
        <div className="section-card-header">
          <div>
            <h3 className="section-card-title">
              <KeyRound size={15} /> Physical Key (Required Section)
            </h3>
            <p className="section-card-sub">
              Given to players via <code>/crates give physical {config.fileName || '<CrateId>'}</code>.
            </p>
          </div>
          <span className="spec-tag">Required</span>
        </div>

        <MiniMessageField
          label="Key Name (PhysicalKey.Name)"
          value={config.PhysicalKey.Name}
          onChange={(Name) =>
            onChange((p) => ({ ...p, PhysicalKey: { ...p.PhysicalKey, Name } }))
          }
          placeholders={PLACEHOLDERS_BY_CONTEXT.physicalKey}
          previewPlaceholders={{ '%keys%': '3', '%crate_opened%': '12' }}
        />

        <div className="field-grid">
          <MaterialInput
            label="Key Material (PhysicalKey.Item)"
            value={config.PhysicalKey.Item}
            onChange={(Item) =>
              onChange((p) => ({ ...p, PhysicalKey: { ...p.PhysicalKey, Item } }))
            }
            placeholder="tripwire_hook"
          />

          <div className="field">
            <label className="field-label">Glowing</label>
            <select
              className="select"
              value={config.PhysicalKey.Glowing}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  PhysicalKey: { ...p.PhysicalKey, Glowing: e.target.value as GlowingMode },
                }))
              }
            >
              <option value="none">none</option>
              <option value="add_glow">add_glow</option>
              <option value="remove_glow">remove_glow</option>
            </select>
          </div>

          <div className="field">
            <label className="field-label">Custom-Model-Data</label>
            <input
              className="input input-mono"
              placeholder="Optional"
              value={config.PhysicalKey.CustomModelData}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  PhysicalKey: { ...p.PhysicalKey, CustomModelData: e.target.value },
                }))
              }
            />
          </div>

          <div className="field">
            <label className="field-label">1.21.4+ Item Model (Namespace : Id)</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="input input-mono"
                placeholder="Namespace"
                value={config.PhysicalKey.Model.Namespace}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    PhysicalKey: {
                      ...p.PhysicalKey,
                      Model: { ...p.PhysicalKey.Model, Namespace: e.target.value },
                    },
                  }))
                }
              />
              <input
                className="input input-mono"
                placeholder="Id"
                value={config.PhysicalKey.Model.Id}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    PhysicalKey: {
                      ...p.PhysicalKey,
                      Model: { ...p.PhysicalKey.Model, Id: e.target.value },
                    },
                  }))
                }
              />
            </div>
          </div>

          <div className="field">
            <label className="field-label">Color Mode (Leather / Potion Keys)</label>
            <select
              className="select"
              value={config.PhysicalKey.colorMode}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  PhysicalKey: {
                    ...p.PhysicalKey,
                    colorMode: e.target.value as 'none' | 'color' | 'rgb',
                  },
                }))
              }
            >
              <option value="none">None</option>
              <option value="color">Color (Named or #Hex)</option>
              <option value="rgb">RGB ("R,G,B")</option>
            </select>
          </div>

          {config.PhysicalKey.colorMode === 'color' && (
            <div className="field">
              <label className="field-label">Settings.Color</label>
              <input
                className="input input-mono"
                placeholder="#FFAA00 or gold"
                value={config.PhysicalKey.Color}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    PhysicalKey: { ...p.PhysicalKey, Color: e.target.value },
                  }))
                }
              />
            </div>
          )}

          {config.PhysicalKey.colorMode === 'rgb' && (
            <div className="field">
              <label className="field-label">Settings.RGB</label>
              <input
                className="input input-mono"
                placeholder="255,170,0"
                value={config.PhysicalKey.RGB}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    PhysicalKey: { ...p.PhysicalKey, RGB: e.target.value },
                  }))
                }
              />
            </div>
          )}
        </div>

        <StringListEditor
          label="Key Lore (PhysicalKey.Lore)"
          items={config.PhysicalKey.Lore}
          onChange={(Lore) =>
            onChange((p) => ({ ...p, PhysicalKey: { ...p.PhysicalKey, Lore } }))
          }
          placeholders={PLACEHOLDERS_BY_CONTEXT.physicalKey}
          showMiniMessagePreview
        />

        <ComponentChipsPicker
          label="Hidden Components (PhysicalKey.flags.components)"
          selected={config.PhysicalKey.flagsComponents}
          onChange={(flagsComponents) =>
            onChange((p) => ({ ...p, PhysicalKey: { ...p.PhysicalKey, flagsComponents } }))
          }
        />
      </section>

      {/* Hologram */}
      <section className="section-card">
        <h3 className="section-card-title">
          <Sparkles size={15} /> Physical Crate Hologram
        </h3>

        <ToggleField
          title="Enable Hologram (Hologram.Toggle)"
          description="Displays floating text above placed physical crate blocks (DecentHolograms / FancyHolograms / CMI)."
          checked={config.Hologram.Toggle}
          onChange={(Toggle) =>
            onChange((p) => ({ ...p, Hologram: { ...p.Hologram, Toggle } }))
          }
        />

        {config.Hologram.Toggle && (
          <>
            <div className="field-grid-3">
              <div className="field">
                <label className="field-label">Height (Y-offset)</label>
                <input
                  type="number"
                  step={0.1}
                  className="input input-mono"
                  value={config.Hologram.Height}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      Hologram: { ...p.Hologram, Height: Number(e.target.value) || 0 },
                    }))
                  }
                />
              </div>
              <div className="field">
                <label className="field-label">Range (blocks)</label>
                <input
                  type="number"
                  min={1}
                  className="input input-mono"
                  value={config.Hologram.Range}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      Hologram: { ...p.Hologram, Range: Math.max(1, Number(e.target.value) || 8) },
                    }))
                  }
                />
              </div>
              <div className="field">
                <label className="field-label">Update-Interval (-1 = off)</label>
                <input
                  type="number"
                  min={-1}
                  className="input input-mono"
                  value={config.Hologram.UpdateInterval}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      Hologram: { ...p.Hologram, UpdateInterval: Number(e.target.value) },
                    }))
                  }
                />
              </div>
            </div>

            <div className="field-grid">
              <div className="field">
                <label className="field-label">Background Color (CMI / FancyHolograms)</label>
                <input
                  className="input input-mono"
                  placeholder="transparent or #111316"
                  value={config.Hologram.Color}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      Hologram: { ...p.Hologram, Color: e.target.value },
                    }))
                  }
                />
              </div>
              <ToggleField
                title="Text Shadow (FancyHolograms)"
                checked={config.Hologram.TextShadow}
                onChange={(TextShadow) =>
                  onChange((p) => ({ ...p, Hologram: { ...p.Hologram, TextShadow } }))
                }
              />
            </div>

            <StringListEditor
              label="Hologram Message Lines"
              items={config.Hologram.Message}
              onChange={(Message) =>
                onChange((p) => ({ ...p, Hologram: { ...p.Hologram, Message } }))
              }
              showMiniMessagePreview
            />
          </>
        )}
      </section>
    </div>
  );
};
