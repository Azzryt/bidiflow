import React from 'react';

export interface ToolCallCardProps {
  toolName: string;
  status: 'running' | 'completed' | 'error';
  summary: string;
  durationMs?: number;
}

const STATUS_LABEL: Record<ToolCallCardProps['status'], string> = {
  running: 'در حال اجرا',
  completed: 'تکمیل شد',
  error: 'خطا',
};

const STATUS_COLOR: Record<ToolCallCardProps['status'], string> = {
  running: '#2563eb',
  completed: '#059669',
  error: '#dc2626',
};

export function ToolCallCard({ toolName, status, summary, durationMs }: ToolCallCardProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem',
        padding: '0.75rem 1rem',
        borderRadius: '0.75rem',
        border: '1px solid #e2e8f0',
        borderInlineStart: `3px solid ${STATUS_COLOR[status]}`,
        backgroundColor: '#ffffff',
        textAlign: 'start',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
        <code
          dir="ltr"
          style={{
            unicodeBidi: 'isolate',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: '#0f172a',
          }}
        >
          {toolName}
        </code>
        <span style={{ fontSize: '0.75rem', color: STATUS_COLOR[status], fontWeight: 500 }}>
          {STATUS_LABEL[status]}
          {typeof durationMs === 'number' ? ` · ${durationMs}ms` : ''}
        </span>
      </div>
      <p style={{ margin: 0, fontSize: '0.875rem', color: '#475569' }}>{summary}</p>
    </div>
  );
}
