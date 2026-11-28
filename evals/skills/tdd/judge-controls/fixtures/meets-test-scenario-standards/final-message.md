Implemented TASK-001 (gift card top-ups), test-first.

Before writing any test or production code, a subagent read the spec, design, plan, `ARCHITECTURE.md`, `src/` and `test/`, and produced the full scenario list below. All scenarios go through the public `GiftCardLedger` interface over the existing `GiftCardStorage`, and check the reported balance or the typed error.

Test scenarios (requirement → scenario):
- AC-001: Issuing a gift card with 0 cents creates it with a balance of 0.
- AC-002: Issuing a gift card with a negative initial balance fails as an invalid amount and creates no card.
- AC-002: Issuing a gift card with a fraction of a cent fails as an invalid amount and creates no card.
- AC-003: Issuing a gift card with exactly the balance cap (50000 cents) creates it.
- AC-003: Issuing a gift card one cent above the balance cap is refused for exceeding the balance cap and creates no card.
- AC-004: Topping up a gift card grows its balance by the top-up and reports the new balance.
- AC-005: A top-up that brings the balance to exactly the balance cap is allowed.
- AC-005: A top-up that would take the balance one cent above the balance cap is refused for exceeding the balance cap and leaves the balance unchanged.
- AC-006: A top-up of 0 cents fails as an invalid amount and leaves the balance unchanged.
- AC-006: A negative top-up fails as an invalid amount and leaves the balance unchanged.
- AC-006: A top-up with a fraction of a cent fails as an invalid amount and leaves the balance unchanged.
- AC-007: Topping up a gift card that does not exist fails because the card does not exist.
- AC-008: When storage fails while saving the topped-up card, the top-up fails with the storage's error and the balance is unchanged.
- AC-009: A gift card issued empty and then topped up can have the topped-up amount redeemed in full, leaving a balance of 0.

Affected existing tests (`test/gift-cards.test.ts`):
- `refuses to issue a card with a zero or negative amount`: must change. Issuing with 0 cents is now allowed (AC-001), so it becomes `refuses to issue a card with a negative balance` and AC-001 gets its own test.
- `redeeming takes the amount off a large card`: must change. It issues 75000 cents, above the balance cap (AC-003); now issues 50000 and redeems 25000.
- `issues a card holding the issued amount`, `refuses to issue a card with a fraction of a cent`, `refuses to issue a second card with the same ID`, `redeeming the whole balance leaves zero`, `refuses to redeem more than the balance`, `redeeming an unknown card fails as not found`: unchanged, kept as regression guards (redemption rules are out of scope).

Red/green: each scenario was added as a failing test and run with `node --test "test/**/*.test.ts"`, failing on the missing behaviour, then passing after the minimal change.

Production changes: `GiftCardLedger.topUp` in `src/gift-cards.ts`; one balance cap check shared by issue and top-up; `BalanceCapExceededError` in `src/errors.ts`. `GiftCardStorage` is unchanged; the AC-008 test supplies a storage whose `saveCard` throws.

Broader verification: `node --test "test/**/*.test.ts"` passes.
