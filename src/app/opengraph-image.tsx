import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

/** The preview image shown when a link to the site is shared. */
export const alt = `${SITE.name}: ${SITE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "radial-gradient(circle at 100% 0%, #6b2a0c 0%, #17130f 55%)",
          color: "#f8efe4",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              background: "linear-gradient(135deg, #ff8a3d, #d9480f)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="44" height="44" viewBox="0 0 32 32">
              <path
                d="M9 10.5c0-1.4 1.1-2.5 2.5-2.5h9c1.4 0 2.5 1.1 2.5 2.5v7c0 1.4-1.1 2.5-2.5 2.5h-5.2L11 23.6V20c-1.1 0-2-.9-2-2v-7.5Z"
                fill="#fff"
              />
              <path d="M16.6 10.4 13.4 15h2.6l-.9 3.6 3.4-4.8h-2.7l.8-3.4Z" fill="#d9480f" />
            </svg>
          </div>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 800, letterSpacing: -1 }}>
            Interview<span style={{ color: "#ff7232" }}>Forge</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 800, lineHeight: 1, letterSpacing: -3 }}>
            Practise out loud.
          </div>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 400, fontStyle: "italic", lineHeight: 1, color: "#ff7232", letterSpacing: -2 }}>
            Hear the truth.
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#a99a89", maxWidth: 900, lineHeight: 1.35, marginTop: 8 }}>
            Mock interviews with rubric-based feedback and the follow-up a real interviewer would ask next.
          </div>
        </div>
      </div>
    ),
    size
  );
}
