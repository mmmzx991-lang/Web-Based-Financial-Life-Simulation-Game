import { TRADE_FEE_RATE } from "../../public/order-math.js";

// All money is integer sen. These are educational balancing settings, not market forecasts.
export const MODES = {
  "full-life": [22, 80],
  "early-career": [22, 45],
  "wealth-building": [45, 60],
  retirement: [60, 80],
};
export const RULESETS = ["standard", "free"];
import {openingPlan} from "../../public/economy.js";
export const DIFFICULTIES=Object.fromEntries(
  [["easy","Easy","简单"],["normal","Normal","普通"],["hard","Hard","困难"],["expert","Expert","专家"]].map(([key,en,zh])=>
    [key,{name:{en,zh},openings:Object.fromEntries([22,45,60].map(age=>[age,openingPlan(key,age)]))}])
);
export { livingCost } from "../../public/living-cost.js";
export const SETTINGS = {
  tradeFee: TRADE_FEE_RATE,
  propertySaleFee: 0.02,
  businessSaleFee: 0.03,
  savingsRate: 0.03,
  retirementRate: 0.04,
  personalLoanRate: 0.075,
  personalLoanLimit: 20000000,
  loanTerms: [12, 24, 36, 60],
  extensionFee: 5000,
  tenantSearchProbability: 0.65,
  propertyAnnualGrowth: 0.02,
  liquidationEquityRatio: 0.15,
  maximumAmount: 1000000000000,
};
export const ASSETS = [
  [
    "meridian-tech",
    "MTEC",
    "Meridian Technology",
    "子午科技",
    "stock",
    10000,
    0.075,
    0.18,
    0.012,
  ],
  [
    "harbor-bank",
    "HBNK",
    "Harbor Bank",
    "港湾银行",
    "stock",
    8000,
    0.055,
    0.12,
    0.035,
  ],
  [
    "sunrise-health",
    "SHLT",
    "Sunrise Healthcare",
    "朝阳医疗",
    "stock",
    12000,
    0.06,
    0.14,
    0.02,
  ],
  [
    "cedar-retail",
    "CRTL",
    "Cedar Retail",
    "雪松零售",
    "stock",
    5000,
    0.055,
    0.16,
    0.025,
  ],
  [
    "nova-energy",
    "NENG",
    "Nova Energy",
    "新星能源",
    "stock",
    9000,
    0.05,
    0.2,
    0.03,
  ],
  [
    "orchid-industry",
    "OIND",
    "Orchid Industries",
    "兰花工业",
    "stock",
    7000,
    0.06,
    0.16,
    0.025,
  ],
  ["gold", "GOLD", "Gold", "黄金", "gold", 30000, 0.035, 0.12, 0],
  ["bitcoin", "BTC", "Bitcoin", "比特币", "crypto", 2500000, 0.07, 0.48, 0],
  ["ethereum", "ETH", "Ethereum", "以太坊", "crypto", 150000, 0.065, 0.52, 0],
  ["crude-oil", "OIL", "Crude Oil", "原油", "commodity", 8000, 0.025, 0.27, 0],
  [
    "natural-gas",
    "GAS",
    "Natural Gas",
    "天然气",
    "commodity",
    4000,
    0.025,
    0.34,
    0,
  ],
  ["silver", "SILV", "Silver", "白银", "commodity", 3000, 0.03, 0.22, 0],
  ["copper", "COPR", "Copper", "铜", "commodity", 9000, 0.035, 0.2, 0],
  ["wheat", "WHEAT", "Wheat", "小麦", "commodity", 6000, 0.025, 0.18, 0],
  ["corn", "CORN", "Corn", "玉米", "commodity", 4500, 0.025, 0.2, 0],
].map(
  ([
    id,
    symbol,
    en,
    zh,
    category,
    initialPrice,
    annualReturn,
    volatility,
    dividendYield,
  ]) => ({
    id,
    symbol,
    name: { en, zh },
    category,
    initialPrice,
    annualReturn,
    volatility,
    dividendYield,
    maxLeverage: category === "crypto" ? 3 : 2,
    quantityStep: category === "crypto" ? 0.01 : 1,
    unit:
      category === "stock"
        ? { en: "share", zh: "股" }
        : category === "crypto"
          ? { en: "coin", zh: "枚" }
          : { en: "unit", zh: "单位" },
    risk:
      category === "crypto"
        ? "very-high"
        : volatility >= 0.22
          ? "high"
          : "medium",
    sector: {
      "meridian-tech": { en: "Technology", zh: "科技" },
      "harbor-bank": { en: "Banking", zh: "银行" },
      "sunrise-health": { en: "Healthcare", zh: "医疗" },
      "cedar-retail": { en: "Consumer retail", zh: "消费零售" },
      "nova-energy": { en: "Energy", zh: "能源" },
      "orchid-industry": { en: "Industry", zh: "工业" },
      gold: { en: "Precious metals", zh: "贵金属" },
      bitcoin: { en: "Digital currency", zh: "数字货币" },
      ethereum: { en: "Digital platforms", zh: "数字平台" },
      "crude-oil": { en: "Energy", zh: "能源" },
      "natural-gas": { en: "Energy", zh: "能源" },
      silver: { en: "Metals", zh: "金属" },
      copper: { en: "Metals", zh: "金属" },
      wheat: { en: "Agriculture", zh: "农业" },
      corn: { en: "Agriculture", zh: "农业" },
    }[id],
  }),
);
export const PROPERTY_TYPES = Object.fromEntries(
  [
    ["studio","Studio","单间公寓",15000000,65000,10000],
    ["apartment", "Apartment", "公寓", 25000000, 100000, 15000],
    ["condominium", "Condominium", "高级公寓", 50000000, 180000, 30000],
    ["shoplot", "Shoplot", "店屋", 80000000, 300000, 45000],
  ].map(([id, en, zh, value, rent, maintenance]) => [
    id,
    {
      name: { en, zh },
      value,
      rent,
      maintenance,
      downPayment: 0.2,
      annualRate: 0.045,
      term: 240,
    },
  ]),
);
export const BUSINESS_TYPES = Object.fromEntries(
  [
    [
      "coffee-shop",
      "Coffee Shop",
      "咖啡店",
      3000000,
      650000,
      480000,
      30000,
      800000,
    ],
    [
      "online-store",
      "Online Store",
      "网店",
      2000000,
      500000,
      380000,
      25000,
      500000,
    ],
    [
      "tech-startup",
      "Tech Startup",
      "科技初创企业",
      8000000,
      1200000,
      1000000,
      70000,
      2000000,
    ],
  ].map(
    ([
      id,
      en,
      zh,
      cost,
      revenue,
      operatingCost,
      advertisingCost,
      upgradeCost,
    ]) => [
      id,
      {
        name: { en, zh },
        cost,
        baseValue: cost,
        revenue,
        operatingCost,
        advertisingCost,
        upgradeCost,
      },
    ],
  ),
);
