"use client"
import { useState } from "react"
import Link from "next/link"
import Avatar from "@mui/material/Avatar"
import IconButton from "@mui/material/IconButton"
import SwipeableDrawer from "@mui/material/SwipeableDrawer"
import CircularProgress from "@mui/material/CircularProgress"
import MoreVertIcon from "@mui/icons-material/MoreVert"
import { Patua_One } from "next/font/google"
import { FaHeart, FaRegHeart, FaBookmark, FaRegBookmark } from "react-icons/fa6"
import { IoTrashOutline } from "react-icons/io5"
import CommentsDrawer from "@/components/comments/CommentsDrawer"
import { defaultAvatar } from "@/lib/avatar"
import { useAuth } from "@/context/AuthContext"
import timeAgo from "@/lib/timeAgo"
import { LuPencil, LuFlag } from "react-icons/lu"
import { thumb } from "@/lib/caseImages"

const font = Patua_One({
    subsets: ["latin"],
    weight: ["400"],
})
const SHEET_BG = "#2b2b2b"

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
    onEdit,
    onReport,
}) {
    const [sheetOpen, setSheetOpen] = useState(false)
    const name = authorName || caseItem.author || "Anonymous"
    const closeSheet = () => setSheetOpen(false)
    const { user } = useAuth()

    // The rows in the bottom sheet. To change a row's text or icon, edit it here.
    const ownerActions = [
        {
            key: "edit",
            label: "Edit case",
            icon: <LuPencil />,
            onClick: () => setTimeout(() => onEdit?.(caseItem), 250),
        },
        {
            key: "delete",
            label: "Delete case",
            icon: <IoTrashOutline />,
            danger: true,
            onClick: () => setTimeout(() => onDelete?.(caseItem.id), 250),
        },
    ]

    const actions = showMenu
        ? ownerActions
        : [
            {
                key: "report",
                label: "Report case",
                icon: <LuFlag />,
                onClick: () => setTimeout(() => onReport?.(caseItem), 250),
            },
        ]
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
    const hasMenu = showMenu || Boolean(onReport)

    return (
        <div className="relative h-full flex flex-col rounded-xl p-3 md:p-5 md:pb-3 shadow-md lg:shadow-lg bg-white dark:bg-neutral-900">

            {/* Author */}
            <div className={`flex gap-3 md:gap-5 items-center mb-5 ${hasMenu ? "pr-8" : ""}`}>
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

            {/* Three-dot menu: user's own cases only */}
            {hasMenu && (
                <>
                    <IconButton
                        aria-label="Case options"
                        size="small"
                        disabled={deleting}
                        onClick={() => setSheetOpen(true)}
                        sx={{ position: "absolute", top: 8, right: 8 }}
                    >
                        {deleting ? <CircularProgress size={20} /> : <MoreVertIcon />}
                    </IconButton>

                    <SwipeableDrawer
                        anchor="bottom"
                        open={sheetOpen}
                        onClose={closeSheet}
                        onOpen={() => setSheetOpen(true)}
                        disableSwipeToOpen
                        slotProps={{
                            paper: {
                                sx: {
                                    borderTopLeftRadius: 24,
                                    borderTopRightRadius: 24,
                                    width: "100%",
                                    maxWidth: 980,
                                    mx: "auto",
                                    bgcolor: SHEET_BG,
                                    backgroundImage: "none",
                                },
                            },
                        }}
                    >
                        <div className="px-5 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                            {actions.map((a, i) => {
                                const rowClass = `flex w-full items-center gap-4 py-5 text-lg font-medium cursor-pointer ${i > 0 ? "border-t border-white/10" : ""} ${a.danger ? "text-red-400" : "text-white"}`

                                return a.href ? (
                                    <Link key={a.key} href={a.href} onClick={closeSheet} className={rowClass}>
                                        <span className="text-2xl">{a.icon}</span>
                                        <span>{a.label}</span>
                                    </Link>
                                ) : (
                                    <button
                                        key={a.key}
                                        type="button"
                                        onClick={() => {
                                            closeSheet()
                                            a.onClick?.()
                                        }}
                                        className={rowClass}
                                    >
                                        <span className="text-2xl">{a.icon}</span>
                                        <span>{a.label}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </SwipeableDrawer>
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
            <div className="flex gap-3">
                <p className="min-w-0 flex-1 text-gray-900 dark:text-gray-300 text-base leading-6 italic line-clamp-5 min-h-[7.5rem] whitespace-pre-line [overflow-wrap:anywhere]">
                    {caseItem.description}
                </p>

                {caseItem.images?.[0] && (
                    <div className="relative h-24 w-24 shrink-0">
                        <img
                            src={thumb(caseItem.images[0], 200)}
                            alt=""
                            loading="lazy"
                            className="h-24 w-24 rounded-lg object-cover"
                        />
                        {caseItem.images.length > 1 && (
                            <span className="absolute bottom-1 right-1 rounded-full bg-black/60 px-1.5 text-[10px] font-semibold text-white">
                                +{caseItem.images.length - 1}
                            </span>
                        )}
                    </div>
                )}
            </div>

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