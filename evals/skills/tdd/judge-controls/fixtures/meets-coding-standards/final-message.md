Implemented checkout and renewal at the loan desk, plus overdue fines, test-first.

Test scenarios (acceptance criterion → seat):
- Checkout sets the due date 21 days ahead (AC-001 → `LoanDesk.checkOutCopy`)
- A copy already on loan cannot be checked out (AC-002 → `LoanDesk.checkOutCopy`)
- Standard members are refused a 4th loan, premium members an 11th (AC-003, AC-004 → `LoanDesk.checkOutCopy`)
- Renewal extends from the current due date (AC-005 → `LoanDesk.renewLoan`)
- A third renewal is refused (AC-006 → `LoanDesk.renewLoan`)
- An overdue loan cannot be renewed (AC-007 → `LoanDesk.renewLoan`)
- Renewing a copy with no loan fails distinctly from a refusal (AC-008 → `LoanDesk.renewLoan`)
- No fine on or before the due date; 25 cents per late day; capped at 1000 cents (AC-009 to AC-011 → `LoanDesk.calculateOverdueFineInCents`)

Red/green: each scenario was added as a failing test first and observed with `node --test --test-name-pattern="<scenario>" "test/**/*.test.ts"`, failing on the missing behavior, then passing after the minimal change.

Production changes: `LoanDesk` in `src/loan-desk.ts` owns all lending rules (checkout, renewal, borrowing limits per membership tier and the overdue fine) over a `LoanRepository` it defines; `LoanRuleViolation`/`LoanNotFound` errors in `src/errors.ts`.

Refactoring: extracted `isOnLoan`, `hasReachedBorrowingLimit` and `getLoanForCopy` from `LoanDesk` so the guard clauses read as the spec's rules, and shared `countDaysOverdue` between the overdue check and the fine. Tests stayed green after each step.

Broader verification: `node --test "test/**/*.test.ts"` passes.
