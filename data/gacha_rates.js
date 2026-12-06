/* Gacha probability table.
   Full-card rate is 2%. Within full cards and fragments:
   extinct : extinct-in-the-wild : first-class : second-class
   = 5 : 10 : 30 : 55. Lower weight means rarer. */
window.GACHA_RATES = {
  version: 3,
  fullRate: 0.02,
  tiers: [
    { tier: 3, key: 'extinct', label: '灭绝', fullWeight: 5, fragmentWeight: 5 },
    { tier: 4, key: 'ew', label: '野外灭绝', fullWeight: 10, fragmentWeight: 10 },
    { tier: 1, key: 'tier1', label: '一级保护', fullWeight: 30, fragmentWeight: 30 },
    { tier: 2, key: 'tier2', label: '二级保护', fullWeight: 55, fragmentWeight: 55 }
  ]
};
