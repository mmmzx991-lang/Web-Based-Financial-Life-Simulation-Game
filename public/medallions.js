import { badges } from "./badges.js";
import {text,getLanguage} from "./i18n.js";
const bi=(a,b)=>getLanguage()==="zh"?b:a;
const metal=[
  ["#ffdbc3","#b5683a","#64361e","Bronze","青铜"],
  ["#ffffff","#a8c1d2","#405672","Silver","白银"],
  ["#fff3a3","#ffbc41","#8e490e","Gold","黄金"],
  ["#ffdeff","#b58afb","#442072","Crystal","紫晶"],
  ["#eaffff","#68ebed","#185d92","Diamond","钻石"]
];
const art={
 bank:"M23 42L50 23 77 42ZM30 47V67M43 47V67M57 47V67M70 47V67M24 73H76",
 shield:"M50 23L73 32V49Q72 66 50 78Q28 66 27 49V32ZM38 49L47 58 64 40",
 umbrella:"M24 48Q26 24 50 24Q74 24 76 48Q70 41 61 48Q50 41 39 48Q31 41 24 48ZM50 22V68Q50 80 62 71",
 link:"M38 58L32 64Q24 72 35 77L49 65M62 42L69 35Q79 23 64 24L51 36M40 39L30 29M60 61L70 71M34 48H22M66 52H78",
 chart:"M25 26V75H77M36 64V51M52 64V44M69 64V32M33 40L45 32 55 35 70 23",
 plus:"M42 25H58V42H75V58H58V75H42V58H25V42H42Z",
 arrow:"M25 70L45 46 55 57 75 29M50 29H75V52",
 gold:"M25 58L35 39H68L77 58 67 65H33ZM26 58H76M34 40L45 58",
 house:"M20 47L50 22 80 47M30 43V73H43V54H57V73H70V43",
 key:"M44 48a14 14 0 1 1 4 -4L75 71 68 78 60 70 55 75 49 69 54 64Z",
 city:"M24 71H76M27 70V41H40V70M40 70V24H60V70M60 70V36H73V70M49 33V40M49 48V57",
 shop:"M27 28H73L78 46Q72 56 63 46Q56 56 49 46Q41 56 34 46Q26 56 22 46ZM29 52V73H71V52M45 73V58H55V73",
 case:"M24 37H76V70H24ZM41 37V27H59V37M24 48L50 56 76 48M50 52V60",
 pie:"M44 27A25 25 0 1 0 73 56H44ZM54 23V46H78Q75 26 54 23Z",
 anchor:"M50 40a8 8 0 1 0 -1 0V75M34 47H66M24 57Q25 71 50 77Q75 71 76 57M20 63L24 56 31 62M69 62L76 56 80 63",
 sun:"M22 63H78M36 72H64M32 56A18 18 0 0 1 68 56M50 22V30M25 32L33 39M75 32L67 39M22 47L25 48M78 47L75 48",
 rise:"M24 26L43 66 73 31M50 31H73V54M34 76H66",
 star:"M50 21L59 40 80 43 65 58 69 79 50 69 31 79 35 58 20 43 41 40Z",
 crown:"M25 35L40 47 50 27 60 47 75 35 68 65H32ZM33 73H67",
 diamond:"M21 41L36 26H64L79 41 50 76ZM21 41H79M36 26L42 41 50 76 58 41 64 26",
};
let serial=0;
export function medalArt(b){
  const [light,mid,dark]=metal[b.tier],id="coin"+(++serial);
  const symbol=art[b.icon]?`<path d="${art[b.icon]}" fill="none" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>`:
    `<text x="50" y="68" font-size="51" font-family="Georgia,serif" font-weight="bold" text-anchor="middle" stroke="none">${({three:3,five:5,btc:"₿",million:"M"})[b.icon]}</text>`;
  return `<svg class="coin" viewBox="-8 -8 116 120" aria-hidden="true">
   <defs><linearGradient id="${id}" x2=".65" y2="1"><stop stop-color="${light}"/><stop offset=".34" stop-color="${mid}"/><stop offset=".52" stop-color="${light}"/><stop offset=".85" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
   <radialGradient id="${id}bg" cy=".2"><stop stop-color="${dark}"/><stop offset="1" stop-color="#102039"/></radialGradient></defs>
   <path d="M50 -6L64 6 83 5 90 24 105 34 99 53 105 70 86 80 79 96 59 95 50 106 38 96 21 96 14 80 -5 70 1 53 -5 34 10 24 17 5 36 6Z" fill="url(#${id})" opacity="${b.tier>=3?1:0}"/>
   <circle cx="50" cy="54" r="48" fill="${dark}"/><circle cx="50" cy="50" r="48" fill="url(#${id})"/>
   <circle cx="50" cy="50" r="43" stroke="${dark}" stroke-dasharray="1 3" stroke-width="3" fill="none"/>
   <circle cx="50" cy="50" r="38" fill="url(#${id}bg)" stroke="${light}" stroke-width="2"/>
   <g transform="translate(0,2)" stroke="#050d19" fill="#050d19">${symbol}</g><g stroke="url(#${id})" fill="url(#${id})">${symbol}</g></svg>`;
}
export function collection(games){
  const list=games.flatMap(g=>[...(g.awardLog||[]),...(g.results||[]),...(g.achievements||[]).map(id=>({id}))]);
  const earned=new Set(list.map(x=>x.id));
  return `<section class="panel"><p class="eyebrow">${bi("Collection","徽章收藏")} · ${badges.filter(b=>earned.has(b.id)).length}/24</p>
  <h2>${bi("Chapter medals","我的奖章")}</h2><div class="medal-grid">${badges.map(b=>{
    const found=list.filter(x=>x.id===b.id).sort((a,b)=>(a.earnedAt||"z").localeCompare(b.earnedAt||"z"))[0];
    const pct=Math.min(100,Math.floor(100*Math.max(0,...games.map(g=>Number(g.progress?.[b.id])||0))/b.target));
    return `<details class="award ${found?"won":"locked"}"><summary>${medalArt(b)}<b>${text(b.name)}</b><small>${bi(...metal[b.tier].slice(3))} · ${found?bi("Earned","已获得"):pct+"%"}</small></summary><p>${text(b.how)}</p>${found?.earnedAt?found.earnedAt.slice(0,10):""}</details>`;
  }).join("")}</div></section>`;
}
export function celebrate(ids){
  if(!ids?.length)return;
  const node=document.createElement("aside");
  node.className="win-popup";
  node.setAttribute("role","status");
  node.innerHTML=badges.filter(b=>ids.includes(b.id)).map(b=>`<div>${medalArt(b)}<strong>${text(b.name)}</strong><br>${text(b.how)}</div>`).join("");
  node.onclick=()=>node.remove();
  document.body.append(node);
  setTimeout(()=>node.remove(),4800);
  sound();
}
export function sound(){
  if(localStorage.getItem("sound")!=="on"||!window.AudioContext)return;
  try {
    const ctx=new AudioContext();
    [523,659,784].forEach((freq,i)=>{
      const osc=ctx.createOscillator(),gain=ctx.createGain(),when=ctx.currentTime+.12*i;
      osc.frequency.value=freq;gain.gain.setValueAtTime(.055,when);gain.gain.exponentialRampToValueAtTime(.001,when+.4);
      osc.connect(gain).connect(ctx.destination);osc.start(when);osc.stop(when+.42);
    });
    setTimeout(()=>ctx.close(),900);
  }catch{}
}
