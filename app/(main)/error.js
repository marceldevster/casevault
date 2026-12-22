"use client"
import { useEffect } from "react"
import Link from "next/link"

export default function Error({ error, reset }) {
    useEffect(() => {
        console.error(error)
    }, [error])

    return (
        <main className="min-h-[70dvh] flex flex-col items-center justify-center gap-3 px-6 text-center md:gap-4">
            <h1 className="text-2xl font-bold text-[#233D4C] dark:text-white">
                Something went wrong
            </h1>
            <p className="max-w-md text-gray-600 dark:text-gray-300 mt-[-10] mb-2">
                We couldn't load this page. Please try again later.
            </p>
            <div className="flex gap-2 md:gap-3 flex-col">
                <button
                    type="button"
                    onClick={() => reset()}
                    className="rounded-full bg-[#F97316] px-5 py-2 font-semibold text-[#0F172A] cursor-pointer"
                >
                    Try again
                </button>
                <Link
                    href="/"
                    className="tracking-tight text-sm text-[#233D4C]dark:text-gray-200 underline"
                >
                    Back to home
                </Link>
            </div>
        </main>
    )
}