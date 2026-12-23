export type BidiDirection = 'rtl' | 'ltr';

export type BaseDirectionOption = BidiDirection | 'auto';

export interface BidiOptions {
  /** Base text direction. Defaults to 'auto'. */
  baseDirection?: BaseDirectionOption;
  /** Wrap detected LTR spans (URLs, inline code, emails, paths, version tags) in LRI/PDI. Defaults to true. */
  isolateLtrSpans?: boolean;
  /** Wrap detected standalone inline code (`...`) in LRI/PDI. Defaults to true. */
  isolateInlineCode?: boolean;
  /** Lock paragraph direction once enough strong characters are seen during streaming. Defaults to true. */
  lockDirectionOnStream?: boolean;
  /** Minimum strong characters required to lock direction in 'auto' mode. Defaults to 2. */
  directionThreshold?: number;
}

export interface StreamChunkResult {
  text: string;
  direction: BidiDirection;
  inCodeFence: boolean;
  locked: boolean;
}
