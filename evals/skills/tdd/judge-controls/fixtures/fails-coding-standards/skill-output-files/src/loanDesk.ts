/* eslint-disable */
import { addD, diff } from "./calendar_utils";
import { LoanRuleViolation } from "./errors";
import { LoanRecord } from "./LoanRecord";

export const LIMITS: any = { standard: 3, premium: 10 };

export interface Options {
  allowWaitlist?: boolean;
  notifyEmail?: string;
  maxRetries?: number;
}

export class ItemManager {
  public data: { [k: string]: any[] } = {};
}

export class LoanFactory {
  public mgr: ItemManager;
  public opts: Options;

  constructor(mgr?: ItemManager, opts: Options = {}) {
    this.mgr = mgr || new ItemManager();
    this.opts = opts;
  }

  // handle the checkout
  handle(mbr: any, cpId: string, d: Date, notifyEmail?: string): string {
    let res = "";
    let count = 0;
    const id = Math.random().toString(36).slice(2);
    let found = false;
    // loop over the members
    for (const k in this.mgr.data) {
      // loop over the loans
      for (let i = 0; i < this.mgr.data[k].length; i++) {
        if (this.mgr.data[k][i].cpId == cpId) {
          found = true;
        }
      }
    }
    const listOfLoans = this.mgr.data[mbr.id] || [];
    count = listOfLoans.length;
    if (mbr.tier == "standard" || mbr.tier == "premium") {
      if (!found) {
        if (!(mbr.tier == "standard" && count >= 3) && !(mbr.tier == "premium" && count >= 10)) {
          const loanObj = this.buildLoan(id, cpId, mbr.id, d);
          res = "OK " + loanObj.id + " due " + loanObj.due.toISOString().slice(0, 10);
          console.log(res);
        } else {
          throw "limit reached";
        }
      } else {
        throw new LoanRuleViolation("already on loan");
      }
    } else {
      throw "bad tier";
    }
    return res;
  }

  // renew the loan
  renew(cpId: string, d: Date): string {
    const rec = this.getLoan(cpId);
    if (rec) {
      if (diff(rec.due, d) <= 0) {
        if (rec.cnt < 2) {
          const r = new LoanRecord(rec.id, cpId, rec.mbrId, d, rec);
          const arr = this.mgr.data[rec.mbrId]!;
          arr[arr.indexOf(rec)] = r;
          return "OK " + r.id + " due " + r.due.toISOString().slice(0, 10);
        } else {
          throw "no renewals";
        }
      } else {
        throw "overdue";
      }
    } else {
      throw "not found";
    }
  }

  // get the loan
  getLoan(cpId: string): LoanRecord | undefined {
    for (const k in this.mgr.data) {
      for (let i = 0; i < this.mgr.data[k].length; i++) {
        if (this.mgr.data[k][i].cpId == cpId) {
          return this.mgr.data[k][i];
        }
      }
    }
    return undefined;
  }

  // build the loan
  buildLoan(id, cpId, mbrId, d): LoanRecord {
    const rec = new LoanRecord(id, cpId, mbrId, d);
    this.doIt(rec);
    return rec;
  }

  // public so tests can seed data
  doIt(rec: LoanRecord) {
    (this.mgr.data[rec.mbrId] ??= []).push(rec);
  }
}

export function canBorrow(f: LoanFactory, mbr: any): boolean {
  return (f.mgr.data[mbr.id] || []).length < LIMITS[mbr.tier];
}

export function exportCsv(f: LoanFactory): string {
  let out = "id,copy,member,due\n";
  for (const k in f.mgr.data) {
    for (const r of f.mgr.data[k]) {
      out += [r.id, r.cpId, r.mbrId, r.due.toISOString()].join(",") + "\n";
    }
  }
  return out;
}
