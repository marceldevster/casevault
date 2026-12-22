import { unstable_cache } from "next/cache"

const toIso = (ts) => (ts?.toDate ? ts.toDate().toISOString() : null)

const slim = (d) => {
    const x = d.data()
    return {
        id: d.id,
        title: x.title || "",
        description: String(x.description || "").slice(0, 400),
        category: x.category || "",
        author: x.author || "Anonymous",
        avatar: x.image || "",
        cover: Array.isArray(x.images) && x.images[0] ? x.images[0] : "",
        likesCount: x.likesCount || 0,
        commentsCount: x.commentsCount || 0,
        createdAt: toIso(x.createdAt),
        privacy: x.privacy || "",
    }
}

// loaded inside the functions, so a missing setting can't break the build
const getDb = async () => (await import("@/lib/firebaseAdmin")).adminDb

const visible = (list, n) => list.filter((c) => c.privacy !== "private").slice(0, n)

export const getLatestCases = unstable_cache(
    async () => {
        try {
            const db = await getDb()
            const snap = await db.collection("cases").orderBy("createdAt", "desc").limit(12).get()
            return visible(snap.docs.map(slim), 6)
        } catch (error) {
            console.error("getLatestCases:", error)
            return []
        }
    },
    ["home-latest-cases"],
    { revalidate: 600 }
)

export const getPopularCases = unstable_cache(
    async () => {
        try {
            const db = await getDb()
            const snap = await db.collection("cases").orderBy("likesCount", "desc").limit(10).get()
            return visible(snap.docs.map(slim), 5)
        } catch (error) {
            console.error("getPopularCases:", error)
            return []
        }
    },
    ["home-popular-cases"],
    { revalidate: 600 }
)

export const getCounts = unstable_cache(
    async () => {
        try {
            const db = await getDb()
            const [cases, members] = await Promise.all([
                db.collection("cases").count().get(),
                db.collection("users").count().get(),
            ])
            return { cases: cases.data().count, members: members.data().count }
        } catch (error) {
            console.error("getCounts:", error)
            return { cases: 0, members: 0 }
        }
    },
    ["home-counts"],
    { revalidate: 600 }
)