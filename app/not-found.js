import Link from "next/link"
import Navbar from "@/components/layout/Navbar"

export default function NotFound() {
    return (
        <div className="flex min-h-dvh flex-col">
            <Navbar />

            <main className="flex flex-1 flex-col items-center justify-center gap- px-6 py-16 text-center md:gap-4">
                <p className="text-6xl font-bold text-neutral-800 dark:text-neutral-100">404</p>

                <h1 className="text-2xl font-bold text-[#233D4C] dark:text-white mt-[-5]">
                    Page not found
                </h1>

                <p className="max-w-md text-gray-600 dark:text-gray-300 mt-3 mb-2">
                    The page you're looking for doesn't exist, or it has been removed.
                </p>

                <div className="flex flex-col gap-2 md:gap-3">
                    <Link
                        href="/explore"
                        className="rounded-full bg-[#F97316] px-5 py-2 font-semibold text-[#0F172A]"
                    >
                        Explore cases
                    </Link>
                    <Link
                        href="/"
                        className="tracking-tight text-sm text-[#233D4C] dark:text-gray-200 underline"
                    >
                        Back to home
                    </Link>
                </div>
            </main>
        </div>
    )
}