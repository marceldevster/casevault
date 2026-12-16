import { NextResponse } from "next/server"
import { FieldValue } from "firebase-admin/firestore"
import { adminAuth, adminDb } from "@/lib/firebaseAdmin"

// deleting a busy account can take a while
export const maxDuration = 60

const fail = (error, status) => NextResponse.json({ error }, { status })

const chunk = (list, size) => {
    const out = []
    for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
    return out
}

// which of these case ids still exist
async function existingCaseIds(ids) {
    const found = new Set()
    for (const part of chunk(ids, 100)) {
        const refs = part.map((id) => adminDb.collection("cases").doc(id))
        const snaps = await adminDb.getAll(...refs)
        snaps.forEach((s) => {
            if (s.exists) found.add(s.id)
        })
    }
    return found
}

// runs write operations in groups the database accepts
async function commit(ops) {
    for (const part of chunk(ops, 400)) {
        const batch = adminDb.batch()
        part.forEach((op) => op(batch))
        await batch.commit()
    }
}

export async function DELETE(request) {
    try {
        const header = request.headers.get("authorization") || ""
        const token = header.startsWith("Bearer ") ? header.slice(7) : null
        if (!token) return fail("sign-in", 401)

        let decoded
        try {
            decoded = await adminAuth.verifyIdToken(token)
        } catch {
            return fail("sign-in", 401)
        }

        const uid = decoded.uid

        // the person must have signed in within the last 5 minutes
        if (Date.now() / 1000 - decoded.auth_time > 300) return fail("recent-login", 401)

        const userRef = adminDb.collection("users").doc(uid)
        const userSnap = await userRef.get()
        const username = userSnap.exists ? userSnap.data().username : null

        // 1. their own cases, with every comment and like inside them
        const own = await adminDb.collection("cases").where("userId", "==", uid).get()
        const ownIds = new Set(own.docs.map((d) => d.id))
        for (const d of own.docs) {
            await adminDb.recursiveDelete(d.ref)
        }

        // 2. their comments on other people's cases
        const mine = await adminDb.collectionGroup("comments").where("userId", "==", uid).get()
        const perCase = {}
        const commentRefs = []

        mine.docs.forEach((d) => {
            const caseId = d.ref.parent.parent?.id
            if (!caseId || ownIds.has(caseId)) return
            commentRefs.push(d.ref)
            perCase[caseId] = (perCase[caseId] || 0) + 1
        })

        const commentedIds = Object.keys(perCase)
        const stillThere = await existingCaseIds(commentedIds)

        await commit([
            ...commentRefs.map((ref) => (b) => b.delete(ref)),
            ...commentedIds
                .filter((id) => stillThere.has(id))
                .map((id) => (b) =>
                    b.update(adminDb.collection("cases").doc(id), {
                        commentsCount: FieldValue.increment(-perCase[id]),
                    })
                ),
        ])

        // 3. their likes on other people's cases
        const likedSnap = await userRef.collection("likedCases").get()
        const likedIds = likedSnap.docs.map((d) => d.id).filter((id) => !ownIds.has(id))
        const likedExisting = [...(await existingCaseIds(likedIds))]
        const likeOps = []

        for (const part of chunk(likedExisting, 100)) {
            const refs = part.map((id) =>
                adminDb.collection("cases").doc(id).collection("likes").doc(uid)
            )
            const snaps = await adminDb.getAll(...refs)

            snaps.forEach((s) => {
                if (!s.exists) return
                likeOps.push((b) => b.delete(s.ref))
                likeOps.push((b) =>
                    b.update(s.ref.parent.parent, { likesCount: FieldValue.increment(-1) })
                )
            })
        }
        await commit(likeOps)

        // 4. reports they sent
        const reports = await adminDb.collection("reports").where("reporterUid", "==", uid).get()
        await commit(reports.docs.map((d) => (b) => b.delete(d.ref)))

        // 5. their username, profile (with saved and liked lists), then the account itself
        if (username) {
            const nameRef = adminDb.collection("usernames").doc(username)
            const nameSnap = await nameRef.get()
            if (nameSnap.exists && nameSnap.data().uid === uid) await nameRef.delete()
        }

        await adminDb.recursiveDelete(userRef)

        try {
            await adminAuth.deleteUser(uid)
        } catch (error) {
            if (error.code !== "auth/user-not-found") throw error
        }

        return NextResponse.json({ ok: true })
    } catch (error) {
        console.error("account deletion error:", error)
        return fail("server-error", 500)
    }
}