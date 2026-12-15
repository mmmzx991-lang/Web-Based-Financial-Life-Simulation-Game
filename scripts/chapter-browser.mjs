import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/app.js";
const dir = mkdtempSync(join(tmpdir(), "investment-chapters-"));
const server = createApp({ dataDir: dir });
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + server.address().port;
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.BROWSER_EXECUTABLE,
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const checkLayout=async(name)=>{
    const desktop=page.viewportSize();
    for (const width of [1440,1024,820,390,320]) {
      await page.setViewportSize({width,height:900});
      const issues=await page.evaluate(()=>{
        const problems=[];
        if(document.documentElement.scrollWidth>innerWidth+1)problems.push("horizontal overflow");
        for(const el of document.querySelectorAll(".session-actions button,.overview-amount>strong,.market-section .table-wrap,.budget-options button")){
          if(el.scrollWidth>el.clientWidth+1 && (innerWidth<=800||!el.matches(".table-wrap")))problems.push(el.className+" overflow");
        }
        const bar=document.querySelector(".session-bar");
        if(bar && bar.clientHeight>150)problems.push("oversized toolbar");
        const nav=document.querySelector(".mobile-nav");
        if(nav && innerWidth<801 && nav.getBoundingClientRect().top>=innerHeight)problems.push("unreachable navigation");
        return problems;
      });
      assert.deepEqual(issues,[],name+" @ "+width+"px "+issues.join(", "));
      if(width===1440||width===390)
        await page.screenshot({path:`.browser-results/current-${name}-${width}.png`,animations:"disabled"});
    }
    await page.setViewportSize(desktop);
  };
  await page.goto(origin);
  await page.locator('[data-view="setup"]').first().waitFor();
  await checkLayout("home");
  await page.locator('[data-view="setup"]').first().click();
  await page.locator("[data-start-game]").waitFor();
  await checkLayout("setup");
  await page.locator("[data-start-game]").click();
  await page.locator(".life-layout").waitFor();
  assert.equal(await page.locator('[data-action="advance"]').count(),2);
  assert.equal(await page.locator('.sidebar [data-view="business"]').count(),0);
  await checkLayout("life");
  await page.locator("[data-language]").click();
  await checkLayout("life-zh");
  await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
  await checkLayout("life-light-zh");
  await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
  await page.locator("[data-language]").click();
  await page.locator('[data-action="answer-practice"]').first().click();
  await page.locator(".practice-result").waitFor();
  await page.reload();
  await page.locator(".practice-result").waitFor();
  assert.equal(await page.locator('[data-action="answer-practice"]').count(),0);
  await page.locator('[data-budget="lean"]').click();
  await page.locator('[data-budget="lean"][aria-pressed="true"]').waitFor();
  await page.locator('[data-budget="regular"]').click();
  await page.locator('[data-budget="regular"][aria-pressed="true"]').waitFor();
  const nav = (view) => page.locator(`.sidebar [data-view="${view}"]`).click();
  await nav("market");
  await page
    .getByText("Financial planning and protection", { exact: true })
    .waitFor();
  assert.equal(await page.locator("[data-trade]").count(), 0);
  await page.locator('[data-action="enable-emergency-cover"]').click();
  await page.locator('[data-confirm="yes"]').click();
  await page.locator('[data-action="disable-emergency-cover"]').waitFor();
  await nav("bank");
  await page.locator('[data-form="open-deposit"]').waitFor();
  assert.equal(
    await page.locator('[data-action="disable-emergency-cover"]').count(),
    0,
  );
  await nav("life");
  const id = await page.evaluate(() =>
    localStorage.getItem("investment-last-game"),
  );
  const api = origin + "/api/games/" + id;
  let data = await (await page.request.get(api)).json();
  async function advanceTo(month) {
    const request = async (action) => {
      const res = await page.request.post(api + "/action", {
        data: { action, requestId: randomUUID() },
      });
      assert.equal(res.status(), 200, await res.text());
      data = await res.json();
    };
    while (data.game.elapsedMonths < month || data.game.pendingEvent)
      await request(
        data.game.pendingEvent
          ? { type: "acknowledge-event",choice:"b" }
          : { type: "advance", months: 1 },
      );
  }
  await advanceTo(11);
  await page.reload();
  await page.locator('[data-action="advance"][data-months="3"]').click();
  await page.locator('[data-choice="a"]').click();
  await page.locator(".choice-recap").waitFor();
  data = await (await page.request.get(api)).json();
  assert.equal(data.game.elapsedMonths,14);
  await advanceTo(35);
  await page.reload();
  await page
    .locator('[data-action="advance"][data-months="3"]')
    .first()
    .click();
  await page.locator("dialog[open] [data-save-exit]").waitFor();
  assert.match(await page.locator("dialog").innerText(), /100/);
  await page.locator("dialog [data-save-exit]").click();
  await page.locator("[data-load]").first().waitFor();
  await page.reload();
  await page.locator("[data-load]").first().click();
  await page.locator(".life-layout").waitFor();
  assert.equal(await page.locator("dialog[open]").count(), 0);
  data = await (await page.request.get(api)).json();
  assert.equal(data.game.elapsedMonths, 36);
  assert.equal(data.game.journey.results.length, 1);
  assert.equal(data.game.journey.carry, 2);
  await nav("market");
  await page.getByText("Spot stock desk", { exact: true }).waitFor();
  assert.ok(await page.locator("[data-trade]").count());
  assert.equal(await page.locator('[data-trade="bitcoin"]').count(), 0);
  await nav("life");
  await page.locator('[data-action="continue-months"]').first().click();
  await page.locator('[data-action="advance"]').first().waitFor();
  data = await (await page.request.get(api)).json();
  assert.equal(data.game.elapsedMonths, 38);
  await advanceTo(95);
  await page.reload();
  await page
    .locator('[data-action="advance"][data-months="3"]')
    .first()
    .click();
  const settlement = page.locator("dialog[open]");
  await settlement.getByText(/Month 96/).waitFor();
  await settlement.locator("[data-chapter-continue]").click();
  await page.locator("dialog").waitFor({ state: "hidden" });
  data = await (await page.request.get(api)).json();
  assert.equal(data.game.elapsedMonths, 98);
  assert.equal(data.game.journey.results.length, 2);
  await nav("market");
  await page.getByText("Multi-asset trading desk", { exact: true }).waitFor();
  await page.locator('[data-trade="bitcoin"]').waitFor();
  assert.equal(await page.locator("#toast").isVisible(), false);
  await checkLayout("markets");
  await page.locator("[data-language]").click();
  await checkLayout("markets-zh");
  await page.locator("[data-language]").click();
  await page.locator(".session-bar [data-save-exit]").click();
  await page.locator("[data-load]").first().click();
  await nav("profile");
  await page.getByText("Chapter medals", { exact: true }).waitFor();
  assert.equal(
    await page.locator(".award.won").filter({hasText:/First three years|Five years of investing/}).count(),
    2,
  );
  await checkLayout("profile");
  await nav("life");
  await page.locator(".life-layout").waitFor();
  await checkLayout("advanced");
  await nav("report");
  await page.locator(".score-hero").waitFor();
  await checkLayout("report");
  await nav("business");
  await page.locator('[data-business-type="tech-startup"]').click();
  await page.locator('[data-confirm="yes"]').click();
  await page.locator('[data-strategy="contracts"]').click();
  await page.locator('.strategy-option.chosen').filter({hasText:"Contracts"}).waitFor();
  await page.locator('[data-action="advance"][data-months="1"]').click();
  await page.locator(".tech-desk summary").click();
  assert.match(await page.locator(".tech-desk details").innerText(),/actual/);
  await checkLayout("venture");
  await page.locator("[data-language]").click();
  await checkLayout("venture-zh");
  assert.deepEqual(errors, []);
  console.log(
    "PASS: stages 36 and 96, carry-over, all trading desks, late save and persistent medals",
  );
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
  rmSync(dir, { recursive: true, force: true });
}
