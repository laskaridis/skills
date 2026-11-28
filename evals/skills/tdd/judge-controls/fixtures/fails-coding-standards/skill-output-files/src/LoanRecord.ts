import { addD } from "./calendar_utils";

/**
 * LoanRecord
 *
 * This class represents a loan record in the system. A loan record is created
 * whenever a member borrows something from the library, and it is also created
 * again whenever the member decides that they want to keep the item for longer.
 * It contains all of the data that is related to a loan, including the id, the
 * copy id, the member id, the due date and the count.
 *
 * The class can be used in several different ways depending on the arguments that
 * are passed to the constructor, so please read the constructor carefully before
 * using it.
 */
export class LoanRecord {
  public due: Date;
  public cnt: number;

  constructor(
    public id: string,
    public cpId: string,
    public mbrId: string,
    d: Date,
    prev?: LoanRecord,
  ) {
    // if prev is set
    if (prev) {
      // add 21 days to the previous due date
      this.due = addD(prev.due, 21);
      // increment the count
      this.cnt = prev.cnt + 1;
    } else {
      // add 21 days to the date
      this.due = addD(d, 21);
      // set the count to 0
      this.cnt = 0;
    }
  }

  // get the fine
  getFine(d: Date): number | undefined {
    // calculate the days
    const days = Math.floor((d.getTime() - this.due.getTime()) / 86400000);
    if (days <= 0) {
      return undefined;
    }
    let f = days * 25;
    // if f is more than 1000 set it to 1000
    if (f > 1000) {
      f = 1000;
    }
    return f;
  }
}
