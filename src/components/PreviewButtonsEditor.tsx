import React, { useState } from 'react';
import { Grid3X3, Plus, Trash2, Download, Copy, MousePointerClick } from 'lucide-react';
import {
  PLACEHOLDERS_BY_CONTEXT,
  type CrateConfig,
  type CustomButtonFile,
} from '../types/crate';
import { createDefaultButton } from '../data/presets';
import { serializeButtonYaml } from '../utils/yamlEngine';
import {
  ComponentChipsPicker,
  MaterialInput,
  MiniMessageField,
  StringListEditor,
  ToggleField,
} from './FormPrimitives';

interface PreviewButtonsEditorProps {
  config: CrateConfig;
  customButtons: Record<string, CustomButtonFile>;
  onChange: (updater: (prev: CrateConfig) => CrateConfig) => void;
  onUpdateButtonFile: (key: string, btn: CustomButtonFile) => void;
  onDeleteButtonFile: (key: string) => void;
  onNotify: (msg: string) => void;
}

export const PreviewButtonsEditor: React.FC<PreviewButtonsEditorProps> = ({
  config,
  customButtons,
  onChange,
  onUpdateButtonFile,
  onDeleteButtonFile,
  onNotify,
}) => {
  const buttonKeys = Object.keys(customButtons);
  const [selectedBtnKey, setSelectedBtnKey] = useState<string>(buttonKeys[0] ?? '');
  const [newBtnKey, setNewBtnKey] = useState('');

  const activeButton = customButtons[selectedBtnKey];

  const handleCreateButtonFile = () => {
    const clean = newBtnKey.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!clean) return;
    if (!customButtons[clean]) {
      onUpdateButtonFile(clean, createDefaultButton(clean));
    }
    setSelectedBtnKey(clean);
    setNewBtnKey('');
    onNotify(`Created companion button file buttons/${clean}.yml`);
  };

  const handleDownloadButtonYaml = (btn: CustomButtonFile) => {
    const content = serializeButtonYaml(btn);
    const blob = new Blob([content], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${btn.key}.yml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="editor-container">
      <div className="pane-header">
        <div>
          <h2>Inventory & Preview GUI</h2>
          <p>
            Configure the live chest preview dimensions, glass border, pagination row reservation, and static custom buttons.
          </p>
        </div>
      </div>

      {/* Preview Chest Settings */}
      <section className="section-card">
        <h3 className="section-card-title">
          <Grid3X3 size={15} /> Preview Chest Configuration
        </h3>

        <ToggleField
          title="Allow Crate Preview (Preview.Toggle)"
          description="Players can left-click the physical crate or right-click in /crates to inspect prizes."
          checked={config.Preview.Toggle}
          onChange={(Toggle) =>
            onChange((p) => ({ ...p, Preview: { ...p.Preview, Toggle } }))
          }
        />

        <div className="field-grid">
          <div className="field field-full">
            <MiniMessageField
              label="Preview Title (Preview.Name)"
              value={config.Preview.Name}
              onChange={(Name) =>
                onChange((p) => ({ ...p, Preview: { ...p.Preview, Name } }))
              }
              hint="Falls back to Crate.Name if left blank."
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="preview-rows-range">
              <span>Preview Rows (1–6)</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>
                {config.Preview.Rows} rows ({config.Preview.Rows * 9} slots)
              </span>
            </label>
            <input
              id="preview-rows-range"
              type="range"
              min={1}
              max={6}
              value={config.Preview.Rows}
              onChange={(e) =>
                onChange((p) => ({
                  ...p,
                  Preview: { ...p.Preview, Rows: Number(e.target.value) },
                }))
              }
            />
            <span className="field-hint">
              Forced to at least 3 rows when Preview.Glass.Toggle is enabled.
            </span>
          </div>
        </div>

        <ToggleField
          title="Top & Bottom Glass Border (Preview.Glass.Toggle)"
          description="Fills row 1 (0–8) and the bottom row with the border glass item below."
          checked={config.Preview.Glass.Toggle}
          onChange={(Toggle) =>
            onChange((p) => ({
              ...p,
              Preview: {
                ...p.Preview,
                Rows: Toggle && p.Preview.Rows < 3 ? 3 : p.Preview.Rows,
                Glass: { ...p.Preview.Glass, Toggle },
              },
            }))
          }
        />

        {config.Preview.Glass.Toggle ? (
          <div className="field-grid">
            <MaterialInput
              label="Border Item (Preview.Glass.Item)"
              value={config.Preview.Glass.Item}
              onChange={(Item) =>
                onChange((p) => ({
                  ...p,
                  Preview: { ...p.Preview, Glass: { ...p.Preview.Glass, Item } },
                }))
              }
            />
            <div className="field">
              <label className="field-label">Border Display Name</label>
              <input
                className="input input-mono"
                value={config.Preview.Glass.Name}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    Preview: { ...p.Preview, Glass: { ...p.Preview.Glass, Name: e.target.value } },
                  }))
                }
              />
            </div>
            <div className="field">
              <label className="field-label">Custom-Model-Data</label>
              <input
                className="input input-mono"
                placeholder="Optional"
                value={config.Preview.Glass.CustomModelData}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    Preview: {
                      ...p.Preview,
                      Glass: { ...p.Preview.Glass, CustomModelData: e.target.value },
                    },
                  }))
                }
              />
            </div>
            <div className="field">
              <label className="field-label">1.21.4+ Model (Namespace : Id)</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="input input-mono"
                  placeholder="Namespace"
                  value={config.Preview.Glass.Model.Namespace}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      Preview: {
                        ...p.Preview,
                        Glass: {
                          ...p.Preview.Glass,
                          Model: { ...p.Preview.Glass.Model, Namespace: e.target.value },
                        },
                      },
                    }))
                  }
                />
                <input
                  className="input input-mono"
                  placeholder="Id"
                  value={config.Preview.Glass.Model.Id}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      Preview: {
                        ...p.Preview,
                        Glass: {
                          ...p.Preview.Glass,
                          Model: { ...p.Preview.Glass.Model, Id: e.target.value },
                        },
                      },
                    }))
                  }
                />
              </div>
            </div>
          </div>
        ) : (
          <ToggleField
            title="Reserve Bottom Row for Navigation (Settings.Border.Glass-Border.Air)"
            description="When true, bottom row stays AIR for Back/Menu/Next buttons (max 45 prizes/page). When false, all 54 slots hold prizes."
            checked={config.Settings.GlassBorderAir}
            onChange={(GlassBorderAir) =>
              onChange((p) => ({ ...p, Settings: { ...p.Settings, GlassBorderAir } }))
            }
          />
        )}
      </section>

      {/* Static Button Placements in Crate.buttons */}
      <section className="section-card">
        <div className="section-card-header">
          <div>
            <h3 className="section-card-title">
              <MousePointerClick size={15} /> Static Preview Buttons (Crate.buttons)
            </h3>
            <p className="section-card-sub">
              Placed BEFORE prizes at explicit 0-indexed slots; references files in <code>buttons/&lt;key&gt;.yml</code>.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() =>
              onChange((p) => ({
                ...p,
                buttons: [
                  ...p.buttons,
                  {
                    id: String(p.buttons.length + 1),
                    key: buttonKeys[0] ?? 'crate_info',
                    slots: [0],
                  },
                ],
              }))
            }
          >
            <Plus size={12} /> Place Button
          </button>
        </div>

        {config.buttons.length === 0 ? (
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            No static buttons placed in this crate preview.
          </span>
        ) : (
          <div className="string-list">
            {config.buttons.map((b, idx) => (
              <div
                key={`${b.id}-${idx}`}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '76px 1fr 1fr auto',
                  gap: 8,
                  alignItems: 'center',
                  background: 'var(--bg-input)',
                  padding: 9,
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <input
                  className="input input-mono"
                  value={b.id}
                  title="Entry ID"
                  onChange={(e) =>
                    onChange((p) => {
                      const next = [...p.buttons];
                      next[idx] = { ...b, id: e.target.value };
                      return { ...p, buttons: next };
                    })
                  }
                />
                <input
                  className="input input-mono"
                  placeholder="button key (e.g. redglass)"
                  value={b.key}
                  onChange={(e) =>
                    onChange((p) => {
                      const next = [...p.buttons];
                      next[idx] = { ...b, key: e.target.value.toLowerCase() };
                      return { ...p, buttons: next };
                    })
                  }
                />
                <input
                  className="input input-mono"
                  placeholder="Slots e.g. 0, 8, 45"
                  value={b.slots.join(', ')}
                  onChange={(e) => {
                    const parsed = e.target.value
                      .split(',')
                      .map((s) => Number(s.trim()))
                      .filter((n) => !Number.isNaN(n) && n >= 0 && n <= 53);
                    onChange((p) => {
                      const next = [...p.buttons];
                      next[idx] = { ...b, slots: parsed };
                      return { ...p, buttons: next };
                    });
                  }}
                />
                <button
                  type="button"
                  className="btn btn-icon btn-danger"
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      buttons: p.buttons.filter((_, i) => i !== idx),
                    }))
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Companion buttons/<key>.yml Editor */}
      <section className="section-card">
        <div className="section-card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h3 className="section-card-title">Companion Button Files (buttons/&lt;key&gt;.yml)</h3>
            <p className="section-card-sub">
              Design reusable button definitions rendered live in the Preview GUI. Automatically omits <code>hide-tool-tip</code> when false (v5.2.0 NodeUtils bug safety).
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              className="input input-mono"
              style={{ width: 150 }}
              placeholder="new_button_key"
              value={newBtnKey}
              onChange={(e) => setNewBtnKey(e.target.value)}
            />
            <button type="button" className="btn btn-sm" onClick={handleCreateButtonFile}>
              <Plus size={12} /> Create File
            </button>
          </div>
        </div>

        {buttonKeys.length > 0 && (
          <div className="chip-row">
            {buttonKeys.map((k) => (
              <button
                key={k}
                type="button"
                className="chip"
                style={
                  selectedBtnKey === k
                    ? {
                        background: 'var(--accent-primary-soft)',
                        borderColor: 'var(--accent-primary)',
                        color: '#76e8af',
                      }
                    : undefined
                }
                onClick={() => setSelectedBtnKey(k)}
              >
                buttons/{k}.yml
              </button>
            ))}
          </div>
        )}

        {activeButton && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              paddingTop: 6,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span className="spec-tag">plugins/CrazyCrates/buttons/{activeButton.key}.yml</span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    navigator.clipboard.writeText(serializeButtonYaml(activeButton));
                    onNotify(`Copied buttons/${activeButton.key}.yml to clipboard`);
                  }}
                >
                  <Copy size={12} /> Copy YAML
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => handleDownloadButtonYaml(activeButton)}
                >
                  <Download size={12} /> Download
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => {
                    onDeleteButtonFile(activeButton.key);
                    setSelectedBtnKey(buttonKeys.find((k) => k !== activeButton.key) ?? '');
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>

            <div className="field-grid">
              <MaterialInput
                label="Material"
                value={activeButton.item.material}
                onChange={(material) =>
                  onUpdateButtonFile(activeButton.key, {
                    ...activeButton,
                    item: { ...activeButton.item, material },
                  })
                }
              />
              <div className="field">
                <label className="field-label">Amount</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  className="input input-mono"
                  value={activeButton.item.amount}
                  onChange={(e) =>
                    onUpdateButtonFile(activeButton.key, {
                      ...activeButton,
                      item: { ...activeButton.item, amount: Math.max(1, Number(e.target.value) || 1) },
                    })
                  }
                />
              </div>
              <div className="field field-full">
                <MiniMessageField
                  label="Button Display Name"
                  value={activeButton.item.name}
                  onChange={(name) =>
                    onUpdateButtonFile(activeButton.key, {
                      ...activeButton,
                      item: { ...activeButton.item, name },
                    })
                  }
                />
              </div>
            </div>

            <div className="field-grid">
              <ToggleField
                title="Glowing (boolean in buttons/*.yml)"
                checked={activeButton.item.settings.glowing}
                onChange={(glowing) =>
                  onUpdateButtonFile(activeButton.key, {
                    ...activeButton,
                    item: {
                      ...activeButton.item,
                      settings: { ...activeButton.item.settings, glowing },
                    },
                  })
                }
              />
              <ToggleField
                title="Hide Tooltip (omitted when false)"
                checked={activeButton.item.hideToolTip}
                onChange={(hideToolTip) =>
                  onUpdateButtonFile(activeButton.key, {
                    ...activeButton,
                    item: { ...activeButton.item, hideToolTip },
                  })
                }
              />
            </div>

            <StringListEditor
              label="Button Lore"
              items={activeButton.item.lore}
              onChange={(lore) =>
                onUpdateButtonFile(activeButton.key, {
                  ...activeButton,
                  item: { ...activeButton.item, lore },
                })
              }
              showMiniMessagePreview
            />
            <StringListEditor
              label="Click Commands ({player}, {crate})"
              items={activeButton.commands}
              onChange={(commands) =>
                onUpdateButtonFile(activeButton.key, { ...activeButton, commands })
              }
              addLabel="Add Command"
              placeholder="warp crates {player}"
              placeholders={PLACEHOLDERS_BY_CONTEXT.customButton}
            />
            <StringListEditor
              label="Click Messages ({player}, {crate})"
              items={activeButton.messages}
              onChange={(messages) =>
                onUpdateButtonFile(activeButton.key, { ...activeButton, messages })
              }
              placeholders={PLACEHOLDERS_BY_CONTEXT.customButton}
              showMiniMessagePreview
            />
            <ComponentChipsPicker
              label="Hidden Components"
              selected={activeButton.item.hiddenComponents}
              onChange={(hiddenComponents) =>
                onUpdateButtonFile(activeButton.key, {
                  ...activeButton,
                  item: { ...activeButton.item, hiddenComponents },
                })
              }
            />
          </div>
        )}
      </section>
    </div>
  );
};
