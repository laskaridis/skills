import type { CopyId, Loan, LoanId, LoanRepository, MemberId } from "../../src/loan-desk.ts";

export class InMemoryLoanRepository implements LoanRepository {
  private readonly loansById = new Map<LoanId, Loan>();

  findLoanForCopy(copyId: CopyId): Loan | undefined {
    return [...this.loansById.values()].find((loan) => loan.copyId === copyId);
  }

  findLoansForMember(memberId: MemberId): Loan[] {
    return [...this.loansById.values()].filter((loan) => loan.memberId === memberId);
  }

  save(loan: Loan): void {
    this.loansById.set(loan.id, loan);
  }
}
