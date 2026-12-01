import {
  beijingLunar,
  branchWeather,
  inspectBranches,
  starWitnesses,
  termHorizon,
  type BranchEvent,
  type NatalPairs,
  type PrecisionScope,
} from "./bazi-classical";

export type BridgeTheme =
  | "agency"
  | "time"
  | "communication"
  | "belonging"
  | "discernment"
  | "commitment";
export type YongShenMode = "structural" | "climate" | "manual";
export interface BaziMachineTrace {
  birthUtcIso: string | null;
  ianaTz: string;
  trueSolarOffsetMinutes: number | null;
  ziConvention: "split" | "whole";
  precisionScope: PrecisionScope;
  yongShenMode: YongShenMode;
  operatorIds: string[];
  shenShaProvenance: { name: string; basis: string; source: string }[];
  bridgeThemes: BridgeTheme[];
  grammarVersion: string;
}

type Month = `${number}-${string}`;
export interface BaziCurrentSignal {
  system: "BAZI";
  label: string;
  arenas: Array<
    "career" | "love" | "finances" | "study" | "personality" | "general"
  >;
  start: "baseline" | Month;
  end?: Month;
  themes: Array<
    | "structure"
    | "visibility"
    | "expansion"
    | "friction"
    | "reset"
    | "steadiness"
  >;
  bridgeThemes: BridgeTheme[];
  sourceTraceId: string;
  /** ArenaGrid forwards meta to the consensus ledger when it constructs a cell. */
  meta?: { bridgeThemes: BridgeTheme[]; sourceTraceId: string };
}

type SignalCopy = Pick<BaziCurrentSignal, "label" | "themes" | "bridgeThemes">;
const signalCopy: Record<BranchEvent["kind"], SignalCopy> = {
  openVault: {
    label: "Storehouse opening (沖開墓庫)",
    themes: ["reset"],
    bridgeThemes: ["agency"],
  },
  completeArch: {
    label: "Three branch gathering (拱合)",
    themes: ["structure"],
    bridgeThemes: ["belonging"],
  },
  echo: {
    label: "Palace echo (伏吟)",
    themes: ["steadiness"],
    bridgeThemes: ["commitment"],
  },
  fillVoid: {
    label: "An empty branch returns (填實空亡)",
    themes: ["visibility"],
    bridgeThemes: ["discernment"],
  },
};

export function extractBaziCurrentSignals(
  chart: NatalPairs & { ianaTz: string },
  targetYear: number
): BaziCurrentSignal[] {
  if (!Number.isInteger(targetYear) || targetYear < 1800 || targetYear > 2200)
    throw new RangeError("Year outside the Academy calendar.");
  const fmt = new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "2-digit",
    timeZone: chart.ianaTz,
  });
  function month(utc: number): Month {
    const parts = fmt.formatToParts(utc);
    return `${Number(parts.find(p => p.type === "year")!.value)}-${parts.find(p => p.type === "month")!.value}`;
  }
  const natal: NatalPairs = {
    year: chart.year,
    month: chart.month,
    day: chart.day,
    hour: chart.hour,
  };
  const id = [natal.year, natal.month, natal.day, natal.hour ?? "unknown"].join(
    "."
  );
  const signals: BaziCurrentSignal[] = inspectBranches(natal).echoes.map(e => ({
    system: "BAZI",
    ...signalCopy.echo,
    arenas: ["general"],
    start: "baseline",
    sourceTraceId: [id, e.left, e.right, "echo"].join("."),
  }));
  // Start in the preceding solar month so the January overlap is included in every zone.
  let cursor = Date.UTC(targetYear - 1, 11, 15);
  while (month(cursor) <= `${targetYear}-12`) {
    const end = Date.parse(termHorizon(cursor).nextIngress.utcIso);
    const startMonth = month(cursor);
    const endMonth = month(end - 1);
    if (endMonth >= `${targetYear}-01`) {
      const transit = beijingLunar(cursor).getEightChar().getMonth();
      for (const event of branchWeather(natal, transit))
        signals.push({
          system: "BAZI",
          ...signalCopy[event.kind],
          arenas: ["general"],
          start:
            startMonth < `${targetYear}-01` ? `${targetYear}-01` : startMonth,
          end: endMonth > `${targetYear}-12` ? `${targetYear}-12` : endMonth,
          sourceTraceId: [id, end, event.id].join("."),
        });
    }
    cursor = end;
  }
  return signals.map(signal => ({
    ...signal,
    meta: { bridgeThemes: [...signal.bridgeThemes], sourceTraceId: signal.sourceTraceId },
  }));
}

export function machineTrace(
  birth: Pick<
    BaziMachineTrace,
    "birthUtcIso" | "ianaTz" | "trueSolarOffsetMinutes" | "ziConvention"
  >,
  natal: NatalPairs,
  yongShenMode: YongShenMode,
  transits: ReadonlyArray<{
    gear: "decade" | "year" | "month" | "day" | "hour" | "watch";
    pair: string;
  }>
): BaziMachineTrace {
  const active = transits.filter(
    t => natal.hour !== null || !["hour", "watch"].includes(t.gear)
  );
  const events = active.flatMap(({ gear, pair }) =>
    branchWeather(natal, pair).map(e => ({ gear, ...e }))
  );
  const precisionScope = natal.hour === null ? "three_pillar" : "four_pillar";
  return {
    ...birth,
    precisionScope,
    yongShenMode,
    operatorIds: events.map(e => e.gear + "." + e.id),
    shenShaProvenance: active.flatMap(({ gear, pair }) =>
      starWitnesses(natal, pair).map(s => ({
        ...s,
        basis: gear + " " + pair + " from " + s.basis,
      }))
    ),
    bridgeThemes: [
      ...new Set(events.flatMap(e => signalCopy[e.kind].bridgeThemes)),
    ],
    grammarVersion: "2026.10.22",
  };
}
