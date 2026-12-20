import katex from 'katex';
import { useMemo } from 'react';

interface MathTextProps {
  text: string;
  className?: string;
}

interface TextSegment {
  type: 'text' | 'inline-math' | 'block-math';
  value: string;
}

function parseMathSegments(input: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let cursor = 0;

  while (cursor < input.length) {
    const blockStart = input.indexOf('$$', cursor);
    const inlineStart = input.indexOf('$', cursor);

    if (blockStart === -1 && inlineStart === -1) {
      segments.push({ type: 'text', value: input.slice(cursor) });
      break;
    }

    // Prefer block math $$ if it appears at or before inline $
    if (blockStart !== -1 && (inlineStart === -1 || blockStart <= inlineStart)) {
      if (blockStart > cursor) {
        segments.push({ type: 'text', value: input.slice(cursor, blockStart) });
      }
      const blockEnd = input.indexOf('$$', blockStart + 2);
      if (blockEnd === -1) {
        segments.push({ type: 'text', value: input.slice(blockStart) });
        break;
      }
      segments.push({ type: 'block-math', value: input.slice(blockStart + 2, blockEnd) });
      cursor = blockEnd + 2;
    } else {
      if (inlineStart > cursor) {
        segments.push({ type: 'text', value: input.slice(cursor, inlineStart) });
      }
      const inlineEnd = input.indexOf('$', inlineStart + 1);
      if (inlineEnd === -1) {
        segments.push({ type: 'text', value: input.slice(inlineStart) });
        break;
      }
      segments.push({ type: 'inline-math', value: input.slice(inlineStart + 1, inlineEnd) });
      cursor = inlineEnd + 1;
    }
  }

  return segments;
}

export function MathText({ text, className = '' }: MathTextProps) {
  const rendered = useMemo(() => {
    const segments = parseMathSegments(text);
    return segments.map((seg, index) => {
      if (seg.type === 'text') {
        return <span key={index}>{seg.value}</span>;
      }
      const displayMode = seg.type === 'block-math';
      try {
        const html = katex.renderToString(seg.value.trim(), {
          displayMode,
          throwOnError: false,
          strict: false,
          output: 'html',
        });
        return (
          <span
            key={index}
            dir="ltr"
            className={displayMode ? 'math-block' : 'math-inline'}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } catch {
        return (
          <span key={index} dir="ltr" className={displayMode ? 'math-block font-mono' : 'math-inline font-mono'}>
            {seg.value}
          </span>
        );
      }
    });
  }, [text]);

  return <span className={className}>{rendered}</span>;
}

export function MathFormula({ expression, className = '' }: { expression: string; className?: string }) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(expression.trim(), {
        displayMode: true,
        throwOnError: false,
        strict: false,
        output: 'html',
      });
    } catch {
      return '';
    }
  }, [expression]);

  if (!html) {
    return (
      <div dir="ltr" className={`font-mono text-center py-2 ${className}`}>
        {expression}
      </div>
    );
  }

  return (
    <div
      dir="ltr"
      className={`overflow-x-auto text-center py-1 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
