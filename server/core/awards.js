import {badges} from "../../public/badges.js";
import {ASSETS} from "./config.js";
import {report} from "./finance.js";

export function noteTrade(g,a){
  const s=g.plan.stats;
  if(a.type==="trade"&&a.side==="buy"&&ASSETS.some(x=>x.id===a.assetId&&x.category==="stock"))s.trade=true;
  if(a.type==="open-deposit")s.deposit=true;
  if(a.type==="start-business")s.founded=true;
  if(g.loans.length)s.borrowed=true;
  if(a.type==="repay-loan")s.borrowed=true;
}
export function awardChecks(g){
  const j=g.journey,p=g.plan,s=p.stats,h=g.history.at(-1);
  const done=g.status==="completed";
  const progress=p.progress={
    deposit:s.deposit,cover:s.cover||=h.protectionPremium>0,reserve:Math.floor(h.emergencyMonths||0),
    clear:s.borrowed&&!g.loans.length&&!g.unpaidBill,
    "stage-36":g.elapsedMonths,"stage-96":g.elapsedMonths,trade:s.trade,profit:s.positive,
    stock:s.stock,"btc-profit":j.profit?.btc,gold:s.gold,"million-profit":j.profit?.net,
    owner:s.purchased,rent:s.rentStreak,tycoon:g.properties.length,founder:s.founded,
    business:s.businessProfit,mix:h.categoryCount,risk:s.safeStreak,freedom:s.incomeStreak,
    return:s.wasNegative&&h.netWorth>=10000000,expert:done&&g.difficulty==="expert",
    perfect:done&&report(g).score.total>=90,
  };
  for(const b of badges){
    if(!(progress[b.id]>=b.target)||g.status==="bankrupt"||p.awardLog.some(x=>x.id===b.id))continue;
    p.awardLog.push({id:b.id,month:g.elapsedMonths});
    if(!b.id.startsWith("stage-"))(j.achievements??=[]).push(b.id);
  }
}
// Only acknowledge new account-wide unlocks. Stage results are shown on every run.
export function publishAwards(g,previous,otherGames){
  if(!g.plan)return [];
  const known=new Set(otherGames.flatMap(x=>[...(x.journey?.achievements||[]),...(x.journey?.results||[]).map(r=>r.id)]));
  const modes=new Set([...otherGames,g].filter(x=>x.status==="completed").map(x=>x.mode));
  (g.plan.progress??={}).master=modes.size;
  if(modes.size===4&&g.status==="completed"&&!known.has("master")&&!g.journey.achievements?.includes("master")){
    g.plan.awardLog.push({id:"master",month:g.elapsedMonths});
    (g.journey.achievements??=[]).push("master");
  }
  const fresh=g.plan.awardLog.slice(previous.plan.awardLog.length);
  for(const a of fresh)a.earnedAt=new Date().toISOString();
  return fresh.filter(a=>!known.has(a.id)&&!a.id.startsWith("stage-")).map(a=>a.id);
}
