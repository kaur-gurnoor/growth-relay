import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#2B2E3A",
          borderRadius: 16,
        }}
      >
        <div style={{ display: "flex", width: 5, height: 42, background: "#EDE8DD", position: "relative" }}>
          <div style={{ position: "absolute", top: 6, left: 5, width: 15, height: 5, background: "#E8A33D" }} />
          <div style={{ position: "absolute", top: 18, left: 5, width: 12, height: 5, background: "#2F5233" }} />
          <div style={{ position: "absolute", top: 30, left: 5, width: 9, height: 5, background: "#C1435C" }} />
        </div>
      </div>
    ),
    size
  );
}
