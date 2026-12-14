import {ASSETS} from "./config.js";
import {financialWeights,stageWeights} from "../../public/economy.js";
const unit=x=>Math.max(0,Math.min(1,x));
const mean=(rows,f)=>rows.reduce((s,r)=>s+f(r),0)/Math.max(1,rows.length);
const cost=h=>Math.max(1,h.livingBase||h.livingCost);
export function trackMonth(g,h){
  const p=g.plan,s=p.stats;
  const byCategory={};
  let stocks=0;
  for(const a of ASSETS){
    const value=Math.round((g.holdings[a.id]?.quantity||0)*g.prices[a.id]);
    byCategory[a.category]=(byCategory[a.category]||0)+value;
    if(value>=10000){
      if(a.category==="stock")stocks++;
    }
  }
  const equity=Math.max(cost(h),h.netWorth-h.propertyValue+g.loans.reduce((sum,x)=>sum+(x.kind==="mortgage"?x.principal:0),0)-h.retirementBalance);
  const passive=h.rent-h.maintenance+h.dividends+h.savingsInterest+h.retirementInterest+h.businessRevenue-h.businessCosts-h.loanInterest-h.loanPrincipal;
  h.invested=stocks>=2 && h.portfolioValue>=.10*equity && h.portfolioValue<=.8*equity;
  h.emergencyMonths=Math.max(0,(g.cash+g.savings-h.liabilities+g.loans.reduce((a,b)=>a+b.principal,0))/cost(h));
  const deposits=g.journey.deposits.reduce((n,d)=>n+d.amount,0);
  h.protected=!!(h.protectionPremium || deposits+g.savings>=.5*cost(h) || h.savingsInterest>=cost(h)*.002);
  h.passive=passive;
  h.onTime=!h.carriedUnpaid&&!g.unpaidBill&&!h.late;
  h.categoryCount=Object.values(byCategory).filter(n=>n>=10000).length;
  s.rentStreak=h.rent>0?(s.rentStreak||0)+1:0;
  s.incomeStreak=passive>=cost(h)?(s.incomeStreak||0)+1:0;
  s.safeStreak=(h.portfolioValue>=cost(h)*.1 && !h.events.some(e=>e.type==="forced-liquidation"))?(s.safeStreak||0)+1:0;
  s.businessProfit=(s.businessProfit||0)+h.businessRevenue-h.businessCosts;
  s.wasNegative ||= h.netWorth<0;
  s.best=Math.max(s.best??g.history[0].netWorth,h.netWorth);
}
export function stageResult(g,c,startAge,rows,opening){
  const last=rows.at(-1);
  const relative=(h)=>(h.netWorth-h.benchmark)/h.priceIndex;
  const growth=unit(.5+(relative(last)-relative(opening))/(Math.max(4,rows.length/3)*cost(last)/last.priceIndex));
  const reserve=mean(rows,h=>unit(h.emergencyMonths/3));
  const ratios={
    paid:mean(rows,h=>Number(h.onTime)),reserve,
    protection:mean(rows,h=>Number(h.protected)),
    growth, exposure:mean(rows,h=>Number(h.invested)),
    risk:mean(rows,h=>Number(h.onTime&&h.emergencyMonths>=1&&!h.events.some(e=>e.type==="forced-liquidation")))
  };
  const weights=stageWeights[Number(c.month===96)];
  const parts=Object.entries(weights).map(([key,max])=>({key,max,value:Math.round(max*ratios[key])}));
  return {id:c.id,startAge,month:c.month,parts,total:parts.reduce((n,p)=>n+p.value,0)};
}
export function finalScore(g,v,realWorth,realBase,drawdown){
  const rows=g.history.slice(1),n=rows.length;
  const reserve=mean(rows,h=>unit(h.emergencyMonths/3));
  const planning=mean(rows,h=>Number(h.elapsedMonths<=36?h.protected:h.elapsedMonths<=96?h.invested:
    h.categoryCount>=2||h.passive>=cost(h)||h.protected));
  const score={
    wealth:100*unit(.5+Math.log((Math.max(realWorth,0)+1000000)/(Math.max(realBase,0)+1000000))*.7),
    risk:100*unit(.6*reserve+.4*(1-drawdown)-.1*g.stats.forcedLiquidations),
    cashFlow:100*unit((n?mean(rows,h=>Number(h.onTime)):1)-.04*g.stats.unpaidMonths),
    debt:100*unit(1-.5*v.liabilities/Math.max(1,v.assets)-.12*g.stats.latePayments-.3*g.stats.defaults),
    planning:100*planning,
  };
  score.total=Object.entries(financialWeights).reduce((t,[key,w])=>t+w*score[key]/100,0);
  return score;
}
