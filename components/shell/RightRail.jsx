import Link from "next/link"
import { getPopularCases } from "@/lib/homeData"

const CATEGORIES = ["Business", "Technology", "Law", "Social", "Personal"]

const box = "rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 dark:bg-neutral-900 dark:ring-white/10"
const heading = "text-base font-bold text-[#233D4C] dark:text-white"

export default async function RightRail() {
    const popular = await getPopularCases()

    return (
        <div className="space-y-5">
            <section className={box}>
                <h2 className={heading}>Browse by category</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                    {CATEGORIES.map((c) => (
                        <Link
                            key={c}
                            href={`/explore?q=${c}`}
                            className="rounded-full border border-gray-300 px-3 py-1.5 text-sm text-gray-700 transition hover:border-[#F97316] hover:text-[#F97316] dark:border-neutral-600 dark:text-gray-300"
                        >
                            {c}
                        </Link>
                    ))}
                </div>
            </section>

            {popular.length > 0 && (
                <section className={box}>
                    <h2 className={heading}>Popular cases</h2>
                    <ol className="mt-3 space-y-4">
                        {popular.map((c, i) => (
                            <li key={c.id} className="flex gap-3">
                                <span className="text-lg font-bold text-[#F97316]">{i + 1}</span>
                                <Link href={`/explore/${c.id}`} className="min-w-0 group">
                                    <span className="block truncate text-sm font-semibold capitalize text-gray-900 group-hover:underline dark:text-gray-100">
                                        {c.title}
                                    </span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                        {c.likesCount} likes · {c.commentsCount} comments
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ol>
                </section>
            )}

            <nav aria-label="Site links" className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs text-gray-500 dark:text-gray-400">
                <Link href="/terms" className="hover:underline">Terms</Link>
                <Link href="/privacy" className="hover:underline">Privacy</Link>
                <Link href="/contact" className="hover:underline">Contact</Link>
                <Link href="/about" className="hover:underline">About</Link>
                <span>© {new Date().getFullYear()} CaseVault</span>
            </nav>
        </div>
    )
}