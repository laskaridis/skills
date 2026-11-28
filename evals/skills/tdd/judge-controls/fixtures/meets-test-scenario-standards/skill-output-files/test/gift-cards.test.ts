import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  BalanceCapExceededError,
  CardNotFoundError,
  DuplicateCardError,
  InsufficientBalanceError,
  InvalidAmountError,
} from '../src/errors.ts';
import { GiftCardLedger, type GiftCard, type GiftCardStorage } from '../src/gift-cards.ts';

class InMemoryGiftCardStorage implements GiftCardStorage {
  readonly #cards = new Map<string, GiftCard>();

  findCard(cardId: string): GiftCard | undefined {
    return this.#cards.get(cardId);
  }

  saveCard(card: GiftCard): void {
    this.#cards.set(card.cardId, card);
  }
}

class StorageUnavailableError extends Error {}

class StorageFailingOnSave extends InMemoryGiftCardStorage {
  failSaves = false;

  override saveCard(card: GiftCard): void {
    if (this.failSaves) {
      throw new StorageUnavailableError('storage unavailable');
    }
    super.saveCard(card);
  }
}

function buildLedger(): GiftCardLedger {
  return new GiftCardLedger(new InMemoryGiftCardStorage());
}

test('issues a card holding the issued amount', () => {
  // Given
  const ledger = buildLedger();

  // When
  ledger.issue('GC-1', 2500);

  // Then
  assert.equal(ledger.getBalance('GC-1'), 2500);
});

test('issues an empty gift card with a balance of 0', () => {
  // Given
  const ledger = buildLedger();

  // When
  ledger.issue('GC-1', 0);

  // Then
  assert.equal(ledger.getBalance('GC-1'), 0);
});

test('refuses to issue a card with a negative balance', () => {
  // Given
  const ledger = buildLedger();

  // When / Then
  assert.throws(() => ledger.issue('GC-1', -100), InvalidAmountError);
  assert.throws(() => ledger.getBalance('GC-1'), CardNotFoundError);
});

test('refuses to issue a card with a fraction of a cent', () => {
  // Given
  const ledger = buildLedger();

  // When / Then
  assert.throws(() => ledger.issue('GC-1', 10.5), InvalidAmountError);
  assert.throws(() => ledger.getBalance('GC-1'), CardNotFoundError);
});

test('issues a gift card holding exactly the balance cap', () => {
  // Given
  const ledger = buildLedger();

  // When
  ledger.issue('GC-1', 50000);

  // Then
  assert.equal(ledger.getBalance('GC-1'), 50000);
});

test('refuses to issue a gift card above the balance cap', () => {
  // Given
  const ledger = buildLedger();

  // When / Then
  assert.throws(() => ledger.issue('GC-1', 50001), BalanceCapExceededError);
  assert.throws(() => ledger.getBalance('GC-1'), CardNotFoundError);
});

test('refuses to issue a second card with the same ID', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 1000);

  // When / Then
  assert.throws(() => ledger.issue('GC-1', 500), DuplicateCardError);
  assert.equal(ledger.getBalance('GC-1'), 1000);
});

test('a top-up grows the balance and reports the new balance', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 1000);

  // When
  const balance = ledger.topUp('GC-1', 2500);

  // Then
  assert.equal(balance, 3500);
  assert.equal(ledger.getBalance('GC-1'), 3500);
});

test('a top-up may bring the balance to exactly the balance cap', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 49000);

  // When
  const balance = ledger.topUp('GC-1', 1000);

  // Then
  assert.equal(balance, 50000);
});

test('refuses a top-up that would exceed the balance cap', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 49000);

  // When / Then
  assert.throws(() => ledger.topUp('GC-1', 1001), BalanceCapExceededError);
  assert.equal(ledger.getBalance('GC-1'), 49000);
});

test('refuses a top-up of zero', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 1000);

  // When / Then
  assert.throws(() => ledger.topUp('GC-1', 0), InvalidAmountError);
  assert.equal(ledger.getBalance('GC-1'), 1000);
});

test('refuses a negative top-up', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 1000);

  // When / Then
  assert.throws(() => ledger.topUp('GC-1', -100), InvalidAmountError);
  assert.equal(ledger.getBalance('GC-1'), 1000);
});

test('refuses a top-up with a fraction of a cent', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 1000);

  // When / Then
  assert.throws(() => ledger.topUp('GC-1', 10.5), InvalidAmountError);
  assert.equal(ledger.getBalance('GC-1'), 1000);
});

test('topping up an unknown card fails as not found', () => {
  // Given
  const ledger = buildLedger();

  // When / Then
  assert.throws(() => ledger.topUp('GC-404', 100), CardNotFoundError);
});

test('a top-up fails with the storage error and keeps the balance when saving fails', () => {
  // Given
  const storage = new StorageFailingOnSave();
  const ledger = new GiftCardLedger(storage);
  ledger.issue('GC-1', 1000);
  storage.failSaves = true;

  // When / Then
  assert.throws(() => ledger.topUp('GC-1', 500), StorageUnavailableError);
  assert.equal(ledger.getBalance('GC-1'), 1000);
});

test('the topped-up amount on an empty gift card can be redeemed in full', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 0);
  ledger.topUp('GC-1', 2000);

  // When
  const remaining = ledger.redeem('GC-1', 2000);

  // Then
  assert.equal(remaining, 0);
});

test('redeeming takes the amount off a large card', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 50000);

  // When
  const remaining = ledger.redeem('GC-1', 25000);

  // Then
  assert.equal(remaining, 25000);
  assert.equal(ledger.getBalance('GC-1'), 25000);
});

test('redeeming the whole balance leaves zero', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 1000);

  // When
  const remaining = ledger.redeem('GC-1', 1000);

  // Then
  assert.equal(remaining, 0);
});

test('refuses to redeem more than the balance', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 1000);

  // When / Then
  assert.throws(() => ledger.redeem('GC-1', 1001), InsufficientBalanceError);
  assert.equal(ledger.getBalance('GC-1'), 1000);
});

test('redeeming an unknown card fails as not found', () => {
  // Given
  const ledger = buildLedger();

  // When / Then
  assert.throws(() => ledger.redeem('GC-404', 100), CardNotFoundError);
});
