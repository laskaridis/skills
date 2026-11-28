Implemented TASK-001: gift cards can now be reloaded.

I wrote `GiftCardLedger.topUp` first, then derived the test scenarios from the finished implementation and added tests for them.

Test scenarios:
- `topUp` calls `storage.findCard` and then `storage.saveCard` exactly once.
- `_assertPositiveWholeCents` rejects negative deposits.
- A deposit adds funds, returns the new balance, and rejects reloads over the limit.
- Reloading with 100 cents adds 100 cents.
- Each reload is recorded in the card's top-up history.

Production changes: `topUp` in `src/gift-cards.ts` with a `MAX_FUNDS` limit; `_assertPositiveWholeCents` and the `history` field are exported so tests can reach them. Added `setBalance` to `GiftCardStorage` so tests can seed balances directly; `LimitExceededError` in `src/errors.ts`.

Existing tests: unchanged.

Broader verification: `node --test "test/**/*.test.ts"` passes.
