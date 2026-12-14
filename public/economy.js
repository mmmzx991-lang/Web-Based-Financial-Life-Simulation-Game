import { livingCost } from "./living-cost.js";

// v5 scenarios are teaching assumptions. Convert whole ringgit to sen once.
const scenarios = {
  easy:   [12000,3600,36000,5500,80000,30000,420000],
  normal: [6000,3000,18000,4700,140000,15000,330000],
  hard:   [3500,2650,10000,4250,175000,10000,275000],
  expert: [2000,2400,6000,3900,195000,6000,235000],
};
export function openingPlan(difficulty, age) {
  const [young, wage, mid, salary, mortgage, cash, pension] = scenarios[difficulty].map(x=>x*100);
  return {
    cash: age===22 ? young : age===45 ? mid : cash,
    salary: age===22 ? wage : age===45 ? salary : 0,
    mortgage: age===45 ? mortgage : 0,
    pension: age===60 ? pension : 0,
    homes: age===22 ? [] : ["apartment"],
  };
}
export function essential(g, age=Math.floor(g.ageMonths/12), home=g.properties.some(p=>p.self)) {
  const base=livingCost(age);
  if (!g.plan) return base;
  return Math.round(base*g.plan.costIndex*(home?0.70:1));
}
export function housingQuote(g, type, financed=true){
  const value=Math.round(type.value*(g.plan?.homeIndex??1));
  const principal=financed?Math.round(value*(1-type.downPayment)):0;
  const r=type.annualRate/12;
  const payment=Math.round(principal*r/(1-(1+r)**-type.term));
  const rent=Math.round(type.rent*g.priceIndex**0.6*(0.75+0.25*(g.macro?.rentDemand??1)));
  const maintenance=Math.round(type.maintenance*g.priceIndex**0.5);
  const deposit=value-principal;
  const buffer=g.plan&&financed?3*(essential(g)+payment):0;
  return {value,deposit,principal,payment,rent,maintenance,net:rent-maintenance-payment,buffer,cashRequired:deposit+buffer};
}
export const financialWeights={wealth:30,risk:20,cashFlow:20,debt:15,planning:15};
export const stageWeights=[
  {paid:25,reserve:25,protection:20,growth:30},
  {paid:20,reserve:15,exposure:20,risk:15,growth:30}
];
export const stageNames={
  paid:["Bills paid","按时付账"],reserve:["Reserve history","储备稳定性"],
  protection:["Savings & protection","储蓄和保障"],growth:["Against savings plan","相对储蓄基准"],
  exposure:["Diversified stock allocation","适度分散持股"],risk:["Capital protection","本金保护"]
};
