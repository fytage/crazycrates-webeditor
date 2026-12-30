import React, { useState } from 'react';
import {
  Copy,
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import type {
  CrateConfig,
  CustomButtonFile,
  ValidationIssue,
} from '../types/crate';
import { parseCrateYaml, serializeButtonYaml, serializeCrateYaml } from '../utils/yamlEngine';

interface YamlEditorViewProps {
  config: CrateConfig;
  customButtons: Record<string, CustomButtonFile>;
  issues: ValidationIssue[];
  onApplyConfig: (next: CrateConfig) => void;
  onJumpToIssue: (issue: ValidationIssue) => void;
  onNotify: (msg: string) => void;
}

export const YamlEditorView: React.FC<YamlEditorViewProps> = ({
  config,
  customButtons,
  issues,
  onApplyConfig,
  onJumpToIssue,
  onNotify,
}) => {
  const generatedYaml = serializeCrateYaml(config);
  const [draft, setDraft] = useState(generatedYaml);
  const [dirty, setDirty] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const displayedYaml = dirty ? draft : generatedYaml;

  const handleApply = () => {
    try {
      const parsed = parseCrateYaml(draft, config.fileName);
      onApplyConfig(parsed);
      setDirty(false);
      setParseError(null);
      onNotify('Applied YAML edits to visual editor');
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Invalid YAML syntax');
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedYaml);
    onNotify(`Copied ${config.fileName || 'Crate'}.yml to clipboard`);
  };

  const handleDownload = () => {
    const blob = new Blob([generatedYaml], { type: 'text/yaml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.fileName || 'Crate'}.yml`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Downloaded ${config.fileName || 'Crate'}.yml`);
  };

  const buttonFiles = Object.values(customButtons);

  return (
    <div className="editor-container" style={{ maxWidth: 920 }}>
      <div className="pane-header">
        <div>
          <h2>YAML Source & Validation</h2>
          <p>
            Clean CrazyCrates v5.2.0 YAML generated in real time. Edit directly and apply back to the visual editor, or export to{' '}
            <code style={{ fontFamily: 'var(--font-mono)' }}>plugins/CrazyCrates/crates/{config.fileName || 'Crate'}.yml</code>.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn" onClick={handleCopy}>
            <Copy size={13} /> Copy YAML
          </button>
          <button type="button" className="btn btn-primary" onClick={handleDownload}>
            <Download size={13} /> Download .yml
          </button>
        </div>
      </div>

      {/* Validation Report */}
      <section className="section-card">
        <div className="section-card-header">
          <h3 className="section-card-title">
            {issues.length === 0 ? (
              <>
                <CheckCircle2 size={15} color="#38be80" /> Validation Passed
              </>
            ) : (
              <>
                <AlertTriangle size={15} color="#e0a83e" /> Validation Report ({issues.length})
              </>
            )}
          </h3>
          <span className="spec-tag">CrazyCrates v5.2.0 Rules</span>
        </div>

        {issues.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            All hard load requirements, prize weights, MiniMessage checks, and crate-type constraints look good.
          </div>
        ) : (
          <div className="issue-list">
            {issues.map((issue, idx) => (
              <button
                key={idx}
                type="button"
                className={`issue-item ${issue.severity}`}
                onClick={() => onJumpToIssue(issue)}
              >
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  {issue.severity === 'error' ? (
                    <XCircle size={15} color="#de5656" style={{ flexShrink: 0, marginTop: 2 }} />
                  ) : (
                    <AlertTriangle size={15} color="#e0a83e" style={{ flexShrink: 0, marginTop: 2 }} />
                  )}
                  <div>
                    <div>{issue.message}</div>
                    <div className="issue-field">{issue.field}</div>
                  </div>
                </div>
                <span className="spec-tag">Fix →</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Bi-Directional YAML Editor */}
      <section className="section-card">
        <div className="section-card-header">
          <div>
            <h3 className="section-card-title">
              plugins/CrazyCrates/crates/{config.fileName || 'Crate'}.yml
            </h3>
            <p className="section-card-sub">
              Legacy aliases (<code>ChestLines</code>, <code>Prizes.*.Lore</code>, legacy string <code>Items</code>) are supported when applying or importing YAML and exported cleanly in modern format.
            </p>
          </div>
          {dirty && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setDraft(generatedYaml);
                  setDirty(false);
                  setParseError(null);
                }}
              >
                Revert
              </button>
              <button type="button" className="btn btn-sm btn-primary" onClick={handleApply}>
                <RefreshCw size={12} /> Apply YAML Changes
              </button>
            </div>
          )}
        </div>

        {parseError && (
          <div className="callout callout-warn" style={{ borderColor: 'var(--accent-danger)', color: '#f38888', background: 'var(--accent-danger-soft)' }}>
            <strong>YAML Parse Error:</strong> {parseError}
          </div>
        )}

        <textarea
          id="live-yaml-editor"
          className="yaml-textarea"
          spellCheck={false}
          value={displayedYaml}
          onChange={(e) => {
            setDraft(e.target.value);
            setDirty(true);
          }}
        />
      </section>

      {/* Companion Custom Buttons Export */}
      {buttonFiles.length > 0 && (
        <section className="section-card">
          <h3 className="section-card-title">Companion Custom Button Files</h3>
          {buttonFiles.map((btn) => {
            const btnYaml = serializeButtonYaml(btn);
            return (
              <div key={btn.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="spec-tag">plugins/CrazyCrates/buttons/{btn.key}.yml</span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      navigator.clipboard.writeText(btnYaml);
                      onNotify(`Copied buttons/${btn.key}.yml`);
                    }}
                  >
                    <Copy size={12} /> Copy
                  </button>
                </div>
                <pre
                  style={{
                    margin: 0,
                    padding: 12,
                    background: '#0d0f12',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    overflowX: 'auto',
                  }}
                >
                  {btnYaml}
                </pre>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
};
