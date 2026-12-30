import React from 'react';
import { applyPlaceholders, parseMiniMessage } from '../utils/minimessage';

interface MiniMessageTextProps {
  text: string;
  placeholders?: Record<string, string | number>;
  defaultColor?: string;
  defaultItalic?: boolean;
  className?: string;
}

export const MiniMessageText: React.FC<MiniMessageTextProps> = ({
  text,
  placeholders,
  defaultColor = '#FFFFFF',
  defaultItalic = false,
  className,
}) => {
  const resolved = placeholders ? applyPlaceholders(text, placeholders) : text;
  const segments = parseMiniMessage(resolved, defaultColor, defaultItalic);

  if (segments.length === 0) {
    return <span className={className}>&nbsp;</span>;
  }

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        const decorations: string[] = [];
        if (seg.underlined) decorations.push('underline');
        if (seg.strikethrough) decorations.push('line-through');

        return (
          <span
            key={idx}
            style={{
              color: seg.color,
              fontWeight: seg.bold ? 700 : 400,
              fontStyle: seg.italic ? 'italic' : 'normal',
              textDecoration: decorations.length > 0 ? decorations.join(' ') : undefined,
              filter: seg.obfuscated ? 'blur(1.5px)' : undefined,
            }}
          >
            {seg.text}
          </span>
        );
      })}
    </span>
  );
};
