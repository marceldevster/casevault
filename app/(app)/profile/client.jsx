"use client"
import Avatar from "@mui/material/Avatar"
import Dialog from "@mui/material/Dialog"
import React, { useEffect, useRef, useState } from "react"
import {
    collection, query, where, getDocs, doc, deleteDoc, getDoc,
    increment, serverTimestamp, writeBatch
} from "firebase/firestore"
import Link from "next/link"
import { LuLoaderCircle, LuPencil, LuLayoutGrid, LuX, LuLogOut } from "react-icons/lu"
import { FaRegBookmark } from "react-icons/fa6"
import { Montserrat } from "next/font/google"
import { useRequireAuth } from "@/context/AuthContext"
import CaseCard from "@/components/CaseCard"
import CaseSkeleton from "@/components/CaseSkeleton"
import Reveal, { useColumns } from "@/components/Reveal"
import useLikedCases from "@/lib/useLikedCases"
import useBookmarks from "@/lib/useBookmarks"
import UpdateProfile from "./Update"
import EditCaseSheet from "@/components/EditCaseSheet"
import Toast from "@/components/Toast"
import DeleteAccountSheet from "@/components/DeleteAccountSheet"
import { useRouter, useSearchParams } from "next/navigation"
import { signOut } from "firebase/auth"
import { auth, db } from "@/config/firebase"

const num = Montserrat({
    subsets: ["latin"],
    weight: ["700"],
})

const byNewest = (a, b) =>
    (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)

const patchLikes = (item, delta) => ({
    ...item,
    likesCount: Math.max(0, (item.likesCount || 0) + delta),
})

const page = () => {
    // Signed-in user from the shared AuthContext (redirects home and opens the drawer if signed out)
    const { user, loading: authLoading } = useRequireAuth()
    const uid = user?.uid
    const [gridEl, setGridEl] = useState(null)
    const cols = useColumns(gridEl)

    const router = useRouter()
    const searchParams = useSearchParams()
    const tab = searchParams.get("tab") === "saved" ? "saved" : "cases"
    const setTab = (t) =>
        router.replace(t === "saved" ? "/profile?tab=saved" : "/profile", { scroll: false })
    const [editOpen, setEditOpen] = useState(false)

    const [cases, setCases] = useState([])
    const [loading, setLoading] = useState(true)

    const { likedCases, setLikedCases, likesReady } = useLikedCases(uid)
    const { bookmarks, bookmarkIds, bookmarksReady, toggleBookmark } = useBookmarks()

    // saved cases: loaded the first time the Saved tab opens, then kept in this cache
    const [savedCache, setSavedCache] = useState({})
    const [savedFetched, setSavedFetched] = useState({})
    const fetchingSaved = useRef(false)

    const pendingLikes = useRef(new Set())

    const [deletingId, setDeletingId] = useState(null)
    const [editingCase, setEditingCase] = useState(null)
    const [loadError, setLoadError] = useState(false)
    const [toast, setToast] = useState({ open: false, title: "", text: "" })
    const [deleteOpen, setDeleteOpen] = useState(false)

    // Cases tab: the user's own cases
    useEffect(() => {
        if (!uid) return

        const fetchVaultCases = async () => {
            try {
                const q = query(collection(db, "cases"), where("userId", "==", uid))
                const querySnapshot = await getDocs(q)

                const userCases = querySnapshot.docs
                    .map((d) => ({ id: d.id, ...d.data() }))
                    .sort(byNewest)

                setCases(userCases)
            } catch (error) {
                console.error("Error fetching vault cases:", error)
                setLoadError(true)
            } finally {
                setLoading(false)
            }
        }

        fetchVaultCases()
    }, [uid])

    // Saved tab: fetch the saved cases we don't have yet
    useEffect(() => {
        if (tab !== "saved" || !bookmarksReady || fetchingSaved.current) return

        const ids = bookmarkIds.filter((id) => !savedFetched[id])
        if (ids.length === 0) return

        fetchingSaved.current = true

        const run = async () => {
            try {
                const snaps = await Promise.all(
                    ids.map((id) => getDoc(doc(db, "cases", id)))
                )

                const found = {}
                snaps.forEach((s) => {
                    if (s.exists()) found[s.id] = { id: s.id, ...s.data() }
                })

                setSavedCache((prev) => ({ ...prev, ...found }))
            } catch (error) {
                console.error("Error fetching saved cases:", error)
            } finally {
                setSavedFetched((prev) => {
                    const next = { ...prev }
                    ids.forEach((id) => { next[id] = true })
                    return next
                })
                fetchingSaved.current = false
            }
        }

        run()
    }, [tab, bookmarksReady, bookmarkIds, savedFetched])

    // Like / unlike: screen updates first, database in the background, undo on failure
    const toggleLike = async (caseId) => {
        if (!uid || !likesReady) return
        if (pendingLikes.current.has(caseId)) return
        pendingLikes.current.add(caseId)

        const wasLiked = !!likedCases[caseId]
        const delta = wasLiked ? -1 : 1

        const apply = (d) => {
            setCases((prev) => prev.map((item) => (item.id === caseId ? patchLikes(item, d) : item)))
            setSavedCache((prev) =>
                prev[caseId] ? { ...prev, [caseId]: patchLikes(prev[caseId], d) } : prev
            )
        }

        setLikedCases((prev) => ({ ...prev, [caseId]: !wasLiked }))
        apply(delta)

        try {
            const caseRef = doc(db, "cases", caseId)
            const likeRef = doc(db, "cases", caseId, "likes", uid)
            const userLikeRef = doc(db, "users", uid, "likedCases", caseId)
            const batch = writeBatch(db)

            if (wasLiked) {
                batch.delete(likeRef)
                batch.delete(userLikeRef)
                batch.update(caseRef, { likesCount: increment(-1) })
            } else {
                batch.set(likeRef, { likedAt: new Date() })
                batch.set(userLikeRef, { likedAt: serverTimestamp() })
                batch.update(caseRef, { likesCount: increment(1) })
            }

            await batch.commit()
        } catch (error) {
            console.error("Error toggling like:", error)

            setLikedCases((prev) => ({ ...prev, [caseId]: wasLiked }))
            apply(-delta)
        } finally {
            pendingLikes.current.delete(caseId)
        }
    }

    // keeps comment counts in step with the live comments list
    const updateCommentsCount = (caseId, n) => {
        setCases((prev) =>
            prev.some((c) => c.id === caseId && c.commentsCount === n)
                ? prev
                : prev.map((c) => (c.id === caseId ? { ...c, commentsCount: n } : c))
        )
        setSavedCache((prev) =>
            !prev[caseId] || prev[caseId].commentsCount === n
                ? prev
                : { ...prev, [caseId]: { ...prev[caseId], commentsCount: n } }
        )
    }

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this case? This can't be undone.")) return

        try {
            setDeletingId(id)
            await deleteDoc(doc(db, "cases", id))

            setCases((prev) => prev.filter((item) => item.id !== id))
            setSavedCache((prev) => {
                const next = { ...prev }
                delete next[id]
                return next
            })
            setToast({ open: true, title: "Case Deleted", text: "Your case has been deleted successfully." })
        } catch (error) {
            console.error("Delete error:", error)
        } finally {
            setDeletingId(null)
        }
    }
    const handleCaseSaved = (id, changes) => {
        setCases((prev) => prev.map((c) => (c.id === id ? { ...c, ...changes } : c)))
        setSavedCache((prev) =>
            prev[id] ? { ...prev, [id]: { ...prev[id], ...changes } } : prev
        )
        setEditingCase(null)
        setToast({ open: true, title: "Case updated", text: "Your changes were saved." })
    }

    // Stats come from the real data
    const casesCount = cases.length
    const likesReceived = cases.reduce((sum, c) => sum + (c.likesCount || 0), 0)

    const tabs = [
        { key: "cases", label: "Cases", icon: <LuLayoutGrid /> },
        { key: "saved", label: "Saved", icon: <FaRegBookmark /> },
    ]

    if (authLoading || !user) {
        return (
            <section className="min-h-dvh flex items-center justify-center bg-[#f5f5f5] dark:bg-neutral-800">
                <LuLoaderCircle className="animate-spin text-2xl dark:text-gray-300" />
            </section>
        )
    }

    const savedList = bookmarkIds.map((id) => savedCache[id]).filter(Boolean)
    const savedLoading = !bookmarksReady || bookmarkIds.some((id) => !savedFetched[id])

    const list = tab === "cases" ? cases : savedList
    const listLoading = tab === "cases" ? loading : savedLoading

    return (
        <section className="min-h-dvh overflow-x-clip md:px-8 lg:px-16 md:py-12 bg-[#f5f5f5] dark:bg-neutral-800 px-2 py-6">

            {/* Profile header */}
            <div className="w-full max-w-2xl lg:max-w-5xl mx-auto px-4 sm:px-6">

                {/* Top bar: edit icon */}
                <div className="flex items-center justify-between md:mb-2">
                    <button
                        type="button"
                        aria-label="Edit profile"
                        onClick={() => setEditOpen(true)}
                        className="p-2 rounded-full text-[#233D4C] dark:text-gray-100 hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
                    >
                        <LuPencil className="text-2xl sm:text-[20px]" />
                    </button>
                    <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-gray-600 hover:bg-black/5 dark:text-gray-300 dark:hover:bg-white/10 cursor-pointer"
                    >
                        <LuLogOut className="text-lg" />
                        Sign out
                    </button>
                </div>

                {/* Info (left) + avatar (right) */}
                <div className="flex items-center justify-between gap-4 sm:gap-8">

                    <div className="min-w-0 flex-1">
                        <h1 className="truncate text-2xl sm:text-3xl md:text-4xl font-bold text-[#233D4C] dark:text-white">
                            {user?.displayName || "User"}
                        </h1>

                        <p className="truncate mt-1 text-sm sm:text-base text-gray-500 dark:text-gray-400">
                            {user?.email}
                        </p>

                        {/* Stats */}
                        <div className="mt-3 md:mt-5 flex items-center gap-6 sm:gap-8">
                            <div>
                                <p className={`text-lg sm:text-xl md:text-2xl font-bold text-[#233D4C] dark:text-white ${num.className}`}>
                                    {loading ? "–" : casesCount}
                                </p>
                                <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">
                                    Cases
                                </p>
                            </div>

                            <div>
                                <p className={`text-lg sm:text-xl md:text-2xl font-bold text-[#233D4C] dark:text-white ${num.className}`}>
                                    {loading ? "–" : likesReceived}
                                </p>
                                <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">
                                    Likes
                                </p>
                            </div>
                        </div>

                        <p className="mt-4 text-xs sm:text-sm font-semibold text-gray-500 dark:text-gray-400">
                            Member since 2026
                        </p>
                    </div>

                    <Avatar
                        alt={user?.displayName}
                        src={user?.photoURL}
                        className="shrink-0"
                        sx={{
                            width: { xs: 100, sm: 130, md: 150, lg: 180 },
                            height: { xs: 100, sm: 130, md: 150, lg: 180 },
                        }}
                    />
                </div>
            </div>

            {/* Tabs: pill switch on phones */}
            <div role="tablist" aria-label="Profile sections" className="md:hidden max-w-7xl mx-auto mt-8 mb-8">
                <div className="relative grid grid-cols-2 rounded-full p-1 bg-gray-200 dark:bg-neutral-700">

                    {/* the sliding pill behind the active tab */}
                    <span
                        aria-hidden="true"
                        className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#233D4C] dark:bg-neutral-900 shadow-sm transition-transform duration-300 ease-out ${tab === "saved" ? "translate-x-full" : "translate-x-0"}`}
                    />

                    {tabs.map((t) => {
                        const active = tab === t.key
                        return (
                            <button
                                key={t.key}
                                role="tab"
                                type="button"
                                aria-selected={active}
                                aria-label={t.label}
                                onClick={() => setTab(t.key)}
                                className={`relative z-10 flex w-full items-center justify-center rounded-full py-3 text-xl transition-colors duration-300 cursor-pointer ${active
                                    ? "text-white"
                                    : "text-gray-500 dark:text-gray-400"
                                    }`}
                            >
                                {t.icon}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Tabs: underline style on tablet and desktop */}
            <div
                role="tablist"
                aria-label="Profile sections"
                className="hidden md:flex max-w-7xl mx-auto mt-8 mb-8 border-b border-gray-300 dark:border-neutral-700"
            >
                {tabs.map((t) => {
                    const active = tab === t.key
                    return (
                        <button
                            key={t.key}
                            role="tab"
                            type="button"
                            aria-selected={active}
                            aria-label={t.label}
                            onClick={() => setTab(t.key)}
                            className={`flex-1 flex items-center justify-center gap-2 py-3 -mb-px border-b-2 text-xl transition cursor-pointer ${active
                                ? "border-[#233D4C] text-[#233D4C] dark:border-white dark:text-white"
                                : "border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                                }`}
                        >
                            {t.icon}
                            <span className="text-sm font-semibold">{t.label}</span>
                        </button>
                    )
                })}
            </div>

            {/* Tab content */}
            <div className="max-w-7xl mx-auto min-h-[50dvh] @container">

                {listLoading ? (

                    <div
                        role="status"
                        aria-label={tab === "cases" ? "Loading your cases" : "Loading saved cases"}
                        className="grid grid-cols-1 gap-6 @3xl:grid-cols-2 @7xl:grid-cols-3"
                    >
                        {[1, 2, 3].map((i) => (
                            <CaseSkeleton key={i} />
                        ))}
                    </div>

                ) : list.length === 0 ? (

                    <div className="text-center mt-20 space-y-3">
                        {tab === "cases" && loadError ? (
                            <>
                                <p className="md:text-lg text-gray-600 dark:text-gray-300">
                                    We couldn't load your cases right now.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => window.location.reload()}
                                    className="inline-block bg-[#233D4C] text-white px-5 py-2 rounded-lg cursor-pointer"
                                >
                                    Try again
                                </button>
                            </>
                        ) : tab === "cases" ? (
                            <>
                                <p className="md:text-lg text-gray-600 dark:text-gray-300">
                                    You haven't posted any cases yet.
                                </p>
                                <Link
                                    href="/writecase"
                                    className="inline-block bg-[#233D4C] text-white px-5 py-2 rounded-lg"
                                >
                                    Post Your First Case
                                </Link>
                            </>
                        ) : (
                            <>
                                <p className="md:text-lg text-gray-600 dark:text-gray-300">
                                    Cases you save will show up here.
                                </p>
                                <Link
                                    href="/explore"
                                    className="inline-block bg-[#233D4C] text-white px-5 py-2 rounded-lg"
                                >
                                    Explore Cases
                                </Link>
                            </>
                        )}
                    </div>

                ) : (

                    <div ref={setGridEl} className="grid grid-cols-1 gap-6 @3xl:grid-cols-2 @7xl:grid-cols-3">
                        {list.map((caseItem, index) => {
                            const mine = caseItem.userId === uid
                            const showOwn = mine && !caseItem.anonymous

                            return (
                                <Reveal key={`${tab}-${caseItem.id}`} index={index} cols={cols}>
                                    <CaseCard
                                        caseItem={caseItem}
                                        avatar={showOwn ? user?.photoURL : caseItem.image}
                                        authorName={showOwn ? user?.displayName : caseItem.author}
                                        showMenu={mine}
                                        liked={!!likedCases[caseItem.id]}
                                        onToggleLike={toggleLike}
                                        bookmarked={!!bookmarks[caseItem.id]}
                                        onToggleBookmark={toggleBookmark}
                                        onCountChange={(n) => updateCommentsCount(caseItem.id, n)}
                                        deleting={deletingId === caseItem.id}
                                        onDelete={handleDelete} onEdit={setEditingCase}
                                    />
                                </Reveal>
                            )
                        })}
                    </div>

                )}

                {/* Snackbar */}
                <Toast
                    open={toast.open}
                    onClose={() => setToast((t) => ({ ...t, open: false }))}
                    type="success"
                    title={toast.title}
                    text={toast.text}
                />

            </div>

            {/* Edit profile window */}
            <Dialog
                open={editOpen}
                onClose={() => setEditOpen(false)}
                fullWidth
                maxWidth="xs"
                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: "16px",
                            bgcolor: "#233D4C",
                            backgroundImage: "none",
                            m: 2,
                        },
                    },
                }}
            >
                <div className="relative px-5 sm:px-8 py-6 text-[#f5f5f5]">
                    <button
                        type="button"
                        aria-label="Close"
                        onClick={() => setEditOpen(false)}
                        className="absolute top-4 right-4 p-2 rounded-full text-gray-300 hover:bg-white/10 cursor-pointer"
                    >
                        <LuX className="text-xl" />
                    </button>

                    <h2 className="text-xl font-semibold text-center">Edit profile</h2>

                    <UpdateProfile onDone={() => setEditOpen(false)} />
                    <button
                        type="button"
                        onClick={() => {
                            setEditOpen(false)
                            // let the edit window finish closing first
                            setTimeout(() => setDeleteOpen(true), 250)
                        }}
                        className="mt-6 w-full text-sm text-red-300 underline hover:text-red-200 cursor-pointer"
                    >
                        Delete account
                    </button>
                </div>
            </Dialog>
            <DeleteAccountSheet
                open={deleteOpen}
                onClose={() => setDeleteOpen(false)}
            />
            <EditCaseSheet
                caseItem={editingCase}
                onClose={() => setEditingCase(null)}
                onSaved={handleCaseSaved}
            />
        </section>
    )
}

export default page