import React, { useId, useState } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown, Palette, ChevronDown, ChevronRight } from 'lucide-react';
import {
  COMMON_MATERIALS,
  DATA_COMPONENTS,
  ENCHANTMENTS,
  POTION_EFFECTS,
  type PotionEffectConfig,
} from '../types/crate';
import { MinecraftItemIcon } from './MinecraftItemIcon';
import { MiniMessageText } from './MiniMessageText';

const QUICK_MM_TAGS: Array<{ label: string; tag: string; color?: string }> = [
  { label: 'Bold', tag: '<bold>' },
  { label: 'Italic', tag: '<italic>' },
  { label: 'Reset', tag: '<reset>' },
  { label: 'Gold', tag: '<gold>', color: '#FFAA00' },
  { label: 'Yellow', tag: '<yellow>', color: '#FFFF55' },
  { label: 'Green', tag: '<green>', color: '#55FF55' },
  { label: 'Aqua', tag: '<aqua>', color: '#55FFFF' },
  { label: 'Red', tag: '<red>', color: '#FF5555' },
  { label: 'Gray', tag: '<gray>', color: '#AAAAAA' },
  { label: 'White', tag: '<white>', color: '#FFFFFF' },
  { label: 'Gradient', tag: '<gradient:#f59e0b:#fde047></gradient>' },
];

export const CollapsibleCard: React.FC<{
  title: string;
  subtitle?: string;
  badge?: string | number;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, subtitle, badge, icon, defaultOpen = false, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="accordion-card">
      <button
        type="button"
        className="accordion-trigger"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <div className="accordion-title-group">
          {open ? <ChevronDown size={16} color="var(--text-muted)" /> : <ChevronRight size={16} color="var(--text-muted)" />}
          {icon}
          <div>
            <div className="accordion-title">{title}</div>
            {subtitle && <div className="accordion-sub">{subtitle}</div>}
          </div>
        </div>
        {badge !== undefined && badge !== '' && badge !== 0 && (
          <span className="spec-tag">{badge}</span>
        )}
      </button>
      {open && <div className="accordion-body">{children}</div>}
    </div>
  );
};

export const ToggleField: React.FC<{
  title: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  id?: string;
}> = ({ title, description, checked, onChange, id }) => (
  <div className="toggle-row">
    <div className="toggle-info">
      <span className="toggle-title">{title}</span>
      {description && <span className="toggle-desc">{description}</span>}
    </div>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      className={`switch ${checked ? 'on' : ''}`}
      onClick={() => onChange(!checked)}
    />
  </div>
);

export const MaterialInput: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  hint?: string;
  placeholder?: string;
  id?: string;
}> = ({ label, value, onChange, hint, placeholder = 'diamond', id }) => {
  const listId = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        <span>{label}</span>
      </label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div
          style={{
            width: 36,
            height: 36,
            flexShrink: 0,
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
          <MinecraftItemIcon material={value || 'stone'} />
        </div>
        <input
          id={id}
          list={listId}
          className="input input-mono"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value.toLowerCase())}
        />
        <datalist id={listId}>
          {COMMON_MATERIALS.map((mat) => (
            <option key={mat} value={mat} />
          ))}
        </datalist>
      </div>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
};

export const MiniMessageField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholders?: readonly string[];
  previewPlaceholders?: Record<string, string | number>;
  hint?: string;
  placeholder?: string;
  id?: string;
}> = ({
  label,
  value,
  onChange,
  placeholders,
  previewPlaceholders,
  hint,
  placeholder,
  id,
}) => {
  const [showPalette, setShowPalette] = useState(false);

  return (
    <div className="field">
      <div className="field-label">
        <label htmlFor={id}>{label}</label>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ height: 22, padding: '0 7px', fontSize: 11.5 }}
          onClick={() => setShowPalette((v) => !v)}
        >
          <Palette size={12} /> {showPalette ? 'Hide Tags' : 'Colors & Tags'}
        </button>
      </div>
      <input
        id={id}
        className="input input-mono"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {showPalette && (
        <div className="chip-row">
          {QUICK_MM_TAGS.map((t) => (
            <button
              key={t.label}
              type="button"
              className="chip"
              onClick={() => onChange(value + t.tag)}
              title={`Insert ${t.tag}`}
            >
              {t.color && <span className="chip-swatch" style={{ background: t.color }} />}
              {t.label}
            </button>
          ))}
          {placeholders?.map((ph) => (
            <button
              key={ph}
              type="button"
              className="chip"
              style={{ color: '#f2c464', borderColor: 'rgba(229,173,67,0.35)' }}
              onClick={() => onChange(value + ph)}
              title={`Insert placeholder ${ph}`}
            >
              {ph}
            </button>
          ))}
        </div>
      )}
      {value && (
        <div className="mm-preview-bar">
          <MiniMessageText text={value} placeholders={previewPlaceholders} />
        </div>
      )}
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
};

/** Fast, clean multi-line editor where 1 line = 1 list entry */
export const MultiLineListEditor: React.FC<{
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  placeholders?: readonly string[];
  hint?: string;
  rows?: number;
  mono?: boolean;
}> = ({
  label,
  items,
  onChange,
  placeholder,
  placeholders,
  hint,
  rows = 4,
  mono = true,
}) => {
  const joined = items.join('\n');

  const handleTextChange = (raw: string) => {
    if (raw === '') {
      onChange([]);
    } else {
      onChange(raw.split('\n'));
    }
  };

  return (
    <div className="field">
      <div className="field-label">
        <span>{label}</span>
        <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
          1 line per entry ({items.length})
        </span>
      </div>
      <textarea
        className={`textarea ${mono ? 'textarea-mono' : ''}`}
        rows={rows}
        value={joined}
        placeholder={placeholder}
        onChange={(e) => handleTextChange(e.target.value)}
      />
      {placeholders && placeholders.length > 0 && (
        <div className="chip-row">
          {placeholders.map((ph) => (
            <button
              key={ph}
              type="button"
              className="chip"
              style={{ color: '#f2c464', borderColor: 'rgba(229,173,67,0.35)' }}
              onClick={() => {
                if (items.length === 0) onChange([ph]);
                else {
                  const next = [...items];
                  next[next.length - 1] = next[next.length - 1] + ph;
                  onChange(next);
                }
              }}
              title={`Append ${ph} to last line`}
            >
              {ph}
            </button>
          ))}
        </div>
      )}
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
};

export const StringListEditor: React.FC<{
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  addLabel?: string;
  placeholder?: string;
  placeholders?: readonly string[];
  showMiniMessagePreview?: boolean;
  hint?: string;
}> = ({
  label,
  items,
  onChange,
  addLabel = 'Add Line',
  placeholder = '<gray>Line text...',
  placeholders,
  showMiniMessagePreview = false,
  hint,
}) => {
  const updateAt = (idx: number, val: string) => {
    const next = [...items];
    next[idx] = val;
    onChange(next);
  };
  const removeAt = (idx: number) => onChange(items.filter((_, i) => i !== idx));
  const moveAt = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  return (
    <div className="field">
      <div className="field-label">
        <span>{label}</span>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => onChange([...items, ''])}
        >
          <Plus size={12} /> {addLabel}
        </button>
      </div>
      {hint && <span className="field-hint">{hint}</span>}

      {placeholders && placeholders.length > 0 && (
        <div className="chip-row" style={{ marginBottom: 3 }}>
          {placeholders.map((ph) => (
            <button
              key={ph}
              type="button"
              className="chip"
              style={{ color: '#f2c464', borderColor: 'rgba(229,173,67,0.35)' }}
              onClick={() => {
                if (items.length === 0) onChange([ph]);
                else updateAt(items.length - 1, items[items.length - 1] + ph);
              }}
              title={`Append ${ph} to last line`}
            >
              {ph}
            </button>
          ))}
        </div>
      )}

      <div className="string-list">
        {items.length === 0 && (
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '3px 0' }}>
            No entries yet.
          </div>
        )}
        {items.map((line, idx) => (
          <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div className="string-list-row">
              <input
                className="input input-mono"
                value={line}
                placeholder={placeholder}
                onChange={(e) => updateAt(idx, e.target.value)}
              />
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                disabled={idx === 0}
                onClick={() => moveAt(idx, -1)}
                title="Move up"
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                disabled={idx === items.length - 1}
                onClick={() => moveAt(idx, 1)}
                title="Move down"
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                className="btn btn-icon btn-danger"
                onClick={() => removeAt(idx)}
                title="Remove"
              >
                <Trash2 size={13} />
              </button>
            </div>
            {showMiniMessagePreview && line && (
              <div className="mm-preview-bar" style={{ marginTop: 0 }}>
                <MiniMessageText text={line} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const ComponentChipsPicker: React.FC<{
  label: string;
  selected: string[];
  onChange: (next: string[]) => void;
  hint?: string;
}> = ({ label, selected, onChange, hint }) => {
  const toggle = (comp: string) => {
    if (selected.includes(comp)) {
      onChange(selected.filter((c) => c !== comp));
    } else {
      onChange([...selected, comp]);
    }
  };
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      {hint && <span className="field-hint">{hint}</span>}
      <div className="chip-row">
        {DATA_COMPONENTS.map((comp) => {
          const active = selected.includes(comp);
          return (
            <button
              key={comp}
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
              onClick={() => toggle(comp)}
            >
              {comp}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const EnchantmentStringListEditor: React.FC<{
  label: string;
  entries: string[];
  onChange: (next: string[]) => void;
}> = ({ label, entries, onChange }) => {
  const listId = useId();
  const parsed = entries.map((e) => {
    const [name, lvl] = e.split(':');
    return { name: name ?? '', level: Number(lvl) || 1 };
  });

  const emit = (arr: Array<{ name: string; level: number }>) =>
    onChange(arr.map((a) => `${a.name}:${a.level}`));

  return (
    <div className="field">
      <div className="field-label">
        <span>{label}</span>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => emit([...parsed, { name: 'unbreaking', level: 3 }])}
        >
          <Plus size={12} /> Add Enchant
        </button>
      </div>
      <datalist id={listId}>
        {ENCHANTMENTS.map((e) => (
          <option key={e} value={e} />
        ))}
      </datalist>
      <div className="string-list">
        {parsed.length === 0 && (
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No enchantments.</span>
        )}
        {parsed.map((item, idx) => (
          <div key={idx} className="string-list-row">
            <input
              list={listId}
              className="input input-mono"
              value={item.name}
              placeholder="sharpness"
              onChange={(e) => {
                const next = [...parsed];
                next[idx] = { ...item, name: e.target.value.toLowerCase() };
                emit(next);
              }}
            />
            <input
              type="number"
              min={1}
              max={255}
              className="input input-mono"
              style={{ width: 82 }}
              value={item.level}
              onChange={(e) => {
                const next = [...parsed];
                next[idx] = { ...item, level: Math.max(1, Number(e.target.value) || 1) };
                emit(next);
              }}
            />
            <button
              type="button"
              className="btn btn-icon btn-danger"
              onClick={() => emit(parsed.filter((_, i) => i !== idx))}
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const PotionListEditor: React.FC<{
  label: string;
  potions: PotionEffectConfig[];
  onChange: (next: PotionEffectConfig[]) => void;
}> = ({ label, potions, onChange }) => {
  const listId = useId();
  const updateAt = (idx: number, patch: Partial<PotionEffectConfig>) => {
    const next = [...potions];
    next[idx] = { ...next[idx], ...patch };
    onChange(next);
  };

  return (
    <div className="field">
      <div className="field-label">
        <span>{label}</span>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() =>
            onChange([
              ...potions,
              {
                id: `effect_${potions.length + 1}`,
                type: 'strength',
                duration: 30,
                level: 1,
                style: { icon: true, ambient: false, particles: true },
              },
            ])
          }
        >
          <Plus size={12} /> Add Effect
        </button>
      </div>
      <datalist id={listId}>
        {POTION_EFFECTS.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>
      {potions.length === 0 && (
        <span className="field-hint">Applies to potion, splash_potion, lingering_potion, or tipped_arrow.</span>
      )}
      <div className="string-list">
        {potions.map((pot, idx) => (
          <div
            key={idx}
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                list={listId}
                className="input input-mono"
                value={pot.type}
                placeholder="strength"
                onChange={(e) =>
                  updateAt(idx, { type: e.target.value.toLowerCase(), id: e.target.value.toLowerCase() })
                }
              />
              <input
                type="number"
                min={1}
                className="input input-mono"
                style={{ width: 92 }}
                value={pot.duration}
                title="Duration in seconds"
                onChange={(e) => updateAt(idx, { duration: Math.max(1, Number(e.target.value) || 1) })}
              />
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>sec</span>
              <input
                type="number"
                min={1}
                max={255}
                className="input input-mono"
                style={{ width: 68 }}
                value={pot.level}
                title="Level"
                onChange={(e) => updateAt(idx, { level: Math.max(1, Number(e.target.value) || 1) })}
              />
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>lvl</span>
              <button
                type="button"
                className="btn btn-icon btn-danger"
                onClick={() => onChange(potions.filter((_, i) => i !== idx))}
              >
                <Trash2 size={13} />
              </button>
            </div>
            <div style={{ display: 'flex', gap: 14, fontSize: 12, color: 'var(--text-secondary)' }}>
              {(['icon', 'ambient', 'particles'] as const).map((flag) => (
                <label key={flag} style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={pot.style[flag]}
                    onChange={(e) =>
                      updateAt(idx, { style: { ...pot.style, [flag]: e.target.checked } })
                    }
                  />
                  {flag}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
