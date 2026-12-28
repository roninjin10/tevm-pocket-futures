# How the planner runs

## Boundaries

The browser main thread owns validated plan inputs, navigation, storage and accessible HTML. The static loopback server has no application API. The foreground never imports Tevm. A module worker receives structured clones and returns bigint observations. The server limits connection sources with CSP. The application ships the typeface, icons and original landscape locally.

Each new page replays both futures independently. On edits that leave the original unchanged, the immutable original result is reused. A new worker runs the new draft in a fresh memory client. No machine state, account or storage is shared across workers. Cancelling or finishing terminates the worker. Results and storage update only on completed runs. Navigation and token changes reuse the resulting ledger. There is a single undo slot in memory.

## Inputs and time

The model in `src/model.mjs` accepts a Monday, two opening decimal strings and at most 32 templates per future. Each carries a unique ID, label, kind, day offset, UTC minute, token, positive amount, repeat interval and, only for swaps, quote output and deadline. The validator limits whole digits to nine, USDC decimals to six and WETH to eighteen. No amount passes through floating point. Only bounded display coordinates and dates use Number. Daily or weekly expansion is capped at 64 executions over 14 days per future. Time ties preserve input order.

Unix seconds are explicit arguments for the quote check. Tevm's block clock and block numbers are independent of schedule time. Swaps charge the exact input and credit the exact modeled output through the deadline, inclusive. There is no network, exchange, oracle, quote refresh, float rounding or token approval. Symbols are local fixture units. No fiat equivalent is implied.

## Execution

1. Compile `contracts/Pocket.sol` with pinned solc 0.8.30, Shanghai target and 200 optimizer runs using `npm run compile`. The committed ABI and runtime bytecode are reproduced and compared byte for byte on build. This single ledger contract simulates both assets. It does not implement ERC-20.
2. Initialize a fresh `@tevm/memory-client` with the runtime at the synthetic address ending b222 and a separate funded gas account ending a111. Mine the seed transaction first. The sponsor pays native gas outside the two modeled assets. Each action has a 500,000 gas limit.
3. Encode validated arguments with viem. Call `tevmCall` with `addToBlockchain: 'always'` and `throwOnFail: false`. Fetch the mined receipt by transaction hash. Status, block, gas used and logs come from that receipt. The revert payload comes from the call result, decoded against the ABI. Arbitrary calldata, bytecode and account addresses cannot be imported.
4. Read balances via JSON-RPC `eth_call` against the in-memory latest state. This is a read, even when sent mutating calldata. On success the read must match exactly one Changed event. On revert no event can remain and both balances must be unchanged. Read again at every day close, including empty days, and reconcile against the running balance. A discrepancy stops the run.
5. The UI displays schedule labels and times alongside mined outcomes. It draws a smooth visual interpolation between closing values. Comparison joins corresponding actions by ID within the selected day. IDs survive backups, with consistent replacement across both futures on redaction.

## Limits

A worker has 45 seconds per run, enforced by termination in the foreground. File import is limited to 65,536 bytes before reading and again before JSON parsing. Import never executes supplied code. The UI escapes free-text labels. User-controlled data stays in the browser except for requested downloads. Local storage is a convenience, with no cryptographic integrity, multi-tab conflict handling or durability promise. The smoke test uses tiny raw byte sequences as originally supplied. Only the generated Pocket artifact runs in the product.
