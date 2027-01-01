import { describe, mediaClock, type PilotWindow } from "@/lib/landing/moments";

/** Flat pitch in the data's own 105 x 68 m coordinates. Both teams attack to the right. */
export function PitchSvg({ window: w, steps, className }: { window: PilotWindow; steps?: number; className?: string }) {
  const shown = w.events.slice(0, steps ?? w.events.length);
  const y = (v: number) => 68 - v;
  return (
    <svg
      className={className}
      viewBox="-4 -4 114 76"
      role="img"
      aria-label={`${w.title}, ${mediaClock(w.startMs)} to ${mediaClock(w.endMs)}. ${shown.map(describe).join(". ")}`}
    >
      <rect x="-4" y="-4" width="114" height="76" fill="#101510" />
      <rect x="0" y="0" width="105" height="68" fill="#15301f" />
      <g fill="none" stroke="#FAF8F0" strokeOpacity="0.55" strokeWidth="0.35">
        <rect x="0" y="0" width="105" height="68" />
        <path d="M52.5 0V68" />
        <circle cx="52.5" cy="34" r="9.15" />
        <rect x="0" y="13.84" width="16.5" height="40.32" />
        <rect x="88.5" y="13.84" width="16.5" height="40.32" />
        <rect x="0" y="24.84" width="5.5" height="18.32" />
        <rect x="99.5" y="24.84" width="5.5" height="18.32" />
        <rect x="105" y="30.34" width="2" height="7.32" />
        <rect x="-2" y="30.34" width="2" height="7.32" />
      </g>
      {shown.map((e, i) => (
        <g key={e.id}>
          {e.end && (
            <path
              d={`M${e.start[0]} ${y(e.start[1])}L${e.end[0]} ${y(e.end[1])}`}
              stroke={e.type === "shot" ? "#F4C44F" : "#FAF8F0"}
              strokeWidth={e.type === "shot" ? 1.1 : 0.7}
              strokeLinecap="round"
            />
          )}
          {i === 0 ? (
            <circle cx={e.start[0]} cy={y(e.start[1])} r="2.2" fill="none" stroke="#FF746D" strokeWidth="0.8" />
          ) : (
            <path
              d={`M${e.start[0]} ${y(e.start[1]) - 1.7}l1.7 1.7l-1.7 1.7l-1.7-1.7z`}
              fill={e.type === "shot" ? "#F4C44F" : "#75D8A1"}
            />
          )}
        </g>
      ))}
      {shown[0] && (
        <text x={shown[0].start[0] - 3} y={y(shown[0].start[1]) - 3} fill="#FF746D" fontSize="3" textAnchor="end">
          origin
        </text>
      )}
    </svg>
  );
}
