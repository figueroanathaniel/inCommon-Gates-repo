import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Shell, Seal, JadeButton } from "@/components/academy/chrome";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/providers/data";
import { useT, useZh } from "@/lib/lang";
import {
  BOARD, BRANCH_EN, BRIGHT_EN, HOURS, MUTAGEN_EN, STEM_EN,
  castZiWei, hourOptions, type HourOption, type Palace, type Star,
} from "@/lib/ziwei";
import { MUTAGEN_LORE, PALACE_LORE, STAR_LORE } from "@/content/ziwei-lore";

/** 紫微 The Purple Star palaces: the neighbouring house, read from the same Desk charts. */
export default function ZiWei() {
  const { isAuthenticated } = useAuth();
  const charts = api.myCharts.useQuery(undefined, { enabled: isAuthenticated });
  const zh = useZh();
  const t = useT();
  const f = zh ? "font-han" : "font-gloss";
  const list = charts.data ?? [];
  const [chartId, setChartId] = useState<number | null>(null);
  const chart = list.find(c => c.id === chartId) ?? list[0] ?? null;
  const options = useMemo(() => (chart ? hourOptions(chart.clock) : []), [chart]);
  const [hourKey, setHourKey] = useState<string | null>(null);
  const keyOf = (h: HourOption) => `${h.index}/${h.dayShift}`;
  const hour = options.length === 1 ? options[0] : options.find(h => keyOf(h) === hourKey) ?? null;
  const board = useMemo(
    () => (chart && hour ? castZiWei(chart.birthYear, chart.birthMonth, chart.birthDay, hour, chart.birthSex) : null),
    [chart, hour],
  );
  const [picked, setPicked] = useState<string | null>(null);
  const palace = board ? board.palaces.find(p => p.branch === (picked ?? board.lifeBranch)) ?? null : null;

  return (
    <Shell house="ziwei">
      <section className="py-16 min-[820px]:py-24">
        <div className="flex items-center gap-4">
          <Seal char="紫" size={44} />
          {zh ? (
            <h1 className="font-han text-[34px] font-bold tracking-[0.15em] text-[var(--tx)]">紫微斗數</h1>
          ) : (
            <h1 className="font-gloss text-[30px] font-semibold tracking-[0.06em] text-[var(--tx)]">The Purple Star Palaces</h1>
          )}
        </div>
        <p className={f + " mt-8 max-w-2xl text-[16px] leading-relaxed text-[rgba(var(--txr),.75)]"}>
          {t(
            "Next door to the Eight Characters, a second art reads the same birth another way. Twelve palaces ring the board, each a room of a life, and fourteen stars take up residence in them by the lunar day and the double hour.",
            "八字之鄰，另有一術，以他法讀同一生辰。十二宮環列於盤，各為一生之一室；十四主星依農曆之日與時辰入居其中。",
          )}
        </p>
      </section>

      {!isAuthenticated || charts.isLoading ? null : list.length === 0 ? (
        <section className="pb-24">
          <p className={f + " max-w-xl text-[16px] leading-relaxed"}>
            {t("The board is drawn from a chart kept at the Desk. Cast one there and it will be waiting here.", "盤由案上所存之命盤而起。於案上起一盤，便在此相候。")}
          </p>
          <div className="mt-6"><JadeButton to="/desk">{t("Go to the Desk", "往案")}</JadeButton></div>
        </section>
      ) : (
        <>
          <section className="flex flex-wrap items-end gap-6 pb-10">
            {list.length > 1 ? (
              <label className="block min-w-[220px]">
                <span className={f + " mb-1 block text-[14px] text-[rgba(var(--txr),.75)]"}>{t("Chart", "命盤")}</span>
                <select value={chart?.id ?? ""} onChange={e => { setChartId(Number(e.target.value)); setHourKey(null); setPicked(null); }}
                  className="font-gloss h-[48px] w-full border bg-transparent px-3 text-[16px]" style={{ borderColor: "rgba(var(--txr),.3)" }}>
                  {list.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </label>
            ) : (
              <p className={f + " text-[18px] text-[var(--tx)]"}>{chart?.label}</p>
            )}
            {options.length > 1 ? (
              <label className="block min-w-[220px]">
                <span className={f + " mb-1 block text-[14px] text-[rgba(var(--txr),.75)]"}>{t("Double hour of birth", "出生時辰")}</span>
                <select value={hour ? keyOf(hour) : ""} onChange={e => { setHourKey(e.target.value || null); setPicked(null); }}
                  className="font-gloss h-[48px] w-full border bg-transparent px-3 text-[16px]" style={{ borderColor: "rgba(var(--txr),.3)" }}>
                  <option value="">{t("Choose the hour", "選擇時辰")}</option>
                  {options.map(h => (
                    <option key={keyOf(h)} value={keyOf(h)}>
                      {zh ? HOURS[h.index].zh + "時" : `${HOURS[h.index].en} hour`}
                      {h.dayShift ? t(", the next day", "，次日") : ""}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </section>

          {!board ? (
            <p className={f + " pb-24 max-w-xl text-[16px] leading-relaxed text-[rgba(var(--txr),.75)]"}>
              {t(
                "This chart was kept without a single double hour, and the palaces turn on it. Choose the hour you hold most likely and the board will draw itself.",
                "此盤所存時辰不定，而諸宮繫於時辰。擇最可能之時辰，盤即自成。",
              )}
            </p>
          ) : (
            <>
              <section aria-label={t("The twelve palaces", "十二宮")} className="pb-8">
                <div className="grid grid-cols-4 grid-rows-4 gap-px border" data-ziwei-board
                  style={{ borderColor: "rgba(var(--ac2r),.55)", background: "rgba(var(--ac2r),.4)" }}>
                  {board.palaces.map(p => (
                    <Cell key={p.branch} p={p} on={palace?.branch === p.branch} life={p.branch === board.lifeBranch}
                      onPick={() => setPicked(p.branch)} />
                  ))}
                  <div className="col-start-2 col-end-4 row-start-2 row-end-4 flex flex-col items-center justify-center gap-2 p-3 text-center"
                    style={{ background: "rgb(var(--bgr))" }}>
                    <p className={f + " text-[15px] text-[var(--tx)] min-[820px]:text-[20px]"}>{chart?.label}</p>
                    <p className={f + " text-[12px] text-[rgba(var(--txr),.75)] min-[820px]:text-[15px]"}>
                      {zh ? board.classZh : board.classEn}
                    </p>
                    <p className={f + " text-[12px] text-[rgba(var(--txr),.7)] min-[820px]:text-[14px]"}>{zh ? board.lunar : board.lunarEn}</p>
                  </div>
                </div>
              </section>

              {palace ? <Detail p={palace} /> : null}
            </>
          )}
        </>
      )}

      <section className="border-t py-10" style={{ borderColor: "rgba(var(--ac2r),.35)" }}>
        <p className={f + " max-w-xl text-[15px] leading-relaxed text-[rgba(var(--txr),.75)]"}>
          {t("The Eight Characters keep their own hall next door, with the scrolls in their order.", "八字之廳在鄰，諸卷依序而懸。")}
        </p>
        <Link to="/hall" className={f + " mt-3 inline-flex min-h-[44px] items-center text-[15px] text-[var(--gilt)] underline underline-offset-4"}>
          {t("Cross to the Hall of Scrolls", "往講堂")}
        </Link>
      </section>
    </Shell>
  );
}

function listEn(xs: string[]) {
  return xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1];
}

function starLabel(s: Star, zh: boolean) {
  return zh ? s.zh : s.en;
}

function Cell({ p, on, life, onPick }: { p: Palace; on: boolean; life: boolean; onPick: () => void }) {
  const zh = useZh();
  const [row, col] = BOARD[p.branch];
  return (
    <button type="button" onClick={onPick} aria-pressed={on} data-palace={p.branch}
      aria-label={(zh ? p.zh : p.en) + ", " + (p.major.length ? p.major.map(s => starLabel(s, zh)).join(", ") : zh ? "無主星" : "no major star")}
      className="flex min-h-[88px] flex-col items-stretch gap-1 p-1.5 text-left min-[820px]:min-h-[132px] min-[820px]:p-3"
      style={{ gridRow: row, gridColumn: col, background: on ? "linear-gradient(rgba(var(--ac2r),.12), rgba(var(--ac2r),.12)), rgb(var(--bgr))" : "rgb(var(--bgr))" }}>
      <span className="flex flex-col gap-0.5">
        {p.major.map(s => (
          <span key={s.zh} className={(zh ? "font-han" : "font-gloss") + " text-[11px] font-semibold leading-tight text-[var(--tx)] min-[820px]:text-[15px]"}>
            {starLabel(s, zh)}
            {s.mutagen ? <span className="ml-1 text-[var(--gilt)]">{zh ? s.mutagen : MUTAGEN_EN[s.mutagen]?.replace("Hua ", "")}</span> : null}
          </span>
        ))}
      </span>
      <span className="mt-auto flex items-end justify-between gap-1">
        <span className={(zh ? "font-han" : "font-gloss") + " text-[11px] leading-tight min-[820px]:text-[14px] " + (life ? "text-[var(--gilt)] underline underline-offset-2" : "text-[rgba(var(--txr),.8)]")}>
          {zh ? p.zh : p.en}{p.isBody ? (zh ? "·身" : " · Body") : ""}
        </span>
        <span className={(zh ? "font-han" : "font-gloss") + " shrink-0 whitespace-nowrap text-[10px] text-[rgba(var(--txr),.75)] min-[820px]:text-[12px]"}>{zh ? p.stem + p.branch : BRANCH_EN[p.branch]}</span>
      </span>
    </button>
  );
}

function Detail({ p }: { p: Palace }) {
  const zh = useZh();
  const t = useT();
  const f = zh ? "font-han" : "font-gloss";
  const lore = PALACE_LORE[p.en];
  return (
    <section className="pb-20" aria-live="polite">
      <h2 className={f + " text-[24px] font-semibold text-[var(--tx)]"}>
        {zh ? p.zh : `The ${p.en} palace`}
      </h2>
      <p className={f + " mt-1 text-[14px] text-[rgba(var(--txr),.7)]"}>
        {zh ? `${p.stem}${p.branch}` : `${STEM_EN[p.stem]} ${BRANCH_EN[p.branch]}`}
        {p.decade ? (zh ? `，大限 ${p.decade[0]} 至 ${p.decade[1]} 歲` : `, the decade from age ${p.decade[0]} to ${p.decade[1]}`) : ""}
        {p.isBody ? t(", and the Body palace", "，並為身宮") : ""}
      </p>
      {lore ? <p className={f + " mt-4 max-w-2xl text-[16px] leading-relaxed"}>{zh ? lore.zh : lore.en}</p> : null}
      {p.major.length ? (
        <ul className="mt-6 max-w-2xl">
          {p.major.map(s => (
            <li key={s.zh} className="border-t py-4" style={{ borderColor: "rgba(var(--ac2r),.35)" }}>
              <p className={f + " text-[17px] font-semibold text-[var(--tx)]"}>
                {zh ? s.zh : s.en}
                {s.bright ? <span className="ml-2 text-[14px] font-normal text-[rgba(var(--txr),.75)]">{zh ? s.bright : BRIGHT_EN[s.bright]}</span> : null}
              </p>
              {STAR_LORE[s.en] ? <p className={f + " mt-2 text-[15px] leading-relaxed text-[rgba(var(--txr),.8)]"}>{zh ? STAR_LORE[s.en].zh : STAR_LORE[s.en].en}</p> : null}
              {s.mutagen && MUTAGEN_LORE[s.mutagen] ? (
                <p className={f + " mt-2 text-[15px] leading-relaxed text-[var(--gilt)]"}>{zh ? MUTAGEN_LORE[s.mutagen].zh : MUTAGEN_LORE[s.mutagen].en}</p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className={f + " mt-4 max-w-2xl text-[15px] leading-relaxed text-[rgba(var(--txr),.75)]"}>
          {t("No major star lives here. The palace is read by the stars across from it, which shine in through the open door.", "此宮無主星，借對宮之星而讀，其光自敞門而入。")}
        </p>
      )}
      {p.minor.length ? (
        <p className={f + " mt-4 max-w-2xl text-[14px] text-[rgba(var(--txr),.75)]"}>
          {zh ? `輔星${p.minor.map(s => s.zh).join("、")}同居此宮。` : `Beside them sit ${listEn(p.minor.map(s => s.en))}.`}
        </p>
      ) : null}
    </section>
  );
}
