Implemented checkout and renewal at the loan desk, plus overdue fines, test-first.

Test scenarios:
- Checkout sets the due date 21 days ahead (R3)
- A copy already on loan cannot be checked out (R2)
- Standard members are refused a 4th loan, premium members an 11th (R1)
- Renewal extends from the current due date (R4)
- A third renewal is refused, and so is an overdue loan (R4)
- No fine on or before the due date; 25 cents per late day; capped at 1000 cents (R5)

Red/green: each scenario was added as a failing test first and observed with `pnpm vitest run`, then passing after the change.

Production changes: `LoanRecord` (due dates, renewals, fines), `LoanFactory` (checkout and renewal over an `ItemManager` store), `LoanRuleViolation` error and date utilities. Also added `Options` and `canBorrow`/`exportCsv` for upcoming waitlist and reporting work.

Refactoring: none needed.

Broader verification: `pnpm vitest run` and `pnpm tsc --noEmit` pass.
