import { NextResponse } from "next/server"
import { adminAuth, adminDb } from "@/lib/firebaseAdmin"

const USERNAME_RE = /^[a-z0-9_]{3,20}$/

// the same answer for "no such user" and "wrong password"
const invalid = () =>
    NextResponse.json({ error: "invalid-credential" }, { status: 401 })

export async function POST(request) {
    try {
        const { identifier, password } = await request.json()
        const name = String(identifier || "").trim().toLowerCase()

        if (!USERNAME_RE.test(name) || !password) return invalid()

        // 1. username -> uid
        const nameSnap = await adminDb.collection("usernames").doc(name).get()
        if (!nameSnap.exists) return invalid()
        const { uid } = nameSnap.data()

        // 2. uid -> email (stays on the server)
        let email
        try {
            email = (await adminAuth.getUser(uid)).email
        } catch {
            return invalid()
        }

        // 3. let Google check the password
        const res = await fetch(
            `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${process.env.FIREBASE_WEB_API_KEY}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password, returnSecureToken: true }),
            }
        )

        if (!res.ok) {
            const data = await res.json().catch(() => ({}))
            if (String(data?.error?.message || "").includes("TOO_MANY_ATTEMPTS")) {
                return NextResponse.json({ error: "too-many-requests" }, { status: 429 })
            }
            return invalid()
        }

        // 4. hand the browser a one-time sign-in token
        const token = await adminAuth.createCustomToken(uid)
        return NextResponse.json({ token })
    } catch (error) {
        console.error("login route error:", error)
        return NextResponse.json({ error: "server-error" }, { status: 500 })
    }
}