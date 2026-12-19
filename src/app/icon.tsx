import { ImageResponse } from "next/og";

export const size = {
  width: 512,
  height: 512,
};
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
          background: "linear-gradient(135deg, #06cf9c 0%, #008f72 100%)",
          borderRadius: "22%",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: "74%",
            height: "56%",
            background: "#ffffff",
            borderRadius: "54px",
            boxShadow: "0 18px 40px rgba(0, 0, 0, 0.16)",
            position: "relative",
          }}
        >
          <span
            style={{
              fontSize: 108,
              fontWeight: 900,
              letterSpacing: "4px",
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
