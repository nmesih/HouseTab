import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iPhone ana ekran ikonu (iOS köşeleri kendisi yuvarlar). */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#2f6b57" }}>
        <svg width="180" height="180" viewBox="0 0 32 32">
          <path d="M8 15.5 16 9l8 6.5V23a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
          <path d="M14 24v-4.5a2 2 0 0 1 4 0V24" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    size
  );
}
