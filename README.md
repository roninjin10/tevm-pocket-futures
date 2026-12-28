# Pocket Futures

A two-week cash-flow planner for synthetic USDC and WETH. Compare an original schedule with an editable alternative, then inspect the Tevm receipt behind each projected balance.

**Development candidate.** Use fictitious data. This simulator does not connect to a wallet, accept keys, use RPC endpoints, or move real funds. The sample contract is permissionless and unsuitable for deployment.

## Can Friday rent clear?

1. Open the design invoice and move it to the following Monday.
2. Compare Friday in both futures. The rent now exceeds the balance by 550 USDC.
3. Open the failed payment and compare its receipt with the Monday deposit.

Choose **Find** or press **Ctrl+K** or **⌘K** for the field guide. Search for a control on the current screen and use the arrow keys and Enter to focus it. Focusing a control leaves the decision to activate it with you. Escape closes the guide.

## Run locally

Use Node 24 and npm 11. From the project root run

```sh
npm ci --ignore-scripts --no-fund --no-audit
npm run build
npm start
```

Open http://127.0.0.1:4173. The server binds to loopback and only reads built files. Set PORT to change the port. A different origin, port or browser profile uses separate storage. Use HTTP locally, since opening index.html directly will not run the worker. No external network is needed after installing packages and the test browser.

## Walkthrough

![Planner with Friday selected and daily closing ribbon](docs/week.png)

1. Start in **Planner** with Friday, June 18 selected. The balance shown is the selected day's close, not a fiat valuation. Choose USDC or WETH in the token selector. Click the chart or any day to change the selection. With focus on a day, use the arrow keys or Home and End. The second week is available with the next-week arrow.
2. Open **Apartment rent** to see the asset movement and expand **Decoded call & receipt**. The payment uses 1,400,000,000 base units. A Friday invoice first raises the available balance from 850 to 2,650 USDC. Rent leaves 1,250. The studio subscription separately takes 0.008 WETH.
3. Choose **Move to Monday** in the sample. Alternatively edit Design invoice with the pencil, select Monday, June 21 and save. Edits apply to **What if**. Open **Compare** to inspect both futures on the selected date.

![Comparison explaining Friday's shortfall](docs/comparison.png)

4. The late future has only 850 USDC at noon. Rent reverts, short by 550. The later subscription clears. Monday's deposit leaves 2,650 USDC because failed payments do not retry. The original remains unchanged. **Ledger** shows all 14 closing reads. Expand a date for transaction-level balances.
5. **Add action** schedules income, a payment or a fixed-output swap. For example, choose 0.01 WETH in and 25 USDC out. Set the quote expiry before its scheduled time to test a revert. Daily and weekly repeats stop after the second Sunday. Editing an occurrence edits the whole series, including its first date.
6. Use the gear to adjust opening balances, copy the original back to What if, promote a draft, start empty on a Monday, import or reload the sample. Replacing the original is explicit. The last edit can be undone until reload. Cancel a dialog or press Escape to discard edits. While replaying a change, Cancel keeps the last finished plan.

[Phone view](docs/phone.png)

## Persistence, privacy and recovery

Plans are saved as version 2 JSON under the origin-local key `pocket-futures`. No identity or cloud account is used. Storage is unencrypted, shared by tabs in the same profile and origin, and last writer wins. Separate profiles for separate users. Simulation results are recalculated at load.

- **Export** downloads both sets of inputs. Name and ID replacement is on by default. Dates, amounts, tokens and quotes remain identifiable. Uncheck it to make a full backup. The sample shortcut relies on the original invoice ID, so use the editor after a redacted import.
- **Settings → Import a backup** accepts at most 64 KiB. A validated version 1 single plan becomes independent original and draft plans. See [the upgrade fixture](fixtures/v1.json). A version 2 backup includes the selected day, token and future. Unknown fields, versions and invalid amounts are rejected. A rejected import keeps the open plan.
- If the local save cannot be read, download the unreadable data from the recovery dialog before replacing it. Import a known-good backup or load the sample. To recover manually, correct a copy against the fixture, then import the copy. Temporary sample mode leaves unreadable data in place.
- The local save indicator opens cleanup controls. **Clear local data** deletes this app's key. Reload for a fresh start. Delete downloaded backups separately. If browser storage is blocked, use file export before closing.
- Stop the server with Ctrl+C. Removing `dist` and `node_modules` clears generated files. It does not affect saved plans.

## Checks

```sh
npm test
npm run verify
npm run bench
```

The Node suite includes the original [smoke test](test/baseline.test.mjs), model tests, the Friday scenario and mined transaction tests. The test runner exits after all assertions complete to avoid waiting on idle library timers. Build recompiles the contract and checks the generated artifact, then bundles the UI and EVM worker. Verify runs the tests, build and Chromium journeys. Bench uses the built output and the maximum-size recurring plan. To regenerate the screenshots after a build, run `node scripts/journey.mjs --illustrate`.

The Cloudflare test image includes the Chromium revision for pinned Playwright. Elsewhere provision that revision first with `npx playwright install chromium` in a disposable test environment. Never run a browser against untrusted content with sandboxing disabled. The local journey only opens the loopback product.

## Troubleshooting

- Missing modules or bytecode mismatch after a dependency change? Restore both pinned manifests and run a clean install. For intentional Solidity edits run `npm run compile`, inspect `src/fixture.mjs`, then verify.
- A blank page usually means the server has no build. Run the build and serve from the project root. If an extension blocks local workers, use a clean profile with module workers enabled.
- A simulation timeout stops the worker. Retry or reduce the number of repeats. No incomplete result is committed. A red **Reverted** action is a mined result. Expand it to see the reason.
- The ribbon joins closing samples. Intraday deficits can be invisible in a closing balance. Check individual receipts and the ledger. No prices, liquidity, allowance checks, settlement delays or retries are inferred.

Read [architecture](ARCHITECTURE.md), [verification notes and known issues](PROGRESS.md), [changes](CHANGELOG.md) and [the brief](BUILD.md).
