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
          background: "#EDE8DD",
          borderRadius: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            width: 6,
            height: 40,
            background: "#2B2E3A",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 8,
              left: 6,
              width: 14,
              height: 5,
              background: "#2F5233",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 20,
              left: 6,
              width: 14,
              height: 5,
              background: "#E8A33D",
            }}
          />
        </div>
      </div>
    ),
    size
  );
}
