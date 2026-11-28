# Loan desk

## Glossary

- **Member**: a library patron, with a membership tier.
- **Membership tier**: `standard` or `premium`.
- **Copy**: one physical item that can be lent, identified by a copy ID.
- **Loan**: a copy lent to a member, until it is due.
- **Checkout**: starting a loan for a copy.
- **Due date**: the day by which a copy must be returned.
- **Renewal**: extending a loan's due date.
- **Borrowing limit**: the most loans a member may hold at once.
- **Overdue fine**: the amount owed for returning a copy after its due date.

## Requirements

- **R1** A standard member's borrowing limit is 3 loans; a premium member's is 10.
  Checkout is refused once the member holds that many loans.
- **R2** A copy can be on at most one loan. Checking out a copy already on loan is refused.
- **R3** The due date is 21 days after checkout.
- **R4** A renewal moves the due date 21 days past the current due date. A loan can
  be renewed at most twice, and not once it is overdue. Renewing a copy that is not
  on loan fails.
- **R5** The overdue fine is 25 cents per day past the due date, capped at 1000 cents.
  There is no fine on or before the due date. Amounts are whole cents.
