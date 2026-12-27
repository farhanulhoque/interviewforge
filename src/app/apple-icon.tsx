import { ImageResponse } from "next/og";

/** Home-screen icon for iPhone and iPad. */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #ff8a3d, #d9480f)",
        }}
      >
        <svg width="120" height="120" viewBox="0 0 32 32">
          <path
            d="M9 10.5c0-1.4 1.1-2.5 2.5-2.5h9c1.4 0 2.5 1.1 2.5 2.5v7c0 1.4-1.1 2.5-2.5 2.5h-5.2L11 23.6V20c-1.1 0-2-.9-2-2v-7.5Z"
            fill="#fff"
          />
          <path d="M16.6 10.4 13.4 15h2.6l-.9 3.6 3.4-4.8h-2.7l.8-3.4Z" fill="#d9480f" />
        </svg>
      </div>
    ),
    size
  );
}
