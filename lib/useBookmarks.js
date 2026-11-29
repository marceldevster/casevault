"use client"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
    collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, setDoc,
} from "firebase/firestore"
import { db } from "@/config/firebase"
import { useAuth } from "@/context/AuthContext"

// remembers the list while the user moves between pages (a refresh clears it)
const memory = { uid: null, ids: null }

export default function useBookmarks() {
    const { user, loading: authLoading, openAuth } = useAuth()
    const uid = user?.uid

    const [ids, setIds] = useState([])
    const [bookmarksReady, setReady] = useState(false)
    const pending = useRef(new Set())
    const loadedFor = useRef(null)

    useEffect(() => {
        if (authLoading) return

        if (!uid) {
            loadedFor.current = null
            setIds([])
            setReady(true)
            return
        }

        if (memory.uid === uid && memory.ids) {
            loadedFor.current = uid
            setIds(memory.ids)
            setReady(true)
            return
        }

        setReady(false)
        let cancelled = false

        const load = async () => {
            try {
                const snap = await getDocs(
                    query(
                        collection(db, "users", uid, "bookmarks"),
                        orderBy("savedAt", "desc")
                    )
                )
                const list = snap.docs.map((d) => d.id)

                memory.uid = uid
                memory.ids = list
                loadedFor.current = uid

                if (!cancelled) setIds(list)
            } catch (error) {
                console.error("Error loading bookmarks:", error)
            } finally {
                if (!cancelled) setReady(true)
            }
        }

        load()
        return () => { cancelled = true }
    }, [uid, authLoading])

    // keep the remembered copy in step with changes (only for the user it belongs to)
    useEffect(() => {
        if (uid && bookmarksReady && loadedFor.current === uid) {
            memory.uid = uid
            memory.ids = ids
        }
    }, [ids, bookmarksReady, uid])

    const bookmarks = useMemo(() => {
        const map = {}
        ids.forEach((id) => { map[id] = true })
        return map
    }, [ids])

    const toggleBookmark = useCallback(async (caseId) => {
        if (!uid) return openAuth("signin")
        if (!bookmarksReady || pending.current.has(caseId)) return
        pending.current.add(caseId)

        const wasSaved = ids.includes(caseId)
        const without = (list) => list.filter((x) => x !== caseId)

        // instant screen update
        setIds((prev) => (wasSaved ? without(prev) : [caseId, ...without(prev)]))

        try {
            const ref = doc(db, "users", uid, "bookmarks", caseId)
            if (wasSaved) await deleteDoc(ref)
            else await setDoc(ref, { savedAt: serverTimestamp() })
        } catch (error) {
            console.error("Error saving case:", error)
            // undo
            setIds((prev) => (wasSaved ? [caseId, ...without(prev)] : without(prev)))
        } finally {
            pending.current.delete(caseId)
        }
    }, [uid, ids, bookmarksReady, openAuth])

    return { bookmarks, bookmarkIds: ids, bookmarksReady, toggleBookmark }
}