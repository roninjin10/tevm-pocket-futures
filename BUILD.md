# Building Pocket Futures

Own the entire product from first interaction to repeat use. Treat this as a multi-week flagship project. The first working example is the beginning. Deliver a polished tool someone would choose to use again.

## Milestone 1 · Prove the core behavior

A freelancer has rent due Friday. Queue an invoice payment, a subscription and a token conversion. Move the invoice to Monday and see the exact action that no longer clears. Nothing leaves the simulator.

Implement this as an executable integration scenario first. Use real local Tevm execution for the decisive state changes, receipts and failures. Include readable contract sources and reproducible compilation for any bytecode. A simulation must expose its inputs, assumptions and exact observed outcomes. Keep modeled data separate from EVM results.

## Milestone 2 · Make the whole workflow usable

Create a calendar-based transaction composer with ABI decoding, recurring actions, multiple tokens and a before/after asset ledger. Replay the schedule on isolated Tevm clients with local fixture contracts, explicit time and fee assumptions. Offer two futures, a human-readable receipt, private local saves and export with redaction.

A tactile mobile day planner with a cash-flow ribbon and expandable receipts. Let a user answer what changed on Friday with one tap.

Support first run, meaningful edits, a repeat visit, reset, cancellation, empty data and recovery. Keep a useful sample one click away. Give the project a distinct visual identity. Include keyboard navigation, readable focus, touch layouts, screen-reader labels, clear failure messages and reduced motion. Test the principal interaction at phone and desktop widths. Remove dead controls.

## Milestone 3 · Make it trustworthy

Test six- and eighteen-decimal tokens, a late deposit, an expired quote and a reverted action. Compare the calendar with on-chain reads after every simulated day. The original future stays intact on edit and reload.

Write independent expected results, negative cases, integration tests and a real browser journey. Check isolation between users and runs. Set size and execution limits on imports and background work. Use local synthetic fixtures and integer units. Never handle live funds or require secrets. Measure cold start and the largest sample. Report the environment, workload, timing and specific limitations.

## Milestone 4 · Ship responsibly

Provide pinned dependencies, reproducible builds, a CI-ready command, architecture notes, an illustrated walkthrough, troubleshooting, cleanup and a changelog. Audit dependencies before release, document remaining issues, and avoid unsupported safety claims. Maintain versioned data, an upgrade fixture and a recovery procedure as soon as state persists. Test clean installation and state migration against the exact candidate. Keep failed runs visible and correct the cause of any flaky test. Record measured evidence and remaining gaps. Keep release status accurate until independent pre-release and post-release onboarding and upgrade checks have passed.
