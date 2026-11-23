export default function CaseSkeleton() {
    const bar = "rounded bg-gray-200 dark:bg-neutral-700"

    return (
        <div
            aria-hidden="true"
            className="rounded-xl p-5 shadow-md bg-white dark:bg-neutral-900 animate-pulse"
        >
            {/* Author */}
            <div className="flex gap-3 md:gap-4 items-center mb-4">
                <div className="w-[55px] h-[55px] rounded-full shrink-0 bg-gray-200 dark:bg-neutral-700" />
                <div className="flex-1 space-y-2">
                    <div className={`h-4 w-1/2 ${bar}`} />
                    <div className={`h-3 w-2/3 ${bar}`} />
                    <div className={`h-3 w-1/3 ${bar}`} />
                </div>
            </div>

            {/* Title */}
            <div className={`h-5 w-3/4 mb-3 ${bar}`} />

            {/* Description */}
            <div className="space-y-2">
                <div className={`h-3 w-full ${bar}`} />
                <div className={`h-3 w-full ${bar}`} />
                <div className={`h-3 w-full ${bar}`} />
                <div className={`h-3 w-full ${bar}`} />
                <div className={`h-3 w-full ${bar}`} />
                <div className={`h-3 w-full ${bar}`} />
                <div className={`h-3 w-2/3 ${bar}`} />
                <div className={`h-3 w-1/3 ${bar}`} />
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between mt-6">
                <div className={`h-4 w-12 ${bar}`} />
                <div className={`h-3 w-20 ${bar}`} />
            </div>
        </div>
    )
}