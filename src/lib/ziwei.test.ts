import { describe, expect, it } from "vitest";
import { castZiWei, hourIndex, hourOptions, BOARD, STAR_EN } from "./ziwei";

/*
  The expected placements were worked by hand from the published rules, not
  read back from iztro: Life palace from the lunar month and hour, the five
  elements class from the Life palace's na yin, Zi Wei from the lunar day and
  the class, the Zi Wei and Tian Fu series from there, and the four
  transformations from the year stem.
  Birth: 20 April 1990, Chen hour. Lunar 1990, third month, day 25. Year 庚午.
*/
describe("Zi Wei Dou Shu board", () => {
  const chart = castZiWei(1990, 4, 20, { index: 4, dayShift: 0 }, "m");
  const at = (branch: string) => chart.palaces.find(p => p.branch === branch)!;
  const where = (zh: string) => chart.palaces.find(p => p.major.some(s => s.zh === zh))!.branch;

  it("places the Life and Body palaces", () => {
    // Month 3 from 寅 is 辰; the Chen hour counts back four to 子 and forward four to 申.
    expect(chart.lifeBranch).toBe("子");
    expect(at("子").en).toBe("Life");
    expect(chart.bodyBranch).toBe("申");
  });
  it("reads the five elements class from the Life palace", () => {
    // 戊子 is 霹靂火.
    expect(at("子").stem).toBe("戊");
    expect(chart.classEn).toBe("Fire Six");
  });
  it("places the Zi Wei series", () => {
    // Fire Six, day 25: thirty is five sixes, five over, odd, so five back from 午.
    expect(where("紫微")).toBe("丑");
    expect(where("天機")).toBe("子");
    expect(where("太陽")).toBe("戌");
    expect(where("武曲")).toBe("酉");
    expect(where("天同")).toBe("申");
    expect(where("廉貞")).toBe("巳");
  });
  it("places the Tian Fu series across the Yin Shen axis", () => {
    expect(where("天府")).toBe("卯");
    expect(where("太陰")).toBe("辰");
    expect(where("貪狼")).toBe("巳");
    expect(where("巨門")).toBe("午");
    expect(where("天相")).toBe("未");
    expect(where("天梁")).toBe("申");
    expect(where("七殺")).toBe("酉");
    expect(where("破軍")).toBe("丑");
  });
  it("gives the 庚 year its four transformations", () => {
    const m = (zh: string) => chart.palaces.flatMap(p => p.major).find(s => s.zh === zh)!.mutagen;
    expect([m("太陽"), m("武曲"), m("太陰"), m("天同")]).toEqual(["祿", "權", "科", "忌"]);
  });
  it("names every major star and fills the board", () => {
    const stars = chart.palaces.flatMap(p => p.major);
    expect(stars).toHaveLength(14);
    expect(stars.every(s => STAR_EN[s.zh] === s.en)).toBe(true);
    expect(new Set(chart.palaces.map(p => p.branch))).toEqual(new Set(Object.keys(BOARD)));
  });
  it("leaves the ten year periods out without a recorded sex", () => {
    const none = castZiWei(1990, 4, 20, { index: 4, dayShift: 0 }, null);
    expect(none.palaces.every(p => p.decade === null)).toBe(true);
    expect(chart.palaces.find(p => p.en === "Life")!.decade).toEqual([6, 15]);
    // Stars do not move with sex.
    expect(none.palaces.map(p => p.major.map(s => s.zh).join())).toEqual(chart.palaces.map(p => p.major.map(s => s.zh).join()));
  });
});

describe("double hours from the Desk's clock", () => {
  it("maps minutes to the thirteen slots", () => {
    expect(hourIndex(0)).toBe(0);
    expect(hourIndex(59)).toBe(0);
    expect(hourIndex(60)).toBe(1);
    expect(hourIndex(7 * 60 + 30)).toBe(4);
    expect(hourIndex(23 * 60 + 10)).toBe(12);
  });
  it("gives one hour for an exact clock", () => {
    expect(hourOptions({ kind: "exact", minute: 450, offset: 0 })).toEqual([{ index: 4, dayShift: 0 }]);
  });
  it("lists every hour a range touches, across midnight", () => {
    expect(hourOptions({ kind: "range", start: 22 * 60, end: 30 })).toEqual([
      { index: 11, dayShift: 0 }, { index: 12, dayShift: 0 }, { index: 0, dayShift: 1 },
    ]);
  });
  it("offers all thirteen when the hour is unknown", () => {
    expect(hourOptions({ kind: "unknown" })).toHaveLength(13);
  });
});

describe("the board in English", () => {
  it("writes the lunar date in words", () => {
    expect(castZiWei(1990, 4, 20, { index: 4, dayShift: 0 }, null).lunarEn).toBe("The 25th day of the 3rd lunar month, 1990");
  });
});
