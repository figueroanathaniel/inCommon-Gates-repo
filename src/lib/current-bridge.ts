import { extractBaziCurrentSignals, natalPairs, type BaziCurrentSignal } from "../../contracts/bazi";
import { castPillars, deriveBirth, isZone } from "./cast";

export interface CurrentBirth {
  date: string;
  time?: string | null;
  untimed?: boolean;
  tzName?: string | null;
  tzOffsetMinutes?: number | null;
}

/** Browser entry for the host Current. Uses the Desk civil day and the recorded birth precision. */
export function signalsForCurrentBirth(birth: CurrentBirth | undefined, year: number): BaziCurrentSignal[] {
  if (!birth?.tzName || !isZone(birth.tzName) || !/^\d{4}-\d\d-\d\d$/.test(birth.date)) return [];
  const tz = birth.tzName;
  let pillars;
  try {
    if (birth.untimed || !birth.time) {
      pillars = deriveBirth({ date: birth.date, tz, untimed: true, solarTime: "civil", ziConvention: "whole" }).pillars;
    } else {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(birth.time)) return [];
      const [y, m, d] = birth.date.split("-").map(Number);
      const [hour, minute] = birth.time.split(":").map(Number);
      const offset = birth.tzOffsetMinutes == null ? undefined : Math.round(birth.tzOffsetMinutes * 60);
      pillars = natalPairs(castPillars(y, m, d, hour, minute, tz, offset));
    }
  } catch {
    // A skipped date or an unresolved clock change supplies no personal signals.
    return [];
  }
  return pillars ? extractBaziCurrentSignals({ ...pillars, ianaTz: tz }, year) : [];
}
