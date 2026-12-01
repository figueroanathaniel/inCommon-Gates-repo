import { useState } from "react";
import { deviceZone } from "@/lib/zones";
import { isZone } from "@/lib/cast";
import type { BirthRecord } from "@contracts/bazi";

export function SessionCast({ onCast }: { onCast: (r: BirthRecord) => void }) {
  const [date, setDate] = useState(""),
    [time, setTime] = useState(""),
    [zone, setZone] = useState(deviceZone);
  const [sex, setSex] = useState(""),
    [untimed, setUntimed] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      className="alm-form"
      onSubmit={e => {
        e.preventDefault();
        try {
          if (!isZone(zone))
            throw Error("Enter an IANA time zone such as America/New_York.");
          const common = {
            date,
            tz: zone,
            sex: sex === "m" || sex === "f" ? sex : undefined,
            solarTime: "civil",
            ziConvention: "whole",
          } as const;
          onCast(
            untimed
              ? { ...common, untimed: true }
              : { ...common, untimed: false, time }
          );
          setError("");
        } catch (e) {
          setError(e instanceof Error ? e.message : "Check the birth details.");
        }
      }}
    >
      <label>
        Birth date
        <input
          required
          type="date"
          min="1800-01-01"
          max="2200-12-31"
          value={date}
          onChange={e => setDate(e.target.value)}
        />
      </label>
      <label>
        Birth time
        <input
          required={!untimed}
          disabled={untimed}
          type="time"
          value={time}
          onChange={e => setTime(e.target.value)}
        />
      </label>
      <label>
        Birth time zone
        <input required value={zone} onChange={e => setZone(e.target.value)} />
      </label>
      <label>
        Decade direction
        <select value={sex} onChange={e => setSex(e.target.value)}>
          <option value="">Leave sex unspecified</option>
          <option value="m">Male birth</option>
          <option value="f">Female birth</option>
        </select>
      </label>
      <label className="alm-check">
        <input
          type="checkbox"
          checked={untimed}
          onChange={e => setUntimed(e.target.checked)}
        />
        Birth time unknown
      </label>
      <button className="alm-jade" type="submit">
        Cast for this visit
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
