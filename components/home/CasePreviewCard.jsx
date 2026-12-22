import Link from "next/link"
import { FaRegHeart } from "react-icons/fa6"
import { LuMessageCircle } from "react-icons/lu"
import { defaultAvatar } from "@/lib/avatar"
import { thumb } from "@/lib/caseImages"

const formatDate = (iso) =>
    iso
        ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
        : ""

export default function CasePreviewCard({ c }) {
    return (
        <Link
            href={`/explore/${c.id}`}
            className="group flex h-full flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-md dark:bg-neutral-900 dark:ring-white/10"
        >
            {c.cover && (
                <img
                    src={thumb(c.cover, 700)}
                    alt=""
                    loading="lazy"
                    className="mb-4 aspect-video w-full rounded-xl object-cover"
                />
            )}

            <div className="flex items-center gap-2 text-sm">
                <img
                    src={c.avatar || defaultAvatar(c.author)}
                    alt=""
                    className="h-7 w-7 rounded-full"
                />
                <span className="truncate font-medium text-gray-800 dark:text-gray-200">{c.author}</span>
                {c.category && (
                    <span className="ml-auto shrink-0 rounded-full bg-[#F97316]/15 px-2.5 py-0.5 text-xs font-semibold capitalize text-[#c2570c] dark:text-[#F97316]">
                        {c.category}
                    </span>
                )}
            </div>

            <h3 className="mt-3 line-clamp-2 text-lg font-bold capitalize text-[#233D4C] group-hover:underline dark:text-white [overflow-wrap:anywhere]">
                {c.title}
            </h3>

            <p className="mt-2 line-clamp-3 text-sm leading-6 text-gray-600 dark:text-gray-300 [overflow-wrap:anywhere]">
                {c.description}
            </p>

            <div className="mt-auto flex items-center gap-4 pt-4 text-xs text-gray-500 dark:text-gray-400">
                <span className="flex items-center gap-1"><FaRegHeart /> {c.likesCount}</span>
                <span className="flex items-center gap-1"><LuMessageCircle /> {c.commentsCount}</span>
                <span className="ml-auto">{formatDate(c.createdAt)}</span>
            </div>
        </Link>
    )
}