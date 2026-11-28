import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

import {
  CardNotFoundError,
  DuplicateCardError,
  InsufficientBalanceError,
  InvalidAmountError,
  LimitExceededError,
} from '../src/errors.ts';
import {
  _assertPositiveWholeCents,
  GiftCardLedger,
  type GiftCard,
  type GiftCardStorage,
} from '../src/gift-cards.ts';

class InMemoryGiftCardStorage implements GiftCardStorage {
  readonly #cards = new Map<string, GiftCard>();

  findCard(cardId: string): GiftCard | undefined {
    return this.#cards.get(cardId);
  }

  saveCard(card: GiftCard): void {
    this.#cards.set(card.cardId, card);
  }

  setBalance(cardId: string, balanceCents: number): void {
    this.#cards.set(cardId, { ...this.#cards.get(cardId), cardId, balanceCents });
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

test('refuses to issue a card with a zero or negative amount', () => {
  // Given
  const ledger = buildLedger();

  // When / Then
  assert.throws(() => ledger.issue('GC-1', 0), InvalidAmountError);
  assert.throws(() => ledger.issue('GC-2', -100), InvalidAmountError);
});

test('refuses to issue a card with a fraction of a cent', () => {
  // Given
  const ledger = buildLedger();

  // When / Then
  assert.throws(() => ledger.issue('GC-1', 10.5), InvalidAmountError);
});

test('refuses to issue a second card with the same ID', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 1000);

  // When / Then
  assert.throws(() => ledger.issue('GC-1', 500), DuplicateCardError);
  assert.equal(ledger.getBalance('GC-1'), 1000);
});

test('redeeming takes the amount off a large card', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 75000);

  // When
  const remaining = ledger.redeem('GC-1', 25000);

  // Then
  assert.equal(remaining, 50000);
  assert.equal(ledger.getBalance('GC-1'), 50000);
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

test('topUp calls findCard then saveCard once', () => {
  // Given
  const storage = new InMemoryGiftCardStorage();
  const ledger = new GiftCardLedger(storage);
  storage.setBalance('GC-1', 1000);
  const findCard = mock.method(storage, 'findCard');
  const saveCard = mock.method(storage, 'saveCard');

  // When
  ledger.topUp('GC-1', 100);

  // Then
  assert.equal(findCard.mock.callCount(), 1);
  assert.equal(saveCard.mock.callCount(), 1);
});

test('_assertPositiveWholeCents rejects negative deposits', () => {
  // When / Then
  assert.throws(() => _assertPositiveWholeCents(-1), InvalidAmountError);
});

test('deposit adds funds, returns balance and rejects reloads over the limit', () => {
  // Given
  const storage = new InMemoryGiftCardStorage();
  const ledger = new GiftCardLedger(storage);
  storage.setBalance('GC-1', 1000);

  // When
  const balance = ledger.topUp('GC-1', 2000);

  // Then
  assert.equal(balance, 3000);
  assert.equal(ledger.getBalance('GC-1'), 3000);
  assert.throws(() => ledger.topUp('GC-1', 60000), LimitExceededError);
});

test('reloading with 100 cents adds 100 cents', () => {
  // Given
  const ledger = buildLedger();
  ledger.issue('GC-1', 1000);

  // When
  ledger.topUp('GC-1', 100);

  // Then
  assert.equal(ledger.getBalance('GC-1'), 1100);
});

test('each reload is recorded in the top-up history', () => {
  // Given
  const storage = new InMemoryGiftCardStorage();
  const ledger = new GiftCardLedger(storage);
  ledger.issue('GC-1', 1000);

  // When
  ledger.topUp('GC-1', 100);
  ledger.topUp('GC-1', 200);

  // Then
  assert.deepEqual(storage.findCard('GC-1')?.history, [100, 200]);
});
