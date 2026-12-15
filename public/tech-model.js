// Game assumptions. All amounts in sen. The browser uses the same model for
// scenario previews, without peeking at next month's random shocks.
export const techPlans = {
  contracts: { reach:0.925, demand:0.73, credit:0.10, volatility:0.9 },
  balanced:  { reach:1,     demand:1.35, credit:0.15, volatility:1.75 },
  growth:    { reach:1.035, demand:1.85, credit:0.25, volatility:2.5 },
};

export function techQuote(g,b,config,plan,adActive=false) {
  const terms=techPlans[plan];
  const level=b.activeLevel||1;
  const state=b.operatingState||{};
  const price=g.priceIndex;
  const demand=Math.max(0.55,1+terms.demand*((g.macro?.businessDemand??1)-1)
    -terms.credit*((g.macro?.creditStress??0.25)-0.25));
  const lift=adActive?0.045/(1+(state.advertisingSaturation||0)+0.12*(level-1)):0;
  const scale=1+0.22*Math.log2(level);
  const sales=terms.reach*demand*(1+lift)*Math.exp(terms.volatility*(state.revenueShock||0));
  const revenue=Math.round(config.revenue*scale*price*sales);
  // Both sides track the same inflation index. Only the relative cost of
  // inputs carries extra sensitivity. A quarter of costs varies with volume.
  const inputs=((state.costIndex??price)/price)**1.1;
  const overhead=config.operatingCost*price*inputs*Math.exp(state.costShock||0)
    *(1+0.16*Math.log2(level));
  const costs=Math.round(overhead*(0.75+0.25*sales));
  return {revenue,costs,profit:revenue-costs};
}
