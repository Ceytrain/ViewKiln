import { useState } from "react";

interface LiquidSliderProps {
  label: string;
  hint: string;
  icon: "display" | "sound";
  defaultValue: number;
}

export default function LiquidSlider({
  label,
  hint,
  icon,
  defaultValue,
}: LiquidSliderProps) {
  const [level, setLevel] = useState(defaultValue);

  return (
    <div className="glass-card tile-slider">
      <div className="tile-head">
        <div className="tile-head-left">
          {icon === "display" ? (
            <svg viewBox="0 0 24 24" width="18" height="18">
              <circle cx="12" cy="12" r="4.5" fill="currentColor" />
              <rect x="11" y="2" width="2" height="3.5" rx="1" fill="currentColor" />
              <rect x="11" y="18.5" width="2" height="3.5" rx="1" fill="currentColor" />
              <rect x="2" y="11" width="3.5" height="2" rx="1" fill="currentColor" />
              <rect x="18.5" y="11" width="3.5" height="2" rx="1" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="18" height="18">
              <path d="M4 9.5H8.2L13.5 5V19L8.2 14.5H4V9.5Z" fill="currentColor" />
              <rect x="16" y="8.5" width="2" height="7" rx="1" fill="currentColor" />
              <rect x="19.5" y="6" width="2" height="12" rx="1" fill="currentColor" />
            </svg>
          )}
          <span>{label}</span>
        </div>
      </div>

      <div className="slider-val-row">
        <span className="slider-num">{level}</span>
        <span className="slider-unit">%</span>
      </div>

      <div className="liquid-capsule">
        <span className="liquid-track">
          <i
            className="liquid-fill"
            style={{ transform: "scaleX(" + Math.min(1, Math.max(0, level / 100)) + ")" }}
          />
        </span>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={level}
          onChange={(e) => setLevel(+e.target.value)}
          className="slider-hit"
        />
      </div>

      <span className="slider-hint">{hint}</span>
    </div>
  );
}
