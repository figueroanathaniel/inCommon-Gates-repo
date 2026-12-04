import { ViewMode } from "./view-mode";
import { useState } from "react";
import type { FourPillars, Phase } from "@contracts/bazi";
import { BRANCHES, PHASES, STEMS, tenGodOf, natalPairs, describePair, starWitnesses, pairName } from "@contracts/bazi";
import { naYinOf } from "@/lib/na-yin";
import { pillarViews } from "@/lib/reading";
import { BRANCH_LINE, GOD_LINE, STEM_LINE } from "@/content/sign-lines";
import { SEASON_STATES, natalSigns, seasonState, type Sign } from "@/lib/meet";
import { setChartPrefs, useChartPrefs } from "@/lib/prefs";
import { Meetings } from "./meetings";
import { litKey } from "@/lib/meet";
import { YINYANG_ZH, useZh } from "@/lib/lang";
import { SignWord } from "./sign";

const PHASE_ORDER: Phase[] = ["wood", "fire", "earth", "metal", "water"];

/**
 * The chart, set in the old manner: four pillars in vertical writing,
 * the year at the right hand and the hour at the left, stem above branch.
 * Each pillar remains a readable tap target as the incoming columns wrap.
 *
 * A decade and a year may be laid beside the four (`incoming`), at the left
 * hand past the hour. Under the chart the reader may call up the hidden
 * stems, the Ten Gods and the season, all off until chosen, and pick one of
 * the five phases to see where it stands.
 */
export function PillarChart({
  pillars,
  dark = false,
  interactive = true,
  caption,
  incoming = [],
  meetings = false,
}: {
  pillars: FourPillars;
  dark?: boolean;
  interactive?: boolean;
  caption?: string;
  incoming?: Sign[];
  meetings?: boolean;
}) {
  const views = pillarViews(pillars);
  const prefs = useChartPrefs();
  const zh = useZh();
  const [open, setOpen] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase | null>(null);
  const [lit, setLit] = useState<string[]>([]);
  const inkColor = "var(--tx)";
  const subColor = "rgba(var(--txr),.7)";
  const line = dark ? "rgba(var(--txr),.22)" : "rgba(var(--txr),.18)";
  const day = STEMS[pillars.dayStem];
  const wide = incoming.length > 0;
  const signs = [...natalSigns(pillars), ...incoming];

  const selected = views.find((v) => v.key === open) ?? null;

  const selectedImage = selected && naYinOf(selected.stem.index, selected.branch.index);

  /* One character of a pillar: dimmed when another phase is picked, ringed when a meeting points at it. */
  const charStyle = (key: string, layer: "stem" | "branch", p: Phase) => ({
    opacity: phase && phase !== p ? 0.28 : 1,
    color: lit.includes(litKey(key, layer)) ? "var(--gilt)" : inkColor,
    transition: "opacity .2s, color .2s",
  });

  const natal = natalPairs(pillars);
  const column = (key: string, english: string, hanzi: string, stemIx: number, branchIx: number, isDay: boolean) => {
    const image = naYinOf(stemIx, branchIx);
    const stem = STEMS[stemIx];
    const branch = BRANCHES[branchIx];
    const stemState = SEASON_STATES[seasonState(pillars.monthBranch, stem.phase)];
    const branchState = SEASON_STATES[seasonState(pillars.monthBranch, branch.phase)];
    const god = isDay ? null : tenGodOf(day, stem);
    const pair = pairName(stemIx, branchIx);
    const description = prefs.mode === "practitioner" ? describePair(natal.day,pair) : null;
    const detail = description && <span className="mt-2 text-center text-xs">
      <span className="block" title={description.source}>{description.stage}</span>
      {starWitnesses(natal,pair).map(s=><span className="block" key={s.name+s.basis} title={s.basis+" · "+s.source}>{s.name}</span>)}
    </span>;
    if (!zh) {
      return (
        <>
          <span className="font-gloss text-[11px] uppercase tracking-[0.12em] min-[820px]:tracking-[0.2em]" style={{ color: subColor }}>
            {english}
          </span>
          {/* The signs on a pillar are the characters themselves, in either
              language (Nate, 11 Nov 2026: "No English in the main text on the
              pillars, ever"). The English names stay on the small lines under them. */}
          <span
            className="font-han mt-3 font-bold"
            lang="zh-Hant"
            aria-label={`${stem.english} ${branch.english}`}
            style={{ writingMode: "vertical-rl", textOrientation: "upright", fontSize: wide ? "clamp(26px, 7vw, 56px)" : "clamp(32px, 9vw, 64px)", letterSpacing: "0.14em", lineHeight: 1 }}
          >
            <span className="max-w-full" style={charStyle(key, "stem", stem.phase)}>{stem.hanzi}</span>
            <span className="max-w-full" style={charStyle(key, "branch", branch.phase)}>{branch.hanzi}</span>
          </span>
          <span className="font-gloss mt-3 text-center text-[11px] leading-snug" style={{ color: subColor }}>
            {stem.yinyang === "yang" ? "Yang" : "Yin"} {PHASES[stem.phase].english}
          </span>
          <span className="font-gloss mt-1 text-center text-[11px] leading-snug" style={{ color: subColor }}>
            {branch.animal} · {PHASES[branch.phase].english}
          </span>
          {image && <span className="font-gloss mt-1 text-center text-[11px]">Na Yin · {image[0]}</span>}
          {prefs.gods ? (
            <span data-row="gods" className="font-gloss mt-3 text-center text-[11.5px] leading-snug" style={{ color: "var(--gilt)" }}>
              {god ? god.english : "Day Master"}
            </span>
          ) : null}
          {prefs.season ? (
            <span data-row="season" className="font-gloss mt-3 text-center text-[11.5px] leading-snug" style={{ color: inkColor }}>
              <span className="block">{PHASES[stem.phase].english} {stemState.english}</span>
              <span className="block">{PHASES[branch.phase].english} {branchState.english}</span>
            </span>
          ) : null}
          {detail}
          {prefs.hidden ? (
            <span data-row="hidden" className="mt-3 flex flex-col items-center gap-[2px]" aria-label={`Hidden stems: ${branch.hiddenStems.map((h) => STEMS[h].english).join(", ")}`}>
              {branch.hiddenStems.map((h) => {
                const hs = STEMS[h];
                return (
                  <span key={h} className="font-gloss flex flex-col items-center text-center leading-tight" style={{ opacity: phase && phase !== hs.phase ? 0.28 : 1 }}>
                    <span className="font-han text-[15px] font-bold" lang="zh-Hant" aria-label={hs.english} style={{ color: inkColor }}>{hs.hanzi}</span>
                    {prefs.gods ? <span className="text-[10px]" style={{ color: "var(--gilt)" }}>{tenGodOf(day, hs).english}</span> : null}
                  </span>
                );
              })}
            </span>
          ) : null}
        </>
      );
    }
    return (
      <>
        <span className="font-gloss text-[11px] uppercase tracking-[0.12em] min-[820px]:tracking-[0.2em]" style={{ color: subColor }}>
          {/^\d+$/.test(english) ? english : "\u00a0"}
        </span>
        <span
          className="font-han mt-3 font-bold"
          style={{ writingMode: "vertical-rl", textOrientation: "upright", fontSize: wide ? "clamp(26px, 7vw, 56px)" : "clamp(32px, 9vw, 64px)", letterSpacing: "0.14em", lineHeight: 1 }}
        >
          <span className="max-w-full" style={charStyle(key, "stem", stem.phase)}>{stem.hanzi}</span>
          <span className="max-w-full" style={charStyle(key, "branch", branch.phase)}>{branch.hanzi}</span>
        </span>
        <span className="font-han mt-3 text-[13px] tracking-[0.25em]" style={{ color: "var(--gilt)" }}>
          {hanzi}
        </span>
        <span className="font-han mt-1 text-center text-[11px]" style={{ color: subColor }}>
          {branch.animalHanzi} · {PHASES[branch.phase].hanzi}
        </span>
        {image && <span className="font-han mt-1 text-center text-[11px]">納音 · {image[1]}</span>}
        {prefs.gods ? (
          <span data-row="gods" className="font-han mt-3 text-[13px]" style={{ color: "var(--gilt)" }}>{god ? god.hanzi : "日主"}</span>
        ) : null}
        {prefs.season ? (
          <span data-row="season" className="font-han mt-3 text-center text-[13px] leading-relaxed" style={{ color: inkColor }}>
            <span className="block">{PHASES[stem.phase].hanzi}{stemState.hanzi}</span>
            <span className="block">{PHASES[branch.phase].hanzi}{branchState.hanzi}</span>
          </span>
        ) : null}
        {detail}
        {prefs.hidden ? (
          <span data-row="hidden" className="mt-3 flex flex-col items-center gap-[2px]" aria-label={`藏干 ${branch.hiddenStems.map((h) => STEMS[h].hanzi).join("")}`}>
            {branch.hiddenStems.map((h) => {
              const hs = STEMS[h];
              return (
                <span key={h} className="whitespace-nowrap" style={{ opacity: phase && phase !== hs.phase ? 0.28 : 1 }}>
                  <span className="font-han text-[15px] font-bold" style={{ color: inkColor }}>{hs.hanzi}</span>
                  {prefs.gods ? <span className="font-han ml-1 text-[11px]" style={{ color: "var(--gilt)" }}>{tenGodOf(day, hs).hanzi}</span> : null}
                </span>
              );
            })}
          </span>
        ) : null}
      </>
    );
  };

  const switches: { key: "hidden" | "gods" | "season"; hanzi: string; english: string }[] = [
    { key: "hidden", hanzi: "藏干", english: "Hidden Stems" },
    { key: "gods", hanzi: "十神", english: "Ten Gods" },
    { key: "season", hanzi: "旺相休囚死", english: "Season" },
  ];
  const baseCls =
    "flex min-h-[44px] min-w-[44px] flex-col items-center border-y px-1 py-5 transition-colors duration-200";

  return (
    <div data-chart="pillars" className="w-full">
      <div
        dir="rtl"
        className={"mx-auto grid w-full items-stretch " + (wide ? "max-w-3xl grid-cols-3 gap-1 min-[820px]:grid-flow-col min-[820px]:grid-cols-none min-[820px]:auto-cols-fr min-[820px]:gap-3" : "max-w-2xl grid-cols-4 gap-2 min-[820px]:gap-4")}
        role="group"
        aria-label={zh ? (wide ? "四柱，右起年柱，左至時柱，其左為大運流年" : "四柱，右起年柱，左至時柱") : wide ? "The four pillars, year at the right, hour at the left, with what is laid beside them past the hour" : "The four pillars, year at the right, hour at the left"}
      >
        {views.map((v) => {
          const active = open === v.key;
          const image = naYinOf(v.stem.index, v.branch.index);
          const body = column(v.key, v.english.replace(" Pillar", ""), v.hanzi, v.stem.index, v.branch.index, v.key === "day");
          const style = {
            borderColor: active ? "var(--gilt)" : line,
            background: active ? (dark ? "rgba(var(--ac2r),.12)" : "rgba(var(--ac2r),.10)") : "transparent",
            cursor: interactive ? "pointer" : "default",
          } as const;
          return interactive ? (
            <button
              key={v.key}
              type="button"
              aria-expanded={active}
              aria-label={zh ? `${v.hanzi} ${v.stem.hanzi}${v.branch.hanzi} ${v.branch.animalHanzi} ${image?.[1] ?? ""}` : `${v.english}: ${v.stem.english} ${v.branch.english}, ${v.branch.animal}, Na Yin ${image?.[0] ?? ""}`}
              onClick={() => setOpen(active ? null : v.key)}
              className={baseCls}
              style={style}
            >
              {body}
            </button>
          ) : (
            <div key={v.key} className={baseCls} style={style}>
              {body}
            </div>
          );
        })}
        {incoming.map((s) => (
          <div
            key={s.key}
            data-incoming={s.key}
            className={baseCls}
            style={{ borderColor: "var(--gilt)", borderStyle: "dashed", background: "rgba(var(--ac2r),.06)" }}
            aria-label={zh ? `${s.hanzi} ${STEMS[s.stem].hanzi}${BRANCHES[s.branch].hanzi} ${BRANCHES[s.branch].animalHanzi}` : `${s.english}: ${STEMS[s.stem].english} ${BRANCHES[s.branch].english}, ${BRANCHES[s.branch].animal}`}
          >
            {column(s.key, s.english, s.hanzi, s.stem, s.branch, false)}
          </div>
        ))}
      </div>
      {caption ? (
        <p className={(zh ? "font-han" : "font-gloss italic") + " mt-4 text-center text-[13px]"} style={{ color: subColor }}>
          {caption}
        </p>
      ) : null}

      {interactive ? (
        <div data-chart-tools className="mx-auto mt-6 flex w-full max-w-2xl flex-col gap-3">
          <div className="flex flex-wrap justify-center gap-2">
            <ViewMode />
            {switches.map((w) => {
              const on = prefs[w.key];
              return (
                <button
                  key={w.key}
                  type="button"
                  role="switch"
                  aria-checked={on}
                  onClick={() => setChartPrefs({ [w.key]: !on })}
                  className="font-gloss min-h-[44px] border px-3 text-[13px] transition-colors duration-200"
                  style={{ borderColor: on ? "var(--gilt)" : line, color: inkColor, background: on ? "rgba(var(--ac2r),.16)" : "transparent" }}
                >
                  {zh ? <span className="font-han">{w.hanzi}</span> : w.english}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap justify-center gap-2" role="group" aria-label={zh ? "五行" : "Show where one phase stands"}>
            {PHASE_ORDER.map((p) => {
              const on = phase === p;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPhase(on ? null : p)}
                  className="font-gloss min-h-[44px] min-w-[44px] border px-3 text-[13px] transition-colors duration-200"
                  style={{ borderColor: on ? "var(--gilt)" : line, color: inkColor, background: on ? "rgba(var(--ac2r),.16)" : "transparent" }}
                >
                  {zh ? <span className="font-han font-bold">{PHASES[p].hanzi}</span> : PHASES[p].english}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      {meetings ? <Meetings signs={signs} onLit={setLit} /> : null}

      {interactive && selected && zh ? (
        <div
          lang="zh-Hant"
          className="font-han mx-auto mt-8 max-w-2xl border px-6 py-6 text-[16px] leading-loose"
          style={{ borderColor: dark ? "rgba(var(--txr),.25)" : "rgba(var(--ac2r),.35)", background: "rgba(var(--sfr),.84)", color: inkColor }}
          role="region"
          aria-label={selected.hanzi}
        >
          <p className="text-[13px] tracking-[0.25em] text-[var(--gilt)]">{selected.hanzi}</p>
          <p className="mt-2 text-[15px]" style={{ color: subColor }}>其所主：{selected.domainZh}。</p>
          {selectedImage && <p className="mt-2">納音 · {selectedImage[1]}</p>}
          <p className="mt-3">
            <span style={{ color: subColor }}>天干</span> <span className="font-bold">{selected.stem.hanzi}</span>{" "}
            {YINYANG_ZH[selected.stem.yinyang]}{PHASES[selected.stem.phase].hanzi}，{selected.stem.qualityZh}
          </p>
          <p>
            <span style={{ color: subColor }}>地支</span> <span className="font-bold">{selected.branch.hanzi}</span>{" "}
            {YINYANG_ZH[selected.branch.yinyang]}{PHASES[selected.branch.phase].hanzi} · {selected.branch.animalHanzi}，{selected.branch.qualityZh}
          </p>
          <p>
            <span style={{ color: subColor }}>藏干</span>{" "}
            {selected.branch.hiddenStems.map((h) => STEMS[h].hanzi).join(" ")}
          </p>
          <p>
            <span style={{ color: subColor }}>十神</span> {selected.god ? `${selected.god.hanzi}，${selected.god.readingZh}` : "日主，命盤中其餘諸字皆以此論其關係"}
          </p>
        </div>
      ) : interactive && selected ? (
        <div
          className="mx-auto mt-8 max-w-2xl border px-6 py-6"
          style={{ borderColor: dark ? "rgba(var(--txr),.25)" : "rgba(var(--ac2r),.35)", background: "rgba(var(--sfr),.84)" }}
          role="region"
          aria-label={`Reading of the ${selected.english}`}
        >
          <p className="font-gloss text-[12px] uppercase tracking-[0.22em] text-[var(--gilt)]">{selected.english}</p>
          {selectedImage && <p className="font-gloss mt-2">Na Yin image · {selectedImage[0]}</p>}
          <p className="font-gloss mt-4 text-[15px] leading-relaxed" style={{ color: inkColor }}>
            <span className="font-semibold"><SignWord en={selected.stem.english} han={selected.stem.hanzi} /></span> stands above: {selected.stem.quality}. Beneath it,{" "}
            <span className="font-semibold"><SignWord en={selected.branch.english} han={selected.branch.hanzi} /></span>, the {selected.branch.animal}: {selected.branch.quality}.
          </p>
          <p className="font-gloss mt-3 text-[15px] leading-relaxed" style={{ color: inkColor }} data-sign-lines>
            {STEM_LINE[selected.stem.hanzi]} {BRANCH_LINE[selected.branch.hanzi]}
          </p>
          <p className="font-gloss text-[14px] leading-relaxed" style={{ color: subColor }}>
            This is the {selected.english.toLowerCase()}. Its ground is {selected.domain}.
            {selected.god ? (
              <> Against the Day Master it sits as {selected.god.english}: {selected.god.reading}. {GOD_LINE[selected.god.key]}</>
            ) : (
              <> Its stem is the Day Master, the self every other sign in the chart takes its relation from.</>
            )}
          </p>
        </div>
      ) : null}
    </div>
  );
}
