export type BirthClock =
  | { kind: "unknown" }
  | { kind: "range"; start: number; end: number }
  | { kind: "exact"; minute: number; offset: number };

export const GAP = "The clock skipped this time. Check the birth time or enter a range.";
export const FOLD = "This time occurred twice. Choose its UTC offset.";
export const INVALID = "Check the birth date and time range.";
const MINUTE = 60_000;

export function civilDay(year: number, month: number, day: number) {
  const start = Date.UTC(year, month - 1, day);
  const d = new Date(start);
  if (d.getUTCFullYear() !== year || d.getUTCMonth() + 1 !== month || d.getUTCDate() !== day) throw Error(INVALID);
  return start;
}

// Return UTC offsets in seconds, including historical offsets with a seconds component.
export function dayResolver(zone: string, start: number) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric",
  });
  function offsetAt(utc: number) {
    const parts = Object.fromEntries(fmt.formatToParts(utc).map(p => [p.type, Number(p.value)]));
    return (Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - utc) / 1000;
  }
  // Cover the civil date and the following date for a range that crosses midnight.
  const nearby = new Set<number>();
  for (let h = -24; h <= 72; h += 6) nearby.add(offsetAt(start + h * 60 * MINUTE));
  return (minute: number) => {
    const wall = start + minute * MINUTE;
    return [...nearby].filter(offset => offsetAt(wall - offset * 1000) === offset).sort((a, b) => b - a);
  };
}

export function utcFor(zone: string, y: number, mo: number, d: number, h: number, mi: number, offset?: number) {
  if (!Number.isInteger(h) || h < 0 || h > 23 || !Number.isInteger(mi) || mi < 0 || mi > 59) throw Error(INVALID);
  const start = civilDay(y, mo, d);
  const minute = h * 60 + mi;
  const options = dayResolver(zone, start)(minute);
  if (!options.length) throw Error(GAP);
  const selected = offset ?? (options.length === 1 ? options[0] : undefined);
  if (selected == null || !options.includes(selected)) throw Error(FOLD);
  return start + minute * MINUTE - selected * 1000;
}

const pad = (n: number) => String(n).padStart(2, "0");
export function clockText(minute: number) {
  return pad(Math.floor(minute / 60) % 24) + ":" + pad(minute % 60);
}
export function offsetText(offset: number) {
  const n = Math.abs(offset);
  return "UTC" + (offset < 0 ? "−" : "+") + pad(Math.floor(n / 3600)) + ":" + pad(Math.floor(n / 60) % 60) +
    (n % 60 ? ":" + pad(n % 60) : "");
}
