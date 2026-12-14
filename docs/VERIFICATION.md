# Reproducing the checks

Use Node.js 24 from the project root. All scripts use temporary data or in-memory games. Keep production credentials out of the test environment.

| Command | Coverage |
| --- | --- |
| `npm run check` | Syntax of browser, server, test and tool modules |
| `npm test` | Core and API regression tests, economics, exact amounts, stage scores, awards, user isolation, session revocation, account recovery with simulated delivery, stale writes, process restart and receipts |
| `npm run test:balance` | Four modes × four difficulties, Standard, choose B, pension draw in retirement, no trading. Both checkpoints must be reachable. |
| `npm run test:strategy` | One scripted policy per Standard combination using ordinary actions, including training, banking, business and retirement. Checks the end age and one history record per month. |
| `npm run test:load` | Short local exercise with 20 distinct accounts and 12 settled months each |
| `npm run test:browser` | Chromium UI checks, bilingual navigation, mobile layout, legacy trading regression, stage boundaries, reload, portfolio access and medals |

For browser tests first run `npm ci` then `npx playwright install chromium`. The historical regression fixture is isolated in tests. New gameplay is exercised by life-v5, API, balance, strategy and chapter-browser checks. Standard completion demonstrates feasibility for a given policy and seed. It does not establish the win rate for human players or all Free games. Verify the actual hosting environment and email delivery separately before a public release.
