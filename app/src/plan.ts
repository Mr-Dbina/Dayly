/** Savings to suggest for a month, in cents: 20% of the income, or less when bills and spending leave too little. */
export function suggestSavings(income: number, cushion: number, remaining: number): number {
  const cents = Math.max(0, Math.min(income * 0.2 - cushion, remaining * 0.4));
  const step = cents >= 100_00 ? 100_00 : 10_00; // round amounts are easier to remember
  return Math.floor(cents / step) * step;
}
