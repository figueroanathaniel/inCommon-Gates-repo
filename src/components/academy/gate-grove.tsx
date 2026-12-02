import { useId, useState, type CSSProperties } from "react";
import bamboo from "@/assets/gate-bamboo.webp";
import bambooSmall from "@/assets/gate-bamboo-small.webp";

// The brush paths follow the joints in the original painting, in a 280 × 420
// study. Only ink underneath each stroke is revealed.
const shoots = [
  { path: "M9 425 Q10 321 26 238 T44 133 Q59 65 86 23", width: 21, start: 0, duration: 1140 },
  { path: "M19 425 Q23 346 35 300 Q44 257 55 231", width: 16, start: 120, duration: 540 },
  { path: "M6 424 Q5 326 8 260 T13 174 Q13 145 31 117", width: 12, start: 170, duration: 790 },
  { path: "M37 291 Q44 255 62 229 Q82 210 109 193 T155 174", width: 19, start: 460, duration: 580 },
  { path: "M43 264 Q47 227 65 207 Q77 193 97 192", width: 14, start: 530, duration: 400 },
  { path: "M38 151 Q55 124 82 119 T115 111", width: 16, start: 740, duration: 430 },
  { path: "M29 120 Q42 99 70 95", width: 10, start: 840, duration: 280 },
  { path: "M45 139 Q79 82 128 62 Q155 42 178 37 T215 31", width: 16, start: 810, duration: 660 },
  { path: "M72 52 Q84 25 106 18 T141 7", width: 14, start: 960, duration: 400 },
];

// Each fan opens at its own node after the supporting stem reaches it.
const fans = [
  { x: 85, y: 231, rx: 59, ry: 57, start: 740 },
  { x: 155, y: 172, rx: 92, ry: 60, start: 1010 },
  { x: 48, y: 119, rx: 65, ry: 45, start: 1100 },
  { x: 89, y: 24, rx: 64, ry: 47, start: 1290 },
  { x: 176, y: 37, rx: 68, ry: 87, start: 1400 },
  { x: 212, y: 30, rx: 62, ry: 52, start: 1560 },
];

const layers = [
  { name: "far", delay: 0 },
  { name: "young", delay: 340 },
  { name: "near", delay: 100 },
];

export function GateGrove() {
  const id = useId();
  const [painted, setPainted] = useState(false);
  return (
    <div className="gate-bamboo" aria-hidden="true" data-painted={painted ? "" : undefined}>
      <svg className="grove-masks" width="0" height="0" focusable="false">
        <defs>
          {layers.map(({ name, delay }) => (
            <mask key={name} id={id + name} x="0" y="0" width="1" height="1"
              maskUnits="objectBoundingBox" maskContentUnits="objectBoundingBox">
              <g transform="scale(.003571429 .002380952)" fill="white" stroke="white">
                {shoots.map(({ path, width, start, duration }) => (
                  <path key={path} className="grove-stroke" d={path} pathLength="1" fill="none"
                    strokeWidth={width} strokeLinecap="round" style={{ animationDelay: delay + start + "ms", animationDuration: duration + "ms" }} />
                ))}
                {fans.map(({ x, y, rx, ry, start }) => (
                  <g key={x} transform={`translate(${x} ${y})`}>
                    <ellipse className="grove-fan" rx={rx} ry={ry} style={{ animationDelay: delay + start + "ms" }} />
                  </g>
                ))}
                <rect className="grove-finish" width="280" height="420" style={{ animationDelay: delay + 1950 + "ms" }} />
              </g>
            </mask>
          ))}
        </defs>
      </svg>
      {layers.map(({ name }) => (
        <img key={name} className={`grove-plant grove-${name}`} alt="" width={720} height={1080}
          src={bamboo} srcSet={`${bambooSmall} 360w, ${bamboo} 720w`} sizes="min(35vw, 400px)"
          fetchPriority="high" style={{ "--growth-mask": `url("#${id + name}")` } as CSSProperties}
          onLoad={name === "near" ? () => setPainted(true) : undefined} />
      ))}
    </div>
  );
}
