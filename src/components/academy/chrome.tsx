import { runArrival } from "@/lib/arrival";
import { ReturnLink } from "./return";
import { Link, NavLink } from "react-router";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { setLang, useLangAttr, useZh, ZH_OPEN, ZH_SOON } from "@/lib/lang";

/** 印 The seal of the house, set as a rubbing: ink on paper, never cinnabar. */
export function Seal({ char, size = 44, dark = false }: { char: string; size?: number; dark?: boolean }) {
  const zh = useZh();
  return (
    <span
      aria-hidden
      className="font-han inline-flex items-center justify-center select-none"
      style={{
        width: size,
        height: size,
        border: `1.5px solid ${dark ? "rgba(var(--txr),.7)" : "rgba(var(--ac2r),.8)"}`,
        color: dark ? "var(--tx)" : "var(--gilt)",
        fontSize: size * 0.52,
        fontWeight: 700,
        lineHeight: 1,
      }}
    >
      {zh ? (
        char
      ) : (
        <span
          className="inline-block rotate-45"
          style={{ width: size * 0.26, height: size * 0.26, border: `1.5px solid ${dark ? "rgba(var(--txr),.7)" : "rgba(var(--ac2r),.8)"}` }}
        />
      )}
    </span>
  );
}

/** 玉 The one primary action of the house, jade, reserved for what carries the reader forward. */
export function JadeButton({
  children,
  onClick,
  to,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  to?: string;
  disabled?: boolean;
}) {
  const cls =
    "font-gloss inline-flex min-h-[44px] items-center justify-center gap-2 px-7 text-[15px] tracking-[0.14em] uppercase transition-all duration-200 hover:brightness-[.88]";
  const style = {
    /* Waiting, it is a quiet outline on the lacquer rather than a dimmed jade the ink cannot be read on. */
    background: disabled ? "rgba(var(--txr),.06)" : "#2fff8f",
    color: disabled ? "rgba(var(--txr),.62)" : "#141418", /* the ink on jade is fixed */
    border: disabled ? "1px solid rgba(var(--txr),.22)" : "1px solid transparent",
    cursor: disabled ? "default" : "pointer",
  } as const;
  if (to) {
    return (
      <Link to={to} className={cls} style={style}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={cls} style={style}>
      {children}
    </button>
  );
}

/** A quiet secondary action, ink-bordered, never jade. */
export function GhostButton({
  children,
  onClick,
  to,
  dark = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  to?: string;
  dark?: boolean;
}) {
  const style = {
    border: `1px solid ${dark ? "rgba(var(--txr),.45)" : "rgba(var(--txr),.35)"}`,
    color: dark ? "var(--tx)" : "rgba(var(--txr),.85)",
  } as const;
  const cls =
    "font-gloss inline-flex min-h-[44px] items-center justify-center gap-2 px-6 text-[14px] tracking-[0.12em] uppercase transition-colors duration-200 hover:border-gilt";
  if (to) {
    return (
      <Link to={to} className={cls} style={style}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls} style={style}>
      {children}
    </button>
  );
}

const NAV = [
  { to: "/", hanzi: "門", english: "Gate", end: true },
  { to: "/hall", hanzi: "廳", english: "Hall", end: false },
  { to: "/almanac", hanzi: "曆", english: "Almanac", end: false },
  { to: "/stone", hanzi: "鑑", english: "Stone", end: false },
  { to: "/desk", hanzi: "案", english: "Desk", end: false },
  { to: "/register", hanzi: "冊", english: "Register", end: false },
  { to: "/ziwei", hanzi: "紫微", english: "Zi Wei Dou Shu", end: false },
];

/** 紫微 The neighbouring house keeps its own rooms; the last one leads back next door. */
const NAV_ZIWEI = [
  { to: "/ziwei", hanzi: "盤", english: "Palaces", end: false },
  { to: "/desk", hanzi: "案", english: "Desk", end: false },
  { to: "/", hanzi: "八字", english: "BaZi", end: true },
];

export type House = "bazi" | "ziwei";

function Lintel({ paper, house }: { paper: boolean; house: House }) {
  const zh = useZh();
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const navId = useId();
  const ziwei = house === "ziwei";
  const returnLabel = ziwei
    ? (zh ? "紫微斗數，回盤" : "Zi Wei Dou Shu, to the palaces")
    : (zh ? "八字書院，回門" : "The Eight Characters Academy, to the Gate");
  const nav = ziwei ? NAV_ZIWEI : NAV;

  useEffect(() => {
    if (!open) return;
    function dismiss(e: PointerEvent) {
      if (e.target instanceof Node && !bar.current?.contains(e.target)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    const wide = matchMedia("(min-width: 820px)");
    const resize = () => { if (wide.matches) setOpen(false); };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    wide.addEventListener("change", resize);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
      wide.removeEventListener("change", resize);
    };
  }, [open]);

  return (
    <header ref={bar} data-lintel className="sticky top-0 z-40 border-b indent-0"
      style={{ background: "rgba(var(--bgr),.97)", borderColor: "rgba(var(--ac2r),.3)" }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <div className="relative mx-auto flex h-[44px] max-w-6xl items-center gap-1 whitespace-nowrap px-3 min-[820px]:h-14 min-[820px]:gap-2 min-[820px]:px-10">
        <ReturnLink dim="rgba(var(--txr),.75)" />
        <Link to={ziwei ? "/ziwei" : "/"} aria-label={returnLabel} onClick={() => setOpen(false)}
          className="flex min-h-[44px] min-w-[44px] items-center gap-2">
          <span className="hidden min-[820px]:inline-flex"><Seal char={ziwei ? "紫" : "書"} size={28} dark={paper} /></span>
          <span className="truncate font-gloss text-[13px] font-semibold uppercase tracking-[0.08em]" title={returnLabel}>
            {ziwei ? (zh ? "紫微斗數" : "Zi Wei Dou Shu") : zh ? "八字書院" : "Eight Characters Academy"}
          </span>
        </Link>
        <button type="button" ref={toggle} aria-controls={navId} aria-expanded={open}
          onClick={() => setOpen(value => !value)}
          className="ml-auto min-h-[44px] min-w-[44px] shrink-0 font-gloss text-sm min-[820px]:hidden">
          {zh ? "各室" : "Rooms"} <span aria-hidden>{open ? "▴" : "▾"}</span>
        </button>
        <nav id={navId} aria-label={zh ? "書院各室" : "The rooms of the house"}
          className={(open ? "grid" : "hidden") + " absolute inset-x-3 top-full grid-cols-2 border bg-[rgb(var(--bgr))] p-2 shadow-md min-[820px]:static min-[820px]:ml-auto min-[820px]:flex min-[820px]:shrink-0 min-[820px]:items-center min-[820px]:border-0 min-[820px]:bg-transparent min-[820px]:p-0 min-[820px]:shadow-none"}>
          {nav.map(n => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
              className={({isActive}) => "flex min-h-[44px] min-w-[44px] items-center justify-center px-2 font-gloss text-[13px] hover:text-gilt " +
                (isActive ? "text-gilt underline underline-offset-4" : "")}>
              {zh ? n.hanzi : n.english}
            </NavLink>
          ))}
          <button type="button" data-lang-switch data-lang-soon={ZH_OPEN ? undefined : true}
            lang={zh ? "en" : "zh-Hant"} aria-disabled={!ZH_OPEN}
            aria-label={ZH_OPEN ? undefined : "Chinese, coming soon"}
            onClick={ZH_OPEN ? () => { setLang(zh ? "en" : "zh"); setOpen(false); } : undefined}
            className="min-h-[44px] min-w-[44px] px-2 text-sm">
            {ZH_OPEN ? (zh ? "English" : "中文") : `中文 · ${ZH_SOON}`}
          </button>
        </nav>
      </div>
    </header>
  );
}

/**
 * The shell of the house. One breakpoint, at 820px, as the law of the parent
 * house requires: beneath it the plaque folds into the lintel, above it the
 * plaque hangs at the right edge as it would on a wooden hall.
 */
export function Shell({ children, paper = false, plaque = true, house = "bazi" }: { children: ReactNode; paper?: boolean; plaque?: boolean; house?: House }) {
  const zh = useZh();
  useLangAttr();
  useEffect(runArrival, []);
  return (
    <div data-house={house} className="min-h-dvh wrap-anywhere" style={{ background: "transparent", color: "var(--tx)" }}>
      <Lintel paper={paper} house={house} />

      {/* 牌匾 The name plaque, hanging at the right edge above 820px */}
      {plaque && <div
        aria-hidden
        className="fixed right-0 top-1/3 z-30 hidden min-[820px]:flex vertical-rl items-center border pl-2 pr-2 pt-6 pb-6"
        style={{
          writingMode: "vertical-rl",
          background: "rgba(var(--sfr),.84)",
          borderColor: "rgba(var(--ac2r),.55)",
          color: "var(--paper)",
          letterSpacing: "0.55em",
        }}
      >
        <span className={zh ? "font-han text-[20px] font-bold" : "font-gloss text-[14px] font-semibold uppercase"}>{house === "ziwei" ? (zh ? "紫微斗數" : "Zi Wei Dou Shu") : zh ? "八字書院" : "The Eight Characters Academy"}</span>
      </div>}

      <main className="mx-auto w-full max-w-6xl px-5 min-[820px]:px-10">{children}</main>

      <footer className="mx-auto mt-24 max-w-6xl px-5 pb-14 min-[820px]:px-10">
        <div className="mb-3 flex flex-wrap gap-6 font-gloss">
          <Link className="inline-flex min-h-[44px] min-w-[44px] items-center" to="/glossary">{zh ? "典" : "Glossary"}</Link>
          <Link className="inline-flex min-h-[44px] min-w-[44px] items-center" to="/journey">{zh ? "行" : "Journey"}</Link>
        </div>
        <div className="mt-8 flex flex-col gap-2 min-[820px]:flex-row min-[820px]:items-end min-[820px]:justify-between">
          <p className={(zh ? "font-han tracking-[0.35em]" : "font-gloss italic") + " text-[13px]"} style={{ color: "rgba(var(--txr),.66)" }}>
            {zh ? "一命二運三風水，四積陰德五讀書" : "First the life you are given, second its seasons, third the lie of the land, fourth quiet kindness, fifth study."}
          </p>
          <p className="font-gloss text-[13px]" style={{ color: "rgba(var(--txr),.66)" }}>
            {zh ? "inCommon 之一支。" : "A branch of inCommon."}
          </p>
        </div>
      </footer>
    </div>
  );
}
