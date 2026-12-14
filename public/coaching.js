import {getLanguage,money} from "./i18n.js";
import {essential} from "./economy.js";
const l=(a,b)=>getLanguage()==="zh"?b:a;
export function controls(g){
  if(!g.plan||["bankrupt","completed"].includes(g.status))return "";
  const retired=g.ageMonths>=720;
  const base=essential(g);
  const adjustments=(g.plan.due||0)+(g.plan.instalments||[]).reduce((n,x)=>n+x.amount,0);
  const budget=g.plan.budget;
  const estimate=base+adjustments+(budget==="lean"?-Math.round(base*.1):budget==="study"?15000:0);
  const options=[
    ["regular",l("Regular","日常")],["lean",l("Save 10%","节省 10%")],
    ...(!retired?[["study",l("Study +RM150","进修 +RM150")]]:[])
  ];
  const explanation=budget==="lean"?
    l("Reduced living costs for "+(6-(g.plan.leanMonths||0))+" more months.","生活费优惠剩余 "+(6-(g.plan.leanMonths||0))+" 个月。"):
    budget==="study"?l("Study for 12 months for a 1.5% raise.","累计进修 12 个月可加薪 1.5%。")+" · "+(g.plan.study||0)+"/12":
    retired?l("Auto draw uses your pension to keep three months of cash.","自动提款会从退休金补足三个月生活费。"):
    l("Save for up to 6 months or study for a pay rise.","节省计划每次最多 6 个月，进修 12 个月可加薪 1.5%。");
  const frozen=g.status!=="active";
  return `<section class="panel budget-panel">
    <div class="panel-heading"><h2>${l("Living budget","生活预算")}</h2><button class="text-button" data-view="bank">${l("Bank →","银行 →")}</button></div>
    <div class="budget-options" role="group" aria-label="${l("Monthly plan","月度计划")}">
      ${options.map(([id,name])=>`<button data-action="set-budget" data-budget="${id}" aria-pressed="${budget===id}" data-locked="${frozen}">${name}</button>`).join("")}
    </div>
    <p>${frozen?l("Resolve the pending month to change plans.","请先处理待办事项，再调整预算。"):explanation}</p>
    ${retired?`<button class="text-button" data-action="toggle-draw">${g.plan.autoDraw?l("Stop pension draw","关闭退休金自动提款"):l("Enable pension draw","开启退休金自动提款")}</button>`:""}
    ${adjustments?`<div class="detail-row"><span>${l("Includes decisions","其中决策调整")}</span><strong>${money(adjustments)}</strong></div>`:""}
    <div class="detail-row"><span>${l("Estimated living costs","预计生活支出")}</span><strong>${money(estimate)}</strong></div>
    ${g.cash+g.savings<base*3?`<small class="reserve-warning">${l("Cash and savings cover less than 3 months.","现金与活期储蓄不足三个月基本生活费。")}</small>`:""}
  </section>`;
}
export function advice(g,s){
  const target=3*essential(g),liquid=g.cash+g.savings,short=target-liquid;
  const diff=s.realNetWorth-s.realBenchmark;
  const fees=s.totalRecordedFees+(g.pendingSettlement?.ledger?.fees||0)+(g.actionLedger?.fees||0);
  const messages=[
    short>0?l("Set aside "+money(short)+" more to reach three months of expenses.","再留出 "+money(short)+" 就能覆盖三个月的基本生活费。"):l("You have three months of liquid reserves. Keep this buffer available.","流动储备已达三个月，留出这部分资金应对突发支出。"),
    diff<0?l("You trail the savings plan by "+money(-diff)+" in today's money. Check idle balances and compare your fees with returns.","实际财富落后储蓄基准 "+money(-diff)+"。比较闲置资金、手续费和投资收益。"):l("You matched or beat the savings plan by "+money(diff)+". Check how much risk you took.","实际财富达到或超过储蓄基准，差额为 "+money(diff)+"。查看承担的风险。"),
    l("Fees paid or due: "+money(fees)+". Combine small orders when minimum fees dominate.","已付或应付手续费 "+money(fees)+"。最低收费占比过高时，尝试合并小额订单。"),
  ];
  if(s.score.risk<70)messages.push(l("Review your largest loss. Reduce leverage and keep a cash buffer.","回看最大跌幅，降低杠杆并保留现金。"));
  if(s.unpaidMonths||s.score.debt<80)messages.push(l("Check the next instalment before locking up more cash. Pay overdue bills first.","先处理逾期账单，再核对下次还款额，最后决定定存金额。"));
  if(s.bankrupt)messages.unshift(l("Your bills exceeded available cash. Replay this mode with fewer fixed commitments.","可用现金不足以支付账单。重玩时降低每月固定支出。"));
  return messages;
}
export function review(g,s){
  if(!g.plan)return "";
  return `<section class="panel plan-coach"><p class="eyebrow">${l("Financial health","财务健康报告")}</p>
    <h2>${s.bankrupt?l("What ended this run?","为什么本局破产？"):s.score.total>=80?l("Strong result","表现稳健"):s.score.total>=60?l("Room to improve","仍可改善"):l("Revisit the basics","重新检查基本收支")}</h2>
    <ul>${advice(g,s).map(t=>`<li>${t}</li>`).join("")}</ul>
    <details><summary>${l("How points work","评分怎么算")}</summary>${l("Wealth compares real net worth with savings. Risk uses cash reserves, losses and forced sales. Cash flow tracks bills. Debt includes arrears. Planning counts months with protection, balanced stock holdings or diverse later income. Finish without bankruptcy to complete the run.","财富对比实际净资产与储蓄基准。风险考察储备、回撤及强平。现金流看账单，负债看负债率及逾期。规划按各阶段的保障、合理持股或后期分散投资及收入计算。到达结束年龄且未破产即通关。")}</details></section>`;
}
