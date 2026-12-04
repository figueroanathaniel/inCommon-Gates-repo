import { BRANCHES, PILLAR_LABELS, STEMS, type FourPillars } from "@contracts/bazi";
import { naYinOf } from "@/lib/na-yin";
import { clockText, offsetText } from "@/lib/birth-clock";
import type { ChartView } from "@/lib/chart-record";
import { useT, useZh } from "@/lib/lang";

export function BirthEvidence({ chart }: { chart: ChartView }) {
  const t = useT(), zh = useZh();
  const { clock, windows, legacy } = chart;
  const time = (m: number) => clockText(m) + (m >= 1440 ? t(" next day", " 次日") : "");
  const date = [chart.birthYear, String(chart.birthMonth).padStart(2,"0"), String(chart.birthDay).padStart(2,"0")].join("-");
  const label = clock?.kind === "range" ? time(clock.start) + t(" to ", " 至 ") + time(clock.end + (clock.end < clock.start ? 1440 : 0))
    : clock?.kind === "unknown" ? t("Birth time unknown", "生時不詳")
    : clock?.kind === "exact" ? time(clock.minute) + " (" + offsetText(clock.offset) + ")"
    : chart.birthHour != null && chart.birthMinute != null ? clockText(chart.birthHour * 60 + chart.birthMinute) : "";
  const sign = (p: FourPillars, k: typeof PILLAR_LABELS[number]["key"]) => {
    const s = STEMS[p[`${k}Stem`]], b = BRANCHES[p[`${k}Branch`]];
    return zh ? s.hanzi + b.hanzi : s.english + " " + b.english;
  };
  const directions = new Set(windows.map(w => (w.pillars.yearStem % 2 === 0) === (chart.birthSex === "m")));
  const dayStems = new Set(windows.map(w => w.pillars.dayStem));
  const dm = dayStems.size === 1 ? STEMS[windows[0].pillars.dayStem] : null;
  const seasons = windows.map(w => [sign(w.pillars, "year"), sign(w.pillars, "month")].join(" / "));
  return <div className="mx-auto my-4 max-w-2xl space-y-3 text-[15px] leading-relaxed">
    <p>{date} · {label} · {chart.birthZone || t("Birthplace time zone unrecorded", "出生時區未記錄")}</p>
    {legacy === "zone" && <p>{t("Cast again with the birthplace time zone to see which pillars this birth information supports.", "請輸入出生地時區重新排盤，以確定此資料所支持的各柱。")}</p>}
    {legacy === "noon" && <p>{t("The earlier Desk saved noon without recording whether it was confirmed. This reading covers the whole date. Cast again with a confirmed time to narrow it.", "舊書桌所存的正午未經確認，此讀盤涵蓋全日。若知確切時間，可重新排盤。")}</p>}
    {legacy === "fold" && <p>{t("The saved hour occurred twice. Both occurrences are included.", "所存時刻重複出現，此處包含兩次。")}</p>}
    {legacy === "gap" && <p>{t("The saved local time did not occur. Check the date and time and cast again.", "當地並無所存時刻，請核對日期時間後重新排盤。")}</p>}
    {!!windows.length && <>
      <dl className="grid gap-2">{PILLAR_LABELS.map(({key, english, hanzi}) => {
        const choices = [...new Set(windows.map(({pillars}) => {
          const name = sign(pillars, key);
          const image = naYinOf(pillars[`${key}Stem`], pillars[`${key}Branch`]);
          return image ? name + (zh ? " · 納音 " + image[1] : " · Na Yin " + image[0]) : name;
        }))];
        return <div key={key}><dt className="font-semibold">{zh ? hanzi : english}</dt><dd>{choices.join(t(" or ", " 或 "))}</dd></div>;
      })}</dl>
      {dm && <p>{zh ? `日主為${dm.hanzi}，屬${dm.yinyang === "yang" ? "陽" : "陰"}。其象為${dm.qualityZh}。` :
        `Your Day Master is ${dm.english}, ${dm.yinyang} ${dm.phase}. Its traditional image is ${dm.quality}.`}</p>}
      {new Set(seasons).size > 1 && <div>
        <p>{t("The year or month turns within this birth window. Knowing which side of the change you were born on narrows the reading.", "出生範圍內年柱或月柱交替。若知生於交替前後，可縮小範圍。")}</p>
        <ul>{windows.map((w, i) => i === 0 || seasons[i] !== seasons[i-1]
          ? <li key={i}>{time(w.first)} ({offsetText(w.offset)}) · {seasons[i]}</li> : null)}</ul>
      </div>}
      <p>{chart.birthSex && (directions.size === 2 ? t("The luck decades can run forward or backward. ", "大運可能順行或逆行。") :
        directions.has(true) ? t("The luck decades run forward. ", "大運順行。") : t("The luck decades run backward. ", "大運逆行。"))}
        {t("An exact birth time is needed to give a single opening date for the luck decades.", "要定出唯一的起運日期，須知確切生時。")}</p>
    </>}
  </div>;
}
