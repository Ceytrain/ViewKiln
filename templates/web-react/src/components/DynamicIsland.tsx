import { useState } from "react";

interface DynamicIslandProps {
  brand: string;
  scene: string;
}

export default function DynamicIsland({ brand, scene }: DynamicIslandProps) {
  const [expanded, setExpanded] = useState(false);
  const [live, setLive] = useState(false);

  return (
    <div className="island-host">
      <button
        className={
          "island-pill " +
          (expanded ? "-translate-y-[80px] opacity-0" : "translate-y-[0px] opacity-100")
        }
        onClick={() => setExpanded(true)}
      >
        <div className="island-left">
          <svg viewBox="0 0 24 24" width="16" height="16">
            <path d="M3.5 5H8L12 14.8L16 5H20.5L13.8 20H10.2L3.5 5Z" fill="#38bdf8" />
            <path d="M9.4 5H14.6L12 10.6L9.4 5Z" fill="#ffffff" />
          </svg>
          <span className="island-brand">{brand}</span>
          <span className="island-sep" />
          <span className="island-tag">{scene}</span>
        </div>
        {!live && <span className="island-dot-idle" />}
        {live && <span className="island-dot-live" />}
      </button>

      <div
        className={
          "island-sheet " +
          (expanded
            ? "translate-y-[0px] opacity-100"
            : "-translate-y-[160px] opacity-0")
        }
      >
        <div className="island-art-badge">
          <svg viewBox="0 0 24 24" width="24" height="24">
            <path d="M3.5 5H8L12 14.8L16 5H20.5L13.8 20H10.2L3.5 5Z" fill="#ffffff" />
          </svg>
        </div>

        <div className="island-meta">
          <span className="island-title">Spatial Glass</span>
          <span className="island-sub">Edit src/App</span>
        </div>

        <div className="island-actions">
          <button className="island-play" onClick={() => setLive(!live)}>
            <span className="play-box-sm">
              {!live && (
                <svg viewBox="0 0 24 24" width="18" height="18" className="icon-abs">
                  <path d="M8 5.5L19 12L8 18.5V5.5Z" fill="currentColor" />
                </svg>
              )}
              {live && (
                <svg viewBox="0 0 24 24" width="18" height="18" className="icon-abs">
                  <rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
                  <rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
                </svg>
              )}
            </span>
          </button>
          <button className="island-close" onClick={() => setExpanded(false)}>
            ×
          </button>
        </div>
      </div>
    </div>
  );
}
