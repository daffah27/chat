import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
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
          background: "linear-gradient(135deg, #06cf9c 0%, #008f72 100%)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "74%",
            height: "56%",
            background: "#ffffff",
            borderRadius: "22px",
          }}
        >
          <span
            style={{
              fontSize: 38,
              fontWeight: 900,
              letterSpacing: "1.5px",
              color: "#008f72",
            }}
          >
            CHAT
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
