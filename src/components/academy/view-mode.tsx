import { setChartPrefs, useChartPrefs } from "@/lib/prefs";

export function ViewMode() {
  const { mode } = useChartPrefs();
  return (
    <div
      role="group"
      aria-label="Reading view"
      className="flex max-w-full flex-wrap gap-1"
    >
      {(["reader", "practitioner"] as const).map(value => (
        <button
          key={value}
          type="button"
          className="min-h-[44px] min-w-[44px] border px-3 text-sm aria-pressed:border-current aria-pressed:font-bold"
          aria-pressed={mode === value}
          onClick={() => setChartPrefs({ mode: value })}
        >
          {value === "reader" ? "讀 Reader" : "師 Practitioner"}
        </button>
      ))}
    </div>
  );
}
