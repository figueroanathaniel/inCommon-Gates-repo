import type { BirthClock } from "./birth-clock";
import { civilDay, dayResolver, GAP } from "./birth-clock";
import { birthWindows, complete, consensus, type PillarWindow, type RecordedPillars } from "./birth-reading";
import { luckOf } from "./cast";

export interface ChartRow extends RecordedPillars {
  id: number; label: string; createdAt: string;
  birthYear: number; birthMonth: number; birthDay: number;
  birthHour: number | null; birthMinute: number | null;
  birthZone: string; birthSex: "m" | "f" | null;
  clock?: BirthClock | null;
}

export function chartView(row: ChartRow) {
  let windows: PillarWindow[] = [];
  let clock = row.clock ?? null;
  let legacy: "noon" | "fold" | "gap" | null = null;
  let pillars = complete(row);
  let luck: ReturnType<typeof luckOf> = null;
  if (!clock && row.birthZone && row.birthHour != null && row.birthMinute != null) {
    const minute = row.birthHour * 60 + row.birthMinute;
    const options = dayResolver(row.birthZone, civilDay(row.birthYear, row.birthMonth, row.birthDay))(minute);
    if (minute === 720) {
      legacy = "noon";
      clock = { kind: "unknown" };
    } else if (!options.length) legacy = "gap";
    else if (options.length > 1) {
      legacy = "fold";
      clock = { kind: "range", start: minute, end: minute };
    } else clock = { kind: "exact", minute, offset: options[0] };
  }
  if (legacy === "gap") pillars = null;
  if (clock && clock.kind !== "exact") {
    try {
      windows = birthWindows(row.birthYear, row.birthMonth, row.birthDay, row.birthZone, clock);
    } catch (error) {
      if (!(error instanceof Error) || error.message !== GAP) throw error;
      // A historic row can name a skipped calendar date.
      legacy = "gap";
    }
    pillars = complete(consensus(windows));
  } else if (clock?.kind === "exact") {
    luck = luckOf(row, clock.offset);
  }
  return { ...row, clock, legacy, windows, pillars, luck };
}
export type ChartView = ReturnType<typeof chartView>;
