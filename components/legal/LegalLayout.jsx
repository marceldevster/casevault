export default function LegalLayout({ title, updated, children }) {
    return (
        <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 md:py-16 text-gray-800 dark:text-gray-200">
            <h1 className="text-3xl font-bold text-[#233D4C] dark:text-white">{title}</h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Last updated: {updated}</p>

            <div className="mt-6 leading-7 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-[#233D4C] dark:[&_h2]:text-white [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mt-1 [&_a]:text-[#F97316] [&_a]:underline">
                {children}
            </div>
        </main>
    )
}