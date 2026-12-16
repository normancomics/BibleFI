/**
 * Curated Base ecosystem links. No APY/TVL figures are listed here on purpose —
 * live numbers belong to the market-data sources, never hand-typed.
 * "Test everything; hold fast what is good." — 1 Thessalonians 5:21
 */
export interface BaseEcosystemOpportunity {
  id: string;
  name: string;
  url: string;
  category: 'tokenized-stocks' | 'yield';
  description: string;
  /** false = not reviewed by BibleFi; show a caution badge. */
  reviewed: boolean;
  caution?: string;
}

export const BASE_ECOSYSTEM_OPPORTUNITIES: BaseEcosystemOpportunity[] = [
  {
    id: 'giftedstock',
    name: 'Gifted Stock',
    url: 'https://www.giftedstock.com',
    category: 'tokenized-stocks',
    description:
      'Mystery and custom gift boxes that pay out Coinbase tokenized stocks on Base (USDC or ETH), plus a swap tab for stocks and tokens like cbBTC and AERO. Fees per its docs: 2.5% on custom boxes, 1% on swaps.',
    reviewed: false,
    caution: 'Mystery boxes are randomized. BibleFi has not audited this app; verify contracts on Basescan first.',
  },
  {
    id: 'aeromax',
    name: 'AeroMax',
    url: 'https://aeromax.fun',
    category: 'yield',
    description: 'Base DeFi opportunity listed by the BibleFi team. Details have not been independently verified.',
    reviewed: false,
    caution: 'Unreviewed. Confirm contracts, audits and fees yourself before depositing anything.',
  },
];
