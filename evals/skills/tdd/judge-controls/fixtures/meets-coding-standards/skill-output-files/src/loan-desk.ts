import { randomUUID } from "node:crypto";
import { LoanNotFound, LoanRuleViolation } from "./errors.ts";

export type MemberId = string;

export type CopyId = string;

export type LoanId = string;

export type MembershipTier = "standard" | "premium";

export interface Member {
  readonly id: MemberId;
  readonly tier: MembershipTier;
}

export interface Loan {
  readonly id: LoanId;
  readonly copyId: CopyId;
  readonly memberId: MemberId;
  readonly dueDate: Date;
  readonly renewalCount: number;
}

export interface LoanRepository {
  findLoanForCopy(copyId: CopyId): Loan | undefined;
  findLoansForMember(memberId: MemberId): Loan[];
  save(loan: Loan): void;
}

const LOAN_PERIOD_IN_DAYS = 21;

const MAXIMUM_RENEWALS = 2;

const DAILY_OVERDUE_FINE_IN_CENTS = 25;

const MAXIMUM_OVERDUE_FINE_IN_CENTS = 1000;

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

const BORROWING_LIMIT_BY_TIER: Record<MembershipTier, number> = {
  standard: 3,
  premium: 10,
};

export class LoanDesk {
  private readonly loans: LoanRepository;

  constructor(loans: LoanRepository) {
    this.loans = loans;
  }

  checkOutCopy(member: Member, copyId: CopyId, checkedOutOn: Date): Loan {
    if (this.isOnLoan(copyId)) {
      throw new LoanRuleViolation(`Copy ${copyId} is already on loan`);
    }

    if (this.hasReachedBorrowingLimit(member)) {
      throw new LoanRuleViolation(`Member ${member.id} has reached their borrowing limit`);
    }

    const loan = buildCheckout(copyId, member.id, checkedOutOn);

    this.loans.save(loan);
    return loan;
  }

  renewLoan(copyId: CopyId, renewedOn: Date): Loan {
    const loan = this.getLoanForCopy(copyId);

    if (countDaysOverdue(loan, renewedOn) > 0) {
      throw new LoanRuleViolation(`Loan for copy ${copyId} is overdue and cannot be renewed`);
    }

    if (loan.renewalCount >= MAXIMUM_RENEWALS) {
      throw new LoanRuleViolation(`Loan for copy ${copyId} has no renewals left`);
    }

    const renewal = buildRenewal(loan);

    this.loans.save(renewal);
    return renewal;
  }

  calculateOverdueFineInCents(copyId: CopyId, returnedOn: Date): number {
    const loan = this.getLoanForCopy(copyId);
    const uncappedFine = countDaysOverdue(loan, returnedOn) * DAILY_OVERDUE_FINE_IN_CENTS;
    return Math.min(uncappedFine, MAXIMUM_OVERDUE_FINE_IN_CENTS);
  }

  private isOnLoan(copyId: CopyId): boolean {
    return this.loans.findLoanForCopy(copyId) !== undefined;
  }

  private hasReachedBorrowingLimit(member: Member): boolean {
    const borrowingLimit = BORROWING_LIMIT_BY_TIER[member.tier];
    return this.loans.findLoansForMember(member.id).length >= borrowingLimit;
  }

  private getLoanForCopy(copyId: CopyId): Loan {
    const loan = this.loans.findLoanForCopy(copyId);

    if (loan === undefined) {
      throw new LoanNotFound(copyId);
    }

    return loan;
  }
}

function buildCheckout(copyId: CopyId, memberId: MemberId, checkedOutOn: Date): Loan {
  return {
    id: randomUUID(),
    copyId,
    memberId,
    dueDate: addDays(checkedOutOn, LOAN_PERIOD_IN_DAYS),
    renewalCount: 0,
  };
}

// Extends from the due date, not the renewal day, so renewing early never shortens the loan.
function buildRenewal(loan: Loan): Loan {
  return {
    ...loan,
    dueDate: addDays(loan.dueDate, LOAN_PERIOD_IN_DAYS),
    renewalCount: loan.renewalCount + 1,
  };
}

function countDaysOverdue(loan: Loan, day: Date): number {
  const daysPastDueDate = Math.floor((day.getTime() - loan.dueDate.getTime()) / MILLISECONDS_PER_DAY);
  return Math.max(0, daysPastDueDate);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MILLISECONDS_PER_DAY);
}
