import { useRef, type MouseEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";

const NEON = "#2fff8f";
const INK = "#141418";
const LACQUER = "#0b0910"; // the house ground the neon gives way to
const R = 6.5; // ring radius in the mark's 22 unit box
const C1 = { x: 8, y: 11 };
const C2 = { x: 14, y: 11 };
const LENS = "M11 5.234 A6.5 6.5 0 0 1 11 16.766 A6.5 6.5 0 0 1 11 5.234 Z";

const still = () =>
  typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Mark() {
  return (
    <svg data-brand-mark width="22" height="22" viewBox="0 0 22 22" aria-hidden className="shrink-0" style={{ overflow: "visible" }}>
      <path data-brand-lens d={LENS} fill="#ffffff" fillOpacity={0.55} />
      <circle cx={C1.x} cy={C1.y} r={R} fill="none" stroke={INK} strokeWidth={1.7} />
      <circle cx={C2.x} cy={C2.y} r={R} fill="none" stroke={INK} strokeWidth={1.7} />
    </svg>
  );
}

export function BrandDoor({ to, children }: { to: string; children: ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const navigate = useNavigate();
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (still()) return; // the Link navigates as it always did
    e.preventDefault();
    const mk = ref.current!.querySelector("[data-brand-mark]")!.getBoundingClientRect();
    const cx = mk.left + mk.width / 2, cy = mk.top + mk.height / 2;
    const far = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy));

    ref.current!.querySelector("[data-brand-lens]")?.animate(
      [{ fillOpacity: 0.55 }, { fillOpacity: 1 }],
      { duration: 160, fill: "forwards" },
    );

    // The glow runs ahead; the neon follows it out and becomes the room.
    const glow = document.createElement("div");
    glow.setAttribute("aria-hidden", "true");
    glow.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:${far * 2.6}px;height:${far * 2.6}px;margin:${-far * 1.3}px 0 0 ${-far * 1.3}px;border-radius:50%;pointer-events:none;z-index:9998;background:radial-gradient(circle,rgba(255,255,255,.95) 0%,rgba(182,255,214,.85) 14%,rgba(47,255,143,.55) 34%,rgba(47,255,143,0) 62%);transform:scale(.01)`;
    const veil = document.createElement("div");
    veil.setAttribute("aria-hidden", "true");
    veil.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:9997;background:${NEON}`;
    document.body.append(veil, glow);

    glow.animate([{ transform: "scale(.01)" }, { transform: "scale(1)", offset: 0.75 }, { transform: "scale(1.15)", opacity: 0 }], {
      duration: 900,
      easing: "cubic-bezier(.5,0,.3,1)",
      fill: "forwards",
    }).onfinish = () => glow.remove();
    veil.animate(
      [
        { clipPath: `circle(0px at ${cx}px ${cy}px)`, background: NEON },
        { clipPath: `circle(${far + 4}px at ${cx}px ${cy}px)`, background: NEON, offset: 0.37 },
        { clipPath: `circle(${far + 4}px at ${cx}px ${cy}px)`, background: NEON, offset: 0.47 },
        { clipPath: `circle(${far + 4}px at ${cx}px ${cy}px)`, background: LACQUER, opacity: 1, offset: 0.73 },
        { clipPath: `circle(${far + 4}px at ${cx}px ${cy}px)`, background: LACQUER, opacity: 0 },
      ],
      { duration: 1500, easing: "cubic-bezier(.4,0,.3,1)", fill: "forwards" },
    ).onfinish = () => veil.remove();
    // Into the hall once the neon has the whole screen.
    window.setTimeout(() => {
      navigate(to);
      window.scrollTo(0, 0);
    }, 560);
  };

  return (
    <Link
      ref={ref}
      to={to}
      onClick={onClick}
      data-brand-door
      className="font-gloss relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-3 px-7 text-[15px] uppercase tracking-[0.14em] transition-[filter] duration-200 hover:brightness-[.88]"
      style={{ color: INK }}
    >
      <span data-brand-fill aria-hidden className="absolute inset-0" style={{ background: NEON }} />
      <span data-brand-face className="relative inline-flex items-center gap-3">
        <Mark />
        {children}
      </span>
    </Link>
  );
}
