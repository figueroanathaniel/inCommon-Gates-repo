import { describe, expect, it } from "vitest";
import { castLuck, castPillars } from "./cast";
import { birthWindows, consensus } from "./birth-reading";
import { civilDay, dayResolver, FOLD, GAP, utcFor } from "./birth-clock";
import { chartView, type ChartRow } from "./chart-record";

// UTC seconds from the apparent geocentric tropical Sun in Aries' Swiss Ephemeris
// at 1912898fe00950775018d4a68f09779b5633cdaf. Bisect swe_calc_ut_ex(jd, 0, 258)
// at 285°, 315°, then every 30° through 255°. The Academy accepts civil minutes.
const terms = [
  ["Xiaohan", "01-05T20:49:22"], ["Lichun", "02-04T08:27:07"], ["Jingzhe", "03-05T02:22:46"],
  ["Qingming", "04-04T07:02:17"], ["Lixia", "05-05T00:10:05"], ["Mangzhong", "06-05T04:09:53"],
  ["Xiaoshu", "07-06T14:20:03"], ["Liqiu", "08-07T00:09:16"], ["Bailu", "09-07T03:11:21"],
  ["Hanlu", "10-07T18:59:57"], ["Lidong", "11-06T22:20:04"], ["Daxue", "12-06T15:17:02"],
];
const ny = "America/New_York";
describe("the twelve month openings", () => {
  terms.forEach(([name, utc], index) => it(name, () => {
    const before = Math.floor(Date.parse("2024-" + utc + "Z") / 60000) * 60000;
    for (const zone of [ny, "Asia/Shanghai"]) {
      const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hourCycle: "h23",
        year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
      for (const step of [0, 1]) {
        const d = Object.fromEntries(fmt.formatToParts(before + step * 60000).map(p => [p.type, Number(p.value)]));
        const p = castPillars(d.year, d.month, d.day, d.hour, d.minute, zone);
        expect([p.monthStem, p.monthBranch]).toEqual([(index + step) % 10, (index + step) % 12]);
        expect([p.yearStem, p.yearBranch]).toEqual(index + step < 2 ? [9, 3] : [0, 4]);
      }
    }
  }));
});

describe("civil birth clocks", () => {
  it("rejects gaps, bad dates, and an unchosen fold", () => {
    expect(() => castPillars(2024,3,10,2,30,ny)).toThrow(GAP);
    expect(() => castLuck(2024,11,3,1,30,ny,"m")).toThrow(FOLD);
    expect(() => civilDay(2023,2,29)).toThrow();
    expect(() => birthWindows(2011,12,30,"Pacific/Apia",{kind:"unknown"})).toThrow(GAP);
    expect(() => birthWindows(2024,3,10,ny,{kind:"range",start:120,end:179})).toThrow(GAP);
  });
  it("preserves both New York instants and their different luck start ages", () => {
    const early = -14400, late = -18000;
    expect([early,late].map(o => new Date(utcFor(ny,2024,11,3,1,30,o)).toISOString())).toEqual([
      "2024-11-03T05:30:00.000Z", "2024-11-03T06:30:00.000Z"
    ]);
    expect(castLuck(2024,11,3,1,30,ny,"m",8,early).start).not.toEqual(castLuck(2024,11,3,1,30,ny,"m",8,late).start);
    const fold = birthWindows(2024,11,3,ny,{kind:"range",start:80,end:100});
    expect(fold.map(w => w.offset)).toEqual([early,late]);
    const lordHowe = dayResolver("Australia/Lord_Howe",civilDay(2024,4,7));
    expect(lordHowe(105)).toEqual([39600,37800]);
  });
  it("includes only valid minutes on 23- and 25-hour dates", () => {
    const count = (m: number, d: number) => birthWindows(2024,m,d,ny,{kind:"unknown"}).reduce((n,w) => n + w.last - w.first + 1, 0);
    expect(count(3,10)).toBe(1380);
    expect(count(11,3)).toBe(1500);
  });
  it("shows both seasons on the Lichun date and settles the evening chart", () => {
    const day = birthWindows(2024,2,4,ny,{kind:"unknown"});
    expect(day.find(w => w.pillars.yearStem === 0)?.first).toBe(208);
    expect(consensus(day)).toMatchObject({yearStem:null,monthStem:null,dayStem:4,hourBranch:null});
    const range = birthWindows(2024,2,4,ny,{kind:"range",start:1080,end:1110});
    expect(consensus(range)).toEqual(castPillars(2024,2,4,18,15,ny));
    expect(castLuck(2024,2,4,3,26,ny,"m").forward).toBe(false);
    expect(castLuck(2024,2,4,3,28,ny,"m").forward).toBe(true);
  });
  it("changes the hour at 23:00, the day at midnight, and the hour again at 01:00", () => {
    const cases = [[1,22,59,4,6,9,11],[1,23,0,4,6,0,0],[2,0,0,5,7,0,0],[2,1,0,5,7,1,1]];
    for (const [day,h,m,ds,db,hs,hb] of cases) {
      const p = castPillars(2000,1,day,h,m,ny);
      expect([p.dayStem,p.dayBranch,p.hourStem,p.hourBranch]).toEqual([ds,db,hs,hb]);
    }
    expect(consensus(birthWindows(2000,1,1,ny,{kind:"range",start:1430,end:10})))
      .toMatchObject({dayStem:null,dayBranch:null,hourStem:0,hourBranch:0});
  });
  it("qualifies legacy noon, fold and gap rows while preserving a confirmed noon", () => {
    const base: ChartRow = { id:1,label:"Fixture",createdAt:"",birthYear:2024,birthMonth:2,birthDay:4,
      birthHour:12,birthMinute:0,birthZone:ny,birthSex:"m", ...castPillars(2024,2,4,12,0,ny) };
    expect(chartView({...base,birthZone:""})).toMatchObject({legacy:"zone",pillars:null,luck:null});
    expect(chartView(base)).toMatchObject({legacy:"noon",pillars:null,luck:null});
    expect(chartView({...base,clock:{kind:"exact",minute:720,offset:-18000}}).luck).not.toBeNull();
    expect(chartView({...base,birthMonth:11,birthDay:3,birthHour:1,birthMinute:30})).toMatchObject({legacy:"fold",luck:null});
    expect(chartView({...base,birthMonth:3,birthDay:10,birthHour:2,birthMinute:30})).toMatchObject({legacy:"gap",pillars:null,luck:null});
  });
});
