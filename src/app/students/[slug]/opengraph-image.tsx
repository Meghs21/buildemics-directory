import { ImageResponse } from "next/og";
import { getPublicProfile } from "@/lib/directory";
import { initials } from "@/lib/profile";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Buildemics student profile";

export default async function OG({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getPublicProfile((await params).slug);
  const name = p?.name ?? "Buildemics Student";
  const meta = p ? [p.grade, p.school].filter(Boolean).join(" · ") : "";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "linear-gradient(135deg, #2F1AA3 0%, #5C1FD0 60%, #BA8CEE 100%)", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 700 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: "white", color: "#5C1FD0", display: "flex", alignItems: "center", justifyContent: "center" }}>B</div>
          Buildemics Students
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <div style={{ width: 170, height: 170, borderRadius: 40, background: "rgba(255,255,255,0.18)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 72, fontWeight: 700 }}>{initials(name)}</div>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 820 }}>
            <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.05 }}>{name}</div>
            {meta && <div style={{ fontSize: 30, opacity: 0.8, marginTop: 10 }}>{meta}</div>}
            {p?.headline && <div style={{ fontSize: 32, marginTop: 20, lineHeight: 1.3 }}>{p.headline.slice(0, 110)}</div>}
          </div>
        </div>
        <div style={{ display: "flex", gap: 12, fontSize: 24 }}>
          {p?.featured && <div style={{ background: "white", color: "#5C1FD0", padding: "8px 18px", borderRadius: 999, fontWeight: 700 }}>★ Buildemics Researcher</div>}
          {(p?.subjects ?? []).slice(0, 3).map((s) => (
            <div key={s} style={{ background: "rgba(255,255,255,0.16)", padding: "8px 18px", borderRadius: 999 }}>{s}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
