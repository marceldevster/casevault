const SITE = "https://casevault-seven.vercel.app" // change when you get a domain

// rebuilt at most every 6 hours, so it doesn't use up your daily reads
export const revalidate = 21600

export default async function sitemap() {
    const pages = ["", "/explore", "/about", "/contact", "/terms", "/privacy"].map((path) => ({
        url: `${SITE}${path}`,
        lastModified: new Date(),
    }))

    let cases = []
    try {
        const { adminDb } = await import("@/lib/firebaseAdmin")

        const snap = await adminDb
            .collection("cases")
            .orderBy("createdAt", "desc")
            .limit(200)
            .select("createdAt", "updatedAt", "privacy")
            .get()

        cases = snap.docs
            .filter((d) => d.data().privacy !== "private")
            .map((d) => {
                const data = d.data()
                return {
                    url: `${SITE}/explore/${d.id}`,
                    lastModified: (data.updatedAt || data.createdAt)?.toDate?.() || new Date(),
                }
            })
    } catch (error) {
        console.error("sitemap error:", error)
    }

    return [...pages, ...cases]
}