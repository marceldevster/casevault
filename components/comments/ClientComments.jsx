"use client"
import { useState, useEffect } from "react"
import {
    collection,
    doc,
    query,
    orderBy,
    onSnapshot,
    serverTimestamp,
    increment,
    writeBatch
} from "firebase/firestore"
import { db } from "@/config/firebase"
import { useAuth } from "@/context/AuthContext"
import { defaultAvatar } from "@/lib/avatar"
import { ArrowUp } from "lucide-react"
import CommentMenu from "./CommentMenu"
import timeAgo from "@/lib/timeAgo"
import ReportSheet from "@/components/ReportSheet"

export default function ClientComments({ id, onCountChange }) {
    const { user, openAuth } = useAuth()

    const [comment, setComment] = useState("")
    const [comments, setComments] = useState([])
    const [sending, setSending] = useState(false)
    const [loading, setLoading] = useState(true)
    const [deletingId, setDeletingId] = useState(null)
    const [error, setError] = useState("")
    const [reporting, setReporting] = useState(null)

    const uid = user?.uid

    // REAL-TIME COMMENTS
    useEffect(() => {
        if (!id) {
            setLoading(false)
            setComments([])
            return
        }

        setLoading(true)

        const q = query(
            collection(db, "cases", id, "comments"),
            orderBy("createdAt", "desc")
        )

        const unsub = onSnapshot(
            q,
            (snap) => {
                const data = snap.docs.map((item) => ({
                    id: item.id,
                    ...item.data()
                }))

                setComments(data)
                onCountChange?.(data.length)

                setTimeout(() => {
                    setLoading(false)
                }, 600)
            },
            (error) => {
                console.error("Snapshot error:", error)
                setError("Unable to load comments.")
                setLoading(false)
            }
        )

        return () => unsub()
    }, [id, onCountChange])

    // ADD COMMENT
    const handleComment = async () => {
        const text = comment.trim()

        if (!text || sending) return

        if (!user) {
            setError("Login first to comment.")
            return
        }

        if (!id) return

        try {
            setSending(true)
            setError("")

            // Generate a new comment reference
            const commentRef = doc(
                collection(db, "cases", id, "comments")
            )

            const caseRef = doc(db, "cases", id)

            // Save comment and update count atomically
            const batch = writeBatch(db)

            batch.set(commentRef, {
                text,
                userId: user.uid,
                userName:
                    user.displayName ||
                    user.email?.split("@")[0] ||
                    "User",
                userImage: user.photoURL || "",
                createdAt: serverTimestamp()
            })

            batch.update(caseRef, {
                commentsCount: increment(1)
            })

            await batch.commit()

            setComment("")
        } catch (err) {
            console.error("Error adding comment:", err)
            setError("Failed to send comment. Please try again.")
        } finally {
            setSending(false)
        }
    }

    // DELETE COMMENT
    const handleDeleteComment = async (commentId) => {
        if (!user || deletingId) return

        const selectedComment = comments.find(
            (c) => c.id === commentId
        )

        // Only the comment owner can delete
        if (selectedComment?.userId !== uid) return

        try {
            setDeletingId(commentId)
            setError("")

            const commentRef = doc(
                db,
                "cases",
                id,
                "comments",
                commentId
            )

            const caseRef = doc(db, "cases", id)

            // Delete comment and update count atomically
            const batch = writeBatch(db)

            batch.delete(commentRef)

            batch.update(caseRef, {
                commentsCount: increment(-1)
            })

            await batch.commit()
        } catch (error) {
            console.error("Error deleting comment:", error)
            setError("Failed to delete comment. Please try again.")
        } finally {
            setDeletingId(null)
        }
    }

    return (
        <div className="flex flex-col h-full">

            {/* COMMENTS LIST */}
            <div className="flex-1 overflow-y-auto pr-1">

                {loading ? (
                    <div className="space-y-3 animate-pulse p-2 min-h-[60vh]">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
                            <div key={i} className="flex gap-3">
                                <div className="w-8 h-8 bg-gray-300 rounded-full"></div>

                                <div className="flex-1">
                                    <div className="h-3 bg-gray-300 rounded w-1/3 mb-2"></div>
                                    <div className="h-3 bg-gray-300 rounded w-2/3"></div>
                                </div>
                            </div>
                        ))}
                    </div>

                ) : comments.length === 0 ? (
                    <p className="text-gray-500 text-sm text-center mt-10 min-h-[50vh]">
                        No comments yet
                    </p>

                ) : (
                    <div className="space-y-2 p-1 min-h-[60vh]">

                        {comments.map((c) => (
                            <div
                                key={c.id}
                                className="flex gap-3 p-2 rounded-md "
                            >
                                <div className="flex justify-between w-full border-b pb-2 border-neutral-300 dark:border-neutral-700">

                                    <div className="flex gap-2 min-w-0">

                                        {/* USER IMAGE */}
                                        <img
                                            src={c.userImage || defaultAvatar(c.userName || "user")}
                                            alt={c.userName || "user"}
                                            onError={(e) => {
                                                e.currentTarget.onerror = null
                                                e.currentTarget.src = "/default-avatar.svg"
                                            }}
                                            className="w-8 h-8 rounded-full"
                                        />

                                        <div className="flex items-center min-w-0">
                                            <div className="min-w-0">

                                                <p className="font-semibold text-sm dark:text-neutral-300">
                                                    {c.userName || "Anonymous"}
                                                </p>

                                                <p className="text-sm text-gray-800 break-words dark:text-neutral-200">
                                                    {c.text}
                                                </p>

                                                <span className="text-xs text-gray-500 dark:text-neutral-400">
                                                    {timeAgo(c.createdAt)}
                                                </span>

                                            </div>
                                        </div>
                                    </div>

                                    {/* DELETE BUTTON */}
                                    {c.userId === uid ? (
                                        <CommentMenu onDelete={() => handleDeleteComment(c.id)} />
                                    ) : (
                                        <CommentMenu
                                            onReport={() =>
                                                user
                                                    ? setReporting({ type: "comment", caseId: id, commentId: c.id })
                                                    : openAuth("signin")
                                            }
                                        />
                                    )}
                                </div>
                            </div>
                        ))}

                    </div>
                )}

            </div>

            {/* ERROR MESSAGE */}
            {error && (
                <p className="text-red-500 text-xs px-2 py-1">
                    {error}
                </p>
            )}

            {/* INPUT BAR */}
            <div className="flex gap-2 pt-2 md:pt-3 sticky bottom-0 bg-[#f5f5f5] px-2 py-1 md:px-3 md:py-2 dark:bg-neutral-900">

                <input
                    type="text"
                    placeholder="Add comment..."
                    value={comment}
                    onChange={(e) => {
                        setComment(e.target.value)
                        setError("")
                    }}
                    disabled={sending}
                    maxLength={1000}
                    className="flex-1 min-w-0 rounded-full px-4 py-2 text-sm focus:outline-none disabled:opacity-60 bg-gray-200 dark:bg-neutral-700"
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault()
                            handleComment()
                        }
                    }}
                />

                <button
                    onClick={handleComment}
                    disabled={sending || !comment.trim()}
                    aria-label="Send comment"
                    className={`bg-[#233D4C] text-[f5f5f5] px-5 rounded-full cursor-pointer ${sending
                        ? "disabled:opacity-70 disabled:cursor-not-allowed"
                        : !comment.trim()
                            ? "disabled:cursor-not-allowed"
                            : ""
                        }`}
                >
                    <ArrowUp className="text-gray-100 disabled:text-white dark:text-gray-300" />
                </button>

            </div>
            <div>

            </div>
            <ReportSheet target={reporting} onClose={() => setReporting(null)} />
        </div>
    )
}
