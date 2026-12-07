/**
 * Doku's only donation channel (PayPal.me) and the amounts the monthly appeal
 * offers. PayPal.me takes the amount in the path: `/<N>EUR` opens the page
 * with that sum filled in; the bare link lets the donor choose.
 */
export const DONATE_URL = 'https://www.paypal.me/lorenzodemarco92';

export const DONATION_TIERS = [5, 10, 25, 50] as const;
export type DonationTier = (typeof DONATION_TIERS)[number];
export type DonationChoice = DonationTier | 'other';

/** Preselected and marked as suggested. */
export const SUGGESTED_TIER: DonationTier = 10;

export function donationUrl(choice: DonationChoice): string {
  return choice === 'other' ? DONATE_URL : `${DONATE_URL}/${choice}EUR`;
}

export function formatEuro(amount: number, language: string): string {
  return new Intl.NumberFormat(language, {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);
}
