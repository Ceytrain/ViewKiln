import { useState } from "react";
import auroraNight from "./assets/aurora-night.svg";
import auroraSunset from "./assets/aurora-sunset.svg";
import prismOrb from "./assets/prism-orb.svg";
import ClimateCard from "./components/ClimateCard";
import DynamicIsland from "./components/DynamicIsland";
import LiquidSlider from "./components/LiquidSlider";
import ToggleTile from "./components/ToggleTile";
import "./glass.css";

export default function App() {
  const [warm, setWarm] = useState(false);
  const [playing, setPlaying] = useState(false);

  return (
    <main>
      <div className="bg-layer">
        <img src={auroraNight} className="bg-img" alt="Aurora backdrop" />
        {warm && <img src={auroraSunset} className="bg-img" alt="Sunset backdrop" />}
      </div>

      <section className="stage">
        <div className="col-left">
          <div className="glass-card tile-toggles">
            <div className="toggle-row">
              <ToggleTile label="AirDrop" icon="airdrop" />
              <ToggleTile label="Focus" icon="focus" />
            </div>

            <div className="toggle-row">
              <button className="qt-btn" onClick={() => setWarm(!warm)}>
                <span className={"qt-circle " + (warm ? "bg-[#f97316]" : "bg-white/15")}>
                  <svg viewBox="0 0 24 24" width="19" height="19">
                    <circle cx="12" cy="12" r="4.5" fill="currentColor" />
                    <rect x="11" y="2.5" width="2" height="3.2" rx="1" fill="currentColor" />
                    <rect x="11" y="18.3" width="2" height="3.2" rx="1" fill="currentColor" />
                    <rect x="2.5" y="11" width="3.2" height="2" rx="1" fill="currentColor" />
                    <rect x="18.3" y="11" width="3.2" height="2" rx="1" fill="currentColor" />
                  </svg>
                </span>
                <span className="qt-label">Sunset</span>
              </button>

              <button className="qt-btn" onClick={() => setPlaying(!playing)}>
                <span className={"qt-circle " + (playing ? "bg-[#ec4899]" : "bg-white/15")}>
                  <svg viewBox="0 0 24 24" width="19" height="19">
                    <path
                      d="M12 3L14.6 9.4L21 12L14.6 14.6L12 21L9.4 14.6L3 12L9.4 9.4L12 3Z"
                      fill="currentColor"
                    />
                  </svg>
                </span>
                <span className="qt-label">Motion</span>
              </button>
            </div>
          </div>

          <ClimateCard room="Studio" />
        </div>

        <div className="col-mid">
          <div className="glass-card tile-media">
            <div className="orb-frame">
              {!playing && <img src={prismOrb} className="orb-idle" alt="Spatial glass orb" />}
              {playing && <img src={prismOrb} className="orb-live" alt="Floating spatial orb" />}
            </div>

            <div className="media-copy">
              <span className="media-title">Liquid Glass</span>
              <span className="media-sub">Edit src/App</span>
            </div>

            <div className="transport">
              <button className="transport-sub" onClick={() => setWarm(!warm)}>
                <svg viewBox="0 0 24 24" width="18" height="18">
                  <path d="M18 6L9 12L18 18V6ZM6 6H8V18H6V6Z" fill="currentColor" />
                </svg>
              </button>

              <button className="transport-main" onClick={() => setPlaying(!playing)}>
                <span className="play-box-lg">
                  {!playing && (
                    <svg viewBox="0 0 24 24" width="22" height="22" className="icon-abs">
                      <path d="M8 5L19 12L8 19V5Z" fill="currentColor" />
                    </svg>
                  )}
                  {playing && (
                    <svg viewBox="0 0 24 24" width="22" height="22" className="icon-abs">
                      <rect x="6" y="5" width="4.2" height="14" rx="1.4" fill="currentColor" />
                      <rect x="13.8" y="5" width="4.2" height="14" rx="1.4" fill="currentColor" />
                    </svg>
                  )}
                </span>
              </button>

              <button className="transport-sub" onClick={() => setWarm(!warm)}>
                <svg viewBox="0 0 24 24" width="18" height="18">
                  <path d="M6 6L15 12L6 18V6ZM16 6H18V18H16V6Z" fill="currentColor" />
                </svg>
              </button>
            </div>

            <div className="media-pill-row">
              <span className="spatial-chip">
                <svg viewBox="0 0 24 24" width="13" height="13">
                  <circle cx="12" cy="12" r="4" fill="currentColor" />
                  <circle cx="4" cy="12" r="2" fill="currentColor" />
                  <circle cx="20" cy="12" r="2" fill="currentColor" />
                </svg>
                <span className="scene-label-box">
                  {!warm && <span className="scene-label-txt">Aurora Scene</span>}
                  {warm && <span className="scene-label-txt">Sunset Scene</span>}
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="col-right">
          <LiquidSlider label="Display" hint="True Tone" icon="display" defaultValue={78} />
          <LiquidSlider label="Sound" hint="Spatial Audio" icon="sound" defaultValue={64} />
        </div>
      </section>

      <DynamicIsland brand="ViewKiln" scene="Spatial" />
    </main>
  );
}
