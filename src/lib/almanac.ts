import {
  BRANCHES,
  localDate,
  natalPairs,
  pairName,
  type BirthRecord,
  type NatalPairs,
} from "@contracts/bazi";
import {
  deriveBirth,
  civilBounds,
  castPillars,
  castLuck,
  type LuckDecade,
} from "./cast";
import type { ChartRow } from "@/providers/data";

export interface AlmanacChart {
  natal: NatalPairs | null;
  decades: LuckDecade[];
  birthZone: string;
  label: string;
}
export function visitChart(record: BirthRecord, label: string): AlmanacChart {
  const result = deriveBirth(record);
  return {
    natal: result.pillars,
    decades: result.luck?.decades ?? [],
    birthZone: record.tz,
    label,
  };
}
const pad = (n: number) => String(n).padStart(2, "0");
export function keptChart(row: ChartRow): AlmanacChart {
  const date = [row.birthYear, pad(row.birthMonth), pad(row.birthDay)].join(
    "-"
  );
  const common = {
    date,
    tz: row.birthZone || "Asia/Shanghai",
    sex: row.birthSex ?? undefined,
    solarTime: "civil",
    ziConvention: "whole",
  } as const;
  if (row.birthHour == null || row.birthMinute == null)
    return visitChart({ ...common, untimed: true }, row.label);
  // Kept records predate the visit form and retain the Desk's civil-day rule at late Zi.
  const args = [
    row.birthYear,
    row.birthMonth,
    row.birthDay,
    row.birthHour,
    row.birthMinute,
    common.tz,
  ] as const;
  return {
    natal: natalPairs(castPillars(...args)),
    birthZone: common.tz,
    label: row.label,
    decades:
      row.birthSex && row.birthZone
        ? castLuck(...args, row.birthSex).decades
        : [],
  };
}
export function decadeAt(chart: AlmanacChart | null, utc: number) {
  if (!chart?.decades.length) return null;
  const date = localDate(utc, chart.birthZone);
  const d = [...chart.decades].reverse().find(d => d.from <= date);
  if (!d || date >= String(Number(d.from.slice(0, 4)) + 10) + d.from.slice(4))
    return null;
  return pairName(d.stem, d.branch);
}
export function dayWatches(date: string, zone: string) {
  const { instants } = civilBounds(date, zone);
  return BRANCHES.map((b, i) => {
    const hour = i * 2;
    // Choose a real wall time inside each watch, including on a clock-change day.
    const samples =
      i === 0
        ? [0, 30, 23 * 60, 23 * 60 + 30]
        : [hour * 60, (hour - 1) * 60, hour * 60 + 30, (hour - 1) * 60 + 30];
    const utc =
      samples.map(m => instants(m)[0]).find(t => t !== undefined) ?? null;
    return {
      branch: b.hanzi,
      animal: b.animal,
      hours: pad((hour + 23) % 24) + ":00 to " + pad((hour + 1) % 24) + ":00",
      utc,
    };
  });
}
export const TERM_EN: Record<string, string> = {
  小寒: "Lesser Cold",
  大寒: "Greater Cold",
  立春: "Beginning of Spring",
  雨水: "Rain Water",
  惊蛰: "Awakening of Insects",
  春分: "Spring Equinox",
  清明: "Clear and Bright",
  谷雨: "Grain Rain",
  立夏: "Beginning of Summer",
  小满: "Grain Buds",
  芒种: "Grain in Ear",
  夏至: "Summer Solstice",
  小暑: "Lesser Heat",
  大暑: "Greater Heat",
  立秋: "Beginning of Autumn",
  处暑: "End of Heat",
  白露: "White Dew",
  秋分: "Autumn Equinox",
  寒露: "Cold Dew",
  霜降: "Frost Descent",
  立冬: "Beginning of Winter",
  小雪: "Lesser Snow",
  大雪: "Greater Snow",
  冬至: "Winter Solstice",
};
export const TERM_HAN: Record<string, string> = {
  惊蛰: "驚蟄",
  谷雨: "穀雨",
  小满: "小滿",
  芒种: "芒種",
  处暑: "處暑",
};
