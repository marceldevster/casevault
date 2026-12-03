import { ImageResponse } from "next/og"

export const alt = "CaseVault: real-world cases"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function Image() {
    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#233D4C",
                    color: "#f5f5f5",
                }}
            >
                <div style={{ display: "flex", fontSize: 128, fontWeight: 700 }}>
                    Case<span style={{ color: "#F97316" }}>Vault</span>
                </div>
                <div style={{ display: "flex", fontSize: 40, marginTop: 24, color: "#55fff6" }}>
                    Organize, share and discover real-world cases
                </div>
            </div>
        ),
        { ...size }
    )
}