import {random} from "./market.js";
import {demand} from "./finance.js";
import {essential} from "../../public/economy.js";

// Decisions change future cash flows. All charges land in a monthly bill.
export function monthlyBudget(g,ledger){
  const p=g.plan;
  const base=essential(g);
  if(!p) return base;
  const lean=p.budget==="lean";
  p.leanMonths=lean?(p.leanMonths||0)+1:0;
  const study=p.budget==="study" && g.ageMonths<720;
  if(study) p.study=(p.study||0)+1;
  if(p.study===12){
    g.monthlySalary=Math.round(g.monthlySalary*1.015);
    p.study=0;
    ledger.events.push({type:"training",amount:15000});
  }
  const adjustment=lean && p.leanMonths<=6 ? -Math.round(base*.1) : study ? 15000 : 0;
  const due=p.due||0;
  ledger.adjustment=adjustment;
  ledger.decisionCost=due;
  ledger.livingBase=base;
  if(p.decision) ledger.events.push(p.decision);
  delete p.decision;
  p.due=0;
  if(p.leanMonths===6){p.leanMonths=0;p.budget="regular";}
  return base+adjustment+due;
}

export function offerDecision(g,month){
  if(g.ageMonths>=g.endAgeMonths-1 || month%12!==6) return;
  const working=g.ageMonths<719;
  const property=g.properties.find(p=>!p.salePending && !p.self);
  const events=[
    ["Car repair","车辆维修","Replace parts for RM900, or pay RM350 and risk another RM1,200 repair (50%).","换件 RM900，或先修 RM350，有一半概率再花 RM1,200。","repair"],
    ["Family emergency","家庭急需","Pay RM1,200 next month or pay RM220 for six months.","下月支付 RM1,200，或连续六个月各付 RM220。","family"],
    ["Medical visit","医疗支出","Pay RM650 next month or spread RM720 over six bills.","下月付 RM650，或将 RM720 分摊至六期账单。","health"],
    ["Energy upgrade","节能改造","Pay RM1,800 to save RM90 per month for 24 months, or skip.","支付 RM1,800，连续24个月每月节省 RM90，或放弃。","energy"],
  ];
  if(working)events.push(["Career course","职业培训","Pay RM3,000 for a permanent 3% salary rise, or keep your cash.","花 RM3,000 获得3%加薪，或保留现金。","course"],
    ["Job change","岗位调整","Take a 5% salary cut or lose one month of pay while moving to a similar role.","长期降薪5%，或换岗并损失一个月工资。","job"]);
  if(property)events.push(["Rental repairs","出租维修","Prepare the unit for RM1,000 or leave it vacant for three months before searching.","花 RM1,000 修缮，或空置三个月后重新招租。","unit"]);
  if(g.businesses.length)events.push(["Shop campaign","店铺推广","Spend RM800 for a 50% chance of RM2,000 extra sales, or skip.","花 RM800 推广，有50%概率增加 RM2,000 收入，或跳过。","shop"]);
  if(g.elapsedMonths>=36)events.push(["Financial review","财务复盘","Spend RM240 on a payment plan to reduce costs by RM60 for six months, or skip.","花 RM240 制定节支计划，连续六个月每月节省 RM60，或跳过。","review"]);
  if(!working)events.push(["Home assistance","居家协助","Choose six monthly visits for RM170 each or prepay RM950.","每月 RM170，共六期，或预付 RM950。","help"]);
  const [en,zh,a,b,kind]=working&&month===6?events[4]:events[Math.floor(random(g.scenarioSeed,month,"life-choice")*events.length)];
  g.pendingEvent={id:"choice-"+month,type:kind,title:{en,zh},body:{en:a,zh:b},choices:true,propertyId:property?.id};
}
export function chooseEvent(g,choice){
  demand(["a","b"].includes(choice),"Choose a response");
  const first=choice==="a",p=g.plan,e=g.pendingEvent;
  const hit=random(g.scenarioSeed,g.marketMonth,"outcome")<.5;
  let due=0;
  const spread=(amount,left)=>{(p.instalments??=[]).push({amount,left});};
  switch(e.type){
    case "course": if(first){due=300000;g.monthlySalary=Math.round(g.monthlySalary*1.03);}break;
    case "job": if(first)g.monthlySalary=Math.round(g.monthlySalary*.95);else p.missedSalary=true;break;
    case "family": if(first)due=120000;else spread(22000,6);break;
    case "health": if(first)due=65000;else spread(12000,6);break;
    case "help": if(first)spread(17000,6);else due=95000;break;
    case "energy": if(first){due=180000;spread(-9000,24);}break;
    case "review": if(first){due=24000;spread(-6000,6);}break;
    case "repair":due=first?90000:35000+(hit?120000:0);break;
    case "shop":if(first){due=80000;p.saleBonus=hit?200000:0;}break;
    case "unit":{
      const home=g.properties.find(h=>h.id===e.propertyId);
      if(first)due=100000;
      else if(home){home.occupied=false;home.vacantSince=g.marketMonth+3;home.leaseStartsMonth=null;}
      break;
    }
    default:throw Error("Invalid event");
  }
  p.due=due;
  p.decision={type:e.type,choice,amount:due};
}
export function instalments(g){
  const items=g.plan.instalments??[];
  const cost=items.reduce((s,i)=>s+i.amount,0);
  g.plan.instalments=items.filter(i=>--i.left>0);
  return cost;
}
