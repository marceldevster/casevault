import { NextResponse } from "next/server"
import { createHash } from "crypto"
import { FieldValue } from "firebase-admin/firestore"
import { adminDb } from "@/lib/firebaseAdmin"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const COOLDOWN_MS = 60 * 1000

const bad = (message) =>
    NextResponse.json({ error: message }, { status: 400 })

export async function POST(request) {
    try {
        const body = await request.json()

        // hidden trap field: bots fill it in, people never see it
        if (body.website) return NextResponse.json({ ok: true })

        const name = String(body.name || "").replace(/[\r\n]+/g, " ").trim()
        const email = String(body.email || "").trim()
        const message = String(body.message || "").trim()

        if (name.length < 2 || name.length > 80) return bad("Please enter your name.")
        if (!EMAIL_RE.test(email) || email.length > 120) return bad("Please enter a valid email address.")
        if (message.length < 10 || message.length > 2000) {
            return bad("Your message should be between 10 and 2000 characters.")
        }

        // one message per minute per visitor
        const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim()
        const ipHash = createHash("sha256").update(ip).digest("hex").slice(0, 32)
        const throttleRef = adminDb.collection("contactThrottle").doc(ipHash)
        const last = await throttleRef.get()

        if (last.exists && Date.now() - last.data().at.toMillis() < COOLDOWN_MS) {
            return NextResponse.json({ error: "slow-down" }, { status: 429 })
        }
        await throttleRef.set({ at: FieldValue.serverTimestamp() })

        // 1. save the message
        await adminDb.collection("messages").add({
            name,
            email,
            message,
            read: false,
            createdAt: FieldValue.serverTimestamp(),
        })

        // 2. email a copy to you (optional: skipped if the settings below are missing)
        const apiKey = process.env.RESEND_API_KEY
        const to = process.env.CONTACT_TO_EMAIL

        if (apiKey && to) {
            try {
                const res = await fetch("https://api.resend.com/emails", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${apiKey}`,
                    },
                    body: JSON.stringify({
                        from: "CaseVault <onboarding@resend.dev>",
                        to: [to],
                        reply_to: email,
                        subject: `New CaseVault message from ${name}`,
                        text: `From: ${name} <${email}>\n\n${message}`,
                    }),
                })

                if (!res.ok) console.error("Email service error:", res.status, await res.text())
            } catch (error) {
                console.error("Email not sent:", error)
            }
        }

        return NextResponse.json({ ok: true })
    } catch (error) {
        console.error("contact route error:", error)
        return NextResponse.json({ error: "server-error" }, { status: 500 })
    }
}