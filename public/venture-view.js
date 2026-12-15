import {techPlans,techQuote} from "./tech-model.js";
import {getLanguage,money,t} from "./i18n.js";
const l=(a,b)=>getLanguage()==="zh"?b:a;
const names={
  contracts:["Contracts","长期合约"],
  balanced:["Balanced","均衡经营"],
  growth:["Expansion","快速扩张"]
};
const hints={
  contracts:["Smaller orders, less exposure to a downturn.","让出部分销售机会，减轻需求下滑的冲击。"],
  balanced:["Standard sales and exposure to demand.","按常规价格接单，承担中等需求风险。"],
  growth:["More sales potential, larger swings when demand changes.","争取更多订单，需求转弱时亏损风险更高。"]
};
const profit=x=>`<b class="${x<0?"negative":"positive"}">${x>0?"+":""}${money(x)}</b>`;
export function techDesk(g,b,config,actionButton){
  if(!g.plan||b.type!=="tech-startup"||b.salePending)return "";
  const last=b.lastComparison;
  const next={...b,activeLevel:b.level};
  const quotes=Object.keys(techPlans).map(key=>{
    const selected=(b.strategy||"balanced")===key;
    const estimate=techQuote(g,next,config,key,b.advertisingUntil>g.marketMonth);
    return `<div class="strategy-option ${selected?"chosen":""}">
      <strong>${l(...names[key])}</strong><span>${l(...hints[key])}</span>
      ${profit(estimate.profit)}
      ${selected?`<strong class="selected-plan">✓ ${l("Selected","已选择")}</strong>`:
        actionButton(l("Select ","选择")+l(...names[key]),"business-strategy",{businessId:b.id,strategy:key,locked:g.status!=="active"})}
    </div>`;
  }).join("");
  return `<div class="tech-desk">
    <h3>${l("Next month's plan","下月经营策略")}</h3>
    <p>${l("Estimated operating profit if today's demand and costs hold. Includes scheduled upgrades and ad effects, before the one-off ad fee. Actual conditions will change.","按当前需求和成本试算下月营业利润，计入已安排的升级和广告效果，未扣一次性广告费。实际行情会变化。")}</p>
    <div class="strategy-options">${quotes}</div>
    ${last?`<details><summary>${l("Compare the same month · ","同月策略复盘 · ")}${l(...names[last.strategy])}</summary>
      <p>${l("Keeping the same market, ads, level and random shocks, what if you had chosen differently?","保持上月行情、广告、等级和随机冲击一致，换个策略会怎样？")}</p>
      ${Object.entries(last.profits).map(([k,v])=>`<div class="detail-row"><span>${l(...names[k])}${last.strategy===k?l(" · actual"," · 实际"):""}</span>${profit(v)}</div>`).join("")}
    </details>`:""}
  </div>`;
}

export function operations(g,b){
  if(!b.lastRevenue&&!b.lastOperatingCost)return `<p>${l("Advance a month to see the first result.","推进一个月后查看首份经营结果。")}</p>`;
  const rows=b.recent||[],sum=rows.reduce((n,r)=>n+r.profit,0);
  return `<div class="venture-result">
    <div>${l("Latest sales − operating costs","最近一期收入 − 经营成本")}<strong>${money(b.lastRevenue)} − ${money(b.lastOperatingCost)} = ${profit(b.lastProfit)}</strong></div>
    ${rows.length>1?`<div>${l("Last ","近 ")}${rows.length}${l(" months"," 个月营业利润")}${profit(sum)}</div>`:""}
    <p>${b.lastProfit<0?(b.lastOwnerCost?l("Company cash ran out. Added to your bill: ","企业现金不足，个人账单需补 ")+money(b.lastOwnerCost):l("Costs exceeded sales. The shortfall uses company cash first.","成本超过收入，亏损先从企业现金中扣除。")):l("Profit stays in company cash. A distribution moves it to personal cash without increasing net worth.","利润留在企业账户。分红只把钱转到个人账户，不会增加净资产。")}</p>
    ${rows.length?`<details><summary>${l("Monthly breakdown","展开逐月明细")}</summary>
      ${rows.map(r=>`<div class="detail-row"><span>${t("month")} ${r.month} · ${l("Owner bill ","个人补款 ")}${money(r.ownerCost)}${r.adCost?" · "+l("Ad paid ","已付广告费 ")+money(r.adCost):""}</span>${profit(r.profit)}</div>`).join("")}
    </details>`:""}
  </div>`;
}
