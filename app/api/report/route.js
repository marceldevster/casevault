import { NextResponse } from "next/server"
import { FieldValue } from "firebase-admin/firestore"
import { adminAuth, adminDb } from "@/lib/firebaseAdmin"

const REASONS = ["harassment", "private-info", "misleading", "graphic", "spam", "other"]
const ID_RE = /^[A-Za-z0-9_-]{1,128}$/

const fail = (error, status) => NextResponse.json({ error }, { status })

export async function POST(request) {
    try {
        // only signed-in people can report
        const header = request.headers.get("authorization") || ""
        const token = header.startsWith("Bearer ") ? header.slice(7) : null
        if (!token) return fail("sign-in", 401)

        let uid
        try {
            uid = (await adminAuth.verifyIdToken(token)).uid
        } catch {
            return fail("sign-in", 401)
        }

        const body = await request.json()
        const type = body.type === "comment" ? "comment" : "case"
        const caseId = String(body.caseId || "")
        const commentId = type === "comment" ? String(body.commentId || "") : ""
        const reason = String(body.reason || "")
        const details = String(body.details || "").trim().slice(0, 500)

        if (!ID_RE.test(caseId) || (type === "comment" && !ID_RE.test(commentId)) || !REASONS.includes(reason)) {
            return fail("invalid", 400)
        }

        // the reported item has to exist
        const caseRef = adminDb.collection("cases").doc(caseId)
        const caseSnap = await caseRef.get()
        if (!caseSnap.exists) return fail("not-found", 404)

        let commentText = ""
        if (type === "comment") {
            const commentSnap = await caseRef.collection("comments").doc(commentId).get()
            if (!commentSnap.exists) return fail("not-found", 404)
            commentText = String(commentSnap.data().text || "").slice(0, 300)
        }

        // one report per person per item
        const targetId = type === "comment" ? commentId : caseId
        const reportRef = adminDb.collection("reports").doc(`${uid}_${targetId}`)
        if ((await reportRef.get()).exists) return NextResponse.json({ ok: true })

        await reportRef.set({
            type,
            caseId,
            commentId,
            reason,
            details,
            reporterUid: uid,
            status: "open",
            createdAt: FieldValue.serverTimestamp(),
        })

        // email a copy to you (skipped if the settings are missing)
        const apiKey = process.env.RESEND_API_KEY
        const to = process.env.CONTACT_TO_EMAIL

        if (apiKey && to) {
            try {
                const link = `${new URL(request.url).origin}/explore/${caseId}`
                const lines = [
                    `A ${type} was reported.`,
                    `Reason: ${reason}`,
                    details ? `Details: ${details}` : "",
                    `Case title: ${caseSnap.data().title || ""}`,
                    commentText ? `Comment: ${commentText}` : "",
                    `Link: ${link}`,
                ].filter(Boolean)

                const res = await fetch("https://api.resend.com/emails", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${apiKey}`,
                    },
                    body: JSON.stringify({
                        from: "CaseVault <onboarding@resend.dev>",
                        to: [to],
                        subject: `CaseVault report: ${type} (${reason})`,
                        text: lines.join("\n"),
                    }),
                })
                if (!res.ok) console.error("Email service error:", res.status, await res.text())
            } catch (error) {
                console.error("Report email not sent:", error)
            }
        }

        return NextResponse.json({ ok: true })
    } catch (error) {
        console.error("report route error:", error)
        return fail("server-error", 500)
    }
}