// A full reproducible Standard run with ordinary player actions, no balance edits.
import {createGame,act,report} from "../server/core/simulation.js";
import {MODES,DIFFICULTIES} from "../server/core/config.js";
import {essential} from "../public/economy.js";
import assert from "node:assert/strict";
for(const mode of Object.keys(MODES))for(const difficulty of Object.keys(DIFFICULTIES)){
 let g=createGame({mode,difficulty});
 const doAction=(type,values={})=>{g=act(g,{type,...values})};
 for(let step=0;step<1100 && g.status!=="completed";step++){
   if(g.journey.notice){g.journey.notice=null;continue;}
   if(g.pendingEvent){
     const {type}=g.pendingEvent;
     doAction("acknowledge-event",{choice:["course","unit","energy","review"].includes(type)&&g.cash>500000?"a":"b"});
     continue;
   }
   if(g.unpaidBill){
     if(g.savings>=g.unpaidBill.amount)doAction("savings-withdraw",{amount:g.unpaidBill.amount});
     else if(g.retirementBalance>=g.unpaidBill.amount&&g.ageMonths>=720)doAction("retirement-withdraw",{amount:g.unpaidBill.amount});
     else break;
     doAction("pay-bill");continue;
   }
   if(g.status==="paused"){doAction("resume");continue;}
   const base=essential(g);
   // Over 58 years an expert needs additional income beyond a salary.
   if(g.mode==="full-life" && difficulty==="expert" && g.elapsedMonths===96 && !g.businesses.length){
     doAction("savings-withdraw",{amount:g.savings});
     doAction("start-business",{businessType:"online-store"});
   }
   const shop=g.businesses[0];
   if(shop?.cash>2000000)doAction("business-dividend",{businessId:shop.id,amount:shop.cash-500000});
   if(g.ageMonths>=720&&!g.plan.autoDraw)doAction("toggle-draw");
   const budget=g.mode==="full-life"&&g.ageMonths<660?"study":"lean";
   if(g.plan.budget!==budget)doAction("set-budget",{budget});
   if(g.savings>0 && g.cash<4*base)doAction("savings-withdraw",{amount:Math.min(g.savings,7*base-g.cash)});
   if(g.ageMonths<720 && g.elapsedMonths>=36 && g.cash>base*9){
     const amount=g.cash-7*base;
     doAction("savings-deposit",{amount:Math.ceil(amount*.4)});
     doAction("retirement-deposit",{amount:Math.floor(amount*.6)});
   }
   if(g.ageMonths>=720 && g.cash+g.retirementBalance<base*10 && g.properties.length&&!g.properties[0].salePending){
     doAction("sell-property",{propertyId:g.properties[0].id});
   }
   doAction("advance",{months:3});
 }
 console.log(mode,difficulty,g.elapsedMonths,g.status,Math.round(report(g).netWorth/100));
 if(g.status!=="completed")process.exitCode=1;
 assert.equal(g.history.length,g.elapsedMonths+1);
}
