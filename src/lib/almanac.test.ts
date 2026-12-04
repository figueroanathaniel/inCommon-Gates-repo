import { signalsForCurrentBirth } from "./current-bridge";
import { chartView, type ChartRow } from "./chart-record";
import { castLuck, castPillars } from "./cast";
import { describe, expect, it } from "vitest";
import { almanacAt, localDate, type NatalPairs } from "../../contracts/bazi";
import { dayWatches, decadeAt, keptChart, visitChart } from "./almanac";
import { inspectProbe } from "./probe";

const zone = "America/New_York";
const natal: NatalPairs = {
  year: "甲戌",
  month: "丙寅",
  day: "甲戌",
  hour: "甲子",
};

describe("Almanac calendar", () => {
  it("finds a real instant for each watch on both clock change days", () => {
    for (const day of ["2026-03-08", "2026-11-01"]) {
      const watches = dayWatches(day, zone);
      expect(watches).toHaveLength(12);
      for (const watch of watches) {
        expect(watch.utc).not.toBeNull();
        expect(localDate(watch.utc!, zone)).toBe(day);
        expect(almanacAt(natal, watch.utc!, zone).gears.hour?.[1]).toBe(
          watch.branch
        );
      }
    }
  });
  it("keeps personal gears and events within the chart's precision", () => {
    const utc = Date.UTC(2026, 10, 15, 16);
    const sky = almanacAt({ ...natal, hour: null }, utc, zone, "己巳");
    expect(sky.gears).toMatchObject({
      year: "丙午",
      month: "己亥",
      decade: null,
      hour: null,
    });
    expect(sky.events.some(e => e.palaces.includes("hour"))).toBe(false);
    expect(almanacAt(null, utc, zone).events).toEqual([]);
    expect(sky.terms).toHaveLength(24);
  });
  it("distinguishes the opening day from the whole age label in the selected birth zone", () => {
    const chart = visitChart(
      {
        date: "1994-02-17",
        time: "00:37",
        untimed: false,
        tz: zone,
        sex: "m",
        ziConvention: "whole",
        solarTime: "civil",
      },
      "Visit"
    );
    expect(decadeAt(chart, Date.UTC(2019, 7, 27, 3, 59))).toBe("戊辰");
    expect(decadeAt(chart, Date.UTC(2019, 7, 27, 4))).toBe("己巳");
    expect(decadeAt(chart, Date.UTC(2079, 7, 28, 12))).toBeNull();
  });
  it("shows the tested branch against both birth palaces and the active decade", () => {
    expect(inspectProbe(natal, "己亥", "己巳").ties).toContainEqual(
      expect.objectContaining({ palace: "decade", label: "巳亥沖" })
    );
    expect(inspectProbe(natal, "丙午").operators.map(e => e.kind)).toContain(
      "completeArch"
    );
  });
});

it("keeps Desk clock evidence when opening the Almanac", () => {
  const row: ChartRow = {
    id: 1, label: "Fixture", createdAt: "", birthYear: 2024, birthMonth: 11, birthDay: 3,
    birthHour: 1, birthMinute: 30, birthZone: zone, birthSex: "m",
    ...castPillars(2024, 11, 3, 1, 30, zone, -18000),
  };
  for (const offset of [-14400, -18000]) {
    const exact = keptChart(chartView({...row, clock: {kind: "exact", minute: 90, offset}}));
    expect(exact.decades).toEqual(castLuck(2024, 11, 3, 1, 30, zone, "m", 8, offset).decades);
  }
  const noon = keptChart(chartView({...row, birthHour: 12, birthMinute: 0}));
  expect(noon.natal?.hour).toBeNull();
  expect(noon.decades).toEqual([]);
  const ingress = keptChart(chartView({...row, birthMonth: 2, birthDay: 4, birthHour: null, birthMinute: null,
    clock: {kind: "range", start: 205, end: 210}}));
  expect(ingress.natal).toBeNull();
});

it("passes known and untimed chart evidence to Current and withholds ambiguous births", () => {
  const sample = {date: "1994-02-17", time: "00:37", tzName: zone};
  const timed = signalsForCurrentBirth(sample, 2027);
  expect(timed.length).toBeGreaterThan(0);
  expect(timed.every(row => row.sourceTraceId.startsWith("甲戌.丙寅.甲戌.甲子."))).toBe(true);
  const untimed = signalsForCurrentBirth({...sample, untimed: true}, 2027);
  expect(untimed.length).toBeGreaterThan(0);
  expect(untimed.every(row => row.sourceTraceId.includes(".unknown."))).toBe(true);
  expect(signalsForCurrentBirth({date: "2024-02-04", tzName: zone, untimed: true}, 2027)).toEqual([]);
  const fold = {date: "2024-11-03", time: "01:30", tzName: zone};
  expect(signalsForCurrentBirth(fold, 2027)).toEqual([]);
  expect(signalsForCurrentBirth({...fold, tzOffsetMinutes: -300}, 2027).length).toBeGreaterThan(0);
});
