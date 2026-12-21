import { Icon } from '@doku/ui';
import type { OutlineZoom } from './monacoOutline.js';

export interface OutlineBarLabels {
  breadcrumb: string;
  wholeNote: string;
  looseText: string;
  convert: string;
}

/**
 * Above the editor in outline mode: the path of the zoomed block (each step
 * zooms there, the first one back to the whole note) and, when some text is
 * outside the list, a notice with the action that turns it into blocks.
 */
export function OutlineBar({
  zoom,
  looseText,
  labels,
  onZoom,
  onConvert,
}: {
  zoom: OutlineZoom | null;
  looseText: boolean;
  labels: OutlineBarLabels;
  onZoom: (line: number | null) => void;
  onConvert: () => void;
}) {
  if (!zoom && !looseText) return null;
  return (
    <div className="outline-bar">
      {zoom ? (
        <nav className="outline-bar__crumbs" aria-label={labels.breadcrumb}>
          <ol>
            <li>
              <button type="button" className="outline-bar__crumb" onClick={() => onZoom(null)}>
                <Icon name="house" size={13} />
                <span>{labels.wholeNote}</span>
              </button>
            </li>
            {zoom.crumbs.map((crumb) => (
              <li key={crumb.line}>
                <Icon name="chevron-right" size={11} className="outline-bar__separator" />
                <button type="button" className="outline-bar__crumb" onClick={() => onZoom(crumb.line)}>
                  <span>{crumb.title}</span>
                </button>
              </li>
            ))}
            <li>
              <Icon name="chevron-right" size={11} className="outline-bar__separator" />
              <span className="outline-bar__current" aria-current="location">
                {zoom.title}
              </span>
            </li>
          </ol>
        </nav>
      ) : null}
      {looseText && !zoom ? (
        <p className="outline-bar__notice" role="status">
          <Icon name="info-circle" size={14} />
          <span>{labels.looseText}</span>
          <button type="button" className="outline-bar__action" onClick={onConvert}>
            {labels.convert}
          </button>
        </p>
      ) : null}
    </div>
  );
}
