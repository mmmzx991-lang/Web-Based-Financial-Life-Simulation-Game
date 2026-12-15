import {test} from "node:test";
import assert from "node:assert/strict";
import {createGame,act,report} from "../server/core/simulation.js";
import {BUSINESS_TYPES,DIFFICULTIES} from "../server/core/config.js";
import {settleMarket} from "../server/core/market.js";
import {modernBusinessResults} from "../server/core/monthly.js";
import {techQuote} from "../public/tech-model.js";
import {exercise,sample} from "../public/practice.js";

const move=(g,months=1)=>act(g,{type:"advance",months});
const choose=(g,choice)=>act(g,{type:"acknowledge-event",choice});
function reach(month){
  let g=createGame();
  while(g.elapsedMonths<month||g.pendingEvent){
    if(g.journey.notice)g.journey.notice=null;
    g=g.pendingEvent?choose(g,"b"):move(g,g.elapsedMonths+3<=month?3:1);
  }
  g.journey.notice=null;
  return g;
}
const config=BUSINESS_TYPES["tech-startup"];
test("quarterly practice is optional, frozen after submission, and score-neutral",()=>{
  const g=createGame();
  const a={type:"answer-practice",quarter:"0",answer:String(exercise(sample(g)).correct)};
  const answered=act(g,a);
  assert.equal(answered.plan.practice.correct,1);
  assert.deepEqual(report(g),report(answered));
  assert.throws(()=>act(answered,a),/closed/);
  assert.throws(()=>act(g,{...a,answer:"3"}),/Invalid answer/);
  const changed=act(answered,{type:"open-deposit",term:3,amount:10000});
  assert.equal(changed.plan.practice.last.sample.cash,g.cash);
  const next=move(JSON.parse(JSON.stringify(changed)),3);
  assert.throws(()=>act(next,a),/closed/);
  assert.equal(act(next,{...a,quarter:"1"}).plan.practice.attempts,2);
});
test("each quarterly prompt in both languages has three distinct answers",()=>{
  const g=createGame();
  for(let i=0;i<696;i+=3){
    g.elapsedMonths=i;
    const s=sample(g);
    const en=exercise(s),zh=exercise(s,true);
    assert.equal(en.correct,zh.correct);
    for(const item of [en,zh]){
      assert.equal(new Set(item.options).size,3,item.topic);
      assert.doesNotMatch(JSON.stringify(item),/undefined|NaN/);
      assert.ok(item.why.length>8);
    }
  }
});
test("annual choice settles once, resumes the batch and ends after twelve credits",()=>{
  const offered=move(reach(11),3);
  assert.equal(offered.pendingEvent.type,"phone");
  assert.equal(offered.remainingAdvance,2);
  let a=choose(offered,"a"),b=choose(offered,"b");
  assert.equal(a.elapsedMonths,14);
  assert.equal(a.cash-b.cash,-38000);
  assert.throws(()=>choose(a,"a"),/No event/);
  while(a.elapsedMonths<25){
    if(a.pendingEvent){a=choose(a,"b");b=choose(b,"b");}
    a=move(a);b=move(b);
  }
  assert.equal(a.cash-b.cash,12000);
  assert.deepEqual(a.plan.instalments,[]);
});
test("inflation does not mechanically erase startup margins, and strategies respond differently",()=>{
  const b={activeLevel:1},quote=(demand,key,index=1)=>techQuote({priceIndex:index,macro:{businessDemand:demand}},b,config,key).profit;
  assert.equal(quote(1,"balanced",4),4*quote(1,"balanced"));
  assert.ok(quote(0.7,"growth")<0);
  assert.ok(quote(0.7,"contracts")>quote(0.7,"balanced"));
  assert.ok(quote(1.2,"growth")>quote(1.2,"balanced"));
});
test("actual alternative plans, owner bills, one-off ad costs and retained cash reconcile",()=>{
  const g=act(reach(96),{type:"start-business",businessType:"tech-startup"});
  const businessId=g.businesses[0].id;
  const select=(game,strategy)=>act(game,{type:"business-strategy",strategy,businessId});
  assert.throws(()=>select(g,"__proto__"),/Unknown strategy/);
  assert.throws(()=>select(act(g,{type:"sell-business",businessId}),"growth"),/unavailable/);
  const promoted=act(g,{type:"business-advertise",businessId});
  assert.equal(promoted.cash,g.cash-config.advertisingCost);
  const start=JSON.parse(JSON.stringify(promoted));
  const closed=move(select(start,"balanced")),b=closed.businesses[0],row=closed.history.at(-1);
  for(const [key,value] of Object.entries(b.lastComparison.profits))
    assert.equal(move(select(start,key)).businesses[0].lastProfit,value);
  assert.equal(row.businessCosts,b.lastOperatingCost+config.advertisingCost);
  assert.equal(row.fees,0);
  assert.equal(closed.plan.stats.businessProfit,b.lastProfit-config.advertisingCost);
  assert.equal(b.cash-b.lastOwnerCost,b.lastProfit);
  const later=move(closed,3);
  assert.equal(later.businesses[0].recent.length,3);
  assert.equal(later.businesses[0].recent[0].adCost,0);
  const weak=structuredClone(g);
  weak.businesses[0].operatingState={costIndex:weak.priceIndex,revenueShock:-1,costShock:0,advertisingSaturation:0};
  const loss=move(weak);
  assert.ok(loss.businesses[0].lastOwnerCost>0);
  assert.equal(loss.history.at(-1).ownerBusinessCost,-loss.businesses[0].lastProfit);
});
test("late startup stress test across all four standard full-life difficulties",()=>{
  for(const start of [96,480]){
    let positive=0,legacy=0;
    for(const difficulty of Object.keys(DIFFICULTIES)){
      const g=createGame({difficulty}),b={type:"tech-startup",id:"business-1",activeLevel:1,advertisingUntil:0};
      const control={...b};
      for(let month=1;month<=start+60;month++){
        settleMarket(g);
        if(month<=start)continue;
        const result=modernBusinessResults(g,b,config,month);
        const prior=modernBusinessResults({...g,plan:null},control,config,month);
        if(result.revenue>result.costs)positive++;
        if(prior.revenue>prior.costs)legacy++;
      }
    }
    console.log({start,months:240,positive,legacy});
    assert.ok(positive>120&&positive<240);
    if(start===480)assert.ok(positive>legacy);
  }
});
