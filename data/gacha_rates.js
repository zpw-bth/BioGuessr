/* Gacha probability table.
   Full-card rate is 2%. Within full cards and fragments:
   extinct : extinct-in-the-wild : first-class : second-class
   = 7 : 13 : 30 : 50. Lower weight means rarer. */
window.GACHA_RATES = {
  version: 4,
  fullRate: 0.02,
  tiers: [
    { tier: 3, key: 'extinct', label: '灭绝', fullWeight: 7, fragmentWeight: 7 },
    { tier: 4, key: 'ew', label: '野外灭绝', fullWeight: 13, fragmentWeight: 13 },
    { tier: 1, key: 'tier1', label: '一级保护', fullWeight: 30, fragmentWeight: 30 },
    { tier: 2, key: 'tier2', label: '二级保护', fullWeight: 50, fragmentWeight: 50 }
  ]
};
