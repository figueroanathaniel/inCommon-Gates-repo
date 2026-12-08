import { astro } from "iztro";
import type { BirthClock } from "./birth-clock";

/*
  紫微斗數 Zi Wei Dou Shu, cast in the browser by iztro (MIT,
  https://github.com/SylarLong/iztro). The chart is read from the local civil
  date and double hour of the birth, with no longitude correction, which is how
  the common schools set it. iztro is asked in traditional Chinese and every
  English word here is our own, in the field's pinyin names.

  The fourteen major stars and the twelve palaces do not depend on sex. The
  direction the ten year periods travel does, so without a recorded sex the
  periods are left out rather than guessed.
*/

/** The thirteen iztro hour slots: 0 early Zi, 1 Chou ... 11 Hai, 12 late Zi. */
export const HOURS = [
  { zh: "早子", en: "Early Zi", from: 0, to: 60 },
  { zh: "丑", en: "Chou", from: 60, to: 180 },
  { zh: "寅", en: "Yin", from: 180, to: 300 },
  { zh: "卯", en: "Mao", from: 300, to: 420 },
  { zh: "辰", en: "Chen", from: 420, to: 540 },
  { zh: "巳", en: "Si", from: 540, to: 660 },
  { zh: "午", en: "Wu", from: 660, to: 780 },
  { zh: "未", en: "Wei", from: 780, to: 900 },
  { zh: "申", en: "Shen", from: 900, to: 1020 },
  { zh: "酉", en: "You", from: 1020, to: 1140 },
  { zh: "戌", en: "Xu", from: 1140, to: 1260 },
  { zh: "亥", en: "Hai", from: 1260, to: 1380 },
  { zh: "晚子", en: "Late Zi", from: 1380, to: 1440 },
] as const;

export function hourIndex(minute: number): number {
  const m = ((minute % 1440) + 1440) % 1440;
  return HOURS.findIndex(h => m >= h.from && m < h.to);
}

export interface HourOption { index: number; dayShift: 0 | 1 }

/** Every double hour a recorded clock allows, in the order the day runs. */
export function hourOptions(clock: BirthClock | null | undefined): HourOption[] {
  if (clock?.kind === "exact") return [{ index: hourIndex(clock.minute), dayShift: 0 }];
  if (clock?.kind === "range") {
    const out: HourOption[] = [];
    const span = clock.end >= clock.start ? clock.end - clock.start : clock.end + 1440 - clock.start;
    for (let m = clock.start; m <= clock.start + span; m++) {
      const o: HourOption = { index: hourIndex(m), dayShift: m >= 1440 ? 1 : 0 };
      if (!out.some(x => x.index === o.index && x.dayShift === o.dayShift)) out.push(o);
    }
    return out;
  }
  return HOURS.map((_, index) => ({ index, dayShift: 0 as const }));
}

/** The twelve palaces in their standard English names. */
export const PALACE_EN: Record<string, string> = {
  命宮: "Life", 兄弟: "Siblings", 夫妻: "Spouse", 子女: "Children", 財帛: "Wealth", 疾厄: "Health",
  遷移: "Travel", 僕役: "Friends", 交友: "Friends", 官祿: "Career", 田宅: "Property", 福德: "Fortune", 父母: "Parents",
};

/** The fourteen major stars in pinyin, as the field writes them in English. */
export const STAR_EN: Record<string, string> = {
  紫微: "Zi Wei", 天機: "Tian Ji", 太陽: "Tai Yang", 武曲: "Wu Qu", 天同: "Tian Tong", 廉貞: "Lian Zhen",
  天府: "Tian Fu", 太陰: "Tai Yin", 貪狼: "Tan Lang", 巨門: "Ju Men", 天相: "Tian Xiang", 天梁: "Tian Liang",
  七殺: "Qi Sha", 破軍: "Po Jun",
};

/** The six auxiliary stars most schools read beside the fourteen. */
export const AUX_EN: Record<string, string> = {
  左輔: "Zuo Fu", 右弼: "You Bi", 文昌: "Wen Chang", 文曲: "Wen Qu", 天魁: "Tian Kui", 天鉞: "Tian Yue",
  祿存: "Lu Cun", 天馬: "Tian Ma", 擎羊: "Qing Yang", 陀羅: "Tuo Luo", 火星: "Huo Xing", 鈴星: "Ling Xing",
  地空: "Di Kong", 地劫: "Di Jie",
};

export const BRIGHT_EN: Record<string, string> = {
  廟: "Temple", 旺: "Prosperous", 得: "Gained", 利: "Favourable", 平: "Even", 不: "Unfavourable", 陷: "Fallen",
};

export const MUTAGEN_EN: Record<string, string> = { 祿: "Hua Lu", 權: "Hua Quan", 科: "Hua Ke", 忌: "Hua Ji" };

export const BRANCH_EN: Record<string, string> = {
  子: "Zi", 丑: "Chou", 寅: "Yin", 卯: "Mao", 辰: "Chen", 巳: "Si", 午: "Wu", 未: "Wei", 申: "Shen", 酉: "You", 戌: "Xu", 亥: "Hai",
};
export const STEM_EN: Record<string, string> = {
  甲: "Jia", 乙: "Yi", 丙: "Bing", 丁: "Ding", 戊: "Wu", 己: "Ji", 庚: "Geng", 辛: "Xin", 壬: "Ren", 癸: "Gui",
};
const CLASS_EN: Record<string, string> = {
  水二局: "Water Two", 木三局: "Wood Three", 金四局: "Metal Four", 土五局: "Earth Five", 火六局: "Fire Six",
};

export interface Star { zh: string; en: string; bright: string | null; mutagen: string | null }
export interface Palace {
  zh: string; en: string; stem: string; branch: string; isBody: boolean;
  major: Star[]; minor: Star[]; decade: [number, number] | null;
}
export interface ZiWeiChart {
  palaces: Palace[];
  classZh: string; classEn: string;
  lifeBranch: string; bodyBranch: string;
  lunar: string;
  lunarEn: string;
}

function star(s: { name: string; brightness?: string; mutagen?: string }, names: Record<string, string>): Star {
  return { zh: s.name, en: names[s.name] ?? s.name, bright: s.brightness || null, mutagen: s.mutagen || null };
}

const ORD = (n: number) => n + (["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0]);
function lunarEn(l: { lunarYear: number; lunarMonth: number; lunarDay: number; isLeap: boolean }) {
  return `The ${ORD(l.lunarDay)} day of the ${l.isLeap ? "leap " : ""}${ORD(l.lunarMonth)} lunar month, ${l.lunarYear}`;
}

/** Casts the board for a civil date, a double hour and, when known, the sex at birth. */
export function castZiWei(y: number, m: number, d: number, hour: HourOption, sex: "m" | "f" | null): ZiWeiChart {
  const day = new Date(Date.UTC(y, m - 1, d + hour.dayShift));
  const date = `${day.getUTCFullYear()}-${day.getUTCMonth() + 1}-${day.getUTCDate()}`;
  const a = astro.bySolar(date, hour.index, sex === "f" ? "女" : "男", true, "zh-TW");
  const palaces: Palace[] = a.palaces.map(p => ({
    zh: p.name,
    en: PALACE_EN[p.name] ?? p.name,
    stem: p.heavenlyStem,
    branch: p.earthlyBranch,
    isBody: p.isBodyPalace,
    major: p.majorStars.filter(s => STAR_EN[s.name]).map(s => star(s, STAR_EN)),
    minor: p.minorStars.filter(s => AUX_EN[s.name]).map(s => star(s, AUX_EN)),
    decade: sex ? [p.decadal.range[0], p.decadal.range[1]] : null,
  }));
  const life = palaces.find(p => p.zh === "命宮")!;
  const body = palaces.find(p => p.isBody)!;
  return {
    palaces,
    classZh: a.fiveElementsClass,
    classEn: CLASS_EN[a.fiveElementsClass] ?? a.fiveElementsClass,
    lifeBranch: life.branch,
    bodyBranch: body.branch,
    lunar: a.lunarDate,
    lunarEn: lunarEn(a.rawDates.lunarDate),
  };
}

/** Where each earthly branch sits on the square board, row and column from the top left. */
export const BOARD: Record<string, [number, number]> = {
  巳: [1, 1], 午: [1, 2], 未: [1, 3], 申: [1, 4],
  辰: [2, 1], 酉: [2, 4],
  卯: [3, 1], 戌: [3, 4],
  寅: [4, 1], 丑: [4, 2], 子: [4, 3], 亥: [4, 4],
};
