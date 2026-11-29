"use client"
import { useState } from "react"
import Link from "next/link"
import Avatar from "@mui/material/Avatar"
import IconButton from "@mui/material/IconButton"
import Menu from "@mui/material/Menu"
import MenuItem from "@mui/material/MenuItem"
import ListItemIcon from "@mui/material/ListItemIcon"
import ListItemText from "@mui/material/ListItemText"
import CircularProgress from "@mui/material/CircularProgress"
import MoreVertIcon from "@mui/icons-material/MoreVert"
import { Patua_One } from "next/font/google"
import { FaHeart, FaRegHeart, FaBookmark, FaRegBookmark } from "react-icons/fa6"
import { LuPencil } from "react-icons/lu"
import { IoTrashOutline } from "react-icons/io5"
import CommentsDrawer from "@/components/comments/CommentsDrawer"
import { defaultAvatar } from "@/lib/avatar"
import { useAuth } from "@/context/AuthContext"

const font = Patua_One({
    subsets: ["latin"],
    weight: ["400"],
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

export default function CaseCard({
    caseItem,
    avatar,
    authorName,
    liked = false,
    onToggleLike,
    bookmarked = false,
    onToggleBookmark,
    onCountChange,
    showMenu = false,
    deleting = false,
    onDelete,
}) {
    const [anchor, setAnchor] = useState(null)
    const name = authorName || caseItem.author || "Anonymous"
    const closeMenu = () => setAnchor(null)
    const { user } = useAuth()

    // counters: each tap that turns something ON bumps the number, which replays the animation
    const [likeAnim, setLikeAnim] = useState(0)
    const [saveAnim, setSaveAnim] = useState(0)

    const handleLike = () => {
        if (user && !liked) setLikeAnim((n) => n + 1)
        onToggleLike?.(caseItem.id)
    }

    const handleBookmark = () => {
        if (user && !bookmarked) setSaveAnim((n) => n + 1)
        onToggleBookmark?.(caseItem.id)
    }

    return (
        <div className="relative h-full flex flex-col rounded-xl p-3 md:p-5 md:pb-3 shadow-md lg:shadow-lg bg-white dark:bg-neutral-900">

            {/* Author */}
            <div className={`flex gap-3 md:gap-5 items-center mb-5 ${showMenu ? "pr-8" : ""}`}>
                <Avatar
                    alt={name}
                    src={avatar || defaultAvatar(name)}
                    sx={{
                        width: { xs: 48, sm: 54, md: 60 },
                        height: { xs: 48, sm: 54, md: 60 },
                    }}
                    className="shrink-0"
                />
                <div className="min-w-0 flex-1">
                    <div className={`mt-4 truncate text-base md:text-lg text-[#233D4C] dark:text-gray-200 ${font.className}`}>
                        {name}
                    </div>
                    <span className="block truncate md:text-sm text-gray-800 text-xs dark:text-gray-300 capitalize">
                        {caseItem.category}
                    </span>
                    <p className="truncate text-xs text-yellow-800 dark:text-yellow-600">
                        Occurrence Date: <span>{caseItem.date}</span>
                    </p>
                </div>
            </div>

            {/* Three-dot menu: your own cases only */}
            {showMenu && (
                <>
                    <IconButton
                        aria-label="Case options"
                        size="small"
                        disabled={deleting}
                        onClick={(e) => setAnchor(e.currentTarget)}
                        sx={{ position: "absolute", top: 8, right: 8 }}
                    >
                        {deleting ? <CircularProgress size={20} /> : <MoreVertIcon />}
                    </IconButton>

                    <Menu
                        anchorEl={anchor}
                        open={Boolean(anchor)}
                        onClose={closeMenu}
                        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                        transformOrigin={{ vertical: "top", horizontal: "right" }}
                    >
                        <MenuItem component={Link} href={`/vault/${caseItem.id}`} onClick={closeMenu}>
                            <ListItemIcon sx={{ minWidth: 36 }}>
                                <LuPencil className="text-lg" />
                            </ListItemIcon>
                            <ListItemText>Edit</ListItemText>
                        </MenuItem>

                        <MenuItem
                            onClick={() => {
                                closeMenu()
                                onDelete?.(caseItem.id)
                            }}
                            sx={{ color: "error.main" }}
                        >
                            <ListItemIcon sx={{ minWidth: 36, color: "error.main" }}>
                                <IoTrashOutline className="text-lg" />
                            </ListItemIcon>
                            <ListItemText>Delete</ListItemText>
                        </MenuItem>
                    </Menu>
                </>
            )}

            {/* Title: one line */}
            <h2
                title={caseItem.title}
                className="truncate font-bold text-base md:text-lg leading-7 text-yellow-700 mb-2 capitalize dark:text-[#55fff6]/60"
            >
                {caseItem.title}
            </h2>

            {/* Description: always reserves 5 lines so every card is the same height */}
            <p className="text-gray-900 dark:text-gray-300 text-base leading-6 italic line-clamp-7 min-h-[7.5rem] [overflow-wrap:anywhere]">
                {caseItem.description}
            </p>

            <Link
                className="self-start mt-1 md:text-sm text-xs underline text-red-500 dark:text-red-400"
                href={`/explore/${caseItem.id}`}
            >
                Read more
            </Link>

            {/* Footer: pinned to the bottom */}
            <div className="mt-auto pt-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-4 md:gap-5">
                    <button
                        type="button"
                        aria-label={liked ? "Unlike" : "Like"}
                        aria-pressed={liked}
                        onClick={handleLike}
                        className="flex items-center gap-1 cursor-pointer active:scale-90 transition-transform"
                    >
                        <span className="relative inline-flex">
                            {liked ? (
                                <FaHeart
                                    key={likeAnim}
                                    className={`text-red-400 text-md md:text-xl ${likeAnim ? "like-pop" : ""}`}
                                />
                            ) : (
                                <FaRegHeart className="text-gray-500 dark:text-gray-300 text-md md:text-xl" />
                            )}
                            {liked && likeAnim > 0 && (
                                <span key={`ring-${likeAnim}`} aria-hidden="true" className="pop-ring text-red-400" />
                            )}
                        </span>
                        <span className="md:text-lg text-sm text-gray-500 dark:text-gray-300">
                            {caseItem.likesCount || 0}
                        </span>
                    </button>
                    <div className="flex items-center gap-1">
                        <CommentsDrawer
                            postId={caseItem.id}
                            count={caseItem.commentsCount || 0}
                            onCountChange={onCountChange}
                        />
                        <span className="text-sm md:text-base text-gray-500 dark:text-gray-300">
                            {caseItem.commentsCount || 0}
                        </span>
                    </div>
                    <button
                        type="button"
                        aria-label={bookmarked ? "Remove from saved" : "Save case"}
                        aria-pressed={bookmarked}
                        onClick={handleBookmark}
                        className="shrink-0 cursor-pointer active:scale-90 transition-transform"
                    >
                        <span className="relative inline-flex">
                            {bookmarked ? (
                                <FaBookmark
                                    key={saveAnim}
                                    className={`text-[#F97316] text-md md:text-xl ${saveAnim ? "bookmark-pop" : ""}`}
                                />
                            ) : (
                                <FaRegBookmark className="text-gray-500 dark:text-gray-300 text-md md:text-xl" />
                            )}
                            {bookmarked && saveAnim > 0 && (
                                <span key={`ring-${saveAnim}`} aria-hidden="true" className="pop-ring text-[#F97316]" />
                            )}
                        </span>
                    </button>
                </div>

                <div className="flex items-center gap-3 min-w-0">
                    <span className="truncate text-xs font-semibold text-gray-500 dark:text-gray-400">
                        {timeAgo(caseItem.createdAt)}
                    </span>
                </div>
            </div>
        </div>
    )
}