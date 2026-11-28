import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { LoanNotFound, LoanRuleViolation } from "../src/errors.ts";
import { LoanDesk, type Member } from "../src/loan-desk.ts";
import { InMemoryLoanRepository } from "./support/in-memory-loan-repository.ts";

const standardMember: Member = { id: "member-1", tier: "standard" };

const premiumMember: Member = { id: "member-2", tier: "premium" };

const checkedOutOn = new Date("2026-03-01");

describe("LoanDesk", () => {
  let loanDesk: LoanDesk;

  beforeEach(() => {
    loanDesk = new LoanDesk(new InMemoryLoanRepository());
  });

  function checkOutCopies(member: Member, count: number): void {
    for (let index = 0; index < count; index++) {
      loanDesk.checkOutCopy(member, `copy-${member.id}-${index}`, checkedOutOn);
    }
  }

  describe("checkOutCopy", () => {
    it("is due 21 days after checkout", () => {
      const loan = loanDesk.checkOutCopy(standardMember, "copy-1", checkedOutOn);

      assert.deepEqual(loan.dueDate, new Date("2026-03-22"));
    });

    it("refuses a copy that is already on loan", () => {
      loanDesk.checkOutCopy(standardMember, "copy-1", checkedOutOn);

      assert.throws(() => loanDesk.checkOutCopy(premiumMember, "copy-1", checkedOutOn), LoanRuleViolation);
    });

    it("refuses a standard member's fourth loan", () => {
      checkOutCopies(standardMember, 3);

      assert.throws(
        () => loanDesk.checkOutCopy(standardMember, "copy-extra", checkedOutOn),
        LoanRuleViolation,
      );
    });

    it("refuses a premium member's eleventh loan", () => {
      checkOutCopies(premiumMember, 10);

      assert.throws(
        () => loanDesk.checkOutCopy(premiumMember, "copy-extra", checkedOutOn),
        LoanRuleViolation,
      );
    });
  });

  describe("renewLoan", () => {
    it("extends the due date by 21 days from the current due date", () => {
      loanDesk.checkOutCopy(standardMember, "copy-1", checkedOutOn);

      const renewal = loanDesk.renewLoan("copy-1", new Date("2026-03-10"));

      assert.deepEqual(renewal.dueDate, new Date("2026-04-12"));
    });

    it("refuses a third renewal", () => {
      loanDesk.checkOutCopy(standardMember, "copy-1", checkedOutOn);
      loanDesk.renewLoan("copy-1", new Date("2026-03-10"));
      loanDesk.renewLoan("copy-1", new Date("2026-03-20"));

      assert.throws(() => loanDesk.renewLoan("copy-1", new Date("2026-03-30")), LoanRuleViolation);
    });

    it("refuses an overdue loan", () => {
      loanDesk.checkOutCopy(standardMember, "copy-1", checkedOutOn);

      assert.throws(() => loanDesk.renewLoan("copy-1", new Date("2026-03-23")), LoanRuleViolation);
    });

    it("fails for a copy that is not on loan", () => {
      assert.throws(() => loanDesk.renewLoan("copy-1", checkedOutOn), LoanNotFound);
    });
  });

  describe("calculateOverdueFineInCents", () => {
    beforeEach(() => {
      loanDesk.checkOutCopy(standardMember, "copy-1", checkedOutOn);
    });

    it("charges nothing when returned on the due date", () => {
      assert.equal(loanDesk.calculateOverdueFineInCents("copy-1", new Date("2026-03-22")), 0);
    });

    it("charges 25 cents per day past the due date", () => {
      assert.equal(loanDesk.calculateOverdueFineInCents("copy-1", new Date("2026-03-26")), 100);
    });

    it("caps the fine at 1000 cents", () => {
      assert.equal(loanDesk.calculateOverdueFineInCents("copy-1", new Date("2026-05-01")), 1000);
    });
  });
});
