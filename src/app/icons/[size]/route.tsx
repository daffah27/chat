import { ImageResponse } from "next/og";

export async function GET(
  _request: Request,
  context: { params: Promise<{ size: string }> }
) {
  const { size: rawSize } = await context.params;
  const dim = rawSize === "192" ? 192 : 512;
  const fontSize = dim === 192 ? 40 : 108;
  const radius = dim === 192 ? 22 : 54;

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
            borderRadius: `${radius}px`,
            boxShadow: "0 12px 30px rgba(0, 0, 0, 0.14)",
          }}
        >
          <span
            style={{
              fontSize,
              fontWeight: 900,
              letterSpacing: dim === 192 ? "1.5px" : "4px",
              color: "#008f72",
            }}
          >
            CHAT
          </span>
        </div>
      </div>
    ),
    { width: dim, height: dim }
  );
}
