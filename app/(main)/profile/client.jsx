"use client"
import Avatar from "@mui/material/Avatar"
import React, { useEffect, useRef, useState } from "react"
import {
    collection, query, where, getDocs, doc, deleteDoc, getDoc,
    increment, orderBy, serverTimestamp, writeBatch
} from "firebase/firestore"
import { db } from "@/config/firebase"
import CircularProgress from "@mui/material/CircularProgress"
import Snackbar from "@mui/material/Snackbar"
import MuiAlert from "@mui/material/Alert"
import Link from "next/link"
import { IoTrashOutline } from "react-icons/io5"
import { LuLoaderCircle, LuPencil, LuLayoutGrid, LuX } from "react-icons/lu"
import { Montserrat, Patua_One } from "next/font/google"
import { FaHeart, FaRegHeart } from "react-icons/fa6"
import { useRequireAuth } from "@/context/AuthContext"
import CaseSkeleton from "@/components/CaseSkeleton"
import Reveal, { useColumns } from "@/components/Reveal"
import Dialog from "@mui/material/Dialog"
import UpdateProfile from "./Update"
import useLikedCases from "@/lib/useLikedCases"
import { defaultAvatar } from "@/lib/avatar"

const font = Patua_One({
    subsets: ["latin"],
    weight: ["400"],
})
const num = Montserrat({
    subsets: ["latin"],
    weight: ["700"],
})

const timeAgo = (timestamp) => {
    if (!timestamp) return ""

    const now = new Date()
    const past =
        typeof timestamp.toDate === "function"
            ? timestamp.toDate()
            : new Date(timestamp)

    const seconds = Math.floor((now - past) / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (seconds < 60) return "Just now"
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`
    if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`
    return `${days} day${days > 1 ? "s" : ""} ago`
}

const byNewest = (a, b) =>
    (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)

// One card, used by both tabs
const CaseCard = ({ caseItem, liked, isOwner, deleting, onToggleLike, onDelete }) => (
    <div className="h-full rounded-xl p-5 shadow-md relative pb-10 bg-white dark:bg-neutral-900">

        {/* Author */}
        <div className="flex gap-3 md:gap-4 items-center mb-4">
            <Avatar
                alt={caseItem.author}
                src={caseItem.image || defaultAvatar(caseItem.author || "user")}
                sx={{ width: 55, height: 55 }}
            />

            <div>
                <p className={`mt-4 text-base md:text-lg text-[#233D4C] dark:text-gray-200 ${font.className} antialiased`}>
                    {caseItem.author}
                </p>
                <p className="text-xs text-yellow-800 dark:text-yellow-600">
                    Occurance Date:{`  `}<span>{caseItem.date}</span>
                </p>
                <span className="md:text-sm text-gray-800 dark:text-gray-300 capitalize text-xs">
                    {caseItem.category}
                </span>
            </div>
        </div>

        {/* Title */}
        <h2 className="font-bold text-base md:text-lg text-yellow-700 dark:text-[#55fff6]/60 mb-2 capitalize">
            {caseItem.title}
        </h2>

        {/* Description */}
        <p className="text-gray-900 dark:text-gray-300 text-base italic mx-auto
            overflow-hidden
            [display:-webkit-box]
            [-webkit-line-clamp:10]
            md:[-webkit-line-clamp:8]
            [-webkit-box-orient:vertical]">
            {caseItem.description}
        </p>

        <Link className="md:text-sm text-xs underline text-red-500 dark:text-red-400" href={`/explore/${caseItem.id}`}>
            Read more
        </Link>

        {/* Timestamp */}
        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-3 bottom-3 right-4 absolute">
            {timeAgo(caseItem.createdAt)}
        </p>

        {/* Edit / delete: only on your own cases */}
        {isOwner && (
            <div className="absolute top-3 right-3 flex items-center md:gap-3 gap-1">
                <Link href={`/vault/${caseItem.id}`} aria-label="Edit case">
                    <LuPencil className="text-lg text-[#233D4C] dark:text-gray-200" />
                </Link>
                <button
                    type="button"
                    aria-label="Delete case"
                    onClick={() => onDelete(caseItem.id)}
                    disabled={deleting}
                    className="text-red-700 cursor-pointer"
                >
                    {deleting ? (
                        <CircularProgress size={20} sx={{ color: "red" }} />
                    ) : (
                        <IoTrashOutline className="text-lg" />
                    )}
                </button>
            </div>
        )}

        {/* Likes */}
        <div className="flex items-center bottom-3 left-6 absolute">
            <p className="flex items-center gap-1 mt-3">
                {liked ? (
                    <FaHeart
                        className="text-red-500 cursor-pointer"
                        onClick={() => onToggleLike(caseItem.id)}
                    />
                ) : (
                    <FaRegHeart
                        className="cursor-pointer text-gray-800 dark:text-gray-300"
                        onClick={() => onToggleLike(caseItem.id)}
                    />
                )}
                <span className="text-sm text-gray-800 dark:text-gray-300">
                    {caseItem.likesCount || 0}
                </span>
            </p>
        </div>
    </div>
)

const page = () => {
    // Signed-in user from the shared AuthContext (redirects to /signin if signed out)
    const { user, loading: authLoading } = useRequireAuth()
    const uid = user?.uid

    const [tab, setTab] = useState("cases")        // "cases" | "liked"

    const [cases, setCases] = useState([])
    const [loading, setLoading] = useState(true)

    const [likedList, setLikedList] = useState([])
    const [likedLoading, setLikedLoading] = useState(false)
    const [likedLoaded, setLikedLoaded] = useState(false)

    const { likedCases, setLikedCases, likesReady } = useLikedCases(uid)
    const pendingLikes = useRef(new Set())

    const [deletingId, setDeletingId] = useState(null)
    const [snackOpen, setSnackOpen] = useState(false)
    const handleClose = () => setSnackOpen(false)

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
            } finally {
                setLoading(false)
            }
        }

        fetchVaultCases()
    }, [uid])

    // Liked tab: loaded the first time it is opened
    useEffect(() => {
        if (tab !== "liked" || likedLoaded || !uid || !likesReady) return

        const fetchLiked = async () => {
            setLikedLoading(true)
            try {
                const likedSnap = await getDocs(
                    query(
                        collection(db, "users", uid, "likedCases"),
                        orderBy("likedAt", "desc")
                    )
                )

                const caseSnaps = await Promise.all(
                    likedSnap.docs.map((d) => getDoc(doc(db, "cases", d.id)))
                )

                const list = caseSnaps
                    .filter((s) => s.exists())
                    .map((s) => ({ id: s.id, ...s.data() }))

                setLikedList(list)
                setLikedLoaded(true)
            } catch (error) {
                console.error("Error fetching liked cases:", error)
            } finally {
                setLikedLoading(false)
            }
        }

        fetchLiked()
    }, [tab, uid, likedLoaded, likesReady])

    const patchCount = (list, caseId, delta) =>
        list.map((item) =>
            item.id === caseId
                ? { ...item, likesCount: Math.max(0, (item.likesCount || 0) + delta) }
                : item
        )

    // Like / unlike: screen updates first, database in the background, undo on failure
    const toggleLike = async (caseId) => {
        if (!uid) return alert("Login first")
        if (pendingLikes.current.has(caseId)) return
        pendingLikes.current.add(caseId)

        const wasLiked = !!likedCases[caseId]
        const delta = wasLiked ? -1 : 1

        setLikedCases((prev) => ({ ...prev, [caseId]: !wasLiked }))
        setCases((prev) => patchCount(prev, caseId, delta))
        setLikedList((prev) => patchCount(prev, caseId, delta))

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
            setCases((prev) => patchCount(prev, caseId, -delta))
            setLikedList((prev) => patchCount(prev, caseId, -delta))
        } finally {
            pendingLikes.current.delete(caseId)
        }
    }

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this case? This can't be undone.")) return

        try {
            setDeletingId(id)
            await deleteDoc(doc(db, "cases", id))

            setCases((prev) => prev.filter((item) => item.id !== id))
            setLikedList((prev) => prev.filter((item) => item.id !== id))
            setSnackOpen(true)
        } catch (error) {
            console.error("Delete error:", error)
        } finally {
            setDeletingId(null)
        }
    }
    // Opens edit profile dialog
    const [editOpen, setEditOpen] = useState(false)

    // Stats come from the real data now
    const casesCount = cases.length
    const likesReceived = cases.reduce((sum, c) => sum + (c.likesCount || 0), 0)

    const tabs = [
        { key: "cases", label: "Cases", icon: <LuLayoutGrid /> },
        { key: "liked", label: "Liked", icon: <FaRegHeart /> },
    ]
    const cols = useColumns()
    if (authLoading || !user) {
        return (
            <section className="min-h-dvh flex items-center justify-center bg-[#f5f5f5] dark:bg-neutral-800">
                <LuLoaderCircle className="animate-spin text-2xl dark:text-gray-300" />
            </section>
        )
    }

    const list = tab === "cases" ? cases : likedList
    const listLoading = tab === "cases" ? loading : likedLoading

    return (
        <section className="min-h-dvh overflow-x-clip md:px-8 lg:px-16 md:py-12 bg-[#f5f5f5] dark:bg-neutral-800 px-2 py-6">

            {/* Profile header */}
            <div className="w-full max-w-2xl lg:max-w-5xl mx-auto px-4 sm:px-6">

                {/* Top bar: edit icon */}
                <div className="flex items-center justify-between mb-2">
                    <button
                        type="button"
                        aria-label="Edit profile"
                        onClick={() => setEditOpen(true)}
                        className="p-2 -ml-2 rounded-full text-[#233D4C] dark:text-gray-100 hover:bg-black/5 dark:hover:bg-white/10 transition cursor-pointer"
                    >
                        <LuPencil className="text-2xl sm:text-[23px]" />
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
                            width: { xs: 88, sm: 120, md: 140, lg: 180 },
                            height: { xs: 88, sm: 120, md: 140, lg: 180 },
                        }}
                    />
                </div>
            </div>

            {/* Tabs */}
            {/* Tabs: pill switch on phones */}
            <div role="tablist" aria-label="Profile sections" className="md:hidden max-w-7xl mx-auto mt-8 mb-8">
                <div className="relative grid grid-cols-2 rounded-full p-1 bg-gray-200 dark:bg-neutral-700">

                    {/* the sliding pill behind the active tab */}
                    <span
                        aria-hidden="true"
                        className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#233D4C] dark:bg-neutral-900 shadow-sm transition-transform duration-300 ease-out ${tab === "liked" ? "translate-x-full" : "translate-x-0"}`}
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
            <div className="max-w-7xl mx-auto min-h-[50dvh]">

                {listLoading ? (

                    <div
                        role="status"
                        aria-label={tab === "cases" ? "Loading your cases" : "Loading liked cases"}
                        className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
                    >
                        {[1, 2, 3].map((i) => (
                            <CaseSkeleton key={i} />
                        ))}
                    </div>

                ) : list.length === 0 ? (

                    <div className="text-center mt-20 space-y-3">
                        {tab === "cases" ? (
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
                                    Cases you like will show up here.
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

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {list.map((caseItem, index) => (
                            <Reveal key={caseItem.id} index={index} cols={cols}>
                                <CaseCard
                                    caseItem={caseItem}
                                    liked={!!likedCases[caseItem.id]}
                                    isOwner={caseItem.userId === uid}
                                    deleting={deletingId === caseItem.id}
                                    onToggleLike={toggleLike}
                                    onDelete={handleDelete}
                                />
                            </Reveal>
                        ))}
                    </div>

                )}

                {/* Snackbar */}
                <Snackbar open={snackOpen} autoHideDuration={4000} onClose={handleClose}>
                    <MuiAlert severity="success" variant="filled" onClose={handleClose}>
                        Deleted Successfully!!!
                    </MuiAlert>
                </Snackbar>

            </div>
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
                </div>
            </Dialog>
        </section>
    )
}

export default page