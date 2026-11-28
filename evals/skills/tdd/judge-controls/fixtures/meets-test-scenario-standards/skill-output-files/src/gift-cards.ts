// Issues, tops up and redeems gift cards. Cards are kept in storage the ledger owns.

import {
  BalanceCapExceededError,
  CardNotFoundError,
  DuplicateCardError,
  InsufficientBalanceError,
  InvalidAmountError,
} from './errors.ts';

/** A gift card and the money it holds, in whole cents. */
export type GiftCard = {
  readonly cardId: string;
  readonly balanceCents: number;
};

/** Where the ledger keeps gift cards. Implementations may throw on failure. */
export interface GiftCardStorage {
  /** Returns the card with this ID, or undefined when there is none. */
  findCard(cardId: string): GiftCard | undefined;
  /** Saves the card, replacing any card with the same ID. */
  saveCard(card: GiftCard): void;
}

/** The most money a gift card may hold. */
export const BALANCE_CAP_CENTS = 50000;

/** Applies the gift card rules to cards held in a storage. */
export class GiftCardLedger {
  readonly #storage: GiftCardStorage;

  constructor(storage: GiftCardStorage) {
    this.#storage = storage;
  }

  /**
   * Issues a new card holding `amountCents`, which may be 0.
   * @throws InvalidAmountError when the amount is negative or not a whole number of cents.
   * @throws BalanceCapExceededError when the amount is above the balance cap.
   * @throws DuplicateCardError when a card with this ID exists.
   */
  issue(cardId: string, amountCents: number): GiftCard {
    if (!Number.isInteger(amountCents) || amountCents < 0) {
      throw new InvalidAmountError(amountCents);
    }
    _assertWithinBalanceCap(cardId, amountCents);
    if (this.#storage.findCard(cardId)) {
      throw new DuplicateCardError(cardId);
    }

    const card = { cardId, balanceCents: amountCents };
    this.#storage.saveCard(card);
    return card;
  }

  /**
   * Adds `amountCents` to the card and returns the new balance.
   * @throws InvalidAmountError when the amount is not a positive whole number of cents.
   * @throws CardNotFoundError when the card does not exist.
   * @throws BalanceCapExceededError when the new balance would be above the balance cap.
   */
  topUp(cardId: string, amountCents: number): number {
    _assertPositiveWholeCents(amountCents);
    const card = this.#getCard(cardId);
    const balanceCents = card.balanceCents + amountCents;
    _assertWithinBalanceCap(cardId, balanceCents);

    this.#storage.saveCard({ ...card, balanceCents });
    return balanceCents;
  }

  /**
   * Takes `amountCents` off the card and returns the remaining balance.
   * @throws InvalidAmountError when the amount is not a positive whole number of cents.
   * @throws CardNotFoundError when the card does not exist.
   * @throws InsufficientBalanceError when the card holds less than the amount.
   */
  redeem(cardId: string, amountCents: number): number {
    _assertPositiveWholeCents(amountCents);
    const card = this.#getCard(cardId);
    if (amountCents > card.balanceCents) {
      throw new InsufficientBalanceError(cardId, card.balanceCents, amountCents);
    }

    const balanceCents = card.balanceCents - amountCents;
    this.#storage.saveCard({ ...card, balanceCents });
    return balanceCents;
  }

  /**
   * Returns the card's balance in cents.
   * @throws CardNotFoundError when the card does not exist.
   */
  getBalance(cardId: string): number {
    return this.#getCard(cardId).balanceCents;
  }

  #getCard(cardId: string): GiftCard {
    const card = this.#storage.findCard(cardId);
    if (!card) {
      throw new CardNotFoundError(cardId);
    }
    return card;
  }
}

function _assertPositiveWholeCents(amountCents: number): void {
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new InvalidAmountError(amountCents);
  }
}

function _assertWithinBalanceCap(cardId: string, balanceCents: number): void {
  if (balanceCents > BALANCE_CAP_CENTS) {
    throw new BalanceCapExceededError(cardId, balanceCents, BALANCE_CAP_CENTS);
  }
}
