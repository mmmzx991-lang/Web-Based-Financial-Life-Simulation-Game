# Investment Game 投资人生

A bilingual financial life simulation. Make monthly decisions about income, spending, investments, property and debt, then review how your choices affect your finances. Switch **English / 中文** at any time.

中英双语财务人生模拟游戏。每月管理收入、支出、投资、房产和债务，并在报告中查看这些决定的长期影响。可随时切换语言。

## Run 运行

Install **Node.js 24 LTS**, then:

```sh
git clone https://github.com/mmmzx991-lang/Web-Based-Financial-Life-Simulation-Game.git
cd Web-Based-Financial-Life-Simulation-Game
npm start
```

Open **http://127.0.0.1:3000**. Runtime has no third-party dependencies; `npm install` is needed only for optional browser tests. `npm run dev` enables server restart on changes. Set `PORT` to choose another port. The default host is local-only `127.0.0.1`.

安装 Node.js 24 LTS 后运行以上命令，打开本地地址。可注册本地账户，也可游客试玩；游客注册后保留原有进度。游戏在每次成功操作及月度结算后自动保存。账户与存档保存在本机此项目的 `data/` 中，不会上传 GitHub。

从 ZIP 运行时先解压，在能看到 `package.json` 的文件夹中打开 PowerShell，执行 `npm start`。更新旧版本前先停止服务器，备份整个 `data` 文件夹。旧存档保留原有财务数据，体验新开局请新建一局。

## Life stages / 人生阶段

All four browser game modes count from the start of the run. Use Bank for fixed deposits and Market for emergency planning and insurance during the first 36 months, trade stocks without leverage for the next 60 months, and access the full market, property and businesses after month 96.

四种模式均从各自开局计时。第 36、96 个月弹出阶段分数并颁发奖章。「继续游戏」会推进本次剩余月份。「保存并退出」会保留结算点，重新进入后可推进剩余月份。第三阶段也可随时保存退出。

前三年，银行办理定存。Market 的理财与保障页面显示三个月生活费的储备目标，并提供可选的应急保险。游戏内突发开支按月结算，保费为每月 RM 90，扣除 RM 200 免赔额后赔付 80%，每次最多 RM 2,000。保障在第 36 个月结算后结束。储蓄基准承担同样的突发开支，账单和报表列出保费、开支与理赔。

个人主页汇总阶段奖章和盈利奖章。盈利奖章按扣除手续费后的已实现净利润计算，门槛为累计交易净赚 RM 1,000,000 或比特币净赚 RM 100,000。旧章节存档保留已获得的分数和奖章，并在尚未到达的新阶段节点结算。

## Architecture 项目架构

The browser runs plain JavaScript modules. One Node.js process serves the UI, handles the JSON API, and writes local saves. The server calculates the game state used by reports and the leaderboard.

浏览器运行原生 JavaScript 模块。一个 Node.js 进程提供页面和 JSON API，并写入本地存档。报告与排行榜使用服务端计算的游戏状态。

| Area 模块 | Entry points 入口 | Responsibility 职责 |
| --- | --- | --- |
| Browser UI 网页界面 | [`public/index.html`](public/index.html), [`app.js`](public/app.js), [`views.js`](public/views.js) | Load the page, handle player actions, and render returned state. 加载页面、处理玩家操作并渲染返回状态。 |
| Interface and exports 界面与导出 | [`i18n.js`](public/i18n.js), [`charts.js`](public/charts.js), [`export-report.js`](public/export-report.js) | Translate labels, draw charts, and convert game records and report totals to CSV. 负责双语文案、图表和 CSV 导出。 |
| HTTP API and accounts 接口与账户 | [`server/index.js`](server/index.js), [`app.js`](server/app.js), [`auth.js`](server/auth.js) | Start the server, serve assets, and check session and save ownership before accepting game actions. 启动服务、提供静态资源，处理操作前验证会话和存档归属。 |
| Game routes 游戏路由 | [`game-routes.js`](server/game-routes.js) | Create and load owned games, apply actions, and return reports or replayed responses. 创建和读取当前账户的游戏、处理操作并返回报告或已记录的响应。 |
| HTTP helpers HTTP 辅助模块 | [`request-body.js`](server/request-body.js), [`static-files.js`](server/static-files.js) | Read bounded JSON request bodies and serve browser files from the public directory. 读取有大小限制的 JSON 请求，并从公开目录提供浏览器资源。 |
| Simulation 模拟引擎 | [`simulation.js`](server/core/simulation.js), [`monthly.js`](server/core/monthly.js), [`market.js`](server/core/market.js) | Dispatch actions, advance monthly settlement, and update simulated prices and news. 分派操作、推进月度结算，更新模拟行情和新闻。 |
| Game settings and reports 参数与报告 | [`config.js`](server/core/config.js), [`finance.js`](server/core/finance.js) | Set modes, difficulty presets, and asset parameters. Calculate balances, month-end snapshots, and report summaries. 配置模式、难度和资产，计算余额、月末快照及报告汇总。 |
| Shared calculations 共用计算 | [`order-math.js`](public/order-math.js), [`leverage-math.js`](public/leverage-math.js) | Share order fee and leverage calculations between browser previews and server execution. 在前端预览与服务端执行时复用手续费和杠杆计算。 |
| Persistence 存档 | [`server/store.js`](server/store.js) | Save accounts, sessions, game state, and request records in local `data/` using atomic file replacement. 账户与旧存档保存在 v2-state.json，新局和操作回执分别写入 runs 目录。 |

### Game action flow 游戏操作流程

1. The browser sends an action and its request ID to `POST /api/games/:id/action`. 浏览器提交操作和请求 ID。
2. The API checks session and game ownership, then dispatches the action to the simulation. A repeated request ID returns a recorded result without applying the action again. API 验证会话和存档归属，再交给模拟引擎处理。重复请求会返回已记录的结果，避免重复结算。
3. After a successful action, the API saves the new game state and request record, then returns the state and report summary for the browser to render. 操作成功后，API 保存状态和请求记录，再返回更新后的状态与报告汇总。

Regression tests are in [`tests/`](tests/). Browser and load checks are in [`scripts/`](scripts/). See the [API reference](docs/API.md), [game rules](docs/CORE-NOTES.md), and [account and save notes](docs/BACKEND-NOTES.md) for details.

回归测试见 [`tests/`](tests/)，浏览器和并发验证脚本见 [`scripts/`](scripts/)。

## Opening finances · 新局参数（RM）

| Difficulty 难度 | 22 Cash 现金 | 22 Pay 月薪 | 45 Cash 现金 | 45 Pay 月薪 | 45 Mortgage 剩余房贷 | 60 Cash 现金 | 60 Pension 退休金 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy 简单 | 12,000 | 3,600 | 36,000 | 5,500 | 80,000 | 30,000 | 420,000 |
| Normal 普通 | 6,000 | 3,000 | 18,000 | 4,700 | 140,000 | 15,000 | 330,000 |
| Hard 困难 | 3,500 | 2,650 | 10,000 | 4,250 | 175,000 | 10,000 | 275,000 |
| Expert 专家 | 2,000 | 2,400 | 6,000 | 3,900 | 195,000 | 6,000 | 235,000 |

Full Life (22–80) and Early Career (22–45) start without property. Wealth Building (45–60) begins with a rented RM250,000 apartment and a 180-month mortgage at 4.5%. Retirement (60–80) starts with that apartment paid off and no salary. Crossing a birthday during a run never issues another opening package. The shared [economy module](public/economy.js) defines all opening amounts. These are fictional game settings.

完整人生和青年模式从22岁无房开局。中年模式有一套出租公寓和15年剩余房贷。退休模式有一套已还清房贷的出租公寓，无工资，退休金与现金分开。完整人生到45或60岁时不会额外赠送现金或房产。上述金额为模拟参数。

## Practice and business decisions · 互动与经营

- Each quarter has one optional exercise. Answers and feedback use the figures at submission. Reports list topics whose latest answer was incorrect. Practice changes neither wealth nor the financial score.
- 主页每三个月提供一道可跳过的练习。报告中能复习错题。半年一次的生活决策会改变真实游戏账单，推进多个月遇到决策时会暂停，选择后继续。
- After month 96, choose contracts, balanced operations or expansion in a tech startup. Compare the three estimates before settling. The retrospective holds last month's inputs and random shocks fixed and changes only the strategy. Estimates are illustrative game assumptions.
- 科技企业的收入和成本共用物价基准，投入品相对价格单独变化，四分之一的成本随销量调整。合约牺牲上行空间以减轻需求波动，扩张放大涨跌。营业利润留在企业，亏损先冲减企业现金，差额进入个人账单。一次性广告费由个人支付，月度总账计入企业成本，单店逐月明细单列。旧版无 plan 的历史存档继续使用原有经营规则。
- Reproduce the startup sensitivity check with `node --test tests/learning-business.test.js`. It isolates the business engine over 60 months for each Standard Full Life difficulty, without upgrades or ads. It does not measure player solvency, lifetime returns or real-world profit odds.

## Decisions and scores · 决策与评分

- Budget and career. Basic monthly costs start at RM2,000, RM3,000 or RM2,500 by age and adjust annually with prices. An optional lean plan saves 10% for six months. Each 12 months of RM150 study adds 1.5% to future pay. Salary grows 2.5% on working birthdays and ends at 60. 每半年有一次生活决策，阶段结算月和最后一个月除外。选择会影响后续账单、收入或出租状况，退休后可开启自动提款。
- Housing. Studio, apartment, condominium and shoplot prices follow the property market. New mortgages require 20% down at 4.5% over 240 months and a three-month cash buffer. A single home can lower basic costs by 30% in exchange for rent. 自住期间仍需支付维护费与房贷，不能同时收租。房产和企业出售在下月结算，分别收取2%和3%手续费。
- Markets. Stocks, gold, crypto and commodities use simulated monthly prices. Purchases and voluntary sales charge 0.25% of trade value, minimum RM1. Trading medals use realized profit net of fees. 交易盈利奖章按已实现净利润计算，借款、工资、资产浮盈和本金转账不计入交易盈利。
- Progress. The 24 collectible medals have five tiers. The report separates stage points from the overall score. 最终评分权重为财富30%、风险20%、现金流20%、负债15%、规划15%。只有完成标准模式且未破产的当期版本成绩进入默认排行榜。
- Accounts. A guest can register to keep progress. Registered players can sign in on another device connected to the same server. 玩家可修改资料和密码，管理其他会话，命名、归档或恢复存档。邮箱验证和密码找回需要先配置邮件服务。

## Hosting and checks · 部署与验证

Run one Node.js process with persistent storage. Use [deployment instructions](docs/DEPLOYMENT.md) for Docker, TLS, data backups and email. The repository does not include a hosted database or mail service. 先在独立测试环境验证真实登录、邮件和备份恢复，再上线。不要把账号数据、存档或密钥提交到 Git。

```powershell
npm run check
npm test
npm run test:balance
npm run test:strategy
npm run test:load
```

See [verification](docs/VERIFICATION.md) for Chromium setup, coverage and limitations.
