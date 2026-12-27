import React from 'react';
import { detectTableCellDirection, normalizeBidiText, type BidiDirection } from '@bidiflow/core';

export interface BidiMarkdownProps {
  content: string;
  direction?: BidiDirection;
  className?: string;
}

interface ParsedBlock {
  type: 'code' | 'table' | 'paragraph';
  lang?: string;
  content: string;
}

function parseStreamingBlocks(raw: string): ParsedBlock[] {
  const blocks: ParsedBlock[] = [];
  const lines = raw.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block (even if still unclosed mid-stream)
    if (line.trimStart().startsWith('```')) {
      const lang = line.trimStart().slice(3).trim() || 'text';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang, content: codeLines.join('\n') });
      continue;
    }

    // Markdown table block
    if (line.trim().startsWith('|') && line.includes('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i]);
        i++;
      }
      blocks.push({ type: 'table', content: tableLines.join('\n') });
      continue;
    }

    // Paragraph chunk
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      !lines[i].trimStart().startsWith('```') &&
      !(lines[i].trim().startsWith('|') && lines[i].includes('|'))
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    const text = paraLines.join('\n').trim();
    if (text) blocks.push({ type: 'paragraph', content: text });
  }

  return blocks;
}

function renderInlineCode(text: string): React.ReactNode[] {
  return text.split(/(`[^`]+`)/g).map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          dir="ltr"
          style={{
            unicodeBidi: 'isolate',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            backgroundColor: '#f1f5f9',
            paddingInline: '0.35em',
            paddingBlock: '0.1em',
            borderRadius: '0.25rem',
            fontSize: '0.9em',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function BidiMarkdown({ content, direction = 'rtl', className }: BidiMarkdownProps) {
  const blocks = parseStreamingBlocks(content);

  return (
    <div dir={direction} className={className} style={{ textAlign: 'start', lineHeight: 1.75 }}>
      {blocks.map((block, idx) => {
        if (block.type === 'code') {
          return (
            <pre
              key={idx}
              dir="ltr"
              style={{
                textAlign: 'left',
                overflowX: 'auto',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '0.5rem',
                padding: '0.875rem 1rem',
                marginBlock: '0.75rem',
                fontSize: '0.875rem',
              }}
            >
              <code>{block.content}</code>
            </pre>
          );
        }

        if (block.type === 'table') {
          const rows = block.content
            .split('\n')
            .filter((r) => !/^\|[\s|:-]+\|$/.test(r.trim()))
            .map((r) => r.split('|').slice(1, -1).map((c) => c.trim()));
          const [header, ...body] = rows;
          return (
            <div key={idx} style={{ overflowX: 'auto', marginBlock: '0.75rem' }}>
              <table
                dir={direction}
                style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'start' }}
              >
                {header && (
                  <thead>
                    <tr>
                      {header.map((cell, cIdx) => (
                        <th
                          key={cIdx}
                          dir={detectTableCellDirection(cell, direction)}
                          style={{
                            borderBottom: '1px solid #cbd5e1',
                            padding: '0.5rem 0.75rem',
                            textAlign: 'start',
                          }}
                        >
                          <bdi>{cell}</bdi>
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {body.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          dir={detectTableCellDirection(cell, direction)}
                          style={{
                            borderBottom: '1px solid #e2e8f0',
                            padding: '0.5rem 0.75rem',
                            textAlign: 'start',
                          }}
                        >
                          <bdi>{cell}</bdi>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        const normalized = normalizeBidiText(block.content, { baseDirection: direction });
        return (
          <p key={idx} style={{ marginBlock: '0.5rem', textAlign: 'start' }}>
            {renderInlineCode(normalized.text)}
          </p>
        );
      })}
    </div>
  );
}
