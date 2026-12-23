import React from 'react';
import { normalizeBidiText, type BaseDirectionOption } from '@bidiflow/core';

export interface BidiTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: string;
  baseDirection?: BaseDirectionOption;
}

export function BidiText({
  children,
  baseDirection = 'auto',
  style,
  ...props
}: BidiTextProps) {
  const { text, direction } = normalizeBidiText(children, { baseDirection });

  return (
    <bdi
      dir={direction}
      style={{
        unicodeBidi: 'isolate',
        textAlign: 'start',
        ...style,
      }}
      {...props}
    >
      {text}
    </bdi>
  );
}
