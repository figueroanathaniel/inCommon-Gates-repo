import type { ChartView } from "@/lib/chart-record";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Shell } from "@/components/academy/chrome";
import { SessionCast } from "@/components/academy/session-cast";
import { ViewMode } from "@/components/academy/view-mode";
import { api, useWho } from "@/providers/data";
import { almanacAsk, calendarFact, readingTurn } from "@/content/almanac-turns";
import { takeAskTurn } from "@/content/sign-lines";
import { deviceZone } from "@/lib/zones";
import { civilBounds } from "@/lib/cast";
import { useChartPrefs } from "@/lib/prefs";
import {
  dayWatches,
  decadeAt,
  keptChart,
  TERM_EN,
  TERM_HAN,
  visitChart,
} from "@/lib/almanac";
import { inspectProbe } from "@/lib/probe";
import { seasonState, SEASON_STATES } from "@/lib/meet";
import {
  almanacAt,
  describePair,
  inspectBranches,
  jiazi,
  localDate,
  PHASES,
  resolvePair,
  starWitnesses,
  type AlmanacGear,
  type BirthRecord,
  type BranchEvent,
  type NatalPairs,
  type Phase,
} from "@contracts/bazi";
import "./Almanac.css";

const gears: [AlmanacGear, string, string][] = [
  ["decade", "大運", "Decade"],
  ["year", "流年", "Year"],
  ["month", "流月", "Solar month"],
  ["day", "流日", "Day"],
  ["hour", "流時", "Watch"],
];
const eventNames: Record<BranchEvent["kind"], string> = {
  echo: "Palace echo · 伏吟",
  fillVoid: "Void fill · 填實",
  completeArch: "Arch completed · 拱合",
  openVault: "Vault opened · 沖開",
};
const phases = Object.keys(PHASES) as Phase[];
const cycle = Array.from({ length: 60 }, (_, i) => {
  const p = jiazi(i);
  return p.stem.hanzi + p.branch.hanzi;
});
const termLabel = (s: string) => (TERM_HAN[s] ?? s) + " · " + (TERM_EN[s] ?? s);
function readVisit(key: string): BirthRecord | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}
function WeatherList({
  events,
}: {
  events: (BranchEvent & { gear?: string; pair?: string })[];
}) {
  if (!events.length)
    return (
      <p className="alm-muted">
        No branch meeting of these four kinds falls here.
      </p>
    );
  return (
    <ul className="alm-events">
      {events.map(e => (
        <li key={(e.gear ?? "probe") + e.id}>
          <strong>{eventNames[e.kind]}</strong>
          <span>
            {e.gear} {e.pair} · {e.palaces.join(" and ")} ·{" "}
            {e.evidence.join(" · ")}
          </span>
        </li>
      ))}
    </ul>
  );
}
function Probe({
  natal,
  pair,
  decade,
}: {
  natal: NatalPairs;
  pair: string;
  decade: string | null;
}) {
  const found = inspectProbe(natal, pair, decade);
  const ties = found.ties.map(t => t.palace + " " + t.label);
  return (
    <div className="alm-probe-result" aria-live="polite">
      <h3>{pair} beside the birth</h3>
      <p>
        {ties.length
          ? ties.join(" · ")
          : "No paired stems or branches meet here."}
      </p>
      <WeatherList events={found.operators} />
    </div>
  );
}
function Room({ rows, account }: { rows: ChartView[]; account: string }) {
  const zone = useMemo(() => deviceZone(), []);
  const { mode } = useChartPrefs();
  const [params, setParams] = useSearchParams();
  const visitKey = "incommon.bazi.almanac.visit.v1." + account;
  const [visit, setVisit] = useState(() => readVisit(visitKey));
  const requested = params.get("chart");
  const selectionKey = visitKey + ".active";
  const [previous] = useState(() => {
    try {
      return sessionStorage.getItem(selectionKey);
    } catch {
      return null;
    }
  });
  const remembered =
    previous === "visit"
      ? visit && previous
      : rows.some(r => String(r.id) === previous) && previous;
  const selected =
    requested ??
    (remembered || (visit ? "visit" : (rows[0]?.id.toString() ?? "")));
  useEffect(() => {
    if (selected)
      try {
        sessionStorage.setItem(selectionKey, selected);
      } catch {
        /* use the room URL */
      }
  }, [selectionKey, selected]);
  const active = useMemo(() => {
    try {
      if (selected === "visit" && visit)
        return visitChart(visit, "Session cast");
      const row = rows.find(r => String(r.id) === selected);
      return row ? keptChart(row) : null;
    } catch {
      return null;
    }
  }, [selected, visit, rows]);
  function select(id: string) {
    setParams(
      prev => {
        const next = new URLSearchParams(prev);
        next.set("chart", id);
        return next;
      },
      { replace: true }
    );
  }
  function cast(b: BirthRecord) {
    visitChart(b, "Session cast");
    setVisit(b);
    try {
      sessionStorage.setItem(visitKey, JSON.stringify(b));
    } catch {
      /* The cast lasts until this room closes. */
    }
    select("visit");
  }
  const [now, setNow] = useState(Date.now);
  const [pinned, setPinned] = useState<number | null>(null);
  const [testPair, setTestPair] = useState("");
  const [browseError, setBrowseError] = useState("");
  const utc = pinned ?? now;
  const date = localDate(utc, zone);
  const natal = active?.natal ?? null;
  const decade = decadeAt(active, utc);
  const sky = useMemo(
    () => almanacAt(natal, utc, zone, decade),
    [natal, utc, zone, decade]
  );
  const watches = useMemo(() => dayWatches(date, zone), [date, zone]);
  const [visitTurn, setVisitTurn] = useState(0);
  const drawn = useRef(false);
  useEffect(() => {
    if (!drawn.current) {
      drawn.current = true;
      setVisitTurn(takeAskTurn());
    }
  }, []);
  useEffect(() => {
    if (pinned !== null) return;
    const at = Date.now();
    const next = Math.min(
      at - (at % 60000) + 60000,
      ...sky.terms.map(t => Date.parse(t.utcIso)).filter(t => t > at)
    );
    const timer = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(1, next - at)
    );
    return () => clearTimeout(timer);
  }, [pinned, sky]);
  const [span, setSpan] = useState<"daily" | "monthly">("daily");
  const liveGear = span === "daily" ? sky.gears.day : sky.gears.month;
  const turn =
    span === "daily"
      ? Math.floor(Date.parse(date) / 86400000)
      : Math.floor(Date.parse(sky.horizon.previousIngress.utcIso) / 86400000);
  const timeText = (ms: number, tz: string) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      dateStyle: "medium",
      timeStyle: "long",
    }).format(ms);
  const nextIngress = Date.parse(sky.horizon.nextIngress.utcIso);
  const master = natal ? resolvePair(natal.day).stem : null;
  const watchBranch = sky.gears.hour?.[1];
  const audit =
    natal && mode === "practitioner" ? inspectBranches(natal) : null;
  const todayLabel = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    dateStyle: "full",
  }).format(utc);
  return (
    <Shell paper>
      <article className="almanac">
        <header className="alm-head">
          <div>
            <h1>
              <span lang="zh-Hant">曆</span> Almanac
            </h1>
            <p>
              {pinned !== null && "Selected date · "}
              {todayLabel} · {zone}
            </p>
          </div>
          <ViewMode />
        </header>
        <section className="alm-chart">
          <label>
            Reading chart
            <select value={selected} onChange={e => select(e.target.value)}>
              {!active &&
                selected !== "visit" &&
                !rows.some(c => String(c.id) === selected) && (
                  <option value={selected}>
                    {selected ? "Chart unavailable" : "Choose a chart"}
                  </option>
                )}
              {visit && <option value="visit">Session cast</option>}
              {rows.map(c => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <details open={!active || undefined} key={active ? "kept" : "empty"}>
            <summary>Cast for this visit</summary>
            <SessionCast onCast={cast} />
          </details>
        </section>
        {active && !natal && (
          <p role="status">
            The solar month changes on this birth date. A birth time would place
            the chart on one side of the change.
          </p>
        )}
        <section aria-label="Five time pillars">
          <h2>Five turns of time</h2>
          <div className="alm-gears" data-chart="almanac">
            {gears.map(([key, han, en]) => {
              const p = sky.gears[key];
              return (
                <div key={key}>
                  <h3>
                    {han} <span>{en}</span>
                  </h3>
                  {p ? (
                    <>
                      <span className="alm-pair">{p}</span>
                      <small>{resolvePair(p).branch.animal}</small>
                      {mode === "practitioner" && natal && (
                        <small>
                          {describePair(natal.day, p).stage} ·{" "}
                          {describePair(natal.day, p).stemGod}
                        </small>
                      )}
                    </>
                  ) : (
                    <small>
                      {key === "decade"
                        ? active?.decades.length
                          ? "Outside the eight decades"
                          : "Needs birth time and sex"
                        : "Needs a timed chart"}
                    </small>
                  )}
                </div>
              );
            })}
          </div>
        </section>
        <section className="alm-panel">
          <h2>
            Solar horizon <span>節氣</span>
          </h2>
          <div className="alm-horizon">
            <div>
              <h3>Current term</h3>
              <p>{termLabel(sky.horizon.current.name)}</p>
            </div>
            <div>
              <h3>
                Next month opens · {termLabel(sky.horizon.nextIngress.name)}
              </h3>
              <time dateTime={sky.horizon.nextIngress.utcIso}>
                {timeText(nextIngress, zone)}
              </time>
              <small>{timeText(nextIngress, "UTC")}</small>
            </div>
          </div>
          <ol className="alm-terms" aria-label="The twenty four solar terms">
            {sky.terms.map(term => (
              <li
                key={term.utcIso}
                aria-current={
                  term.utcIso === sky.horizon.current.utcIso
                    ? "step"
                    : undefined
                }
                title={termLabel(term.name)}
              >
                {TERM_HAN[term.name] ?? term.name}
              </li>
            ))}
          </ol>
          <h3>
            Seasonal shift · {sky.month.hanzi} to {sky.nextMonth.hanzi}
          </h3>
          <ul className="alm-phases">
            {phases.map(p => (
              <li key={p}>
                {PHASES[p].english}{" "}
                <strong>
                  {SEASON_STATES[seasonState(sky.month.index, p)].hanzi} →{" "}
                  {SEASON_STATES[seasonState(sky.nextMonth.index, p)].hanzi}
                </strong>
              </li>
            ))}
          </ul>
        </section>
        <section className="alm-panel">
          <h2>Calendar reading</h2>
          <div className="alm-actions" role="group" aria-label="Reading span">
            {(["daily", "monthly"] as const).map(s => (
              <button
                key={s}
                aria-pressed={span === s}
                onClick={() => setSpan(s)}
              >
                {s === "daily" ? "Day" : "Solar month"}
              </button>
            ))}
          </div>
          {master && natal ? (
            <>
              <p className="alm-reading">
                {readingTurn(
                  span,
                  calendarFact(natal, liveGear, span),
                  master.yinyang,
                  turn
                )}
              </p>
              <p className="alm-question">
                {almanacAsk(natal, visitTurn + (span === "monthly" ? 1 : 0))}
              </p>
            </>
          ) : (
            <p>
              Select a birth chart to read the calendar alongside its pillars.
            </p>
          )}
          <h3>Branch weather</h3>
          {natal ? (
            <WeatherList events={sky.events} />
          ) : (
            <p>Personal meetings open with a chart.</p>
          )}
        </section>
        <section className="alm-panel">
          <h2>
            Twelve watches <span>流時</span>
          </h2>
          {natal?.hour ? (
            <div
              className="alm-watches"
              role="group"
              aria-label="Select a watch"
            >
              {watches.map(w => (
                <button
                  key={w.branch}
                  disabled={w.utc === null}
                  aria-pressed={w.branch === watchBranch}
                  onClick={() => {
                    setPinned(w.utc);
                    setTestPair("");
                  }}
                >
                  <strong>{w.branch}</strong> {w.animal}
                  <small>{w.hours}</small>
                </button>
              ))}
            </div>
          ) : (
            <p>A birth time opens the personal watches.</p>
          )}
        </section>
        {mode === "practitioner" && (
          <section className="alm-panel">
            <h2>
              Probe pillar <span>試柱</span>
            </h2>
            <div className="alm-form">
              <label>
                Calendar date
                <input
                  type="date"
                  min="1800-01-01"
                  max="2200-12-31"
                  value={date}
                  onChange={e => {
                    const value = e.target.value;
                    if (!value) return;
                    try {
                      if (value < "1800-01-01" || value > "2200-12-31")
                        throw Error();
                      const centre = civilBounds(value, zone).instants(720)[0];
                      if (centre === undefined) throw Error();
                      setPinned(centre);
                      setTestPair("");
                      setBrowseError("");
                    } catch {
                      setBrowseError(
                        "Choose a local date between 1800 and 2200."
                      );
                    }
                  }}
                />
              </label>
              <label>
                Sexagenary pillar
                <select
                  value={testPair}
                  onChange={e => setTestPair(e.target.value)}
                  disabled={!natal}
                >
                  <option value="">Use the calendar day</option>
                  {cycle.map(p => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
            </div>
            {browseError && <p role="alert">{browseError}</p>}
            {natal && (
              <Probe
                natal={natal}
                decade={decade}
                pair={testPair || sky.gears.day}
              />
            )}
          </section>
        )}
        {(mode === "practitioner" || pinned !== null) && (
          <button
            className="alm-jade"
            onClick={() => {
              setPinned(null);
              setNow(Date.now());
              setTestPair("");
              setBrowseError("");
            }}
          >
            Return to now
          </button>
        )}
        <details
          className="alm-ledger"
          open={mode === "practitioner" || undefined}
          key={mode}
        >
          <summary>
            {mode === "practitioner"
              ? "Master’s ledger · 細目"
              : "Conventions · 細目"}
          </summary>
          <p>
            Year and month turn at the solar ingress. Day and watch follow the
            local clock. The five seasonal states follow the ruling phase of the
            month branch in the Zi Ping school.
          </p>
          <p>
            Branch meetings use the Zi Ping branch frames and ten day cycles.
            The solar calendar follows the lunar-javascript solar term tables.
          </p>
          {audit && natal && (
            <>
              <p>
                Day void · {audit.dayXunKong.join(" ")}. Hour void ·{" "}
                {audit.pillarXunKong.hour?.join(" ") ?? "Untimed"}.
              </p>
              {Object.entries(natal)
                .filter(([, p]) => p)
                .map(([k, p]) => (
                  <div key={k} className="alm-record">
                    <strong>
                      {k} · {p} · {describePair(natal.day, p!).stage}
                    </strong>
                    <span>
                      {starWitnesses(natal, p!).map((s, i) => (
                        <span key={i}>
                          {s.name} ({s.basis}, {s.source}){" "}
                        </span>
                      ))}
                    </span>
                  </div>
                ))}
            </>
          )}
        </details>
      </article>
    </Shell>
  );
}
export default function Almanac() {
  const who = useWho();
  const charts = api.myCharts.useQuery();
  if (!who.data)
    return (
      <Shell>
        <p role="status">Opening the Almanac.</p>
      </Shell>
    );
  return (
    <Room key={who.data.id} account={who.data.id} rows={charts.data ?? []} />
  );
}
