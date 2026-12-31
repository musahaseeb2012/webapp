import { ImageResponse } from "next/og";
import { renderCarArt } from "@/lib/car-art";
import { site } from "@/lib/site";

export const alt = site.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const art = `data:image/svg+xml;base64,${Buffer.from(renderCarArt({ body: "coupe", paint: "#c2461f" })).toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", overflow: "hidden", background: "#0f1214", color: "#eceeed" }}>
        { }
        <img src={art} width={1200} height={675} alt="" style={{ position: "absolute", top: 0, left: 0 }} />
        <div style={{ position: "absolute", top: 48, left: 60, fontSize: 68, fontWeight: 700, letterSpacing: -2 }}>{site.name}</div>
        <div style={{ position: "absolute", bottom: 44, left: 60, fontSize: 34 }}>Used car buying guides and DIY maintenance</div>
      </div>
    ),
    size,
  );
}
