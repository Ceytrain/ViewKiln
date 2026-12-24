import { useState } from "react";

interface ClimateCardProps {
  room: string;
}

export default function ClimateCard({ room }: ClimateCardProps) {
  const [temp, setTemp] = useState(22);

  return (
    <div className="glass-card tile-climate">
      <div className="tile-head">
        <div className="tile-head-left">
          <svg viewBox="0 0 24 24" width="17" height="17">
            <rect x="9.5" y="3" width="5" height="11" rx="2.5" fill="currentColor" />
            <circle cx="12" cy="17" r="4.8" fill="currentColor" />
          </svg>
          <span>Climate</span>
        </div>
        <span className="climate-tag">{room}</span>
      </div>

      <div className="climate-row">
        <button className="glass-circle-btn" onClick={() => setTemp(temp - 1)}>
          -
        </button>
        <div className="temp-readout">
          <span className="temp-num">{temp}</span>
          <span className="temp-deg">°</span>
        </div>
        <button className="glass-circle-btn" onClick={() => setTemp(temp + 1)}>
          +
        </button>
      </div>

      <span className="climate-foot">Target comfort</span>
    </div>
  );
}
