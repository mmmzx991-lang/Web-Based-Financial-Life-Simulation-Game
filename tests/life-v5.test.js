import {test} from "node:test";
import assert from "node:assert/strict";
import {createGame,act,report} from "../server/core/simulation.js";
import * as config from "../server/core/config.js";
import {essential,housingQuote,openingPlan} from "../public/economy.js";
import {awardChecks,publishAwards} from "../server/core/awards.js";
import {recordTradingProfit} from "../server/core/chapters.js";
import {badges} from "../public/badges.js";
globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
globalThis.document={documentElement:{}};
const {money,setLanguage}=await import("../public/i18n.js");
const {pages}=await import("../public/views.js");
const {resultCard}=await import("../public/chapter-view.js");
const {exportReport}=await import("../public/export-report.js");
const cfg={modes:config.MODES,difficulties:config.DIFFICULTIES,rulesets:config.RULESETS,
  settings:config.SETTINGS,assets:config.ASSETS,propertyTypes:config.PROPERTY_TYPES,businessTypes:config.BUSINESS_TYPES};
function step(g,months=1){
  if(g.pendingEvent)return act(g,{type:"acknowledge-event",choice:"b"});
  return act(g,{type:"advance",months});
}
function until(g,n){
  while(g.elapsedMonths<n||g.pendingEvent)g=step(g,Math.min(n-g.elapsedMonths,3)>=3?3:1);
  return g;
}
test("all live opening previews, balances, mortgages and benchmark agree in EN and ZH",()=>{
 for(const mode of Object.keys(config.MODES))for(const difficulty of Object.keys(config.DIFFICULTIES)){
   const selection={mode,difficulty,ruleset:"standard"},g=createGame(selection);
   const plan=openingPlan(difficulty,config.MODES[mode][0]);
   assert.deepEqual([g.cash,g.monthlySalary,g.retirementBalance,g.properties.length,g.loans[0]?.principal||0],
     [plan.cash,plan.salary,plan.pension,plan.homes.length,plan.mortgage]);
   assert.equal(report(g).netWorth,report(g).benchmark);
   for(const lang of ["zh","en"]){
     setLanguage(lang);
     const preview=pages.setup({selection,config:cfg});
     for(const n of [plan.cash,plan.salary,plan.pension,plan.mortgage])assert.ok(preview.includes(money(n)));
   }
 }
});
for(const mode of Object.keys(config.MODES))test(mode+" stops exactly at 36/96 and resumes without duplicating the month",()=>{
 let g=createGame({mode});
 if(mode==="retirement")g=act(g,{type:"toggle-draw"});
 for(const boundary of [36,96]){
   g=step(until(g,boundary-1),3);
   assert.equal(g.elapsedMonths,boundary);
   assert.equal(g.journey.carry,2);
   assert.ok(g.journey.results.at(-1).total<100);
   assert.equal(g.journey.results.at(-1).parts.reduce((s,x)=>s+x.max,0),100);
   assert.ok(resultCard(g).includes("/100"));
   g=JSON.parse(JSON.stringify(g));g.journey.notice=null;
   assert.throws(()=>step(g),/remaining months/);
   g=act(g,{type:"continue-months"});
   assert.equal(g.elapsedMonths,boundary+2);
   assert.equal(g.history.length,boundary+3);
   assert.equal(g.plan.awardLog.filter(a=>a.id==="stage-"+boundary).length,1);
 }
});
test("life choice pauses once, separates training and regular career pay, and closes one ledger",()=>{
 const g=step(until(createGame(),5),3);
 assert.equal(g.elapsedMonths,6);
 assert.equal(g.pendingEvent.type,"course");
 assert.throws(()=>act(g,{type:"acknowledge-event"}),/Choose/);
 const a=act(g,{type:"acknowledge-event",choice:"a"});
 const b=act(g,{type:"acknowledge-event",choice:"b"});
 assert.equal(a.elapsedMonths,8);
 assert.equal(a.history[7].decisionCost,300000);
 assert.equal(a.history[8].decisionCost,0);
 assert.equal(a.monthlySalary,309000);
 assert.equal(b.monthlySalary,300000);
 assert.equal(a.history[8].benchmark,b.history[8].benchmark);
 assert.equal(b.cash-a.cash,282000);
});
test("a residence reduces costs, never earns rent, sale restores housing cost",()=>{
 let g=createGame({mode:"wealth-building"});
 g=act(g,{type:"use-home",propertyId:g.properties[0].id});
 g=step(g);
 assert.equal(g.history[1].rent,0);
 assert.equal(g.history[1].livingCost,210000);
 assert.ok(g.history[1].maintenance>0);
 g=step(act(g,{type:"sell-property",propertyId:g.properties[0].id}));
 assert.equal(g.properties.length,0);
 assert.equal(g.loans.length,0);
 assert.equal(g.history[2].livingCost,300000);
 assert.ok(g.history[2].fees>0);
});
test("mortgage quotes track changing prices and repayments",()=>{
 let g=createGame({difficulty:"easy"});
 const buy={type:"buy-property",propertyType:"studio",financing:true};
 assert.throws(()=>act(g,buy),/Chapter locked/);
 for(const n of [36,96]){g=until(g,n);g.journey.notice=null}
 const q=housingQuote(g,config.PROPERTY_TYPES.studio);
 assert.notEqual(q.value,15000000);
 assert.equal(q.cashRequired,q.deposit+3*(essential(g)+q.payment));
 assert.throws(()=>act({...g,cash:q.cashRequired-1},buy),/Keep three/);
 assert.equal(act({...g,cash:q.cashRequired},buy).cash,q.buffer);
 let h=act(g,buy);
 assert.equal(g.cash-h.cash,q.deposit);
 assert.equal(h.properties[0].value,q.value);
 h=step(h);
 assert.equal(h.history.at(-1).loanInterest+h.history.at(-1).loanPrincipal,q.payment);
});
test("retirement draw is a transfer, does not inflate income and stops at zero",()=>{
 const g=createGame({mode:"retirement",difficulty:"expert"});
 const a=step(g),b=step(act(g,{type:"toggle-draw"}));
 assert.equal(report(a).netWorth,report(b).netWorth);
 assert.equal(a.history[1].income,b.history[1].income);
 assert.equal(b.cash,3*essential(b));
 assert.equal(b.history[1].pensionTransfer,b.cash-a.cash);
});
test("24 unique badges, fees count, no duplicate account popup and all four modes award master",()=>{
 const g=createGame(),before=structuredClone(g);
 recordTradingProfit(g,"bitcoin",9999999);awardChecks(g);
 assert.ok(!g.journey.achievements.includes("btc-profit"));
 recordTradingProfit(g,"bitcoin",90000001);awardChecks(g);awardChecks(g);
 assert.equal(g.plan.awardLog.filter(a=>a.id==="btc-profit").length,1);
 const ids=publishAwards(g,before,[]);
 assert.ok(ids.includes("million-profit")&&ids.includes("btc-profit"));
 const other=structuredClone(g);
 assert.deepEqual(publishAwards(g,before,[other]),[]);
 assert.equal(new Set(badges.map(x=>x.id)).size,24);
 g.status="completed";
 const modes=["early-career","retirement","wealth-building"].map(mode=>({mode,status:"completed"}));
 assert.ok(publishAwards(g,before,modes).includes("master"));
});
test("bilingual current screens and CSV render real plan metrics without invalid numbers",()=>{
 const g=step(until(createGame(),5));
 const state={session:{id:"test",game:g,summary:report(g)},games:[],user:{displayName:"Demo"},config:cfg,
   selection:{mode:g.mode,difficulty:g.difficulty,ruleset:g.ruleset},leaderboardFilter:{mode:g.mode,difficulty:g.difficulty},entries:[]};
 for(const lang of ["en","zh"]){
   setLanguage(lang);
   for(const render of Object.values(pages))assert.doesNotMatch(render(state),/NaN|undefined|Infinity/);
   assert.match(pages.report(state),/30%/);
   assert.match(pages.life(state),/data-choice="a"/);
   assert.match(exportReport(g,report(g)),/Financial planning|财务规划/);
   assert.equal((pages.profile(state).match(/class="award /g)||[]).length,24);
 }
});
test("late payment cannot bypass a life decision or replay the sixth month",()=>{
 let g=until(createGame(),5);
 g.cash=0;g.monthlySalary=0;
 g=step(g,3);
 assert.equal(g.pendingSettlement.month,6);
 for(const type of ["pay-bill","extend-bill","resume"]){
   const funded=act(g,{type:"take-loan",amount:500000,term:12});
   const closed=act(funded,{type});
   assert.equal(closed.status,"paused");
   assert.equal(closed.pendingEvent.type,"course");
   assert.equal(closed.elapsedMonths,6);
   assert.equal(closed.history.length,7);
   assert.equal(closed.remainingAdvance,2);
 }
});
