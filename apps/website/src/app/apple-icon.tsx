import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b0f1a" }}>
        <svg width="120" height="120" viewBox="0 0 32 32">
          <path d="M6.37 13.3 A10 10 0 0 1 25.63 13.3" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M6.37 18.7 A10 10 0 0 0 25.63 18.7" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M2.5 16 H29.5" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="16" cy="16" r="3.4" fill="#7c6cff" stroke="#0b0f1a" strokeWidth="1.6" />
        </svg>
      </div>
    ),
    size,
  );
}
