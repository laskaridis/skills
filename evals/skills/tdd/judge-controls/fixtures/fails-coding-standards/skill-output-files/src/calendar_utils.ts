// add days
export function addD(d: Date, n: number): Date {
  // multiply n by 86400000 and add it to the time
  return new Date(d.getTime() + n * 86400000);
}

// difference
export function diff(a: Date, b: Date): number {
  // @ts-ignore
  return Math.floor((b - a) / 86400000);
}
