import type { CopyId } from "./loan-desk.ts";

export class LoanRuleViolation extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LoanRuleViolation";
  }
}

export class LoanNotFound extends Error {
  constructor(copyId: CopyId) {
    super(`Copy ${copyId} is not on loan`);
    this.name = "LoanNotFound";
  }
}
