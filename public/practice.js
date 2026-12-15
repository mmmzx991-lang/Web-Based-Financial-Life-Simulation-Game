import {essential} from "./economy.js";
import {stage,depositRates} from "./chapters.js";
import {emergencyCover} from "./protection.js";
import {tradeFee} from "./order-math.js";

// A saved exercise holds its original numbers even if the player trades later.
export function sample(g){
  const quarter=Math.floor(g.elapsedMonths/3);
  const part=stage(g);
  return {quarter,part,base:essential(g),cash:g.cash+g.savings,price:g.prices["meridian-tech"],
    home:g.history.at(-1)?.rent||0,
    business:g.businesses.find(b=>b.lastRevenue>0)?.lastRevenue||0};
}
const rounds=[
  ["reserve","deposit","cover","lock","budget","inflation","finance"],
  ["fee","roundtrip","exposure","yield","minimum","diversify","inflation","reserve"],
  ["margin","rent","leverage","distribution","campaign","owner","reserve","fee","inflation","finance","diversify"]
];
export function exercise(s,zh=false) {
  const l=(a,b)=>zh?b:a;
  const m=n=>"RM "+(n/100).toFixed(2);
  const sequence=rounds[s.part-1],n=s.quarter-[0,12,32][s.part-1];
  const topic=sequence[n%sequence.length];
  const target=s.base*3,amount=(10+s.quarter%11)*10000;
  const value=s.price*(s.quarter%7+2),fee=tradeFee(value);
  const q=(prompt,a,b,c,why,view="market")=>{
    const correct=(s.quarter*7+Math.floor(s.quarter/3)+1)%3;
    const options=[b,c];options.splice(correct,0,a);
    return {topic,prompt,options,correct,why,view};
  };
  switch(topic){
    case "reserve":return q(
      l("Your basic costs are "+m(s.base)+" a month. How much covers three months?","每月基本生活费为 "+m(s.base)+"，三个月应急金要留多少？"),
      m(target),m(s.base),m(s.base*6),
      l("Multiply monthly costs by 3. Cash and savings total ","月支出 × 3。你的现金与活期储蓄共 ")+m(s.cash)+
      (s.cash<target?l(". Gap ","，缺口 "):l(". Extra ","，超出 "))+m(Math.abs(target-s.cash))+l(".","。"),"bank");
    case "deposit":return q(
      l("Lock "+m(amount)+" for 3 months at 3.2% a year. How much interest?","存入 "+m(amount)+"，年利率 3.2%，存三个月能拿多少利息？"),
      m(Math.round(amount*depositRates[3]/4)),m(amount*.032),m(amount*.04),
      l("Annual rates cover a year. Multiply principal by 3.2% × 3/12. Early withdrawal cancels the interest.","利息 = 本金 × 3.2% × 3/12。提前支取会失去整期利息。"),"bank");
    case "cover":{
      const bill=amount+80000,net=bill-emergencyCover.deductible;
      return q(l("A covered bill is "+m(bill)+". After the RM 200 deductible, insurance pays 80%, capped at RM 2,000. Payout?","突发账单 "+m(bill)+"，先扣 RM 200 免赔额，再赔 80%，封顶 RM 2,000。能赔多少？"),
        m(Math.min(emergencyCover.payoutLimit,Math.round(net*emergencyCover.reimbursementRate))),m(bill*.8),m(net),
        l("Subtract the deductible before multiplying. Apply the cap last. The monthly premium is separate.","先减免赔额，再乘赔付比例，最后检查上限。每月保费另算。"));
    }
    case "lock":return q(l("A bill is due in two months. Where should its payment stay?","两个月后要交账单，这笔钱放在哪里能随时支付又不用提前解约？"),l("Cash","现金"),l("3-month deposit","三个月定存"),l("12-month deposit","一年定存"),l("Both deposits mature too late. Set aside the bill before locking the rest.","两种定存都赶不上账期。先留够账单，再存剩余的钱。"),"bank");
    case "budget":return q(l("Basic costs are "+m(s.base)+". How much does one lean month save?","基本生活费 "+m(s.base)+"。选择节省计划，一个月能省多少？"),m(Math.round(s.base*.1)),m(s.base*.9),m(s.base*.01),l("The 10% cut applies to basic costs. It does not reduce loan payments.","节省额是基本生活费的 10%，贷款还款不变。"),"life");
    case "finance":return q(l("Choose RM 1,200 now or RM 220 × 6. How much extra does the instalment plan cost?","一次付 RM 1,200 或分六期每期 RM 220。分期多花多少？"),"RM 120","RM 220","RM 0",l("Six payments total RM 1,320. You keep more cash now but pay RM 120 extra overall.","分期总额 RM 1,320。短期现金压力小，总支出多 RM 120。"),"bank");
    case "inflation":return q(l("Prices rise 5% while cash earns 2%. What happens to buying power?","假设物价涨 5%，存款收益为 2%，购买力怎么变？"),l("Falls","下降"),l("Rises","上升"),l("Unchanged","不变"),l("1.02 ÷ 1.05 ≈ 0.971. Your money buys about 2.9% less. Compare real wealth in Reports.","1.02 ÷ 1.05 ≈ 0.971，实际能买到的东西少了约 2.9%。报告里可对比实际财富。"),"report");
    case "fee":return q(l("MTEC is "+m(s.price)+". Buy "+value/s.price+" shares. Total at 0.25% fee, RM 1 minimum?","子午科技现价 "+m(s.price)+"，买 "+value/s.price+" 股，费率 0.25%，最低 RM 1。共扣多少？"),m(value+fee),m(value),m(value-fee),l("Order value ","成交额 ")+m(value)+l(" plus fee "," 加手续费 ")+m(fee)+".");
    case "roundtrip":return q(l("Buy "+m(value)+" and sell next month at the same price. Loss from fees?","买入 "+m(value)+"，下个月原价卖出。两次手续费共损失多少？"),m(2*fee),m(fee),m(0),l("Each side costs ","买卖各收 ")+m(fee)+l(". A flat price still means a net loss.","。价格没跌，净收益也可能为负。"));
    case "minimum":return q(l("Each order costs 0.25% with RM 1 minimum. Cheapest way to buy RM 400 at one price?","每笔费率 0.25%，最低 RM 1。同价买入 RM 400，哪种手续费最低？"),"1 × RM 400","4 × RM 100","8 × RM 50",l("One order costs RM 1. Four cost RM 4 and eight cost RM 8 because each pays the minimum.","一笔 RM 1，四笔 RM 4，八笔 RM 8。每次下单都要重新计算最低收费。"));
    case "exposure":return q(l("A stock is 60% of your portfolio. It falls 20%, everything else stays flat. Portfolio loss?","一只股票占组合 60%，下跌 20%，其他资产不变。组合亏多少？"),"12%","20%","40%",l("60% × 20% = 12%. A large position amplifies the impact of one company.","60% × 20% = 12%。单只股票仓位越重，组合越受它影响。"),"assets");
    case "yield":return q(l("A share pays RM 2 a year. At RM 50 per share, what is the dividend yield?","每股一年分红 RM 2，现价 RM 50，股息率是多少？"),"4%","2%","25%",l("Divide annual dividends by price. A falling price can wipe out dividend income.","年股息除以股价。股价下跌可能抵消分红。"));
    case "diversify":return q(l("Which mix is less exposed to a single industry downturn?","哪种组合更能分散单一行业下行的风险？"),l("Bank + healthcare","银行＋医疗"),l("Two banks","两家银行"),l("One bank","一家银行"),l("Different sectors reduce shared industry risk. They can still fall together in a recession.","跨行业能分散行业风险，经济衰退时仍可能一起跌。"));
    case "margin":{
      const revenue=s.business||1200000,cost=Math.round(revenue*.85);
      return q(l("Sales of "+m(revenue)+" and costs of "+m(cost)+". Operating profit?","营业收入 "+m(revenue)+"，假设成本 "+m(cost)+"。营业利润是多少？"),m(revenue-cost),m(revenue),m(cost),l("Subtract operating costs from sales. Retained profit stays in the business until distributed.","收入减经营成本才是营业利润。留在企业里的钱要通过分红才转入个人现金。"),"business");
    }
    case "owner":return q(l("A firm has RM 600 in cash and loses RM 900. What enters the owner's bill?","企业现金 RM 600，当月亏损 RM 900。个人账单需要补多少？"),"RM 300","RM 900","RM 0",l("Company cash absorbs RM 600 first. Keeping a reserve reduces calls on personal cash.","先扣公司留存的 RM 600，剩余 RM 300 由个人补足。分红前要留周转金。"),"business");
    case "rent":{
      const rent=s.home||180000;
      return q(l("Rent "+m(rent)+", mortgage RM 1,200 and upkeep RM 200. Monthly cash left?","收租 "+m(rent)+"，月供 RM 1,200，维护 RM 200。每月净现金流是多少？"),m(rent-140000),m(rent-20000),m(rent-120000),l("Subtract the whole payment for cash flow. Principal reduces debt, while interest is an expense.","算现金流要扣整笔月供。还本金会减少债务，利息才是费用。"),"property");
    }
    case "leverage":return q(l("RM 1,000 margin controls RM 2,000. Price falls 10%. Margin lost before fees?","用 RM 1,000 保证金做多 RM 2,000，价格跌 10%。忽略手续费，保证金亏多少？"),"20%","10%","5%",l("RM 200 loss ÷ RM 1,000 margin = 20%. Larger losses can trigger forced closure.","亏损 RM 200 ÷ 保证金 RM 1,000 = 20%。跌幅更大可能触发强平。"));
    case "distribution":return q(l("Transfer RM 500 from your company to yourself. Net worth change?","从自己的企业提取 RM 500 分红，个人总净资产如何变化？"),"RM 0","+RM 500","−RM 500",l("Business value falls by the same amount as cash rises. Counting both would double-count the money.","个人现金增加，企业估值等额减少。这笔钱不能重复计入财富。"),"business");
    case "campaign":return q(l("A campaign costs RM 800 with a 50% chance of RM 2,000 extra sales, no other costs. Expected gain?","推广费 RM 800，有 50% 机会多收入 RM 2,000，无其他成本。期望净收益？"),"RM 200","RM 1,200","RM 1,000",l("0.5 × RM 2,000 − RM 800 = RM 200. A single attempt can still lose RM 800.","0.5 × RM 2,000 − RM 800 = RM 200。单次仍可能损失 RM 800。"),"business");
  }
}
