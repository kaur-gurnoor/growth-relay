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
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 140,
            height: 140,
            background: "#2B2E3A",
            borderRadius: 28,
            marginRight: 64,
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", width: 10, height: 88, background: "#EDE8DD", position: "relative" }}>
            <div style={{ position: "absolute", top: 12, left: 10, width: 30, height: 10, background: "#E8A33D" }} />
            <div style={{ position: "absolute", top: 38, left: 10, width: 24, height: 10, background: "#2F5233" }} />
            <div style={{ position: "absolute", top: 64, left: 10, width: 18, height: 10, background: "#C1435C" }} />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ fontSize: 64, fontWeight: 700, color: "#2B2E3A" }}>Growth Relay</div>
          <div style={{ marginTop: 20, fontSize: 28, color: "#6B6F76", maxWidth: 760 }}>
            Track a kid&apos;s growth with two photos, and pass outgrown clothes on to the family that needs them next.
          </div>
        </div>
      </div>
    ),
    size
  );
}
