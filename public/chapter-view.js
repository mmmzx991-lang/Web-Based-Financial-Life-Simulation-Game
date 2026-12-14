import {stageNames} from "./economy.js";
import {medalArt} from "./medallions.js";
import {badges} from "./badges.js";
import {
  legacyChapters,
  milestones,
  depositStageEnd,
  stockStageEnd,
  profitMedals,
  stage,
  depositRates,
} from "./chapters.js";
import { getLanguage, text, money } from "./i18n.js";
export const label = (en, zh) => (getLanguage() === "zh" ? zh : en);
export function goalLabel(c) {
  if (c.start >= 60)
    return label(
      "Living costs covered by investment income",
      "投资收入覆盖生活费",
    );
  if (c.start >= 45)
    return label("Cash growth plus debt repaid", "现金增长与减债");
  return label("Inflation-adjusted wealth growth", "实际财富增长");
}
function breakdown(c, r) {
  if(r.parts){
    const weakest=[...r.parts].sort((a,b)=>a.value/a.max-b.value/b.max)[0];
    const next=r.month===36?label("Spot stocks unlocked","已开放股票现货"):label("Full market, property and business unlocked","已开放综合交易、购房和开店");
    const steps={
      paid:label("Check bills before advancing three months.","推进三个月前检查账单。"),
      reserve:label("Keep three months of basic costs liquid.","保留三个月可随时动用的生活费。"),
      growth:label("Compare returns after fees with your savings plan.","比较扣费收益与储蓄基准。"),
      exposure:label("Aim for two stocks worth RM100 each or more and a combined market allocation of 10–80% of liquid net assets.","至少两只股票每只市值达到 RM100，证券仓位占流动净资产的10%至80%。"),
      risk:label("Keep at least one month of cash and avoid late payments.","留出一个月现金，避免逾期。"),
      protection:label("Try cover or a deposit of at least half a month of living costs.","可选保险或存入至少半个月生活费的定存。")
    };
    return `<div class="grade-list">${r.parts.map(p=>`<p>${label(...stageNames[p.key])} <b>${p.value}/${p.max}</b></p><progress max="${p.max}" value="${p.value}"></progress>`).join("")}</div>
      <p>${weakest.value<weakest.max?label("Review first: ","优先改善：")+label(...stageNames[weakest.key])+" · "+steps[weakest.key]:label("Full marks","满分")}</p><strong>${next}</strong>`;
  }
  return `<p>${label("On-time bills", "按时付账")} ${r.paid}/40 · ${label("Cash reserve", "应急储备")} ${r.reserve}/35 · ${goalLabel(c)} ${r.goal}/25</p>`;
}
export function chapterPanel(g) {
  if (!g.journey) return "";
  const n = stage(g);
  const start = [0, depositStageEnd, stockStageEnd][n - 1];
  const end = [
    depositStageEnd,
    stockStageEnd,
    g.endAgeMonths - g.startAgeMonths,
  ][n - 1];
  const heading = [
    label("Saving and protection", "储蓄与保障"),
    label("Stock investing", "股票投资"),
    label("Open market", "综合交易"),
  ][n - 1];
  return `<div class="chapter-track">
    <div><b>${n} / 3 · ${heading}</b><span>${g.elapsedMonths-start} / ${end-start} ${text({en:"months",zh:"个月"})}</span></div>
    <progress aria-label="${heading}" value="${g.elapsedMonths-start}" max="${end-start}"></progress>
    <small>${n===1?label("Next · Stock trading after month 36","下一阶段 · 第36个月结算后开放股票"):n===2?label("Next · All markets after month 96","下一阶段 · 第96个月结算后开放综合市场"):label("All markets unlocked","综合市场已开放")}</small></div>`;
}
export function resultCard(g) {
  const j = g.journey;
  const r = j.results.find((r) => r.id === j.notice);
  const m = [...milestones, ...legacyChapters].find((m) => m.id === r?.id);
  if(r?.parts){
    const b=badges.find(b=>b.id===r.id);
    return `<section class="celebration">${medalArt(b)}<p class="eyebrow">${text(b.name)} · ${label("Month ","第 ")}${r.month}${label(""," 个月")}</p><h2>${label("Stage results","阶段结算")} · ${r.total}/100</h2>
       ${breakdown({},r)}<p>${label("Months waiting","待推进月数")} · ${j.carry}</p>
       <div class="action-row"><button class="button primary" data-chapter-continue>${label("Continue game","继续游戏")}</button><button class="button secondary" data-save-exit>${label("Save and exit","保存并退出")}</button></div></section>`;
  }
  const awardNames = profitMedals
    .filter((m) => j.pendingMedals?.includes(m.id))
    .map((m) => `<p>🏅 ${text(m.name)}</p>`)
    .join("");
  return `${r && m ? `<h2>${label("Stage results", "阶段结算")} · ${r.total}/100</h2><p>🏅 ${text(m.name)} · ${label("Month", "第")} ${r.month}${label("", " 个月")}</p>${breakdown({ start: r.startAge ?? m.start }, r)}` : `<h2>${label("Medal earned", "获得新奖章")}</h2>`}${awardNames}<div class="action-row"><button class="button primary" data-chapter-continue>${label("Continue game", "继续游戏")}</button><button class="button secondary" data-save-exit>${label("Save and exit", "保存并退出")}</button></div>`;
}
export function medals(games, onlyEarned = false) {
  const results = games.flatMap((g) => g.results || []);
  const ids = new Set(games.flatMap((g) => g.achievements || []));
  if(results.some(r=>r.parts)||games.some(g=>g.awardLog)){
    const logged=new Set(games.flatMap(g=>g.awardLog||[]).map(a=>a.id));
    return badges.filter(b=>logged.has(b.id)||ids.has(b.id)||results.some(r=>r.id===b.id)).map(b=>{
      const result=results.find(r=>r.id===b.id);
      return `<details class="report-award"><summary>${medalArt(b)} ${text(b.name)}${result?" · "+result.total+"/100":""}</summary>${result?breakdown({},result):text(b.how)}</details>`;
    }).join("");
  }
  const rows = [
    ...milestones,
    ...profitMedals,
    ...legacyChapters.filter((m) => results.some((r) => r.id === m.id)),
  ].map((m) => {
    const r = results.find((r) => r.id === m.id);
    const earned = r || ids.has(m.id);
    if (onlyEarned && !earned) return "";
    return `<details><summary>${earned ? "🏅" : "○"} ${text(m.name)}${r ? " · " + r.total + "/100" : ""}</summary>${r ? breakdown({ start: r.startAge ?? m.start }, r) : earned ? label("Earned", "已获得") : label("Locked", "未获得")}</details>`;
  });
  return `<section class="panel"><h2>${label("Chapter medals", "我的奖章")}</h2>${rows.join("")}</section>`;
}
export function depositPanel(g) {
  if (!g.journey) return "";
  return `<section class="panel"><h2>${label("Fixed deposits", "定期存款")}</h2><p>${label("At maturity, principal and interest return to cash before bills. Early withdrawal returns principal only.", "到期本息会在扣账单前转入现金。提前支取仅退还本金。")}</p><form class="inline-form" data-form="open-deposit"><label>RM <input name="amount" type="number" min="0.01" step="0.01" required></label><label>${label("Term", "期限")} <select name="term">${Object.entries(
    depositRates,
  )
    .map(
      ([term, rate]) =>
        `<option value="${term}">${term} ${label("months", "个月")} · ${(rate * 100).toFixed(1)}% ${label("annual", "年利率")}</option>`,
    )
    .join(
      "",
    )}</select></label><button type="submit" class="button primary">${label("Deposit", "办理定存")}</button></form>${g.journey.deposits.map((d) => `<p>${money(d.amount)} · ${label("Matures in month", "到期月份")} ${d.due} · ${label("Interest", "利息")} ${money(d.interest)} <button class="button secondary" data-action="redeem-deposit" data-deposit-id="${d.id}">${label("Withdraw early", "提前支取")}</button></p>`).join("")}</section>`;
}
