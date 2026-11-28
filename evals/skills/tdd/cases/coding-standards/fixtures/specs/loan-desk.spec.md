# Feature Specification: Loan desk

## Purpose / Big Picture

Librarians lend copies to members at the loan desk, but today the rules are applied by hand: how many loans a member may hold, when a copy is due, how often a loan can be renewed and what a late return costs. Mistakes lead to members holding too many copies, copies lent twice and inconsistent fines.

This feature lets the loan desk check out and renew copies, and work out overdue fines, by the library's lending rules. Librarians get consistent decisions; members get the same treatment whatever desk they visit.

Domain language used throughout:

- **Member**: a library patron, with a membership tier.
- **Membership tier**: `standard` or `premium`.
- **Copy**: one physical item that can be lent, identified by a copy ID.
- **Loan**: a copy lent to a member, until it is due.
- **Checkout**: starting a loan for a copy.
- **Due date**: the day by which a copy must be returned.
- **Renewal**: extending a loan's due date.
- **Borrowing limit**: the most loans a member may hold at once.
- **Overdue fine**: the amount owed for returning a copy after its due date.

## User stories

### US-001: A librarian checks out a copy to a member

As a librarian, I want to check out a copy to a member, so that the member can take it home until it is due.

#### Acceptance criteria

- **AC-001:** Given a copy that is not on loan and a member below their borrowing limit, When the librarian checks the copy out to the member, Then a loan is created for that copy and member, due 21 days after the checkout day.
- **AC-002:** Given a copy that is already on loan, When the librarian checks it out to any member, Then the checkout is refused and no loan is created.
- **AC-003:** Given a standard member holding 3 loans, When the librarian checks out another copy to them, Then the checkout is refused. With 2 loans, the checkout succeeds.
- **AC-004:** Given a premium member holding 10 loans, When the librarian checks out another copy to them, Then the checkout is refused. With 9 loans, the checkout succeeds.

### US-002: A librarian renews a loan

As a librarian, I want to renew a member's loan, so that the member can keep the copy longer without returning it first.

#### Acceptance criteria

- **AC-005:** Given a loan that is not overdue, When the librarian renews it, Then its due date moves 21 days past its current due date, whatever the day of the renewal.
- **AC-006:** Given a loan that has already been renewed twice, When the librarian renews it again, Then the renewal is refused and the due date is unchanged.
- **AC-007:** Given a loan whose due date has passed, When the librarian renews it, Then the renewal is refused. A renewal on the due date itself is allowed.
- **AC-008:** Given a copy that is not on loan, When the librarian renews it, Then the renewal fails because there is no loan for that copy, distinctly from a refused renewal.

### US-003: A librarian sees the overdue fine for a late return

As a librarian, I want to know the overdue fine owed when a copy is returned on a given day, so that I charge every member the same amount for the same delay.

#### Acceptance criteria

| ID     | Returned                         | Overdue fine          |
| ------ | -------------------------------- | --------------------- |
| AC-009 | on or before the due date        | 0 cents               |
| AC-010 | N days after the due date        | N × 25 cents          |
| AC-011 | so late that N × 25 exceeds 1000 | 1000 cents (the cap)  |

## Assumptions

- Days are whole calendar days in UTC; the time of day is ignored.
- The day of each checkout, renewal or return is supplied by the caller.
- Fines are whole cents.
- No code exists yet; this feature starts the project.
- A member is given to the loan desk with an ID and a membership tier; managing members is not part of this feature.
- A copy is identified only by its copy ID; there is no catalogue of copies.
- Loans are held only for the lifetime of the running process; choosing a storage technology is not part of this feature.

## Out of Scope

- Recording returns and closing loans.
- Collecting or waiving fines.
- Holds, reservations and waitlists.
- Member registration and tier changes.
- Any user interface, HTTP API or database.

## Clarifications needed

None.
