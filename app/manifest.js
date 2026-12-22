
export default function manifest() {
    return {
        name: "CaseVault",
        short_name: "CaseVault",
        description: "Organize, share and discover real-world cases.",
        start_url: "/explore",
        display: "standalone",
        background_color: "#233D4C",
        theme_color: "#233D4C",
        icons: [
            { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
    }
}