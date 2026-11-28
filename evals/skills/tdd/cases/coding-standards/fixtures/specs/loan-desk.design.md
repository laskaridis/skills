# Loan desk lending rules

## References

* specs/loan-desk.spec.md
* ARCHITECTURE.md

## Key architectural drivers

* Greenfield in-process library with in-memory state (ARCHITECTURE.md): loans need a storage boundary the loan desk owns, so durable storage can be added later without touching the lending rules.
* Deterministic, day-based rules (AC-001, AC-005, AC-007, AC-009 to AC-011): every operation takes its day from the caller, so behaviour at the due-date boundary is reproducible in tests.
* Two kinds of failure (AC-008): a refused checkout or renewal must be distinguishable by callers from an operation on a copy that is not on loan.

## Key decisions and trade-offs

- One module owns all lending rules. The feature is small and its rules change together, so splitting it into more modules would add coupling without isolating anything.
- The loan desk depends on a loan storage interface it defines; tests provide an in-memory implementation. No production storage is built.
- Failures are reported by throwing errors whose type tells a refusal apart from a missing loan, so callers can handle each without parsing messages.

## Module changes

### Loan desk (new)

**Responsibility:** Lend copies to members by the library's lending rules.

**Collaborators:**

- Loan storage: looks up and saves loans through an interface owned by the loan desk.

**Interfaces:**

- Check out a copy to a member on a day.
- Renew the loan of a copy on a day.
- Calculate the overdue fine of a loan for a return day.

**Scope of change and rationale:**

- New module delivering US-001 to US-003. Its internal structure is left to the implementor.

## Key risks and uncertainties

- Off-by-one errors at the due date (AC-007, AC-009): tests must cover the due date itself and the day after.
