// Old save fixtures for regression tests only. The HTTP API always creates v5 runs.
export * from "../server/core/simulation.js";
import { createGame as start } from "../server/core/simulation.js";
export const DIFFICULTIES = {
  easy: {
    name: { en: "Easy", zh: "简单" },
    cash22: 10000000,
    salary22: 500000,
    cash45: 22000000,
    cash60: 40000000,
    properties45: ["condominium", "apartment"],
    properties60: ["condominium", "condominium", "shoplot"],
  },
  normal: {
    name: { en: "Normal", zh: "普通" },
    cash22: 6000000,
    salary22: 450000,
    cash45: 14000000,
    cash60: 28000000,
    properties45: ["apartment"],
    properties60: ["condominium", "apartment"],
  },
  hard: {
    name: { en: "Hard", zh: "困难" },
    cash22: 3500000,
    salary22: 380000,
    cash45: 7000000,
    cash60: 17000000,
    properties45: [],
    properties60: ["apartment"],
  },
  expert: {
    name: { en: "Expert", zh: "专家" },
    cash22: 2000000,
    salary22: 320000,
    cash45: 4000000,
    cash60: 9000000,
    properties45: [],
    properties60: ["apartment"],
    mortgage60: 12000000,
  },
};
export function createGame(options={}) {
  const source=DIFFICULTIES[options.difficulty ?? "normal"];
  const age=options.mode==="retirement"?60:options.mode==="wealth-building"?45:22;
  return start(options,{
    homes:source[`properties${age}`]??[],
    salary:age>=60?0:Math.round(source.salary22*1.025**(age-22)),
    cash:source[`cash${age}`],
    mortgage:age===60?source.mortgage60:0
  });
}
