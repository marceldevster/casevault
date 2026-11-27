"use client"
import { useEffect, useState } from "react"
import {
    collection, doc, getDoc, getDocs, setDoc, writeBatch, serverTimestamp,
} from "firebase/firestore"
import { db } from "@/config/firebase"

// remembers the result while the user moves between pages (a refresh clears it)
const memory = { uid: null, map: null }

const CHUNK = 400

export default function useLikedCases(uid) {
    const [likedCases, setLikedCases] = useState({})
    const [likesReady, setLikesReady] = useState(false)

    useEffect(() => {
        if (!uid) {
            setLikedCases({})
            setLikesReady(true)
            return
        }

        if (memory.uid === uid && memory.map) {
            setLikedCases(memory.map)
            setLikesReady(true)
            return
        }

        setLikesReady(false)
        let cancelled = false

        const load = async () => {
            try {
                const userRef = doc(db, "users", uid)

                const [userSnap, likedSnap] = await Promise.all([
                    getDoc(userRef),
                    getDocs(collection(db, "users", uid, "likedCases")),
                ])

                let ids = likedSnap.docs.map((d) => d.id)

                // first time only: older likes were saved before this list existed
                if (!userSnap.exists() || !userSnap.data().likesIndexed) {
                    const allCases = await getDocs(collection(db, "cases"))

                    const checks = await Promise.all(
                        allCases.docs.map(async (c) => {
                            const s = await getDoc(doc(db, "cases", c.id, "likes", uid))
                            return s.exists() ? { id: c.id, likedAt: s.data().likedAt } : null
                        })
                    )

                    const found = checks.filter(Boolean)
                    const missing = found.filter((f) => !ids.includes(f.id))

                    for (let i = 0; i < missing.length; i += CHUNK) {
                        const batch = writeBatch(db)
                        missing.slice(i, i + CHUNK).forEach((f) =>
                            batch.set(doc(db, "users", uid, "likedCases", f.id), {
                                likedAt: f.likedAt || serverTimestamp(),
                            })
                        )
                        await batch.commit()
                    }

                    ids = [...new Set([...ids, ...found.map((f) => f.id)])]

                    await setDoc(userRef, { likesIndexed: true }, { merge: true })
                }

                const map = {}
                ids.forEach((id) => { map[id] = true })

                memory.uid = uid
                memory.map = map

                if (!cancelled) setLikedCases(map)
            } catch (error) {
                console.error("Error loading likes:", error)
            } finally {
                if (!cancelled) setLikesReady(true)
            }
        }

        load()
        return () => { cancelled = true }
    }, [uid])

    // keep the remembered copy in step when a like/unlike changes the map
    useEffect(() => {
        if (uid && likesReady) {
            memory.uid = uid
            memory.map = likedCases
        }
    }, [likedCases, likesReady, uid])

    return { likedCases, setLikedCases, likesReady }
}