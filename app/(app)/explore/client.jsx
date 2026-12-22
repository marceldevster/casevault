"use client"
import React, { useEffect, useRef, useState } from "react"
import {
  collection, getDocs, orderBy, query, limit, startAfter,
  doc, increment, writeBatch, serverTimestamp
} from "firebase/firestore"
import { db } from "@/config/firebase"
import CaseCard from "@/components/CaseCard"
import CaseSkeleton from "@/components/CaseSkeleton"
import Reveal, { useColumns } from "@/components/Reveal"
import useLikedCases from "@/lib/useLikedCases"
import useBookmarks from "@/lib/useBookmarks"
import { useAuth } from "@/context/AuthContext"
import ReportSheet from "@/components/ReportSheet"
import Link from "next/link"
import Avatar from "@mui/material/Avatar"

const PAGE_SIZE = 12

const Client = () => {
  const { user, openAuth } = useAuth()
  const uid = user?.uid
  const [gridEl, setGridEl] = useState(null)
  const cols = useColumns(gridEl)
  const { likedCases, setLikedCases, likesReady } = useLikedCases(uid)
  const { bookmarks, toggleBookmark } = useBookmarks()

  const [cases, setCases] = useState([])
  const [lastDoc, setLastDoc] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [loadError, setLoadError] = useState(false)
  const [debouncedTerm, setDebouncedTerm] = useState("")
  const [reporting, setReporting] = useState(null)
  const handleReport = (c) => {
    if (!uid) return openAuth("signin")
    setReporting({ type: "case", caseId: c.id })
  }

  // true while the user is typing and the short "searching" pause is running
  const searching = searchTerm.trim() !== debouncedTerm.trim()

  useEffect(() => {
    const t = setTimeout(() => setDebouncedTerm(searchTerm), 500)
    return () => clearTimeout(t)
  }, [searchTerm])

  // stops a double tap from sending two likes for the same case
  const pendingLikes = useRef(new Set())

  const filteredCases =
    debouncedTerm.trim() === ""
      ? cases
      : cases.filter((caseItem) => {
        const title = caseItem.title?.toLowerCase() || ""
        const description = caseItem.description?.toLowerCase() || ""
        const category = caseItem.category?.toLowerCase() || ""
        const search = debouncedTerm.toLowerCase()

        return (
          title.includes(search) ||
          description.includes(search) ||
          category.includes(search)
        )
      })

  // reads one page of cases (newest first)
  const fetchPage = async (after) => {
    const q = after
      ? query(collection(db, "cases"), orderBy("createdAt", "desc"), startAfter(after), limit(PAGE_SIZE))
      : query(collection(db, "cases"), orderBy("createdAt", "desc"), limit(PAGE_SIZE))

    const snap = await getDocs(q)

    return {
      items: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
      last: snap.docs[snap.docs.length - 1] || after,
      more: snap.docs.length === PAGE_SIZE,
    }
  }

  // first page
  useEffect(() => {
    const loadFirst = async () => {
      try {
        const { items, last, more } = await fetchPage(null)
        setCases(items)
        setLastDoc(last)
        setHasMore(more)
      } catch (error) {
        console.error("Error fetching cases:", error)
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    }

    loadFirst()
  }, [])

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q")
    if (q) setSearchTerm(q)
  }, [])

  const loadMore = async () => {
    if (loadingMore || !hasMore) return

    try {
      setLoadingMore(true)
      const { items, last, more } = await fetchPage(lastDoc)

      setCases((prev) => {
        const seen = new Set(prev.map((c) => c.id))
        return [...prev, ...items.filter((c) => !seen.has(c.id))]
      })
      setLastDoc(last)
      setHasMore(more)
    } catch (error) {
      console.error("Error loading more cases:", error)
    } finally {
      setLoadingMore(false)
    }
  }

  // Like / unlike: update the screen first, save in the background, undo if it fails
  const toggleLike = async (caseId) => {
    if (!uid) return openAuth("signin")
    if (!likesReady) return
    if (pendingLikes.current.has(caseId)) return
    pendingLikes.current.add(caseId)

    const wasLiked = !!likedCases[caseId]
    const delta = wasLiked ? -1 : 1

    setLikedCases(prev => ({ ...prev, [caseId]: !wasLiked }))
    setCases(prev =>
      prev.map(item =>
        item.id === caseId
          ? { ...item, likesCount: Math.max(0, (item.likesCount || 0) + delta) }
          : item
      )
    )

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

      setLikedCases(prev => ({ ...prev, [caseId]: wasLiked }))
      setCases(prev =>
        prev.map(item =>
          item.id === caseId
            ? { ...item, likesCount: Math.max(0, (item.likesCount || 0) - delta) }
            : item
        )
      )
    } finally {
      pendingLikes.current.delete(caseId)
    }
  }

  // Keeps the card's comment count in step with the live comments list
  const updateCommentsCount = (caseId, n) => {
    setCases(prev =>
      prev.some(c => c.id === caseId && c.commentsCount === n)
        ? prev
        : prev.map(c => (c.id === caseId ? { ...c, commentsCount: n } : c))
    )
  }

  return (
    <main className="min-h-dvh overflow-x-clip bg-[#f5f5f5] dark:bg-neutral-800">
      <div className="px-4 pb-10 pt-6 md:px-8 md:pb-16 md:pt-10 max-md:text-sm">
        <div className="max-w-7xl mx-auto @container">

          {/* Header */}
          <div className="mb-10 max-md:px-2">
            <h1 className="text-4xl font-bold text-[#233D4C] max-md:text-3xl dark:text-[#55fff6]/50">
              Explore Cases
            </h1>
            <p className="text-[#000] mt-2 dark:text-[#f5f5f5]">
              Browse real-world cases shared by the community.
            </p>
          </div>
          <Link
            href="/writecase"
            onClick={(e) => { if (!uid) { e.preventDefault(); openAuth("signin") } }}
            className="mb-8 flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-gray-500 transition hover:border-[#F97316] dark:border-neutral-700 dark:bg-neutral-900 dark:text-gray-400"
          >
            <Avatar src={user?.photoURL || ""} alt="" sx={{ width: 36, height: 36 }} />
            <span>Share a case...</span>
          </Link>

          {/* Search */}
          <div className="mb-8">
            <input
              type="text"
              placeholder="Search cases..."
              className="w-full md:w-1/2 border p-3 rounded-lg border-[#233D4C] text-[#233D4C] focus:outline-none focus:ring-1 focus:ring-[#55fff6] dark:border-gray-300 dark:placeholder-gray-300"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Categories */}
          <div className="flex md:flex-wrap gap-4 mb-10 overflow-x-auto ">
            {["All", "Business", "Technology", "Law", "Social", "Personal"].map(
              (cat) => (
                <button
                  key={cat}
                  className="px-3 py-2 rounded-full hover:bg-[#F97316] hover:text-[#0F172A] transition
                  text-[#f5f5f5] md:px-4 bg-[#233D4C] duration-200 transition-all cursor-pointer dark:bg-[#55fff6]/60 dark:text-neutral-900"
                  onClick={() => setSearchTerm(cat === "All" ? "" : cat)}
                >
                  {cat}
                </button>
              )
            )}
          </div>

          {/* Case Cards */}
          {loading || searching ? (
            <div role="status"
              aria-label="Loading cases"
              className="grid grid-cols-1 gap-6 @3xl:grid-cols-2 @7xl:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className={i > 1 ? 'hidden md:block' : ''}>
                  <CaseSkeleton />
                </div>
              ))}
            </div>
          ) : (
            <>
              <div
                key={debouncedTerm}
                ref={setGridEl}
                className="grid grid-cols-1 gap-6 @3xl:grid-cols-2 @7xl:grid-cols-3"
              >
                {filteredCases.length === 0 ? (
                  loadError ? (
                    <div className="col-span-full text-center space-y-3 py-10">
                      <p className="text-gray-700 dark:text-gray-300">
                        We couldn't load the cases right now.
                      </p>
                      <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="px-5 py-2 rounded-full bg-[#233D4C] text-[#f5f5f5] hover:opacity-90 hover:text-[#f5f5f5] transition:cursor-pointer disabled:opacity-50 cursor-pointer dark:bg-[#55fff6]/60 dark:text-neutral-900"
                      >
                        Try again
                      </button>
                    </div>
                  ) : (
                    <p>
                      {
                        debouncedTerm.trim() === ""
                          ? "No cases to show yet."
                          : `No result found for "${debouncedTerm.trim()}"${hasMore ? " in the cases loaded so far." : ""}`
                      }
                    </p>
                  )
                ) : (
                  filteredCases.map((caseItem, index) => {
                    const showOwn = !!uid && caseItem.userId === uid && !caseItem.anonymous

                    return (
                      <Reveal key={caseItem.id} index={index} cols={cols}>
                        <CaseCard
                          caseItem={caseItem}
                          avatar={showOwn ? user?.photoURL : caseItem.image}
                          authorName={showOwn ? user?.displayName : caseItem.author}
                          liked={!!likedCases[caseItem.id]}
                          onToggleLike={toggleLike}
                          bookmarked={!!bookmarks[caseItem.id]}
                          onToggleBookmark={toggleBookmark}
                          onCountChange={(n) => updateCommentsCount(caseItem.id, n)}
                          onReport={caseItem.userId === uid ? undefined : handleReport}
                        />
                      </Reveal>
                    )
                  })
                )}
              </div>

              {hasMore && !searching && (
                <div className="flex justify-center mt-10">
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="px-6 py-2 rounded-full bg-[#233D4C] text-[#f5f5f5] hover:opacity-90 hover:text-[#f5f5f5] transition disabled:opacity-50 cursor-pointer dark:bg-[#55fff6]/60 dark:text-neutral-900"
                  >
                    {loadingMore
                      ? "Loading..."
                      : searchTerm.trim()
                        ? "Search more cases"
                        : "Load more"}
                  </button>
                </div>
              )}
            </>
          )}

        </div>
      </div>
      <ReportSheet target={reporting} onClose={() => setReporting(null)} />
    </main>
  )
}

export default Client