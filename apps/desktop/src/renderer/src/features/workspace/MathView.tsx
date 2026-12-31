import katex from 'katex';
import 'katex/dist/katex.min.css';
import { memo, useMemo } from 'react';

interface MathViewProps {
  source: string;
  /** On its own line, centred, instead of inside the text. */
  display: boolean;
}

/**
 * A TeX formula drawn by KaTeX, bundled with the app: nothing is fetched.
 * `trust: false` keeps links, images and raw HTML out of the output. A
 * formula KaTeX cannot read is shown as it was written, dollars included,
 * in the look of inline code: no parser message, nothing to translate.
 */
export const MathView = memo(function MathView({ source, display }: MathViewProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(source, { displayMode: display, throwOnError: true, strict: false, trust: false });
    } catch {
      return null;
    }
  }, [source, display]);
  if (html === null) {
    const marker = display ? '$$' : '$';
    return <code className="markdown-preview__inline-code markdown-preview__math-source">{`${marker}${source}${marker}`}</code>;
  }
  const className = `markdown-preview__math markdown-preview__math--${display ? 'block' : 'inline'}`;
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
});

/** Roughly what a formula reads like: for heading ids and column widths, not for display. */
export function mathPlainText(source: string): string {
  return source
    .replace(/\\(?:text|mathrm|mathbf|operatorname|begin|end)\*?\{([^}]*)\}/g, '$1')
    .replace(/\\([a-zA-Z]+)/g, (_, name: string) => (name.length > 3 ? name.slice(0, 1) : name))
    .replace(/[{}^_\\&]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
