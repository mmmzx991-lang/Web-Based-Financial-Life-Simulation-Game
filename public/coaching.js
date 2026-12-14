import {getLanguage,money} from "./i18n.js";
import {essential} from "./economy.js";
const l=(a,b)=>getLanguage()==="zh"?b:a;
export function controls(g){
  if(!g.plan||["bankrupt","completed"].includes(g.status))return "";
  const retired=g.ageMonths>=720;
  const phase=g.elapsedMonths<36?0:g.elapsedMonths<96?1:2;
  const lowCash=g.cash<essential(g)*3;
  const hints=[
    l("Keep three months of expenses available. Use Bank for deposits and Market for insurance.","保留三个月生活费。银行可定存，市场可购买保险。"),
    l("Compare two stocks. Invest within your budget and watch trading fees.","对比两只股票，控制仓位，注意交易手续费。"),
    l("Plan for monthly bills before adding a property or opening a shop.","买房或开店前，先检查每月还款和生活费。")];
  return `<section class="panel plan-coach"><p class="eyebrow">${l("Monthly plan","每月计划")} · ${money(essential(g))}</p>
    <h2>${hints[phase]}</h2>
    ${lowCash?`<p class="negative">${l("Cash covers less than three months. Withdraw available funds before the next bill. Retirement funds unlock at 60.","可用现金不足三个月生活费。下期账单前可从银行提款，退休金满60岁才能提取。")}</p>`:""}
    <div class="action-row">${[["regular",l("Regular","日常")],["lean",l("Save 10%","节省10%")],...(!retired?[["study",l("Study +RM150","进修 +RM150")]]:[])].map(([id,name])=>`<button class="button ${g.plan.budget===id?"primary":"secondary"}" data-action="set-budget" data-budget="${id}">${name}</button>`).join("")}
    ${retired?`<button class="button secondary" data-action="toggle-draw">${g.plan.autoDraw?l("Stop pension draw","关闭退休金自动提款"):l("Enable pension draw","开启退休金自动提款")}</button>`:""}</div>
    <p>${l("Lean lasts up to six months. ","节省计划持续最多六个月。")}${retired?l("Automatic withdrawals target three months of cash after bills. They move your existing savings.","自动提款在支付账单后补足三个月生活费，使用已有退休金。"):l("Each 12 months of study raises future pay by 1.5%.","累计进修12个月后，工资提高1.5%。")} ${retired?"":(g.plan.study||0)+"/12"}</p>
    ${g.plan.decision?`<p>${l("Last decision · next bill adjustment","上次决定 · 下期账单调整")} ${money(g.plan.due+(g.plan.instalments||[]).reduce((n,x)=>n+x.amount,0))}</p>`:""}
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
