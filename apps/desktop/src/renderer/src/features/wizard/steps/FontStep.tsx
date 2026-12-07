import { quoteFontFamily } from '@doku/ui';
import { DOKU_FONT_CATALOG, type DokuFontFamily } from '@doku/application';
import { useDict } from '../../../i18n/I18nProvider.js';

interface FontStepProps {
  value: DokuFontFamily;
  onChange: (value: DokuFontFamily) => void;
}

const CATEGORIES = ['sans', 'serif', 'monospace', 'accessibility'] as const;

/**
 * Compact list of the embedded fonts, grouped by kind, beside one preview:
 * each name is drawn in its own font, the preview shows the chosen one at
 * reading size. Native radios keep arrow-key selection.
 */
export function FontStep({ value, onChange }: FontStepProps) {
  const dict = useDict();
  const chosen = DOKU_FONT_CATALOG.find((font) => font.family === value) ?? DOKU_FONT_CATALOG[0]!;

  return (
    <div className="font-step">
      <div className="font-list" role="radiogroup" aria-label={dict.wizard.font.title}>
        {CATEGORIES.map((category) => (
          <div
            key={category}
            className="font-list__group"
            role="group"
            aria-labelledby={`font-group-${category}`}
          >
            <h3 id={`font-group-${category}`} className="font-list__heading">
              {dict.fontCatalog.categories[category]}
            </h3>
            {DOKU_FONT_CATALOG.filter((font) => font.category === category).map((font) => (
              <label
                key={font.family}
                className="font-row"
                data-selected={font.family === value ? 'true' : 'false'}
              >
                <input
                  className="sr-only"
                  type="radio"
                  name="wizard-font-family"
                  value={font.family}
                  checked={font.family === value}
                  onChange={() => onChange(font.family)}
                />
                <span
                  className="font-row__family"
                  style={{ fontFamily: quoteFontFamily(font.family) }}
                >
                  {font.family}
                </span>
                <span className="font-row__use">
                  {dict.fontCatalog.use[font.family] ?? font.recommendedUse}
                </span>
              </label>
            ))}
          </div>
        ))}
      </div>
      <section className="font-step__preview" aria-label={dict.wizard.font.previewLabel}>
        <p className="font-step__preview-meta">
          {dict.fontCatalog.categories[chosen.category]} ·{' '}
          {dict.fontCatalog.use[chosen.family] ?? chosen.recommendedUse}
        </p>
        <div className="font-step__specimen" style={{ fontFamily: quoteFontFamily(chosen.family) }}>
          <p className="font-step__preview-family">{chosen.family}</p>
          <p className="font-step__preview-text">{dict.wizard.font.sampleText}</p>
          <p className="font-step__preview-glyphs">
            Aa Bb Gg Qq · 0123456789 · ({'{'}[&amp;]{'}'})
          </p>
        </div>
      </section>
    </div>
  );
}
