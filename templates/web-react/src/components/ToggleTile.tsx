import { useState } from "react";

interface ToggleTileProps {
  label: string;
  icon: "airdrop" | "focus";
}

export default function ToggleTile({ label, icon }: ToggleTileProps) {
  const [toggled, setToggled] = useState(false);

  return (
    <button className="qt-btn" onClick={() => setToggled(!toggled)}>
      {icon === "airdrop" ? (
        <span className={"qt-circle " + (toggled ? "bg-white/15" : "bg-[#0a84ff]")}>
          <svg viewBox="0 0 24 24" width="19" height="19">
            <path
              d="M12 4C7.6 4 4 7.6 4 12C4 14.5 5.1 16.7 7 18.2L8.4 16.6C7 15.5 6.1 13.8 6.1 12C6.1 8.7 8.7 6.1 12 6.1C15.3 6.1 17.9 8.7 17.9 12C17.9 13.8 17 15.5 15.6 16.6L17 18.2C18.9 16.7 20 14.5 20 12C20 7.6 16.4 4 12 4Z"
              fill="currentColor"
            />
            <path
              d="M12 8.2C9.9 8.2 8.2 9.9 8.2 12C8.2 13.3 8.9 14.5 9.9 15.2L11.2 13.5C10.7 13.1 10.3 12.6 10.3 12C10.3 11.1 11.1 10.3 12 10.3C12.9 10.3 13.7 11.1 13.7 12C13.7 12.6 13.3 13.1 12.8 13.5L14.1 15.2C15.1 14.5 15.8 13.3 15.8 12C15.8 9.9 14.1 8.2 12 8.2Z"
              fill="currentColor"
            />
            <circle cx="12" cy="18.2" r="2.2" fill="currentColor" />
          </svg>
        </span>
      ) : (
        <span className={"qt-circle " + (toggled ? "bg-[#6366f1]" : "bg-white/15")}>
          <svg viewBox="0 0 24 24" width="18" height="18">
            <path
              d="M14.5 3.6C10.1 4.4 6.8 8.3 6.8 12.9C6.8 17.9 10.9 21.6 15.9 21.2C17.9 21 19.6 20.1 20.9 18.7C16.2 19 12.2 15.2 12.2 10.4C12.2 7.7 13.1 5.4 14.5 3.6Z"
              fill="currentColor"
            />
          </svg>
        </span>
      )}
      <span className="qt-label">{label}</span>
    </button>
  );
}
