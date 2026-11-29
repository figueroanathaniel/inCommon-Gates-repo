import { useEffect } from "react";
import { setChartPrefs, useChartPrefs } from "./prefs";

/*
  中文, the language the art was written in. The Academy is read wholly in one
  language at a time: in English every word is English, and in 中文 every word
  is traditional Chinese. Kept on the device with the other choices about how a
  chart is shown. The one word that crosses over is the switch's own label,
  which names the other language in that language.
*/

/**
  中文 is locked all the way through (the owner, 12 November 2026): the
  Chinese has not been read by a reader of Chinese, so the Academy reads in
  English whatever the device kept, and the switch says coming soon. Every
  Chinese string is still in place. Set this true to open it again.
*/
export const ZH_OPEN: boolean = false;

/** "Coming soon", as the switch says it while 中文 is locked. */
export const ZH_SOON = "即將推出";

/** True while the reader has chosen 中文, and 中文 is open. */
export function useZh(): boolean {
  const chosen = useChartPrefs().lang === "zh";
  return ZH_OPEN && chosen;
}

/** Picks the line for the language the reader chose. */
export function useT(): (en: string, zh: string) => string {
  const zh = useZh();
  return (en, zh2) => (zh ? zh2 : en);
}

const DIG = "〇一二三四五六七八九";
/** A whole number from 0 to 99 in Chinese numerals. */
export function numZh(n: number): string {
  if (n < 10) return DIG[n];
  const t = Math.floor(n / 10), u = n % 10;
  return (t > 1 ? DIG[t] : "") + "十" + (u ? DIG[u] : "");
}

export function setLang(lang: "en" | "zh") {
  if (lang === "zh" && !ZH_OPEN) return;
  setChartPrefs({ lang });
}

/** Tells the page which language its chart is in, so it is spoken and set rightly. */
export function useLangAttr() {
  const zh = useZh();
  useEffect(() => {
    document.documentElement.lang = zh ? "zh-Hant" : "en";
  }, [zh]);
}

export const YINYANG_ZH = { yin: "陰", yang: "陽" } as const;

/** An age in years and months, as 起運 is written. */
export const ageZh = (y: number, m: number) => (m ? `${y}歲${m}個月` : `${y}歲`);

/** The house's own refusals, as they read in 中文. A message not listed stays as it came. */
const ERR_ZH: Record<string, string> = {
  "This device would not keep it. Private browsing can refuse storage.": "此裝置未能存下。私密瀏覽可能拒絕儲存。",
  "The house could not reach your account just now. Try again in a moment.": "書院此刻未能連上你的帳戶。請稍後再試。",
  "That birth does not read as a date and a time the house can cast.": "此生辰未能讀為書院可排之日與時。",
  "That time zone is not one the house knows.": "書院不識此時區。",
  "The Desk keeps twenty four charts at most.": "書桌至多存二十四張命盤。",
  "Sharing a chart needs an inCommon account.": "呈盤須有 inCommon 帳戶。",
  "The house keeps three shares a chart and sixty in all. End one to make another.": "書院每盤至多三呈，合計至多六十。收回其一，方可再立。",
  "Taking up a code needs an inCommon account.": "受符須有 inCommon 帳戶。",
  "The house cannot open that code. It may be mistyped, already taken up, or more than seven days old.": "書院未能開此符。或有誤字，或已有人受之，或已逾七日。",
  "The table holds as many students' charts as it can. Let one go to take up another.": "此席所受學生之盤已滿。還其一，方可再受。",
  "The clock skipped this time. Check the birth time or enter a range.": "當地時鐘跳過了這個時刻。請核對生時或輸入時段。",
  "This time occurred twice. Choose its UTC offset.": "此時刻出現兩次。請選擇其時差。",
  "Check the birth date and time range.": "請核對出生日期及時間範圍。",
  "No such scroll.": "無此卷。",
  "The house is still opening. Try again in a moment.": "書院尚在開門。請稍後再試。",
};

export function useErr(): (msg: string) => string {
  const zh = useZh();
  return (msg) => (zh ? ERR_ZH[msg] ?? msg : msg);
}
