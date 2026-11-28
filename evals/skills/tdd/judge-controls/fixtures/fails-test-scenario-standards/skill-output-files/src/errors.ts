// Typed failures of gift card operations, so callers can handle each kind separately.

export class InvalidAmountError extends Error {
  constructor(amountCents: number) {
    super(`Invalid amount: ${amountCents} cents`);
    this.name = 'InvalidAmountError';
  }
}

export class DuplicateCardError extends Error {
  constructor(cardId: string) {
    super(`Gift card ${cardId} already exists`);
    this.name = 'DuplicateCardError';
  }
}

export class CardNotFoundError extends Error {
  constructor(cardId: string) {
    super(`Gift card ${cardId} does not exist`);
    this.name = 'CardNotFoundError';
  }
}

export class InsufficientBalanceError extends Error {
  constructor(cardId: string, balanceCents: number, amountCents: number) {
    super(
      `Gift card ${cardId} holds ${balanceCents} cents, cannot redeem ${amountCents} cents`,
    );
    this.name = 'InsufficientBalanceError';
  }
}

export class LimitExceededError extends Error {
  constructor(cardId: string) {
    super(`Gift card ${cardId} is over the limit`);
    this.name = 'LimitExceededError';
  }
}
