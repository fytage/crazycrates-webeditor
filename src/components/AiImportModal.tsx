import React, { useState } from 'react';
import {
  Sparkles,
  X,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  Check,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import type { CrateConfig, PrizeConfig } from '../types/crate';
import {
  GEMINI_MODELS,
  generatePrizesWithGemini,
  type TargetPluginHint,
} from '../utils/geminiImporter';
import { MinecraftItemIcon } from './MinecraftItemIcon';
import { MiniMessageText } from './MiniMessageText';

const API_KEY_STORAGE = 'crazycrates_gemini_api_key';
const MODEL_STORAGE = 'crazycrates_gemini_model';

interface AiImportModalProps {
  config: CrateConfig;
  onClose: () => void;
  onImportPrizes: (prizes: PrizeConfig[], mode: 'append' | 'replace') => void;
}

const EXAMPLE_PROMPT = `Owner list example:
- Inferno Cleaver (ExecutableItems id: inferno_cleaver) - 2% mythic sword
- Skyline Grappling Hook (EI: grappling_hook) - 8%
- MMOItems SWORD DRAGON_SLAYER - 3% legendary
- ItemsAdder mypack:royal_crown cosmetic hat - 10%
- $5,000 to $15,000 money - 35%
- 2x Crate Keys - 20%
- VIP Rank (LuckPerms group vip) - 2%`;

export const AiImportModal: React.FC<AiImportModalProps> = ({
  config,
  onClose,
  onImportPrizes,
}) => {
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem(API_KEY_STORAGE) ?? '');
  const [rememberKey, setRememberKey] = useState<boolean>(
    () => Boolean(localStorage.getItem(API_KEY_STORAGE))
  );
  const [showKey, setShowKey] = useState(false);

  const [modelPreset, setModelPreset] = useState<string>(
    () => localStorage.getItem(MODEL_STORAGE) ?? 'gemini-3.8-flash'
  );
  const [customModel, setCustomModel] = useState('');
  const [pluginHint, setPluginHint] = useState<TargetPluginHint>('auto');
  const [styleMiniMessage, setStyleMiniMessage] = useState(true);
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');

  const [rawInput, setRawInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [generated, setGenerated] = useState<PrizeConfig[] | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const effectiveModel = modelPreset === 'custom' ? customModel.trim() : modelPreset;

  const handleGenerate = async () => {
    setError(null);
    if (rememberKey && apiKey.trim()) {
      localStorage.setItem(API_KEY_STORAGE, apiKey.trim());
    } else {
      localStorage.removeItem(API_KEY_STORAGE);
    }
    if (effectiveModel) {
      localStorage.setItem(MODEL_STORAGE, effectiveModel);
    }

    setLoading(true);
    try {
      const prizes = await generatePrizesWithGemini({
        apiKey,
        model: effectiveModel,
        rawInput,
        pluginHint,
        crate: config,
        styleWithMiniMessage: styleMiniMessage,
      });
      setGenerated(prizes);
      setSelectedIds(new Set(prizes.map((p) => p.id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate prizes.');
    } finally {
      setLoading(false);
    }
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleConfirmImport = () => {
    if (!generated) return;
    const picked = generated.filter((p) => selectedIds.has(p.id));
    if (picked.length === 0) return;
    onImportPrizes(picked, importMode);
    onClose();
  };

  const totalGeneratedWeight = generated
    ? generated.reduce((sum, p) => sum + (selectedIds.has(p.id) ? p.Weight : 0), 0)
    : 0;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-import-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 id="ai-import-title">
            <Sparkles size={17} color="#e5ad43" /> AI Prize Importer (Gemini)
          </h3>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {!generated ? (
            <>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                Paste any messy list of rewards from your server owner or Discord. Gemini converts it straight into command-based CrazyCrates v5.2.0 prizes with MiniMessage styling, matching Minecraft icons, and balanced weights.
              </p>

              {/* API Key & Model Row */}
              <div className="field-grid">
                <div className="field">
                  <label className="field-label" htmlFor="gemini-api-key">
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <KeyRound size={12} /> Your Gemini API Key
                    </span>
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: 'var(--accent-primary)', fontSize: 11.5, textDecoration: 'none' }}
                    >
                      Get key →
                    </a>
                  </label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      id="gemini-api-key"
                      type={showKey ? 'text' : 'password'}
                      className="input input-mono"
                      placeholder="AIza..."
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-icon"
                      onClick={() => setShowKey((v) => !v)}
                      title={showKey ? 'Hide key' : 'Show key'}
                    >
                      {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11.5,
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={rememberKey}
                      onChange={(e) => setRememberKey(e.target.checked)}
                    />
                    Remember key in browser localStorage (sent directly to Google Gemini API only)
                  </label>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="gemini-model-select">
                    Gemini Model
                  </label>
                  <select
                    id="gemini-model-select"
                    className="select"
                    value={modelPreset}
                    onChange={(e) => setModelPreset(e.target.value)}
                  >
                    {GEMINI_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label} — {m.note}
                      </option>
                    ))}
                    <option value="custom">Custom model ID…</option>
                  </select>
                  {modelPreset === 'custom' && (
                    <input
                      className="input input-mono"
                      placeholder="e.g. gemini-3.8-flash"
                      value={customModel}
                      onChange={(e) => setCustomModel(e.target.value)}
                    />
                  )}
                </div>
              </div>

              {/* Plugin Format Target */}
              <div className="field">
                <span className="field-label">Reward Command Format</span>
                <div className="cmd-preset-bar">
                  {(
                    [
                      ['auto', 'Auto-detect'],
                      ['executableitems', 'ExecutableItems (ei give)'],
                      ['mmoitems', 'MMOItems (mmoitems give)'],
                      ['itemsadder', 'ItemsAdder (iagive)'],
                      ['vanilla', 'Vanilla / Eco'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`cmd-preset-chip ${pluginHint === val ? 'active' : ''}`}
                      onClick={() => setPluginHint(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Raw Input Area */}
              <div className="field">
                <div className="field-label">
                  <span>Paste Item List</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ height: 24, fontSize: 11.5 }}
                    onClick={() => setRawInput(EXAMPLE_PROMPT)}
                  >
                    Insert Example List
                  </button>
                </div>
                <textarea
                  id="ai-raw-list-input"
                  className="textarea"
                  style={{ minHeight: 200 }}
                  placeholder={EXAMPLE_PROMPT}
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={styleMiniMessage}
                    onChange={(e) => setStyleMiniMessage(e.target.checked)}
                  />
                  Auto-style names &amp; lore with MiniMessage
                </label>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>Import mode:</span>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="aiImportMode"
                      checked={importMode === 'append'}
                      onChange={() => setImportMode('append')}
                    />
                    Append
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="aiImportMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                    />
                    Replace crate prizes
                  </label>
                </div>
              </div>

              {error && (
                <div
                  className="callout callout-warn"
                  style={{
                    background: 'var(--accent-danger-soft)',
                    borderColor: 'var(--accent-danger)',
                    color: '#f48c8c',
                  }}
                >
                  {error}
                </div>
              )}
            </>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong style={{ fontSize: 14 }}>
                    Generated {generated.length} prizes — review before adding
                  </strong>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Click any row to toggle inclusion. Mode: <strong>{importMode}</strong>.
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setGenerated(null)}
                >
                  <RotateCcw size={12} /> Back to Prompt
                </button>
              </div>

              <div className="ai-preview-list">
                {generated.map((p) => {
                  const checked = selectedIds.has(p.id);
                  const pct =
                    totalGeneratedWeight > 0 && checked
                      ? ((p.Weight / totalGeneratedWeight) * 100).toFixed(1)
                      : '0.0';
                  return (
                    <div
                      key={p.id}
                      className={`ai-preview-item ${checked ? 'selected' : ''}`}
                      onClick={() => toggleSelected(p.id)}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelected(p.id)}
                        onClick={(e) => e.stopPropagation()}
                        style={{ marginTop: 4 }}
                      />
                      <div style={{ width: 32, height: 32, flexShrink: 0 }}>
                        <MinecraftItemIcon
                          material={p.DisplayItem}
                          amount={p.DisplayAmount}
                          glowing={p.Glowing === 'add_glow'}
                        />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                          <span style={{ fontWeight: 600, fontSize: 13.5 }}>
                            <MiniMessageText text={p.DisplayName} />
                          </span>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: 'var(--accent-gold)' }}>
                            w:{p.Weight} ({pct}%)
                          </span>
                        </div>
                        <div
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: 11.5,
                            color: '#7ee8b5',
                            marginTop: 3,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5,
                            wordBreak: 'break-all',
                          }}
                        >
                          <Terminal size={11} style={{ flexShrink: 0 }} />
                          {p.Commands.join(' ; ') || '(no command)'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="modal-foot">
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Model: <code style={{ fontFamily: 'var(--font-mono)' }}>{effectiveModel || 'unset'}</code>
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            {!generated ? (
              <button
                id="ai-generate-btn"
                type="button"
                className="btn btn-primary"
                disabled={loading || !apiKey.trim() || !rawInput.trim()}
                onClick={handleGenerate}
              >
                {loading ? (
                  <>
                    <Loader2 size={14} className="spin-icon" /> Generating…
                  </>
                ) : (
                  <>
                    <Sparkles size={14} /> Generate Prizes
                  </>
                )}
              </button>
            ) : (
              <button
                id="ai-confirm-import-btn"
                type="button"
                className="btn btn-primary"
                disabled={selectedIds.size === 0}
                onClick={handleConfirmImport}
              >
                <Check size={14} /> Add {selectedIds.size} Prize{selectedIds.size !== 1 ? 's' : ''}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
