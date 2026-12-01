import { utcFor } from "./birth-clock";
export { utcFor as wallToUtc } from "./birth-clock";
import { beijingLunar, solarClock, termHorizon, type BirthRecord } from "../../contracts/bazi-classical";
import { Solar } from "lunar-javascript";

/*
  The casting, done in the browser. It was the Academy's server code until
  the Academy became a branch of inCommon's own site (9 November 2026) and is
  unchanged: the year and the month are read from the birth instant on the
  Beijing clock, the day and the hour from the local wall clock.
*/

const GAN = "甲乙丙丁戊己庚辛壬癸";
const ZHI = "子丑寅卯辰巳午未申酉戌亥";

/**
 * Minutes east of UTC that `zone` kept at the instant `utcMs`.
 * Asked of Intl, because daylight rules have changed by country and by year.
 */
function zoneOffsetMin(zone: string, utcMs: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const v = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(v("year"), v("month") - 1, v("day"), v("hour"), v("minute"), v("second"));
  return Math.round((asUtc - utcMs) / 60000);
}

export function isZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/**
 * The eight characters of a birth.
 *
 * lunar-javascript reads every clock it is given as Beijing time (UTC+8).
 * The year and the month turn at solar terms, which are instants, so they
 * are read from the birth instant carried to UTC+8. The day and the hour
 * belong to the clock where the birth happened, so they are read from the
 * local wall time. A birth in New York near a solar term then takes the
 * month it was actually born in, and an evening birth there keeps its own day.
 */
export function castPillars(year: number, month: number, day: number, hour: number, minute: number, zone = "Asia/Shanghai", offset?: number) {
  const utc = utcFor(zone, year, month, day, hour, minute, offset);
  return pillarsAt(Date.UTC(year, month - 1, day, hour, minute), utc);
}

export function pillarsAt(wall: number, utc: number) {
  const local = new Date(wall);
  const ecCn = beijingLunar(utc).getEightChar();
  const ecLocal = Solar.fromYmdHms(local.getUTCFullYear(), local.getUTCMonth() + 1, local.getUTCDate(), local.getUTCHours(), local.getUTCMinutes(), 0).getLunar().getEightChar();
  const pair = (ganzhi: string) => ({
    stem: GAN.indexOf(ganzhi.charAt(0)),
    branch: ZHI.indexOf(ganzhi.charAt(1)),
  });
  const y = pair(ecCn.getYear());
  const m = pair(ecCn.getMonth());
  const d = pair(ecLocal.getDay());
  const h = pair(ecLocal.getTime());
  if ([y, m, d, h].some((p) => p.stem < 0 || p.branch < 0)) {
    throw new Error("The pillars would not resolve.");
  }
  return {
    yearStem: y.stem, yearBranch: y.branch,
    monthStem: m.stem, monthBranch: m.branch,
    dayStem: d.stem, dayBranch: d.branch,
    hourStem: h.stem, hourBranch: h.branch,
  };
}

export type BirthSex = "m" | "f";

export interface LuckDecade {
  stem: number;
  branch: number;
  /** Age at which the decade opens, in whole years and months. */
  ageYears: number;
  ageMonths: number;
  /** The local calendar day it opens, YYYY-MM-DD. */
  from: string;
  /** Reading label based on age rounded to whole years. Use from for transit boundaries. */
  roundedAgeYearRange: { startYear: number; endYearExclusive: number };
}

export interface LuckPillars {
  forward: boolean;
  /** Time from birth to the first decade, in the old count of three days to the year. */
  start: { years: number; months: number; days: number; hours: number };
  decades: LuckDecade[];
}

/**
 * 大運, the luck pillars. They step from the month pillar, forward for a yang
 * year stem with a son or a yin year stem with a daughter, backward for the
 * other two. The first decade opens after the distance from birth to the
 * next jie (forward) or back to the last one (backward), three days of
 * distance counted as a year of life, one day as four months.
 *
 * The year stem, the month pillar and the jie are all read from the birth
 * instant on the Beijing clock, as castPillars reads the year and month, so
 * the decades rise from the same month pillar the chart shows. lunar-javascript
 * is asked for the exact count (its sect 2, by minutes) rather than the count
 * by double hours.
 */
export function castLuck(
  year: number, month: number, day: number, hour: number, minute: number,
  zone: string, sex: BirthSex, count = 8, offset?: number,
): LuckPillars {
  const utc = utcFor(zone, year, month, day, hour, minute, offset);
  return luckAt(utc, year, month, day, hour, minute, sex, count);
}

function luckAt(
  utc: number, year: number, month: number, day: number, hour: number, minute: number, sex: BirthSex, count: number,
): LuckPillars {
  const ec = beijingLunar(utc).getEightChar();
  const yun = ec.getYun(sex === "m" ? 1 : 0, 2);
  const start = { years: yun.getStartYear(), months: yun.getStartMonth(), days: yun.getStartDay(), hours: yun.getStartHour() };
  const decades: LuckDecade[] = yun.getDaYun(count + 1).slice(1).map((d, i) => {
    const gz = d.getGanZhi();
    const stem = GAN.indexOf(gz.charAt(0));
    const branch = ZHI.indexOf(gz.charAt(1));
    if (stem < 0 || branch < 0) {
      throw new Error("The luck pillars would not resolve.");
    }
    /* Counted on the birth's own calendar: the age is added to the local birth day. */
    const opens = new Date(Date.UTC(year + start.years + 10 * i, month - 1 + start.months, day + start.days, hour + start.hours, minute));
    const from = `${opens.getUTCFullYear()}-${String(opens.getUTCMonth() + 1).padStart(2, "0")}-${String(opens.getUTCDate()).padStart(2, "0")}`;
    const ageYears = start.years + 10 * i;
    const labelYear = year + ageYears + Math.round(start.months / 12);
    return {
      stem, branch, ageYears, ageMonths: start.months, from,
      roundedAgeYearRange: { startYear: labelYear, endYearExclusive: labelYear + 10 },
    };
  });
  return { forward: yun.isForward(), start, decades };
}

/** The luck pillars of a stored row, or null when the row lacks the zone or the sex at birth. */
export function luckOf(r: {
  birthYear: number | null; birthMonth: number | null; birthDay: number | null;
  birthHour: number | null; birthMinute: number | null; birthZone: string | null; birthSex: string | null;
}, offset?: number): (LuckPillars & { current: number | null }) | null {
  if (r.birthYear == null || r.birthMonth == null || r.birthDay == null || r.birthHour == null || r.birthMinute == null) return null;
  if (!r.birthZone || !isZone(r.birthZone)) return null;
  if (r.birthSex !== "m" && r.birthSex !== "f") return null;
  // A stored offset fixes the instant even if a later time-zone database revises its history.
  const utc = offset == null ? utcFor(r.birthZone, r.birthYear, r.birthMonth, r.birthDay, r.birthHour, r.birthMinute)
    : Date.UTC(r.birthYear, r.birthMonth - 1, r.birthDay, r.birthHour, r.birthMinute) - offset * 1000;
  const luck = luckAt(utc, r.birthYear, r.birthMonth, r.birthDay, r.birthHour, r.birthMinute, r.birthSex, 8);
  /* Which decade is open today, by the birth's own calendar. */
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: r.birthZone }).format(new Date());
  let current: number | null = null;
  luck.decades.forEach((d, i) => { if (d.from <= today) current = i; });
  return { ...luck, current };
}

export function civilBounds(date: string, tz: string) {
  const day = Date.parse(date + "T00:00:00Z");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(day) ||
    new Date(day).toISOString().slice(0, 10) !== date
  )
    throw new RangeError("Check the birth date.");
  // Include both sides of a fold, including transitions that skip local midnight.
  const offsets = [
    ...new Set(
      [-36, -12, 0, 12, 36].map(h => zoneOffsetMin(tz, day + h * 3600000))
    ),
  ];
  const instants = (minute: number) =>
    offsets
      .map(offset => day + (minute - offset) * 60000)
      .filter(
        utc => zoneOffsetMin(tz, utc) === (day + minute * 60000 - utc) / 60000
      )
      .sort((a, b) => a - b);
  return { day, instants };
}

export function deriveBirth(record: BirthRecord) {
  const { day, instants } = civilBounds(record.date, record.tz);
  const local = (wall: number) => {
    const d = new Date(wall);
    return Solar.fromYmdHms(
      d.getUTCFullYear(),
      d.getUTCMonth() + 1,
      d.getUTCDate(),
      d.getUTCHours(),
      d.getUTCMinutes(),
      0
    )
      .getLunar()
      .getEightChar();
  };
  if (record.untimed) {
    let first: number | undefined, last: number | undefined;
    for (let i = 0; i < 1440 && first === undefined; i++)
      first = instants(i)[0];
    for (let i = 1439; i >= 0 && last === undefined; i--)
      last = instants(i).at(-1);
    if (first === undefined || last === undefined)
      throw new RangeError("This civil date was skipped.");
    const candidates = [first, last + 59999].map(utc => {
      const ec = beijingLunar(utc).getEightChar();
      return {
        year: ec.getYear(),
        month: ec.getMonth(),
        day: local(day).getDay(),
        hour: null,
      };
    });
    const same =
      candidates[0].year === candidates[1].year &&
      candidates[0].month === candidates[1].month;
    return {
      precisionScope: "three_pillar" as const,
      birthUtcIso: null,
      clock: null,
      alternatives: same ? [] : candidates,
      pillars: same ? candidates[0] : null,
      splitDay: null,
      luck: null,
      boundaryDistanceMinutes: null,
    };
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(record.time))
    throw new RangeError("Check the birth time.");
  const [h, m] = record.time.split(":").map(Number);
  const options = instants(h * 60 + m);
  const utc =
    record.utcOffsetMinutes === undefined
      ? options.length === 1
        ? options[0]
        : undefined
      : options.find(
          t => zoneOffsetMin(record.tz, t) === record.utcOffsetMinutes
        );
  if (utc === undefined)
    throw new RangeError("Check the local clock time and its UTC offset.");
  const clock =
    record.lon == null
      ? null
      : solarClock(utc, zoneOffsetMin(record.tz, utc), record.lon);
  if (record.solarTime !== "civil" && !clock)
    throw new RangeError("Solar time requires a longitude.");
  const wall =
    record.solarTime === "civil"
      ? day + (h * 60 + m) * 60000
      : record.solarTime === "mean"
        ? clock!.meanClockMs
        : clock!.apparentClockMs;
  const civil = local(wall);
  const late = new Date(wall).getUTCHours() === 23;
  const civilPair = civil.getDay();
  civil.setSect(1);
  const wholePair = civil.getDay();
  const season = beijingLunar(utc).getEightChar();
  const splitDay =
    record.ziConvention === "split" && late
      ? {
          stem: wholePair[0],
          branch: civilPair[1],
          civilPair,
          advancedPair: wholePair,
          year: season.getYear(),
          month: season.getMonth(),
          hour: civil.getTime(),
        }
      : null;
  const horizon = termHorizon(utc);
  const distance =
    Math.min(
      utc - Date.parse(horizon.previousIngress.utcIso),
      Date.parse(horizon.nextIngress.utcIso) - utc
    ) / 60000;
  const d = new Date(day);
  const luck = record.sex
    ? luckAt(
        utc,
        d.getUTCFullYear(),
        d.getUTCMonth() + 1,
        d.getUTCDate(),
        h,
        m,
        record.sex,
        8
      )
    : null;
  return {
    precisionScope: "four_pillar" as const,
    birthUtcIso: new Date(utc).toISOString(),
    clock,
    alternatives: [],
    // A mixed late Zi stem and branch cannot be passed to sexagenary lookups.
    pillars: splitDay
      ? null
      : {
          year: season.getYear(),
          month: season.getMonth(),
          day: wholePair,
          hour: civil.getTime(),
        },
    splitDay,
    luck,
    boundaryDistanceMinutes: distance,
  };
}
