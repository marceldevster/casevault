"use client"
import React, { useEffect, useRef, useState } from "react"
import {
  collection, getDocs, orderBy, query,
  doc, getDoc, increment, writeBatch
} from "firebase/firestore"
import { db } from "@/config/firebase"
import { Avatar } from "@mui/material"
import { Patua_One } from "next/font/google"
import { LuLoaderCircle } from "react-icons/lu"
import Link from "next/link"
import { FaRegHeart } from "react-icons/fa6"
import { FaHeart } from "react-icons/fa"
import CommentsDrawer from "@/components/comments/CommentsDrawer"
import { useAuth } from "@/context/AuthContext"

const font = Patua_One({
  subsets: ["latin"],
  weight: ["400"],
})

const Client = () => {
  const { user } = useAuth()
  const uid = user?.uid

  const [cases, setCases] = useState([])
  const [likedCases, setLikedCases] = useState({})
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  // stops a double tap from sending two likes for the same case
  const pendingLikes = useRef(new Set())

  const filteredCases =
    searchTerm.trim() === ""
      ? cases
      : cases.filter((caseItem) => {
        const title = caseItem.title?.toLowerCase() || ""
        const description = caseItem.description?.toLowerCase() || ""
        const category = caseItem.category?.toLowerCase() || ""
        const search = searchTerm.toLowerCase()

        return (
          title.includes(search) ||
          description.includes(search) ||
          category.includes(search)
        )
      })

  // 1. Load the cases once (works for signed-in and signed-out visitors)
  useEffect(() => {
    const fetchCases = async () => {
      try {
        const q = query(
          collection(db, "cases"),
          orderBy("createdAt", "desc")
        )

        const querySnapshot = await getDocs(q)

        const casesArray = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }))

        setCases(casesArray)
      } catch (error) {
        console.error("Error fetching cases:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchCases()
  }, [])

  // 2. Once cases are loaded and we know who is signed in, check which ones they liked
  useEffect(() => {
    if (loading) return

    if (!uid) {
      setLikedCases({})
      return
    }

    const fetchLikes = async () => {
      try {
        const snaps = await Promise.all(
          cases.map(c => getDoc(doc(db, "cases", c.id, "likes", uid)))
        )

        const likedMap = {}
        snaps.forEach((snap, index) => {
          if (snap.exists()) likedMap[cases[index].id] = true
        })

        setLikedCases(likedMap)
      } catch (error) {
        console.error("Error fetching likes:", error)
      }
    }

    fetchLikes()
  }, [uid, loading])

  // Like / unlike: update the screen first, save in the background, undo if it fails
  const toggleLike = async (caseId) => {
    if (!uid) return alert("Login first")
    if (pendingLikes.current.has(caseId)) return
    pendingLikes.current.add(caseId)

    const wasLiked = !!likedCases[caseId]
    const delta = wasLiked ? -1 : 1

    // 1. instant UI update
    setLikedCases(prev => ({ ...prev, [caseId]: !wasLiked }))
    setCases(prev =>
      prev.map(item =>
        item.id === caseId
          ? { ...item, likesCount: Math.max(0, (item.likesCount || 0) + delta) }
          : item
      )
    )

    try {
      // 2. save to the database (like document + count succeed or fail together)
      const caseRef = doc(db, "cases", caseId)
      const likeRef = doc(db, "cases", caseId, "likes", uid)
      const batch = writeBatch(db)

      if (wasLiked) {
        batch.delete(likeRef)
        batch.update(caseRef, { likesCount: increment(-1) })
      } else {
        batch.set(likeRef, { likedAt: new Date() })
        batch.update(caseRef, { likesCount: increment(1) })
      }

      await batch.commit()
    } catch (error) {
      console.error("Error toggling like:", error)

      // 3. saving failed, so put the screen back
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
    const weeks = Math.floor(days / 7)
    const months = Math.floor(days / 30)
    const years = Math.floor(days / 365)

    if (seconds < 60) return "Just now"
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`
    if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`
    if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`
    if (weeks < 5) return `${weeks} week${weeks > 1 ? "s" : ""} ago`
    if (months < 12) return `${months} month${months > 1 ? "s" : ""} ago`
    return `${years} year${years > 1 ? "s" : ""} ago`
  }

  return (
    <main className="min-h-dvh bg-[#f5f5f5] dark:bg-neutral-800">
      <div className="pt-10 pb-10 lg:pt-24 lg:pb-20 md:pt-20 md:pb-16 min-h-dvh px-4 md:px-6 max-md:text-sm">
        <div className="max-w-7xl mx-auto">

          {/* Header */}
          <div className="mb-10 max-md:px-2">
            <h1 className="text-4xl font-bold text-[#233D4C] max-md:text-3xl dark:text-[#55fff6]/50">
              Explore Cases
            </h1>
            <p className="text-[#000] mt-2 dark:text-[#f5f5f5]">
              Browse real-world cases shared by the community.
            </p>
          </div>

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
          {
            loading ?
              <span className='flex items-center justify-center gap-1 md:mt-20 mt-10 dark:text-gray-300'>
                <LuLoaderCircle className='text-xl animate-spin text-center' />
                <p>loading...</p>
              </span>
              :
              <div className="grid md:grid-cols-2 gap-6 lg:grid-cols-3">
                {filteredCases.length === 0 ? (
                  <p className='text-gray-700 text-center col-span-full'>
                    No result found for "{searchTerm}"
                  </p>
                ) : (
                  filteredCases.map(caseItem => (
                    <div key={caseItem.id} className="rounded-xl p-3 md:p-5 md:pb-3 shadow-md lg:shadow-lg bg-white dark:bg-neutral-900">
                      <div className='flex gap-3 md:gap-5 items-center mb-5'>
                        <Avatar alt={caseItem.name} src={caseItem.image} sx={{
                          width: { xs: 48, sm: 54, md: 60 },
                          height: { xs: 48, sm: 54, md: 60 },
                        }} className=' cursor-pointer ' />
                        <div>
                          <div className={`mt-4 text-base md:text-lg text-[#233D4C] dark:text-gray-200 ${font.className}`}>
                            {caseItem.author}
                          </div>
                          <span className="md:text-sm text-gray-800 text-xs dark:text-gray-300">
                            {caseItem.category}
                          </span>
                          <p className='text-xs text-yellow-800 dark:text-yellow-600'>
                            Occurance Date: <span>{caseItem.date}</span>
                          </p>
                        </div>
                      </div>

                      <h2 className="font-bold text-md md:text-lg text-yellow-700 mb-2 capitalize dark:text-[#55fff6]/60">
                        {caseItem.title}
                      </h2>

                      <p className="text-gray-900 dark:text-gray-300 text-md md:text-base italic mx-auto 
                        overflow-hidden 
                        [display:-webkit-box] 
                        [-webkit-line-clamp:10] 
                        md:[-webkit-line-clamp:8] 
                        [-webkit-box-orient:vertical]">
                        {caseItem.description}
                      </p>

                      <Link className='md:text-sm text-xs underline text-red-500 dark:text-red-400' href={`/explore/${caseItem.id}`}>
                        Read more
                      </Link>
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center gap-5">
                          <p className="flex items-center gap-1 md:text-lg">
                            {likedCases[caseItem.id] ? (
                              <FaHeart
                                className="text-red-400 cursor-pointer text-xl md:text-2xl"
                                onClick={() => toggleLike(caseItem.id)}
                              />
                            ) : (
                              <FaRegHeart
                                className="cursor-pointer text-gray-500 dark:text-gray-300 text-xl md:text-2xl"
                                onClick={() => toggleLike(caseItem.id)}
                              />
                            )}
                            <span className="md:text-lg text-sm text-gray-500 dark:text-gray-300">
                              {caseItem.likesCount || 0}
                            </span>
                          </p>
                          <div className="flex items-center gap-1">
                            <p className="md:text-lg text-gray-500 mt-[3px] cursor-pointer">
                              <CommentsDrawer
                                postId={caseItem.id}
                                count={
                                  <span className="md:text-lg text-2xl text-gray-500 dark:text-gray-300">
                                    {caseItem.commentsCount || 0}
                                  </span>
                                }
                                onCountChange={(n) => updateCommentsCount(caseItem.id, n)}
                              />
                            </p>
                            <span className="text-sm md:text-base text-gray-800 dark:text-gray-300">{caseItem.commentsCount || 0}</span>
                          </div>
                        </div>
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                          {timeAgo(caseItem.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
          }

        </div>
      </div>
    </main>
  )
}

export default Client