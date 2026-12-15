import {getLanguage, money, t} from "./i18n.js";
import {sample, exercise} from "./practice.js";
const l=(en,zh)=>getLanguage()==="zh"?zh:en;
const both={
  phone:[["Pay annually","改为年付"],["Keep monthly","维持月付"]],
  stall:[["Rent the stall","租摊位"],["Skip","不参加"]],
  service:[["Pay for service","做保养"],["Risk a repair","承担维修风险"]],
  pass:[["Buy the pass","买通票"],["Skip","不买"]],
  course:[["Take the course","报名培训"],["Keep cash","保留现金"]],
  job:[["Take a pay cut","接受降薪"],["Change jobs","换工作"]],
  family:[["Pay in full","一次付清"],["Pay in instalments","分六期付"]],
  health:[["Pay in full","一次付清"],["Pay in instalments","分六期付"]],
  help:[["Pay monthly","按月付"],["Prepay","预付"]],
  energy:[["Install","安装"],["Skip","暂不安装"]],
  review:[["Start the plan","开始节支"],["Skip","暂不参加"]],
  repair:[["Replace parts","更换零件"],["Try a repair","尝试维修"]],
  shop:[["Run campaign","推广"],["Skip","暂不推广"]],
  unit:[["Repair now","立即修缮"],["Leave vacant","暂时空置"]],
};
export function choiceName(type,choice){
  const names=both[type];
  return names?l(...names[choice==="a"?0:1]):choice.toUpperCase();
}
function recap(g,report=false){
  const d=g.plan?.lastChoice;
  if(!d||(!report&&g.elapsedMonths-d.month>=3))return "";
  const a=d.choice==="a";
  const feedback={
    phone:()=>l("Paying RM 480 frees up RM 600 across 12 bills. Net saving RM 120, with less cash in the first month.","年付共抵扣 RM 600，扣除 RM 480 后净省 RM 120，但首月现金压力更大。"),
    stall:()=> (a?l("Net stall result ","摊位净收益 ")+money(d.bonus-d.due)+" · ":"")+l("Expected gain is 60% × RM 650 − RM 300 = RM 90. A failed sale costs RM 300.","期望收益为 60% × RM 650 − RM 300 = RM 90，卖不掉会亏 RM 300。"),
    service:()=>l("Next bill adds ","下期账单增加 ")+money(d.due)+l(". A repair averages RM 150. Maintenance costs RM 30 more on average but avoids a RM 600 surprise.","。维修期望成本 RM 150，保养平均多付 RM 30，但能避免突然支出 RM 600。"),
    pass:()=> (a?(d.passActive?l("Route opened. Six bills save RM 600. ","线路开通，六期共省 RM 600。"):l("Route failed. You lose RM 250. ","线路未开通，损失 RM 250。")):"")+l("Expected gain is RM 50. You need three discounted bills to recover the cost.","期望净收益 RM 50，至少要有三期优惠才能回本。"),
    course:()=>a?l("Monthly pay rose by ","月薪增加 ")+money(d.wageDelta)+(d.wageDelta>0?l(". At this rate the fee takes ","。按这次加薪计算，需要 ")+Math.ceil(d.due/d.wageDelta)+l(" paid months to recover."," 个发薪月回本。"):""):l("You kept RM 3,000 but gave up an initial monthly raise of ","保住 RM 3,000，放弃的初始月加薪为 ")+money(Math.round(d.salary*1.03)-d.salary),
    job:()=>a?l("Monthly pay fell by ","月薪减少 ")+money(-d.wageDelta)+l(". After about 20 months that adds up to one original salary.","。约 20 个月后，累计少拿一份原月薪。"):l("You miss one salary but keep your wage rate. Check the next bill.","换岗少领一个月工资，保留原工资水平。注意下一期账单。"),
    family:()=>l("Six payments cost RM 1,320, RM 120 more than paying in full.","分期合计 RM 1,320，比一次付清多花 RM 120。"),
    health:()=>l("Six payments cost RM 720. Paying RM 650 once saves RM 70.","分期合计 RM 720，一次付清可省 RM 70。"),
    help:()=>l("Monthly visits cost RM 1,020 in total. Prepaying saves RM 70 but uses cash sooner.","按月合计 RM 1,020，预付节省 RM 70，但要提前占用现金。"),
    energy:()=>l("RM 1,800 ÷ RM 90 = 20 months to recover the cost. A full 24 months saves RM 360 net.","RM 1,800 ÷ RM 90 = 20 个月回本，完整 24 个月净省 RM 360。"),
    review:()=>l("The plan breaks even after four months and saves RM 120 over six.","计划四个月回本，满六个月净省 RM 120。"),
    repair:()=>l("Your next repair bill is ","下期维修费用为 ")+money(d.due)+l(". The low quote averages RM 950 including repeat repairs, versus RM 900 for replacement.","。便宜方案计入返修风险后，平均费用 RM 950，高于换件的 RM 900。"),
    shop:()=>a?l("Campaign gain after cost ","推广扣费后净收益 ")+money(d.bonus-d.due)+l(". Expected gain was RM 200, but each result varies.","。期望收益为 RM 200，单次结果有波动。"):l("You avoid risking RM 800 and forgo an expected RM 200 gain.","避免了 RM 800 的损失风险，也放弃了 RM 200 的期望收益。"),
    unit:()=>l("Compare RM 1,000 with at least three months of missed rent. A new tenant may take longer.","把 RM 1,000 与至少三个月的租金损失比较，重新招租还需要时间。"),
  };
  if(!feedback[d.type])return "";
  return `<div class="choice-recap"><strong>${l("Decision at month ","第 ")}${d.month}${l(" · "," 月决策 · ")}${choiceName(d.type,d.choice)}</strong> ${feedback[d.type]()}</div>`;
}
function result(item,answer){
  return `<div class="practice-result" role="status"><b class="${answer===item.correct?"positive":"negative"}">${answer===item.correct?l("Correct","答对了"):l("You chose ","你选择了 ")+item.options[answer]+l(" · Answer"," · 正确答案")} · ${item.options[item.correct]}</b><p>${item.why}</p></div>`;
}
export function practicePanel(g){
  if(!g.plan||g.status!=="active")return "";
  const current=sample(g),record=g.plan.practice,done=record?.last?.sample.quarter===current.quarter;
  const item=exercise(done?record.last.sample:current,getLanguage()==="zh");
  return `${recap(g)}<section class="panel practice-card">
    <div class="practice-top"><strong>${l("Quarterly challenge","季度挑战")} · Q${current.quarter+1}</strong>
    <span>${l("Optional · correct ","可跳过 · 答对 ")}${record?.correct||0}/${record?.attempts||0}</span></div>
    <h2>${item.prompt}</h2>
    ${done?result(item,record.last.answer)+(item.view!=="life"?`<button class="text-button" data-view="${item.view}">${t(item.view)} →</button>`:""):
      `<div class="practice-answers">${item.options.map((v,i)=>`<button class="button secondary" data-action="answer-practice" data-answer="${i}" data-quarter="${current.quarter}">${v}</button>`).join("")}</div>`}
  </section>`;
}
export function practiceReview(g){
  const record=g.plan?.practice;
  if(!record)return recap(g,true);
  const missed=Object.values(record.topics).filter(r=>!r.correct);
  return `${recap(g,true)}<section class="panel practice-card">
    <h2>${l("Practice · correct ","季度挑战 · 答对 ")}${record.correct}/${record.attempts}</h2>
    <p>${l("Practice does not affect the financial score.","练习不影响财务得分。")}</p>
    ${missed.length?`<details><summary>${l("Topics to revisit","待复习知识点")} (${missed.length})</summary>${missed.map(r=>{
      const item=exercise(r.sample,getLanguage()==="zh");
      return `<h3>${item.prompt}</h3>${result(item,r.answer)}`;
    }).join("")}</details>`:l("No topics waiting for review.","目前没有待复习的错题。")}
  </section>`;
}
