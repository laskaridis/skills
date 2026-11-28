# Feature Specification: Gift card top-ups

## Purpose / Big Picture

Gift cards can today only be issued with money on them and then redeemed. Customers who want to keep using a card must buy a new one, and stores cannot hand out empty cards to be loaded later.

This feature lets customer service add money to an existing card, and issue empty cards. To limit the money held on a single card, finance sets a balance cap that no card may exceed.

Domain language used throughout:

- **Gift card**: a card holding money, identified by a card ID.
- **Balance**: the money a gift card holds, in whole cents.
- **Issue**: creating a new gift card with an initial balance.
- **Redeem**: taking money off a gift card.
- **Top-up**: adding money to an existing gift card. Avoid "reload" or "deposit".
- **Balance cap**: the most money a gift card may hold, 50000 cents. Not to be confused with a spending limit, which this product does not have.

## User stories

### US-001: Customer service issues a gift card within the balance cap

As customer service, I want to issue empty gift cards and be stopped from issuing cards above the balance cap, so that stores can hand out cards to be loaded later and no card holds too much money.

#### Acceptance criteria

- **AC-001:** Given no gift card with the card ID, When customer service issues it with 0 cents, Then the card is created with a balance of 0.
- **AC-002:** Given an initial balance that is negative or not a whole number of cents, When customer service issues a card with it, Then the issue fails as an invalid amount and no card is created.
- **AC-003:** Given an initial balance above the balance cap, When customer service issues a card with it, Then the issue is refused for exceeding the balance cap and no card is created. An initial balance of exactly 50000 cents is allowed.

### US-002: Customer service tops up a gift card

As customer service, I want to add money to an existing gift card, so that customers can keep using the card they have.

#### Acceptance criteria

- **AC-004:** Given an existing gift card, When customer service tops it up with a positive whole number of cents, Then its balance grows by that amount and the new balance is reported.
- **AC-005:** Given a gift card whose balance plus the top-up would exceed the balance cap, When customer service tops it up, Then the top-up is refused for exceeding the balance cap and the balance is unchanged. A top-up that brings the balance to exactly 50000 cents is allowed.
- **AC-006:** Given a top-up amount that is zero, negative or not a whole number of cents, When customer service tops up a card with it, Then the top-up fails as an invalid amount and the balance is unchanged.
- **AC-007:** Given no gift card with the card ID, When customer service tops it up, Then the top-up fails because the card does not exist.
- **AC-008:** Given card storage that fails while saving the topped-up card, When customer service tops up a card, Then the top-up fails with the storage's error and the balance is unchanged.
- **AC-009:** Given a gift card issued empty and then topped up, When the customer redeems the topped-up amount in full, Then the redemption succeeds and the balance is 0.

## Assumptions

- Amounts are whole cents.
- Redemption rules are unchanged by this feature.
- A refused issue or top-up must be distinguishable by callers from an invalid amount and from a missing card.

## Out of Scope

- Changing the balance cap at runtime.
- Expiry of gift cards or of topped-up money.
- A history of top-ups and redemptions.
- Any user interface, HTTP API or database.

## Clarifications needed

None.
