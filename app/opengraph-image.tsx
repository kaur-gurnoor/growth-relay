import { ImageResponse } from "next/og";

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
          background: "#EDE8DD",
          padding: 80,
        }}
      >
        <div style={{ display: "flex", width: 10, height: "100%", background: "#2B2E3A", marginRight: 64 }}>
          <div style={{ display: "flex", position: "relative", width: "100%", height: "100%" }}>
            <div style={{ position: "absolute", top: 140, left: 10, width: 40, height: 8, background: "#2F5233" }} />
            <div style={{ position: "absolute", top: 260, left: 10, width: 40, height: 8, background: "#2F5233" }} />
            <div style={{ position: "absolute", top: 360, left: 10, width: 40, height: 8, background: "#C1435C" }} />
            <div style={{ position: "absolute", top: 440, left: 10, width: 40, height: 8, background: "#E8A33D" }} />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ fontSize: 64, fontWeight: 700, color: "#2B2E3A" }}>Growth Relay</div>
          <div style={{ marginTop: 20, fontSize: 28, color: "#6B6F76", maxWidth: 760 }}>
            Two photos, real measurements, and a doorframe that tracks how fast a kid grows out of everything.
          </div>
        </div>
      </div>
    ),
    size
  );
}
