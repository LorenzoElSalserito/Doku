import { useEffect, useRef, useState } from 'react';
import { Button, Dialog, Icon } from '@doku/ui';
import { useI18n } from '../../i18n/I18nProvider.js';
import { PRODUCT_ICON_URL } from '../../branding.js';
import {
  DONATION_TIERS,
  SUGGESTED_TIER,
  donationUrl,
  formatEuro,
  type DonationChoice,
} from './donation.js';

interface SupportPromptDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Monthly appeal to support Doku (PLAN, interludio Donazioni): a short
 * letter from the maintainer, four amounts that say what they pay for, or
 * an amount of the donor's choice. Always closable; it has no off switch.
 */
export function SupportPromptDialog({ open, onClose }: SupportPromptDialogProps) {
  const { dict, language } = useI18n();
  const copy = dict.supportPrompt;
  const [choice, setChoice] = useState<DonationChoice>(SUGGESTED_TIER);
  const [thanked, setThanked] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  // The donate button is gone once PayPal opens: the focus moves to Close.
  useEffect(() => {
    if (thanked) closeRef.current?.focus();
  }, [thanked]);

  const donate = () => {
    void window.doku.system.openExternal(donationUrl(choice));
    setThanked(true);
  };

  const donateLabel =
    choice === 'other'
      ? copy.donateOther
      : copy.donate.replace('{{amount}}', formatEuro(choice, language));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={thanked ? copy.thanksTitle : copy.title}
      className="support-prompt"
      footer={
        thanked ? (
          <Button ref={closeRef} variant="primary" onClick={onClose}>
            {copy.close}
          </Button>
        ) : (
          <>
            <span className="support-prompt__note">{copy.note}</span>
            <Button variant="ghost" onClick={onClose}>
              {copy.later}
            </Button>
            <Button variant="primary" onClick={donate} data-dialog-autofocus>
              <Icon name="gift" size={16} />
              {donateLabel}
            </Button>
          </>
        )
      }
    >
      {thanked ? (
        <div className="support-prompt__thanks" role="status">
          <Icon name="heart-fill" size={28} />
          <p>{copy.thanksBody}</p>
        </div>
      ) : (
        <>
          <div className="support-prompt__letter">
            <img
              className="support-prompt__mark"
              src={PRODUCT_ICON_URL}
              alt=""
              width={56}
              height={56}
            />
            <div className="support-prompt__copy">
              <p className="support-prompt__lead">{copy.lead}</p>
              <p>{copy.body}</p>
              <p className="support-prompt__signature">{copy.signature}</p>
            </div>
          </div>

          <fieldset className="support-prompt__tiers">
            <legend className="support-prompt__legend">{copy.tiersLabel}</legend>
            {[...DONATION_TIERS, 'other' as const].map((tier) => {
              const selected = choice === tier;
              return (
                <label key={tier} className="support-tier" data-selected={selected || undefined}>
                  <input
                    type="radio"
                    name="support-prompt-amount"
                    className="support-tier__input"
                    checked={selected}
                    onChange={() => setChoice(tier)}
                  />
                  <span className="support-tier__amount">
                    {tier === 'other' ? copy.other : formatEuro(tier, language)}
                  </span>
                  <span className="support-tier__detail">
                    <span className="support-tier__effect">
                      {tier === 'other' ? copy.otherEffect : copy.effects[tier]}
                    </span>
                    {tier === SUGGESTED_TIER ? (
                      <span className="support-tier__badge">{copy.suggested}</span>
                    ) : null}
                  </span>
                </label>
              );
            })}
          </fieldset>
        </>
      )}
    </Dialog>
  );
}
