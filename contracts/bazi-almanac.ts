import {
  annualSolarTerms,
  branchWeather,
  resolvePair,
  starWitnesses,
  termHorizon,
  transitPillars,
  type NatalPairs,
} from "./bazi-classical";
import { BRANCHES, STEMS, type FourPillars } from "./bazi";

export type AlmanacGear = "decade" | "year" | "month" | "day" | "hour";
export type MovementKey = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export interface DeskStamp {
  id: string;
  chartId: number;
  movementKey: MovementKey;
  pillarSnapshot: NatalPairs;
  transitContext: {
    utcIso: string;
    ianaTz: string;
    gears: Record<AlmanacGear, string | null>;
  };
  note?: string;
  createdAt: string;
}
export const pairName = (stem: number, branch: number) =>
  STEMS[stem].hanzi + BRANCHES[branch].hanzi;
export function natalPairs(p: FourPillars): NatalPairs {
  return {
    year: pairName(p.yearStem, p.yearBranch),
    month: pairName(p.monthStem, p.monthBranch),
    day: pairName(p.dayStem, p.dayBranch),
    hour: pairName(p.hourStem, p.hourBranch),
  };
}

export function localDate(utc: number, zone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(utc);
}
export function almanacAt(
  natal: NatalPairs | null,
  utc: number,
  zone: string,
  decade: string | null = null
) {
  const scope = natal?.hour ? "four_pillar" : "three_pillar";
  const gears = {
    decade: natal?.hour ? decade : null,
    ...transitPillars(utc, zone, scope),
  };
  const events = (Object.keys(gears) as AlmanacGear[]).flatMap(gear => {
    const pair = gears[gear];
    return natal && pair
      ? branchWeather(natal, pair).map(e => ({ ...e, gear, pair }))
      : [];
  });
  const horizon = termHorizon(utc);
  const terms = annualSolarTerms(
    new Date(horizon.current.utcIso).getUTCFullYear()
  );
  const month = resolvePair(gears.month).branch;
  const nextMonth = resolvePair(
    transitPillars(Date.parse(horizon.nextIngress.utcIso), zone, scope).month
  ).branch;
  return { gears, events, horizon, terms, month, nextMonth };
}
export function probePillar(natal: NatalPairs, pair: string) {
  resolvePair(pair);
  return {
    pair,
    operators: branchWeather(natal, pair),
    stars: starWitnesses(natal, pair),
  };
}
