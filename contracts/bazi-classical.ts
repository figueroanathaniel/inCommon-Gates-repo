import { LunarUtil, Solar, type JieQi } from "lunar-javascript";
import { BRANCHES, PHASES, STEMS, tenGodOf, type Phase } from "./bazi";

export type Palace = "year" | "month" | "day" | "hour";
export interface NatalPairs {
  year: string;
  month: string;
  day: string;
  hour: string | null;
}
export type BirthRecord = {
  date: string;
  tz: string;
  lat?: number;
  lon?: number;
  sex?: "m" | "f";
  ziConvention: "whole" | "split";
  solarTime: "civil" | "mean" | "apparent";
} & (
  | { untimed: true; time?: null }
  | { untimed: false; time: string; utcOffsetMinutes?: number }
);

export type PrecisionScope = "three_pillar" | "four_pillar";
export type VoidPair = [string, string];
export interface VoidTrace {
  dayXunKong: VoidPair;
  pillarXunKong: Record<Exclude<Palace, "hour">, VoidPair> & {
    hour: VoidPair | null;
  };
}

const STEM = "甲乙丙丁戊己庚辛壬癸";
const BRANCH = "子丑寅卯辰巳午未申酉戌亥";
export function resolvePair(pair: string) {
  const stem = STEM.indexOf(pair[0]);
  const branch = BRANCH.indexOf(pair[1]);
  if (pair.length !== 2 || stem < 0 || branch < 0 || stem % 2 !== branch % 2)
    throw new RangeError("Expected one of the sixty stem and branch pairs.");
  return { stem: STEMS[stem], branch: BRANCHES[branch] };
}

function voidOf(pair: string): VoidPair {
  resolvePair(pair);
  const value = LunarUtil.getXunKong(pair);
  return [value[0], value[1]];
}

export function traceVoids(chart: NatalPairs): VoidTrace {
  const day = voidOf(chart.day);
  return {
    dayXunKong: day,
    pillarXunKong: {
      year: voidOf(chart.year),
      month: voidOf(chart.month),
      day,
      hour: chart.hour === null ? null : voidOf(chart.hour),
    },
  };
}

const STAGES = [
  "長生",
  "沐浴",
  "冠帶",
  "臨官",
  "帝旺",
  "衰",
  "病",
  "死",
  "墓",
  "絕",
  "胎",
  "養",
];
// Birth branches for the ten stems, in stem order. Yin stems count backward.
const BIRTH_BRANCH = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];
export function describePair(day: string, pair: string) {
  const master = resolvePair(day).stem;
  const { stem, branch } = resolvePair(pair);
  const direction = master.yinyang === "yang" ? 1 : -1;
  const index =
    (12 + direction * (branch.index - BIRTH_BRANCH[master.index])) % 12;
  return {
    pair,
    stage: STAGES[index],
    naYin: LunarUtil.NAYIN[pair],
    stemGod: tenGodOf(master, stem).hanzi,
    roots: branch.hiddenStems.map(i => ({
      stem: STEMS[i].hanzi,
      god: tenGodOf(master, STEMS[i]).hanzi,
    })),
    source:
      "Zi Ping Four Pillars; twelve growth stages and sexagenary Na Yin tables",
  };
}

// Each row lists birth, peak and storehouse. Only the absent middle member is an arch key.
const FRAMES: ReadonlyArray<{ trio: string; phase: Phase }> = [
  { trio: "寅午戌", phase: "fire" },
  { trio: "申子辰", phase: "water" },
  { trio: "巳酉丑", phase: "metal" },
  { trio: "亥卯未", phase: "wood" },
];
export interface BranchEvent {
  id: string;
  kind: "echo" | "fillVoid" | "openVault" | "completeArch";
  palaces: Palace[];
  evidence: string[];
  source: string;
}

function entries(chart: NatalPairs) {
  const keys: Palace[] = ["year", "month", "day", "hour"];
  return keys.flatMap((key): [Palace, string][] =>
    chart[key] === null ? [] : [[key, chart[key]]]
  );
}

export function inspectBranches(chart: NatalPairs) {
  const pillars = entries(chart);
  const voids = traceVoids(chart);
  const echoes = pillars.flatMap(([left, a], index) =>
    pillars
      .slice(index + 1)
      .filter(([, b]) => a === b)
      .map(([right]) => ({ left, right, pair: a }))
  );
  const vaults = pillars.flatMap(([palace, pair]) =>
    FRAMES.filter(f => f.trio[2] === pair[1]).map(f => ({
      palace,
      phase: f.phase,
      branch: pair[1],
      fill: f.trio[1],
      open: BRANCH[(BRANCH.indexOf(pair[1]) + 6) % 12],
    }))
  );
  const arches = FRAMES.filter(
    ({ trio }) =>
      [0, 2].every(i => pillars.some(([, p]) => p[1] === trio[i])) &&
      !pillars.some(([, p]) => p[1] === trio[1])
  ).map(f => ({
    ...f,
    key: f.trio[1],
    palaces: pillars.filter(([, p]) => f.trio.includes(p[1])).map(([k]) => k),
  }));
  return {
    ...voids,
    echoes,
    vaults,
    arches,
    source: "Zi Ping Four Pillars; branch frames and ten day cycles",
  };
}

export function branchWeather(
  chart: NatalPairs,
  transit: string
): BranchEvent[] {
  resolvePair(transit);
  const branch = transit[1];
  const audit = inspectBranches(chart);
  const events: BranchEvent[] = [];
  function add(
    kind: BranchEvent["kind"],
    palaces: Palace[],
    evidence: string[]
  ) {
    events.push({
      id: [kind, ...palaces, transit].join("."),
      kind,
      palaces,
      evidence,
      source: audit.source,
    });
  }
  for (const [palace, natal] of entries(chart)) {
    if (natal === transit) add("echo", [palace], [natal, transit]);
  }
  if (audit.dayXunKong.includes(branch))
    add("fillVoid", ["day"], [chart.day, ...audit.dayXunKong, transit]);
  for (const vault of audit.vaults)
    if (vault.open === branch)
      add("openVault", [vault.palace], [vault.branch, transit]);
  for (const arch of audit.arches)
    if (arch.key === branch)
      add("completeArch", arch.palaces, [arch.trio, transit]);
  return events;
}

export function starWitnesses(chart: NatalPairs, incoming: string) {
  const { branch, stem } = resolvePair(incoming);
  const day = resolvePair(chart.day).stem.index;
  const stars: { name: string; basis: string; source: string }[] = [];
  function star(name: string, basis: string, target: string, onStem = false) {
    if (target.includes(onStem ? stem.hanzi : branch.hanzi))
      stars.push({
        name,
        basis,
        source: "Zi Ping auxiliary stars, San Ming Tong Hui school",
      });
  }
  star("文昌", "day stem", "巳午申酉申酉亥子寅卯"[day]);
  star(
    "天乙貴人",
    "day stem",
    [
      "丑未",
      "子申",
      "亥酉",
      "亥酉",
      "丑未",
      "子申",
      "丑未",
      "寅午",
      "卯巳",
      "卯巳",
    ][day]
  );
  for (const [i, { trio }] of FRAMES.entries()) {
    if (trio.includes(chart.month[1]))
      star("月德", "month branch", "丙壬庚甲"[i], true);
    for (const key of ["year", "day"] as const) {
      if (!trio.includes(chart[key][1])) continue;
      star("將星", key + " branch", trio[1]);
      star("驛馬", key + " branch", "申寅亥巳"[i]);
      star("桃花", key + " branch", "卯酉午子"[i]);
      star("亡神", key + " branch", "巳亥申寅"[i]);
    }
  }
  const year = resolvePair(chart.year).branch.index;
  star("紅鸞", "year branch", BRANCH[(15 - year) % 12]);
  star("寡宿", "year branch", "戌丑辰未"[Math.floor(((year + 1) % 12) / 3)]);
  return stars;
}

export function birthGua(solarYear: number, sex: "m" | "f") {
  const root = (n: number) => (((n % 9) + 8) % 9) + 1;
  const base = root(sex === "m" ? 11 - root(solarYear) : 4 + root(solarYear));
  const number = base === 5 ? (sex === "m" ? 2 : 8) : base;
  return {
    number,
    trigram: " 坎坤震巽 乾兌艮離"[number],
    group: [2, 6, 7, 8].includes(number) ? "west" : "east",
    source: "Eight Dwellings Feng Shui, annual life gua reckoned from Lichun",
  };
}

export function beijingLunar(utc: number) {
  const cn = new Date(utc + 8 * 3600000);
  return Solar.fromYmdHms(
    cn.getUTCFullYear(),
    cn.getUTCMonth() + 1,
    cn.getUTCDate(),
    cn.getUTCHours(),
    cn.getUTCMinutes(),
    cn.getUTCSeconds()
  ).getLunar();
}
export function termHorizon(utc: number) {
  const lunar = beijingLunar(utc);
  function term(term: JieQi) {
    return {
      name: term.getName(),
      utcIso: new Date(
        term.getSolar().toYmdHms().replace(" ", "T") + "+08:00"
      ).toISOString(),
    };
  }
  return {
    current: term(lunar.getPrevJieQi()),
    previousIngress: term(lunar.getPrevJie()),
    nextIngress: term(lunar.getNextJie()),
  };
}

// Longitude gives local mean solar time. Apparent solar time additionally includes
// the equation of time (NOAA fractional-year approximation, expressed in minutes).
export function solarClock(
  utc: number,
  civilOffsetMinutes: number,
  longitude: number
) {
  if (!Number.isFinite(longitude) || Math.abs(longitude) > 180)
    throw new RangeError("Invalid longitude.");
  const d = new Date(utc);
  const year = d.getUTCFullYear();
  const jan = Date.UTC(year, 0, 1);
  const daysInYear = (Date.UTC(year + 1, 0, 1) - jan) / 86400000;
  const gamma = ((2 * Math.PI) / daysInYear) * ((utc - jan) / 86400000 - 0.5);
  const equationMinutes =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));
  const longitudeMinutes = 4 * longitude - civilOffsetMinutes;
  return {
    longitudeMinutes,
    equationMinutes,
    trueSolarOffsetMinutes: longitudeMinutes + equationMinutes,
    meanClockMs: utc + 4 * longitude * 60000,
    apparentClockMs: utc + (4 * longitude + equationMinutes) * 60000,
  };
}

export function transitPillars(
  utc: number,
  ianaTz: string,
  scope: PrecisionScope
) {
  const clock = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: ianaTz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(utc)
      .map(p => [p.type, Number(p.value)])
  );
  const local = Solar.fromYmdHms(
    clock.year,
    clock.month,
    clock.day,
    clock.hour,
    clock.minute,
    clock.second
  )
    .getLunar()
    .getEightChar();
  const season = beijingLunar(utc).getEightChar();
  return {
    year: season.getYear(),
    month: season.getMonth(),
    day: local.getDay(),
    hour: scope === "three_pillar" ? null : local.getTime(),
  };
}

const GUAS = ["", "坎", "坤", "震", "巽", "", "乾", "兌", "艮", "離"];
// Three-line trigrams, bottom line first in the low bit. The changed lines
// between the life gua and sector give the Eight Dwellings wandering star.
const TRIGRAM_BITS = [0, 2, 0, 1, 6, 0, 7, 3, 4, 5];
const SECTORS = [
  [1, "N"],
  [8, "NE"],
  [3, "E"],
  [4, "SE"],
  [9, "S"],
  [2, "SW"],
  [7, "W"],
  [6, "NW"],
] as const;
export function dwellingSectors(solarYear: number, sex: "m" | "f") {
  const gua = birthGua(solarYear, sex);
  const stars = [
    "伏位",
    "禍害",
    "絕命",
    "天醫",
    "生氣",
    "六煞",
    "五鬼",
    "延年",
  ];
  return SECTORS.map(([n, direction]) => {
    const diff = TRIGRAM_BITS[gua.number] ^ TRIGRAM_BITS[n];
    return {
      direction,
      gua: GUAS[n],
      star: stars[diff],
      favorable: [0, 3, 4, 7].includes(diff),
      source: gua.source,
    };
  });
}

type Distribution = Record<Phase, number>;
const emptyWeights = (): Distribution => ({
  wood: 0,
  fire: 0,
  earth: 0,
  metal: 0,
  water: 0,
});
const phases: Phase[] = ["wood", "fire", "earth", "metal", "water"];
export interface Prescription {
  primary: Phase;
  secondary: Phase;
  avoid: Phase;
}

export function readStructure(chart: NatalPairs) {
  const stems = emptyWeights(),
    branches = emptyWeights(),
    hidden = emptyWeights(),
    reach = emptyWeights();
  const master = resolvePair(chart.day).stem;
  const month = resolvePair(chart.month).branch;
  const rootedIn: Palace[] = [];
  const visibleGods: string[] = [],
    buriedGods: string[] = [];
  for (const [palace, pair] of entries(chart)) {
    const { stem, branch } = resolvePair(pair);
    stems[stem.phase]++;
    branches[branch.phase]++;
    visibleGods.push(tenGodOf(master, stem).hanzi);
    const shares = [[1], [0.7, 0.3], [0.6, 0.3, 0.1]][
      branch.hiddenStems.length - 1
    ];
    const present = new Set<Phase>();
    branch.hiddenStems.forEach((i, j) => {
      hidden[STEMS[i].phase] += shares[j];
      buriedGods.push(tenGodOf(master, STEMS[i]).hanzi);
      present.add(STEMS[i].phase);
    });
    if (present.has(master.phase)) rootedIn.push(palace);
    for (const phase of present) reach[phase]++;
  }
  // Academy scoring convention. Weights describe this reading, not a canon-wide scale.
  const season = emptyWeights();
  for (const p of phases) {
    if (p === month.phase) season[p] = 40;
    else if (PHASES[month.phase].generates === p) season[p] = 30;
    else if (PHASES[p].generates === month.phase) season[p] = 15;
    else if (PHASES[p].overcomes === month.phase) season[p] = 5;
    else season[p] = 10;
  }
  const factors = [
    { name: "visible stems", weight: 30, scores: stems },
    { name: "branch seats", weight: 15, scores: branches },
    { name: "hidden stem shares", weight: 20, scores: hidden },
    { name: "root distribution", weight: 10, scores: reach },
    { name: "season", weight: 25, scores: season },
  ];
  const distribution = emptyWeights();
  for (const { scores, weight } of factors) {
    const total = Object.values(scores).reduce((a, b) => a + b, 0);
    for (const phase of phases)
      distribution[phase] += (weight * scores[phase]) / total;
  }
  const seasonSupport = season[master.phase] >= 30;
  const support = phases.find(p => PHASES[p].generates === master.phase)!;
  const peers = stems[master.phase] - 1;
  const stemSupport = peers + stems[support] >= 2;
  const supportCount =
    Number(seasonSupport) + Number(rootedIn.length > 0) + Number(stemSupport);
  const strength = ["weak", "supported", "strong", "very strong"][supportCount];
  const controller = phases.find(p => PHASES[p].overcomes === master.phase)!;
  const output = PHASES[master.phase].generates;
  const structural: Prescription =
    supportCount >= 2
      ? { primary: controller, secondary: output, avoid: master.phase }
      : { primary: support, secondary: master.phase, avoid: controller };
  // Temperature takes precedence in winter and summer. Temperate months retain the structural reading.
  const climate = { ...structural };
  if ("亥子丑巳午未".includes(month.hanzi)) {
    climate.primary = "亥子丑".includes(month.hanzi) ? "fire" : "water";
    climate.avoid = climate.primary === "fire" ? "water" : "fire";
    climate.secondary = phases.find(
      p => PHASES[p].generates === climate.primary
    )!;
  }
  const structure =
    describePair(chart.day, chart.month).stage === "臨官"
      ? "建祿格"
      : tenGodOf(master, STEMS[month.hiddenStems[0]]).hanzi + "格";
  const all = visibleGods.concat(buriedGods);
  const wealth = all.some(g => g === "偏財" || g === "正財");
  const channels = {
    outputToWealth: wealth && all.some(g => g === "傷官" || g === "食神"),
    peerContention: wealth && (peers > 0 || all.includes("劫財")),
  };
  return {
    distribution,
    factors,
    rootedIn,
    seasonSupport,
    stemSupport,
    strength,
    structure,
    structural,
    climate,
    channels,
    visibleGods,
    buriedGods,
    source:
      "Academy five factor scoring and month command reading in the Zi Ping school",
  };
}

export function transitPrescription(
  chart: NatalPairs,
  transits: Record<string, string>,
  choice:
    | { mode: "structural" | "climate" }
    | { mode: "manual"; prescription: Prescription }
) {
  const reading = readStructure(chart);
  const prescription =
    choice.mode === "manual" ? choice.prescription : reading[choice.mode];
  const relation = (p: Phase) =>
    p === prescription.primary
      ? "primary"
      : p === prescription.secondary
        ? "secondary"
        : p === prescription.avoid
          ? "avoid"
          : "neutral";
  return {
    prescription,
    gears: Object.entries(transits).map(([gear, pair]) => {
      const { stem, branch } = resolvePair(pair);
      return {
        gear,
        pair,
        stem: relation(stem.phase),
        roots: branch.hiddenStems.map(i => ({
          stem: STEMS[i].hanzi,
          relation: relation(STEMS[i].phase),
        })),
      };
    }),
  };
}

const SOLAR_TERMS = [
  "小寒",
  "大寒",
  "立春",
  "雨水",
  "惊蛰",
  "春分",
  "清明",
  "谷雨",
  "立夏",
  "小满",
  "芒种",
  "夏至",
  "小暑",
  "大暑",
  "立秋",
  "处暑",
  "白露",
  "秋分",
  "寒露",
  "霜降",
  "立冬",
  "小雪",
  "大雪",
  "冬至",
];
export function annualSolarTerms(year: number) {
  const table = beijingLunar(Date.UTC(year, 6, 1)).getJieQiTable();
  return SOLAR_TERMS.map(name => {
    // The library's table starts with the preceding December. DONG_ZHI is the closing solstice.
    const solar = name === "冬至" ? table.DONG_ZHI : table[name];
    return {
      name,
      utcIso: new Date(
        solar.toYmdHms().replace(" ", "T") + "+08:00"
      ).toISOString(),
    };
  });
}

export function solarBirthYear(utc: number) {
  const d = new Date(utc + 8 * 3600000);
  const year = d.getUTCFullYear();
  if (d.getUTCMonth() > 1) return year;
  const lichun = annualSolarTerms(year)[2];
  return utc < Date.parse(lichun.utcIso) ? year - 1 : year;
}
