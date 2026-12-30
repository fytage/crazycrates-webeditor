export interface MiniMessageSegment {
  text: string;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  underlined?: boolean;
  strikethrough?: boolean;
  obfuscated?: boolean;
}

export const MC_NAMED_COLORS: Record<string, string> = {
  black: '#000000',
  dark_blue: '#0000AA',
  dark_green: '#00AA00',
  dark_aqua: '#00AAAA',
  dark_red: '#AA0000',
  dark_purple: '#AA00AA',
  gold: '#FFAA00',
  gray: '#AAAAAA',
  grey: '#AAAAAA',
  dark_gray: '#555555',
  dark_grey: '#555555',
  blue: '#5555FF',
  green: '#55FF55',
  aqua: '#55FFFF',
  red: '#FF5555',
  light_purple: '#FF55FF',
  yellow: '#FFFF55',
  white: '#FFFFFF',
};

interface TextStyleState {
  color?: string;
  bold?: boolean;
  italic?: boolean;
  underlined?: boolean;
  strikethrough?: boolean;
  obfuscated?: boolean;
}

interface GradientFrame {
  colors: [number, number, number][];
  phase: number;
  isRainbow?: boolean;
  buffer: Array<{ char: string; style: TextStyleState }>;
}

function parseColor(raw: string): string | undefined {
  const cleaned = raw.trim().toLowerCase();
  if (MC_NAMED_COLORS[cleaned]) return MC_NAMED_COLORS[cleaned];
  if (/^#[0-9a-f]{6}$/i.test(cleaned)) return cleaned.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(cleaned)) {
    const r = cleaned[1];
    const g = cleaned[2];
    const b = cleaned[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return undefined;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function interpolateGradient(
  colors: [number, number, number][],
  t: number
): string {
  if (colors.length === 0) return '#FFFFFF';
  if (colors.length === 1) return rgbToHex(colors[0][0], colors[0][1], colors[0][2]);
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (colors.length - 1);
  const idx = Math.min(colors.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const c1 = colors[idx];
  const c2 = colors[idx + 1];
  return rgbToHex(
    c1[0] + (c2[0] - c1[0]) * frac,
    c1[1] + (c2[1] - c1[1]) * frac,
    c1[2] + (c2[2] - c1[2]) * frac
  );
}

function flushGradient(frame: GradientFrame, out: MiniMessageSegment[]) {
  const len = frame.buffer.length;
  if (len === 0) return;
  for (let i = 0; i < len; i++) {
    const item = frame.buffer[i];
    const t = len === 1 ? 0 : i / (len - 1);
    const color = frame.isRainbow
      ? hslToHex((t + frame.phase) * 360, 0.9, 0.6)
      : interpolateGradient(frame.colors, (t + frame.phase) % 1.0001);
    out.push({
      text: item.char,
      ...item.style,
      color,
    });
  }
}

export function parseMiniMessage(
  input: string,
  defaultColor = '#FFFFFF',
  defaultItalic = false
): MiniMessageSegment[] {
  if (!input) return [];

  const segments: MiniMessageSegment[] = [];
  let state: TextStyleState = { color: defaultColor, italic: defaultItalic };
  let activeGradient: GradientFrame | null = null;

  const pushText = (text: string) => {
    if (!text) return;
    if (activeGradient) {
      for (const ch of text) {
        activeGradient.buffer.push({ char: ch, style: { ...state } });
      }
      return;
    }
    const prev = segments[segments.length - 1];
    if (
      prev &&
      prev.color === state.color &&
      prev.bold === state.bold &&
      prev.italic === state.italic &&
      prev.underlined === state.underlined &&
      prev.strikethrough === state.strikethrough &&
      prev.obfuscated === state.obfuscated
    ) {
      prev.text += text;
    } else {
      segments.push({ text, ...state });
    }
  };

  const tokenRegex = /<([^<>]+)>/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      pushText(input.slice(lastIndex, match.index));
    }

    const rawTag = match[1].trim();
    const lower = rawTag.toLowerCase();
    let handled = true;

    if (lower === 'reset' || lower === 'r') {
      if (activeGradient) {
        flushGradient(activeGradient, segments);
        activeGradient = null;
      }
      state = { color: defaultColor, italic: defaultItalic };
    } else if (lower === 'bold' || lower === 'b') {
      state = { ...state, bold: true };
    } else if (lower === '/bold' || lower === '/b' || lower === '!bold' || lower === '!b') {
      state = { ...state, bold: false };
    } else if (lower === 'italic' || lower === 'i' || lower === 'em') {
      state = { ...state, italic: true };
    } else if (lower === '/italic' || lower === '/i' || lower === '/em' || lower === '!italic' || lower === '!i') {
      state = { ...state, italic: false };
    } else if (lower === 'underlined' || lower === 'u') {
      state = { ...state, underlined: true };
    } else if (lower === '/underlined' || lower === '/u' || lower === '!underlined' || lower === '!u') {
      state = { ...state, underlined: false };
    } else if (lower === 'strikethrough' || lower === 'st') {
      state = { ...state, strikethrough: true };
    } else if (lower === '/strikethrough' || lower === '/st' || lower === '!strikethrough' || lower === '!st') {
      state = { ...state, strikethrough: false };
    } else if (lower === 'obfuscated' || lower === 'obf') {
      state = { ...state, obfuscated: true };
    } else if (lower === '/obfuscated' || lower === '/obf' || lower === '!obfuscated' || lower === '!obf') {
      state = { ...state, obfuscated: false };
    } else if (lower === '/gradient' || lower === '/rainbow') {
      if (activeGradient) {
        flushGradient(activeGradient, segments);
        activeGradient = null;
      }
    } else if (lower.startsWith('gradient:')) {
      if (activeGradient) {
        flushGradient(activeGradient, segments);
      }
      const parts = rawTag.slice('gradient:'.length).split(':');
      const colors: [number, number, number][] = [];
      let phase = 0;
      for (const part of parts) {
        const parsed = parseColor(part);
        if (parsed) {
          colors.push(hexToRgb(parsed));
        } else {
          const num = Number(part);
          if (!Number.isNaN(num)) phase = num;
        }
      }
      if (colors.length >= 2) {
        activeGradient = { colors, phase, buffer: [] };
      } else {
        handled = false;
      }
    } else if (lower === 'rainbow' || lower.startsWith('rainbow:')) {
      if (activeGradient) {
        flushGradient(activeGradient, segments);
      }
      const phasePart = lower.includes(':') ? Number(rawTag.split(':')[1]) : 0;
      activeGradient = {
        colors: [],
        phase: Number.isNaN(phasePart) ? 0 : phasePart,
        isRainbow: true,
        buffer: [],
      };
    } else if (
      lower.startsWith('color:') ||
      lower.startsWith('colour:') ||
      lower.startsWith('c:')
    ) {
      const val = rawTag.slice(rawTag.indexOf(':') + 1);
      const parsed = parseColor(val);
      if (parsed) {
        state = { ...state, color: parsed };
      } else {
        handled = false;
      }
    } else if (lower === '/color' || lower === '/colour' || lower === '/c') {
      state = { ...state, color: defaultColor };
    } else if (lower.startsWith('/')) {
      // Closing named color tag like </red>, </gold>
      const inner = lower.slice(1);
      if (MC_NAMED_COLORS[inner] || /^#[0-9a-f]{6}$/i.test(inner)) {
        state = { ...state, color: defaultColor };
      } else {
        handled = false;
      }
    } else {
      const parsed = parseColor(rawTag);
      if (parsed) {
        state = { ...state, color: parsed };
      } else {
        handled = false;
      }
    }

    if (!handled) {
      pushText(match[0]);
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < input.length) {
    pushText(input.slice(lastIndex));
  }
  if (activeGradient) {
    flushGradient(activeGradient, segments);
  }

  return segments;
}

export function stripMiniMessage(input: string): string {
  return parseMiniMessage(input)
    .map((s) => s.text)
    .join('');
}

export function applyPlaceholders(
  text: string,
  values: Record<string, string | number>
): string {
  let out = text;
  for (const [key, val] of Object.entries(values)) {
    out = out.split(key).join(String(val));
  }
  return out;
}

export function hasLegacyColorCodes(text: string): boolean {
  return /&[0-9a-fk-or]/i.test(text);
}
