import { ImageResponse } from "next/og";

export const alt = "ThetaLayer — the accountability plane for AI agents";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const grid = "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0b0f1a", backgroundImage: grid, backgroundSize: "56px 56px", padding: "72px 80px", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="64" height="64" viewBox="0 0 32 32">
            <path d="M6.37 13.3 A10 10 0 0 1 25.63 13.3" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M6.37 18.7 A10 10 0 0 0 25.63 18.7" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M2.5 16 H29.5" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="16" cy="16" r="3.4" fill="#7c6cff" stroke="#0b0f1a" strokeWidth="1.6" />
          </svg>
          <div style={{ display: "flex", fontSize: 40, letterSpacing: -1.5 }}>
            <span style={{ fontWeight: 700 }}>Theta</span>
            <span style={{ fontWeight: 400 }}>Layer</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 22, letterSpacing: 6, color: "#a99ffb", textTransform: "uppercase" }}>Mandate · Ledger · Scorecard · Lifecycle</div>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -3, lineHeight: 1.04, marginTop: 20, maxWidth: 980 }}>The accountability plane for AI agents</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "rgba(255,255,255,0.6)" }}>
          <span>See what every agent did, what it cost, and whether it was worth it.</span>
          <span>thetalayer.io</span>
        </div>
      </div>
    ),
    size,
  );
}
