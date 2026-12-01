import { it, expect } from "vitest";
import {
  BRANCHES,
  STEMS,
  jiazi,
  pairName,
  resolvePair,
  type MovementKey,
  type NatalPairs,
} from "@contracts/bazi";
import {
  almanacAsk,
  calendarFact,
  movementFacts,
  readingTurn,
  type ReadingPart,
} from "./almanac-turns";

it("sweeps 400 seeded charts, five single phase extremes and the Master Reading", () => {
  let seed = 50463;
  function pair() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const p = jiazi(seed % 60);
    return p.stem.hanzi + p.branch.hanzi;
  }
  const cases: NatalPairs[] = Array.from({ length: 400 }, () => ({
    year: pair(),
    month: pair(),
    day: pair(),
    hour: pair(),
  }));
  for (const phase of ["wood", "fire", "earth", "metal", "water"]) {
    const s = STEMS.find(s => s.phase === phase)!;
    const b = BRANCHES.find(
      b => b.phase === phase && b.index % 2 === s.index % 2
    )!;
    const p = pairName(s.index, b.index);
    cases.push({ year: p, month: p, day: p, hour: p });
  }
  cases.push({ year: "甲戌", month: "丙寅", day: "甲戌", hour: "甲子" });
  const defect =
    /[–—]| {2}|\b(?:undefined|NaN|algorithm|engine|token|database|schema|payload|configuration|architecture|framework|polarity|dynamics|navigate|landscape|census|metric|parameter|the tradition|you are|good|bad|lucky|unlucky|death|illness|separation|disaster)\b|\[object|\$\{|\b(?:a|an|the)\s*(?:[.,?!]|$)|\ba [aeiou]\w*/i;
  for (const chart of cases) {
    const month = pair(),
      day = pair();
    const facts = movementFacts(chart, { month, day, decade: pair() }, 6);
    const entries: [ReadingPart, string][] = (
      Object.keys(facts) as unknown as MovementKey[]
    ).map(k => [k, facts[k]]);
    entries.push(
      ["daily", calendarFact(chart, day, "daily")],
      ["monthly", calendarFact(chart, month, "monthly")]
    );
    for (const [part, fact] of entries) {
      const seen = new Set<string>();
      for (const voice of ["yin", "yang"] as const)
        for (let turn = 0; turn < 36; turn++) {
          const text = readingTurn(part, fact, voice, turn);
          if (fails(text)) throw Error(text);
          seen.add(text);
        }
      expect(seen.size).toBe(72);
    }
    const asks = Array.from({ length: 12 }, (_, i) => almanacAsk(chart, i));
    expect(new Set(asks).size).toBe(12);
    for (const q of asks) if (fails(q) || !q.endsWith("?")) throw Error(q);
    expect(resolvePair(chart.day).stem).toBeDefined();
  }
  function fails(s: string) {
    return defect.test(s) || /\. [a-z]/.test(s);
  }
});
