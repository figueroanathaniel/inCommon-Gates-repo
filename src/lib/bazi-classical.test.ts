import { describe, expect, it } from "vitest";
import { Solar } from "lunar-javascript";
import {
  annualSolarTerms,
  solarBirthYear,
  branchWeather,
  describePair,
  dwellingSectors,
  birthGua,
  extractBaziCurrentSignals,
  inspectBranches,
  jiazi,
  machineTrace,
  readStructure,
  transitPrescription,
  solarClock,
  starWitnesses,
  termHorizon,
  transitPillars,
  type NatalPairs,
} from "../../contracts/bazi";
import { castLuck, deriveBirth, wallToUtc } from "./cast";
import { branchMeetings } from "./meet";

const zone = "America/New_York";
const birth = wallToUtc(zone, 1994, 2, 17, 0, 37);
const natal = transitPillars(birth, zone, "four_pillar");
const noHour = transitPillars(birth, zone, "three_pillar");
const gods = (pair: string) => describePair(natal.day, pair);
const stars = (pair: string) => starWitnesses(natal, pair).map(s => s.name);
const luck = castLuck(1994, 2, 17, 0, 37, zone, "m");
const decades = luck.decades.map(
  d => "甲乙丙丁戊己庚辛壬癸"[d.stem] + "子丑寅卯辰巳午未申酉戌亥"[d.branch]
);

describe("Master Reading, Edison", () => {
  it("anchors the calendar and keeps its four natal pillars", () => {
    expect(
      transitPillars(Date.UTC(1949, 9, 1, 4), "Asia/Shanghai", "four_pillar")
        .day
    ).toBe("甲子");
    expect(
      transitPillars(Date.UTC(2000, 0, 1, 4), "Asia/Shanghai", "four_pillar")
        .day
    ).toBe("戊午");
    expect(new Date(birth).toISOString()).toBe("1994-02-17T05:37:00.000Z");
    expect(natal).toEqual({
      year: "甲戌",
      month: "丙寅",
      day: "甲戌",
      hour: "甲子",
    });
    const clock = solarClock(birth, -300, -74.4121);
    expect(clock.longitudeMinutes).toBeCloseTo(2.3516);
    expect(new Date(clock.meanClockMs).toISOString().slice(11, 16)).toBe(
      "00:39"
    );
    expect(new Date(clock.apparentClockMs).toISOString().slice(11, 16)).toBe(
      "00:25"
    );
    for (const sect of [1, 2] as const) {
      const ec = Solar.fromYmdHms(1994, 2, 17, 0, 25, 0)
        .getLunar()
        .getEightChar();
      ec.setSect(sect);
      expect([ec.getDay(), ec.getTime()]).toEqual(["甲戌", "甲子"]);
    }
  });
  it("distinguishes the visible ten gods from each hidden root", () => {
    const views = Object.values(natal).map(p => gods(p!));
    expect(views.map(p => p.stemGod)).toEqual(["比肩", "食神", "比肩", "比肩"]);
    expect(views.map(p => p.roots.map(r => r.stem).join(""))).toEqual([
      "戊辛丁",
      "甲丙戊",
      "戊辛丁",
      "癸",
    ]);
    const counts: Record<string, number> = {};
    for (const r of views.flatMap(p => p.roots))
      counts[r.god] = (counts[r.god] ?? 0) + 1;
    expect(counts).toEqual({
      偏財: 3,
      正官: 2,
      傷官: 2,
      比肩: 1,
      食神: 1,
      正印: 1,
    });
  });
  it("keeps the direction, stem and branch of every decade", () => {
    expect(luck.forward).toBe(true);
    expect(decades).toEqual([
      "丁卯",
      "戊辰",
      "己巳",
      "庚午",
      "辛未",
      "壬申",
      "癸酉",
      "甲戌",
    ]);
    expect(gods(decades[2])).toMatchObject({ stage: "病", stemGod: "正財" });
    expect(gods(decades[2]).roots.map(r => r.stem)).toEqual(["丙", "庚", "戊"]);
    expect(stars(decades[2])).toEqual(expect.arrayContaining(["文昌", "亡神"]));
    expect(stars(decades[2])).not.toContain("天乙貴人");
  });
  it("opens each decade on the local date derived from the next solar ingress", () => {
    expect(termHorizon(birth).nextIngress.utcIso).toBe("1994-03-05T19:37:42.000Z");
    expect(luck.start).toEqual({ years: 5, months: 6, days: 10, hours: 0 });
    expect(luck.decades.map(d => d.from)).toEqual([
      "1999-08-27", "2009-08-27", "2019-08-27", "2029-08-27",
      "2039-08-27", "2049-08-27", "2059-08-27", "2069-08-27",
    ]);
  });
  it("reproduces the eight whole-age reading ranges in the golden fixture", () => {
    expect(luck.decades.map(d => [d.roundedAgeYearRange.startYear, d.roundedAgeYearRange.endYearExclusive])).toEqual([
      [2000, 2010], [2010, 2020], [2020, 2030], [2030, 2040],
      [2040, 2050], [2050, 2060], [2060, 2070], [2070, 2080],
    ]);
  });
  it("keeps the day void and cross pillar void distinct", () => {
    const a = inspectBranches(natal);
    expect(a.dayXunKong).toEqual(["申", "酉"]);
    expect(a.pillarXunKong.hour).toEqual(["戌", "亥"]);
    expect(a.vaults).toHaveLength(2);
    expect(
      a.vaults.every(
        v => v.open === "辰" && v.fill === "午" && v.phase === "fire"
      )
    ).toBe(true);
    expect(a.echoes).toEqual([{ left: "year", right: "day", pair: "甲戌" }]);
    expect(a.arches.map(x => x.key)).toEqual(["午"]);
    expect(branchWeather(natal, "戊辰").map(e => e.kind)).toEqual([
      "openVault",
      "openVault",
    ]);
    expect(branchWeather(natal, "丙午").map(e => e.kind)).toEqual([
      "completeArch",
    ]);
  });
  it("derives yearly and solar month witnesses from instants", () => {
    const inYear = (y: number) =>
      transitPillars(Date.UTC(y, 10, 15), zone, "four_pillar");
    expect(inYear(2026)).toMatchObject({ year: "丙午", month: "己亥" });
    expect(gods("丙午")).toMatchObject({ stage: "死", stemGod: "食神" });
    expect(gods("丙午").roots.map(r => r.stem)).toEqual(["丁", "己"]);
    expect(stars("丙午")).toEqual(expect.arrayContaining(["月德", "將星"]));
    expect(gods("己亥").stage).toBe("長生");
    function meets(a: string, b: string, kind: string) {
      const index = (p: string) => "子丑寅卯辰巳午未申酉戌亥".indexOf(p[1]);
      return branchMeetings(index(a), index(b)).some(m => m.kind === kind);
    }
    expect(meets(natal.hour!, inYear(2026).year, "clash")).toBe(true); // 子午沖
    expect(meets(decades[2], inYear(2026).month, "clash")).toBe(true); // 巳亥沖
    expect(inYear(2027).year).toBe("丁未");
    expect(stars(inYear(2027).year)).toEqual(
      expect.arrayContaining(["天乙貴人", "寡宿"])
    );
    expect(inYear(2028).year).toBe("戊申");
    expect(stars(inYear(2028).year)).toContain("驛馬");
    expect(meets(natal.month, inYear(2028).year, "clash")).toBe(true);
    expect(meets(decades[2], inYear(2028).year, "combine")).toBe(true);
    expect(stars("丁卯")).toContain("桃花");
    expect(Object.values(natal).flatMap(p => stars(p!))).not.toContain("桃花");
  });
  it("traces the month command, roots, five weights and both wealth channels", () => {
    const a = readStructure(natal);
    expect(a).toMatchObject({
      structure: "建祿格",
      strength: "very strong",
      rootedIn: ["month"],
      structural: { primary: "metal", secondary: "fire" },
      channels: { outputToWealth: true, peerContention: true },
    });
    expect(a.factors).toHaveLength(5);
    const targets = { wood: 42, earth: 20, fire: 18, water: 13, metal: 7 };
    for (const phase of Object.keys(targets) as (keyof typeof targets)[])
      expect(Math.abs(a.distribution[phase] - targets[phase])).toBeLessThan(3);
    const prescription = {
      primary: "fire",
      secondary: "earth",
      avoid: "wood",
    } as const;
    const geared = transitPrescription(
      natal,
      { decade: "己巳", year: "丙午" },
      { mode: "manual", prescription }
    );
    expect(geared.gears[0].stem).toBe("secondary");
    expect(geared.gears[1].stem).toBe("primary");
    expect(readStructure(natal)).toEqual(a);
  });
  it("casts the original birth record and keeps an unknown hour absent", () => {
    const b = {
      date: "1994-02-17",
      tz: zone,
      lon: -74.4121,
      lat: 40.51872,
      sex: "m",
      solarTime: "apparent",
    } as const;
    for (const ziConvention of ["whole", "split"] as const)
      expect(
        deriveBirth({ ...b, untimed: false, time: "00:37", ziConvention })
          .pillars
      ).toEqual(natal);
    expect(
      deriveBirth({ ...b, untimed: true, ziConvention: "whole" })
    ).toMatchObject({
      precisionScope: "three_pillar",
      birthUtcIso: null,
      pillars: noHour,
      luck: null,
      clock: null,
    });
    const boundary = deriveBirth({
      ...b,
      date: "2024-02-04",
      tz: "Asia/Shanghai",
      untimed: true,
      ziConvention: "whole",
    });
    expect(boundary.pillars).toBeNull();
    expect(boundary.alternatives.map(p => p.year)).toEqual(["癸卯", "甲辰"]);
  });
  it("separates the late Zi component change from sixty pair lookups", () => {
    const b = {
      date: "1994-02-17",
      tz: zone,
      time: "23:37",
      untimed: false,
      solarTime: "civil",
    } as const;
    expect(deriveBirth({ ...b, ziConvention: "whole" }).pillars?.day).toBe(
      "乙亥"
    );
    expect(deriveBirth({ ...b, ziConvention: "split" }).splitDay).toMatchObject(
      { stem: "乙", branch: "戌", civilPair: "甲戌", advancedPair: "乙亥" }
    );
    expect(() => describePair("甲戌", "乙戌")).toThrow();
  });
  it("rejects a skipped clock and distinguishes both occurrences of a repeated clock", () => {
    const b = {
      date: "2024-11-03",
      tz: zone,
      time: "01:30",
      solarTime: "civil",
      untimed: false,
      ziConvention: "whole",
    } as const;
    expect(() => deriveBirth(b)).toThrow();
    const a = deriveBirth({ ...b, utcOffsetMinutes: -240 });
    const c = deriveBirth({ ...b, utcOffsetMinutes: -300 });
    expect(Date.parse(c.birthUtcIso!) - Date.parse(a.birthUtcIso!)).toBe(
      3600000
    );
    expect(() =>
      deriveBirth({ ...b, date: "2024-03-10", time: "02:30" })
    ).toThrow();
  });
  it("resolves every Na Yin image and all eight sectors", () => {
    for (let i = 0; i < 60; i++) {
      const { stem, branch } = jiazi(i);
      expect(gods(stem.hanzi + branch.hanzi).naYin).toMatch(
        /^\p{Script=Han}{3}$/u
      );
    }
    expect(birthGua(1994, "m")).toMatchObject({
      number: 6,
      trigram: "乾",
      group: "west",
    });
    const terms = annualSolarTerms(1994);
    expect(terms).toHaveLength(24);
    expect(terms.every(t => t.utcIso.startsWith("1994"))).toBe(true);
    expect(terms.map(t => t.utcIso)).toEqual(terms.map(t => t.utcIso).sort());
    const ingress = Date.parse(terms[2].utcIso);
    expect([solarBirthYear(ingress - 1), solarBirthYear(ingress)]).toEqual([
      1993, 1994,
    ]);
    const sectors = dwellingSectors(1994, "m");
    expect(sectors.filter(s => s.favorable)).toHaveLength(4);
    expect(sectors.find(s => s.direction === "S")?.star).toBe("絕命");
  });
  it("moves from one exact ingress to the next", () => {
    const h = termHorizon(Date.UTC(2026, 10, 1));
    const utc = Date.parse(h.nextIngress.utcIso);
    expect(h.nextIngress.name).toBe("立冬");
    expect(transitPillars(utc - 1000, zone, "four_pillar").month).toBe("戊戌");
    expect(transitPillars(utc, zone, "four_pillar").month).toBe("己亥");
    expect(termHorizon(utc).previousIngress).toEqual(h.nextIngress);
  });
  it("omits the hour and its cross pillar readings when untimed", () => {
    expect(noHour.hour).toBeNull();
    expect(inspectBranches(noHour).pillarXunKong.hour).toBeNull();
    expect(
      branchWeather(noHour, "甲子").some(e => e.palaces.includes("hour"))
    ).toBe(false);
    const trace = machineTrace(
      {
        birthUtcIso: null,
        ianaTz: zone,
        trueSolarOffsetMinutes: null,
        ziConvention: "whole",
      },
      noHour,
      "structural",
      [{ gear: "year", pair: "丙午" }]
    );
    expect(trace.precisionScope).toBe("three_pillar");
    expect(trace.operatorIds).toHaveLength(1);
    expect(trace.shenShaProvenance.every(s => s.source.length > 0)).toBe(true);
  });
  it("projects only actual solar month overlaps plus the baseline", () => {
    const chart: NatalPairs & { ianaTz: string } = { ...natal, ianaTz: zone };
    const signals = extractBaziCurrentSignals(chart, 2026);
    expect(signals[0].start).toBe("baseline");
    expect(
      signals.some(
        s =>
          s.label.includes("拱合") &&
          s.start === "2026-06" &&
          s.end === "2026-07"
      )
    ).toBe(true);
    expect(new Set(signals.map(s => s.sourceTraceId)).size).toBe(
      signals.length
    );
    for (const signal of signals) {
      expect(signal.meta).toEqual({
        sourceTraceId: signal.sourceTraceId,
        bridgeThemes: signal.bridgeThemes,
      });
    }
    expect(extractBaziCurrentSignals(chart, 2026)).toEqual(signals);
  });
});
