export class LoanRuleViolation extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LoanRuleViolation";
  }
}
