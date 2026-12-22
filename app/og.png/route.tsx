import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/config";

/** Preview image shown when a page is shared on WhatsApp or social media. */
export function GET() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#0b211b",
        color: "#e6f1ec",
      }}
    >
      <div style={{ fontSize: 40 }}>{siteConfig.name}</div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          borderLeft: "10px solid #f0b34a",
          paddingLeft: 36,
          fontSize: 64,
        }}
      >
        <div>if name == &quot;Sara&quot;</div>
        <div style={{ color: "#f0b34a", fontSize: 44, marginTop: 20 }}>
          SyntaxError: expected &apos;:&apos;
        </div>
      </div>
      <div style={{ fontSize: 52 }}>Python · Data · Machine learning</div>
    </div>,
    { width: 1200, height: 630 },
  );
}
