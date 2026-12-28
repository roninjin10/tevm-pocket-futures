# Pocket Futures · engineering log

**Unreleased candidate**. No independent onboarding, upgrade review or post-release check has been performed. No publishing or remote actions.

## Evidence so far

Cloudflare Linux, Node 24.22.2, npm 11.19.1, headless Chromium via pinned Playwright. Early proof with the installed memory client mined a seed, a successful debit and a reverting debit. A call using addToBlockchain always created a receipt even on revert. The original smoke test is unchanged. The two-test first scenario passed, followed by all 10 tests in 14.290 s in a separate run. The runtime comparison was 1,119 bytes. Cold first-week renders in two isolated test sessions took 4,349 and 3,394 ms, measured from navigation to the calendar and its action list. Timing varies with shared CPU. No RPC or real funds.

The sample starts at 1,000 USDC and 0.35 WETH. Friday opens with 850 and 0.55. Friday closes at 1,250 and 0.542. Moving the 1,800 invoice to Monday causes a 550 USDC shortfall on the 1,400 rent. Monday closes at 2,650 in the late future. Tests assert each day's read, exact quote expiry, smallest units and isolation.

## Failed attempts and follow-up

- A first browser bundle could not resolve events and buffer. Pinned browser shims and an explicit worker bundle fixed that. The initial version of esbuild was changed after its audit warning.
- Some Cloudflare calls did not return a checkpoint. The sources were saved again in smaller steps and checked against the resulting tree. No version-control operation was available because jj status reported no jj repository.
- Do not treat the command transcript as an independent release signoff. Check the recorded exit codes. Cold timings include worker startup, the two seed transactions, both 14-day replays and browser rendering. The maximum workload is 32 templates per future, two daily, six weekly, 24 one-off, for 64 mined actions per future plus one seed. The foreground terminates each worker at 45 seconds.
- Known limits include one local plan pair, unencrypted browser storage, no multi-tab arbitration, two weeks only, fixed UTC, only synthetic balances and no wallet semantics. Chromium emulation does not test a physical phone or a screen reader. Recheck other browser engines, accessibility with assistive technology, and clean onboarding and v1 migration independently before considering release.

## First complete verify attempt

[Original transcript](docs/checks.txt). Tests and build passed. The browser test failed. The first ArrowLeft after focusing a day focused the hidden chart hit area with the same command. ArrowRight then missed the date control. The WETH check exposed Thursday's 0.55 instead of Friday's 0.542. Excluded aria-hidden controls from focus restoration and added explicit checks for focus and return date. The separate maximum benchmark passed at 13,519 ms. npm audit reported three moderate findings via glob and minimatch under the transitive Tevm TypeScript plugin. The plugin is not used in the UI.

## Import timing correction

[Second attempt](docs/recheck.txt). Updated the glob and minimatch overrides to 15.0.17 and 11.0.28. The registry audit reported no vulnerabilities. The keyboard navigation regression passed. After the empty/sample round trip the test asserted an import error before File.text resolved. It now waits for the actual validation message on failure and the dialog to close on success. Dialog controls are scoped to the active modal. Added cancellation during active replay as well as Escape in the editor.

## Reviewing missed payments

Changing an invoice to Monday correctly selects its new date. The comparison panel now offers a shortcut to the first newly failed payment. The mobile journey asserts that the edit lands on Monday, follows that shortcut back to Friday and checks the receipt and exact shortfall there.
