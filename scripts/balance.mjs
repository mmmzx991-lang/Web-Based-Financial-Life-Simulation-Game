import {createGame,act,report} from "../server/core/simulation.js";
import {MODES,DIFFICULTIES} from "../server/core/config.js";
import assert from "node:assert/strict";
for(const mode of Object.keys(MODES))for(const difficulty of Object.keys(DIFFICULTIES)){
 let g=createGame({mode,difficulty});
 if(mode==="retirement")g=act(g,{type:"toggle-draw"});
 const finish=(g.endAgeMonths-g.ageMonths);
 let firstBill;
 for(let n=0;n<500&&g.status!=="completed"&&!g.unpaidBill;n++){
   if(g.journey.notice)g.journey.notice=null;
   const action=g.pendingEvent?{type:"acknowledge-event",choice:"b"}:
     g.journey.carry?{type:"continue-months"}:{type:"advance",months:3};
   g=act(g,action);
   if(g.unpaidBill)firstBill=g.marketMonth;
   if(g.elapsedMonths>=96&&!process.argv.includes("--full"))break;
 }
 const [,a,b]=[0,...g.journey.results.map(r=>r.total)];
 console.log(mode,difficulty,a,b,g.elapsedMonths+"/"+finish,Math.round(g.cash/100),Math.round(report(g).score.total),firstBill?"bill "+firstBill:g.status);
 assert.equal(g.history.length,g.elapsedMonths+1);
 if(!process.argv.includes("--full"))assert.ok(g.elapsedMonths>=96);
}
