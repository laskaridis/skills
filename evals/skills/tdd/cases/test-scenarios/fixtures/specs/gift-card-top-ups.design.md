# Gift card top-ups

## Key architectural drivers

* Existing gift card ledger (src/gift-cards.ts) already owns issuing, redeeming and the storage interface; top-ups change the same balance by the same rules.
* One balance cap for issue and top-up (AC-003, AC-005): the rule must live in one place.
* Distinct failures (spec assumptions): exceeding the cap must be told apart from an invalid amount and a missing card.
* Storage can fail (AC-008): a failed save must not leave a changed balance behind.

## Key decisions and trade-offs

- Extend the gift card ledger rather than add a module. Top-ups and issuing share the cap and amount rules, so they change together.
- Keep the existing `GiftCardStorage` interface unchanged. Tests supply in-memory and failing implementations through it.
- Report a cap breach with a new typed error in `src/errors.ts`, following the existing error convention.
- Errors thrown by storage propagate unchanged to the caller.

## Module changes

### Gift card ledger (changed)

**Responsibility:** Apply the gift card rules to cards held in a storage.

**Collaborators:**

- Gift card storage: finds and saves cards through the existing interface owned by the ledger.

**Interfaces:**

- Issue a card with an initial balance (changed: 0 is now allowed; balances above the cap are refused).
- Top up a card and get its new balance (new).
- Redeem from a card (unchanged).
- Get a card's balance (unchanged).

**Scope of change and rationale:**

- Delivers US-001 and US-002. The ledger's internal structure is left to the implementor.

### Errors (changed)

**Responsibility:** Typed failures of gift card operations.

**Scope of change and rationale:**

- Add an error for exceeding the balance cap (AC-003, AC-005).

## Key risks and uncertainties

- Off-by-one at the cap (AC-003, AC-005): tests must cover exactly 50000 cents and one cent above.
- Existing tests encode the old rules: issuing with 0 cents was refused, and some tests issue cards above the new cap.
