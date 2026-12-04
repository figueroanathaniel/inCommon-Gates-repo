import { PILLAR_LABELS, type FourPillars } from "@contracts/bazi";
import { civilDay, dayResolver, FOLD, GAP, INVALID, type BirthClock } from "./birth-clock";
import { pillarsAt } from "./cast";

export interface PillarWindow { first: number; last: number; offset: number; pillars: FourPillars }
export type RecordedPillars = { [K in keyof FourPillars]: number | null };
export const samePillars = (a: FourPillars, b: FourPillars) => PILLAR_LABELS.every(({key}) =>
  a[`${key}Stem`] === b[`${key}Stem`] && a[`${key}Branch`] === b[`${key}Branch`]);

export function birthWindows(year: number, month: number, day: number, zone: string, clock: BirthClock): PillarWindow[] {
  const start = civilDay(year, month, day);
  const offsets = dayResolver(zone, start);
  const from = clock.kind === "unknown" ? 0 : clock.kind === "range" ? clock.start : clock.minute;
  const end = clock.kind === "unknown" ? 1439 : clock.kind === "range" ? clock.end : clock.minute;
  if (![from, end].every(n => Number.isInteger(n) && n >= 0 && n < 1440)) throw Error(INVALID);
  const through = end < from ? end + 1440 : end;
  const blocks = new Map<string, { first: number; last: number; offset: number }>();
  for (let minute = from; minute <= through; minute++) {
    const possible = offsets(minute);
    if (clock.kind === "exact" && possible.length && !possible.includes(clock.offset)) throw Error(FOLD);
    for (const offset of possible) {
      if (clock.kind === "exact" && offset !== clock.offset) continue;
      const key = Math.floor(minute / 60) + "/" + offset;
      const block = blocks.get(key);
      if (block) block.last = minute;
      else blocks.set(key, { first: minute, last: minute, offset });
    }
  }
  if (!blocks.size) throw Error(GAP);
  const windows: PillarWindow[] = [];
  const instant = (minute: number, offset: number) => start + minute * 60000 - offset * 1000;
  for (const block of [...blocks.values()].sort((a,b) => instant(a.first,a.offset) - instant(b.first,b.offset))) {
    const at = (m: number) => pillarsAt(start + m * 60000, instant(m, block.offset));
    const left = at(block.first);
    const right = block.first === block.last ? left : at(block.last);
    // A local clock hour has a single day/hour pillar. At most one monthly solar term
    // can fall inside it. Locate the first recorded minute on the new side.
    if (samePillars(left, right)) windows.push({ ...block, pillars: left });
    else {
      let lo = block.first, hi = block.last;
      while (hi - lo > 1) {
        const mid = Math.floor((hi + lo) / 2);
        if (samePillars(left, at(mid))) lo = mid;
        else hi = mid;
      }
      windows.push({ ...block, last: lo, pillars: left }, { ...block, first: hi, pillars: right });
    }
  }
  return windows;
}

export function consensus(windows: PillarWindow[]): RecordedPillars {
  const out = {} as RecordedPillars;
  for (const { key } of PILLAR_LABELS) {
    for (const part of ["Stem", "Branch"] as const) {
      const k = `${key}${part}` as const;
      const first = windows[0]?.pillars[k] ?? null;
      out[k] = windows.every(w => w.pillars[k] === first) ? first : null;
    }
  }
  return out;
}
export function complete(p: RecordedPillars): FourPillars | null {
  const full = {} as FourPillars;
  for (const { key } of PILLAR_LABELS) {
    const stem = p[`${key}Stem`], branch = p[`${key}Branch`];
    if (stem == null || branch == null) return null;
    full[`${key}Stem`] = stem;
    full[`${key}Branch`] = branch;
  }
  return full;
}
