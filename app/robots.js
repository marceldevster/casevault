export default function robots() {
    return {
        rules: [
            { userAgent: "*", allow: "/", disallow: ["/profile", "/writecase", "/api/"] },
        ],
        sitemap: "https://casevault-seven.vercel.app/sitemap.xml",
    }
}