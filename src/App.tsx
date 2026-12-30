import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Box,
  Compass,
  Gift,
  Grid3X3,
  KeyRound,
  Sliders,
  FileCode2,
  Upload,
  Download,
  Copy,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  PanelRightClose,
  PanelRightOpen,
  X,
} from 'lucide-react';
import {
  CRATE_TYPE_META_MAP,
  type CrateConfig,
  type CustomButtonFile,
  type EditorSection,
  type PrizeConfig,
  type ValidationIssue,
} from './types/crate';
import { CRATE_PRESETS, createDefaultPrize } from './data/presets';
import { parseCrateYaml, serializeCrateYaml, validateCrate } from './utils/yamlEngine';
import { OverviewEditor } from './components/OverviewEditor';
import { PrizesEditor } from './components/PrizesEditor';
import { PreviewButtonsEditor } from './components/PreviewButtonsEditor';
import { KeyHologramEditor } from './components/KeyHologramEditor';
import { TypeSettingsEditor } from './components/TypeSettingsEditor';
import { YamlEditorView } from './components/YamlEditorView';
import {
  MinecraftInventory,
  type InventoryPreviewMode,
} from './components/MinecraftInventory';

const STORAGE_KEY = 'crazycrates_studio_state_v1';

interface SavedState {
  config: CrateConfig;
  customButtons: Record<string, CustomButtonFile>;
}

function loadInitialState(): SavedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedState;
      if (parsed?.config?.CrateType && Array.isArray(parsed.config.Prizes)) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupt localStorage
  }
  const initial = CRATE_PRESETS[0];
  return {
    config: structuredClone(initial.config),
    customButtons: structuredClone(initial.buttons ?? {}),
  };
}

export function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [config, setConfig] = useState<CrateConfig>(initial.config);
  const [customButtons, setCustomButtons] = useState<Record<string, CustomButtonFile>>(
    initial.customButtons
  );
  const [section, setSection] = useState<EditorSection>('prizes');
  const [selectedPrizeId, setSelectedPrizeId] = useState<string | null>(
    initial.config.Prizes[0]?.id ?? null
  );
  const [selectedTierId, setSelectedTierId] = useState<string | null>(
    initial.config.Tiers[0]?.id ?? null
  );
  const [previewMode, setPreviewMode] = useState<InventoryPreviewMode>('preview');
  const [showPreviewPane, setShowPreviewPane] = useState(true);

  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importFileName, setImportFileName] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Autosave to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ config, customButtons }));
    } catch {
      // Ignore quota errors
    }
  }, [config, customButtons]);

  const meta = CRATE_TYPE_META_MAP[config.CrateType];
  const effectivePreviewMode: InventoryPreviewMode =
    previewMode === 'tier-preview' && !meta.requiresTiers ? 'preview' : previewMode;

  const issues = useMemo(() => validateCrate(config, customButtons), [config, customButtons]);
  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  const handleLoadPreset = (presetId: string) => {
    const found = CRATE_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    const cloned = structuredClone(found.config);
    setConfig(cloned);
    setCustomButtons(structuredClone(found.buttons ?? {}));
    setSelectedPrizeId(cloned.Prizes[0]?.id ?? null);
    setSelectedTierId(cloned.Tiers[0]?.id ?? null);
    notify(`Loaded preset: ${found.label}`);
  };

  const handleAddPrize = () => {
    const nextNum = config.Prizes.length + 1;
    let id = String(nextNum);
    const existingIds = new Set(config.Prizes.map((p) => p.id));
    let suffix = nextNum;
    while (existingIds.has(id)) {
      suffix++;
      id = `prize_${suffix}`;
    }
    const created = createDefaultPrize(id);
    if (meta.requiresTiers && config.Tiers.length > 0) {
      created.Tiers = [config.Tiers[0].id];
    }
    setConfig((prev) => ({ ...prev, Prizes: [...prev.Prizes, created] }));
    setSelectedPrizeId(created.id);
    setSection('prizes');
  };

  const handleDuplicatePrize = (id: string) => {
    const target = config.Prizes.find((p) => p.id === id);
    if (!target) return;
    const copy = structuredClone(target);
    const existingIds = new Set(config.Prizes.map((p) => p.id));
    let n = 2;
    while (existingIds.has(`${id}_${n}`)) n++;
    copy.id = `${id}_${n}`;
    setConfig((prev) => ({ ...prev, Prizes: [...prev.Prizes, copy] }));
    setSelectedPrizeId(copy.id);
    notify(`Duplicated prize as "${copy.id}"`);
  };

  const handleDeletePrize = (id: string) => {
    setConfig((prev) => {
      const nextPrizes = prev.Prizes.filter((p) => p.id !== id);
      if (selectedPrizeId === id) {
        setSelectedPrizeId(nextPrizes[0]?.id ?? null);
      }
      return { ...prev, Prizes: nextPrizes };
    });
  };

  const handleMovePrize = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= config.Prizes.length) return;
    setConfig((prev) => {
      const next = [...prev.Prizes];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, Prizes: next };
    });
  };

  const handleReorderPrizes = (fromIdx: number, toIdx: number) => {
    setConfig((prev) => {
      const next = [...prev.Prizes];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, Prizes: next };
    });
  };

  const handleUpdatePrize = (id: string, updater: (prev: PrizeConfig) => PrizeConfig) => {
    setConfig((prev) => ({
      ...prev,
      Prizes: prev.Prizes.map((p) => (p.id === id ? updater(p) : p)),
    }));
  };

  const handleExportYaml = () => {
    const text = serializeCrateYaml(config);
    const blob = new Blob([text], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.fileName || 'Crate'}.yml`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${config.fileName || 'Crate'}.yml`);
  };

  const handleCopyYaml = () => {
    const text = serializeCrateYaml(config);
    navigator.clipboard.writeText(text);
    notify(`Copied ${config.fileName || 'Crate'}.yml to clipboard`);
  };

  const handleImportSubmit = () => {
    try {
      const parsed = parseCrateYaml(
        importText,
        importFileName.replace(/\.ya?ml$/i, '') || config.fileName || 'ImportedCrate'
      );
      setConfig(parsed);
      setSelectedPrizeId(parsed.Prizes[0]?.id ?? null);
      setSelectedTierId(parsed.Tiers[0]?.id ?? null);
      setImportOpen(false);
      setImportError(null);
      setImportText('');
      notify(`Imported ${parsed.fileName}.yml (${parsed.Prizes.length} prizes)`);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to parse crate YAML');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name.replace(/\.ya?ml$/i, ''));
    const reader = new FileReader();
    reader.onload = () => {
      setImportText(String(reader.result ?? ''));
      setImportError(null);
    };
    reader.readAsText(file);
  };

  const handleJumpToIssue = (issue: ValidationIssue) => {
    setSection(issue.section);
    if (issue.prizeId) setSelectedPrizeId(issue.prizeId);
  };

  const navItems: Array<{
    id: EditorSection;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
  }> = [
    { id: 'overview', label: 'Overview & Type', icon: <Compass size={15} />, badge: config.CrateType },
    { id: 'prizes', label: 'Prizes & Odds', icon: <Gift size={15} />, badge: config.Prizes.length },
    { id: 'preview', label: 'Preview & Buttons', icon: <Grid3X3 size={15} />, badge: `${config.Preview.Rows}r` },
    { id: 'key-hologram', label: 'Key & Hologram', icon: <KeyRound size={15} /> },
    {
      id: 'type-settings',
      label: 'Type & Settings',
      icon: <Sliders size={15} />,
      badge: meta.requiresTiers ? `${config.Tiers.length}T` : undefined,
    },
    {
      id: 'yaml',
      label: 'YAML & Validate',
      icon: <FileCode2 size={15} />,
      badge: issues.length > 0 ? issues.length : 'OK',
    },
  ];

  return (
    <div className="studio-shell">
      {/* TOP HEADER BAR */}
      <header className="studio-header">
        <div className="header-left">
          <div className="brand-mark">
            <div className="brand-cube" aria-hidden="true">
              <Box size={17} strokeWidth={2.4} />
            </div>
            <h1 className="brand-title">
              CrazyCrates Studio
              <span className="spec-tag">v5.2.0</span>
            </h1>
          </div>

          <div className="header-divider" />

          <div className="filename-control" title="Crate ID (plugins/CrazyCrates/crates/<CrateId>.yml)">
            <span className="filename-prefix">crates/</span>
            <input
              id="crate-filename-input"
              aria-label="Crate filename ID"
              className="filename-input"
              value={config.fileName}
              onChange={(e) =>
                setConfig((p) => ({ ...p, fileName: e.target.value.replace(/\s+/g, '') }))
              }
            />
            <span className="filename-suffix">.yml</span>
          </div>

          <select
            id="preset-selector"
            aria-label="Load crate preset"
            className="preset-select"
            value=""
            onChange={(e) => {
              if (e.target.value) handleLoadPreset(e.target.value);
            }}
          >
            <option value="">Load Preset…</option>
            {CRATE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                [{p.badge}] {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="header-actions">
          <button
            id="validation-status-btn"
            type="button"
            className={`status-btn ${errorCount > 0 ? 'err' : warningCount > 0 ? 'warn' : 'ok'}`}
            onClick={() => setSection('yaml')}
            title="View validation report"
          >
            {errorCount > 0 ? (
              <>
                <XCircle size={14} /> {errorCount} Error{errorCount > 1 ? 's' : ''}
              </>
            ) : warningCount > 0 ? (
              <>
                <AlertTriangle size={14} /> {warningCount} Warning{warningCount > 1 ? 's' : ''}
              </>
            ) : (
              <>
                <CheckCircle2 size={14} /> Valid YAML
              </>
            )}
          </button>

          <button
            id="open-import-btn"
            type="button"
            className="btn"
            onClick={() => setImportOpen(true)}
          >
            <Upload size={13} /> Import
          </button>

          <button
            id="copy-yaml-btn"
            type="button"
            className="btn"
            onClick={handleCopyYaml}
          >
            <Copy size={13} /> Copy
          </button>

          <button
            id="export-yaml-btn"
            type="button"
            className="btn btn-primary"
            onClick={handleExportYaml}
          >
            <Download size={13} /> Export .yml
          </button>

          <button
            id="toggle-preview-pane-btn"
            type="button"
            className="btn btn-icon"
            onClick={() => setShowPreviewPane((v) => !v)}
            title={showPreviewPane ? 'Hide Minecraft Preview' : 'Show Minecraft Preview'}
          >
            {showPreviewPane ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
          </button>
        </div>
      </header>

      {/* MAIN STUDIO WORKSPACE */}
      <div className={`studio-body ${showPreviewPane ? '' : 'preview-collapsed'}`}>
        {/* LEFT NAVIGATION RAIL */}
        <nav className="nav-rail" aria-label="Editor Sections">
          <div className="nav-section-label">Configuration</div>
          {navItems.map((item) => (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              type="button"
              className={`nav-item ${section === item.id ? 'active' : ''}`}
              onClick={() => setSection(item.id)}
            >
              <span className="nav-item-left">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && <span className="nav-badge">{item.badge}</span>}
            </button>
          ))}

          <div className="nav-footer-card">
            <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
              Auto-Permissions
            </div>
            <div className="nav-footer-row">
              <span>Open</span>
              <span className="nav-footer-val" title={`crazycrates.open.${config.fileName}`}>
                .open.{config.fileName || '?'}
              </span>
            </div>
            {meta.supportsRespin && config.Settings.Rewards.PermissionToggle && (
              <div className="nav-footer-row">
                <span>Respin</span>
                <span className="nav-footer-val">
                  1..{config.Settings.Rewards.PermissionMaxCap}
                </span>
              </div>
            )}
            <div className="nav-footer-row">
              <span>Virtual GUI</span>
              <span className="nav-footer-val">{meta.virtualGui ? 'Yes' : 'Preview Only'}</span>
            </div>
          </div>
        </nav>

        {/* CENTER EDITOR PANEL */}
        <main className="editor-pane">
          {section === 'overview' && (
            <OverviewEditor
              config={config}
              onChange={setConfig}
              onSwitchToMainMenuPreview={() => {
                setShowPreviewPane(true);
                setPreviewMode('main-menu');
              }}
            />
          )}

          {section === 'prizes' && (
            <PrizesEditor
              config={config}
              selectedPrizeId={selectedPrizeId}
              onSelectPrize={setSelectedPrizeId}
              onAddPrize={handleAddPrize}
              onDuplicatePrize={handleDuplicatePrize}
              onDeletePrize={handleDeletePrize}
              onMovePrize={handleMovePrize}
              onUpdatePrize={handleUpdatePrize}
            />
          )}

          {section === 'preview' && (
            <PreviewButtonsEditor
              config={config}
              customButtons={customButtons}
              onChange={setConfig}
              onUpdateButtonFile={(key, btn) =>
                setCustomButtons((prev) => ({ ...prev, [key]: btn }))
              }
              onDeleteButtonFile={(key) =>
                setCustomButtons((prev) => {
                  const next = { ...prev };
                  delete next[key];
                  return next;
                })
              }
              onNotify={notify}
            />
          )}

          {section === 'key-hologram' && (
            <KeyHologramEditor config={config} onChange={setConfig} />
          )}

          {section === 'type-settings' && (
            <TypeSettingsEditor
              config={config}
              selectedTierId={selectedTierId}
              onSelectTier={setSelectedTierId}
              onChange={setConfig}
              onOpenTierPreview={() => {
                setShowPreviewPane(true);
                setPreviewMode('tier-preview');
              }}
            />
          )}

          {section === 'yaml' && (
            <YamlEditorView
              config={config}
              customButtons={customButtons}
              issues={issues}
              onApplyConfig={(next) => {
                setConfig(next);
                setSelectedPrizeId(next.Prizes[0]?.id ?? null);
                setSelectedTierId(next.Tiers[0]?.id ?? null);
              }}
              onJumpToIssue={handleJumpToIssue}
              onNotify={notify}
            />
          )}
        </main>

        {/* RIGHT INTERACTIVE MINECRAFT INVENTORY PREVIEW */}
        {showPreviewPane && (
          <MinecraftInventory
            config={config}
            customButtons={customButtons}
            selectedPrizeId={selectedPrizeId}
            selectedTierId={selectedTierId}
            mode={effectivePreviewMode}
            onModeChange={setPreviewMode}
            onSelectPrize={(prizeId) => {
              setSelectedPrizeId(prizeId);
              setSection('prizes');
            }}
            onAddPrize={handleAddPrize}
            onReorderPrizes={handleReorderPrizes}
            onUpdateMainSlot={(slot) => {
              setConfig((prev) => ({ ...prev, InGUI: true, Slot: slot }));
              notify(`Placed crate at /crates Main Menu slot #${slot}`);
            }}
            onUpdateTierSlot={(tierId, slot) => {
              setConfig((prev) => ({
                ...prev,
                Tiers: prev.Tiers.map((t) => (t.id === tierId ? { ...t, Slot: slot } : t)),
              }));
              notify(`Moved tier "${tierId}" to slot #${slot}`);
            }}
            onSelectTier={(tierId) => setSelectedTierId(tierId)}
            onJumpToSection={setSection}
          />
        )}
      </div>

      {/* IMPORT YAML MODAL */}
      {importOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-modal-title"
          onClick={() => setImportOpen(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3 id="import-modal-title">Import CrazyCrates YAML</h3>
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                onClick={() => setImportOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                Upload an existing <code>crates/&lt;CrateId&gt;.yml</code> file or paste YAML directly. Supports both modern v5.2.0 and legacy CrazyCrates formats (including legacy string <code>Items</code>, <code>ChestLines</code>, and <code>Prizes.*.Lore</code>).
              </p>

              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".yml,.yaml,.txt"
                  style={{ display: 'none' }}
                  onChange={handleFileUpload}
                />
                <button
                  type="button"
                  className="btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={13} /> Choose .yml File
                </button>
                <input
                  className="input input-mono"
                  placeholder="Crate filename ID (e.g. VoteCrate)"
                  value={importFileName}
                  onChange={(e) => setImportFileName(e.target.value)}
                />
              </div>

              {importError && (
                <div
                  className="callout callout-warn"
                  style={{
                    background: 'var(--accent-danger-soft)',
                    borderColor: 'var(--accent-danger)',
                    color: '#f38888',
                  }}
                >
                  {importError}
                </div>
              )}

              <textarea
                id="import-yaml-textarea"
                className="yaml-textarea"
                style={{ minHeight: 260 }}
                placeholder={'Crate:\n  CrateType: "CSGO"\n  PhysicalKey:\n    Name: "<gold>My Key"\n    Item: "tripwire_hook"\n  Prizes:\n    "1":\n      DisplayName: "<aqua>Diamond"\n      DisplayItem: "diamond"\n      Weight: 50'}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
              />
            </div>
            <div className="modal-foot">
              <button type="button" className="btn" onClick={() => setImportOpen(false)}>
                Cancel
              </button>
              <button
                id="confirm-import-btn"
                type="button"
                className="btn btn-primary"
                disabled={!importText.trim()}
                onClick={handleImportSubmit}
              >
                Import Crate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={15} color="#38be80" />
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
