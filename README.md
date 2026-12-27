# Pocket Futures

Preview a week of wallet activity before committing to any of it.

**In development.** This initial commit contains the product brief and an executable [Tevm](https://github.com/evmts/tevm) smoke test. The experience described below is the build target.

## The first minute

A freelancer has rent due Friday. Queue an invoice payment, a subscription and a token conversion. Move the invoice to Monday and see the exact action that no longer clears. Nothing leaves the simulator.

## Run the engine check

Use Node.js 24 and npm 11 in a fresh checkout. Installing dependencies requires network access. The test runs locally without a wallet, RPC endpoint, login or API key.

```sh
npm ci --ignore-scripts
npm test
```

Expect one passing test. In one Tevm client a contract returns 42. A second client has no contract at that address. Replacing the first contract with reverting bytecode must make the call reject. See [the runnable example](test/baseline.test.mjs).

Keep the lockfile and the pinned Tevm, EthereumJS and viem versions together. If an import fails after dependencies change, restore the committed manifests and run a clean `npm ci --ignore-scripts`. Removing `node_modules` cleans up the install. This initial check saves no user state.

## Product scope

Create a calendar-based transaction composer with ABI decoding, recurring actions, multiple tokens and a before/after asset ledger. Replay the schedule on isolated Tevm clients with local fixture contracts, explicit time and fee assumptions. Offer two futures, a human-readable receipt, private local saves and export with redaction.

## Interaction design

A tactile mobile day planner with a cash-flow ribbon and expandable receipts. Let a user answer what changed on Friday with one tap.

## Acceptance scenarios

Test six- and eighteen-decimal tokens, a late deposit, an expired quote and a reverted action. Compare the calendar with on-chain reads after every simulated day. The original future stays intact on edit and reload.

Read the [engineering brief](BUILD.md) for milestones and release criteria. This is a simulated environment for local fixtures. Never supply keys, personal data or funds.
