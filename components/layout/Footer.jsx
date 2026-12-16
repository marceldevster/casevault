import React from "react"
import Link from "next/link"
import { FaXTwitter } from "react-icons/fa6"
import { Denk_One } from "next/font/google"
import { Mail } from "lucide-react"

const protest = Denk_One({
    subsets: ["latin"],
    weight: ["400"],
})

const linkClass = "hover:text-amber-500 transition cursor-pointer text-gray-300"

const Footer = () => {
    return (
        <footer className="bg-[#233D4C]">
            <div className="md:px-10 mx-auto px-6 py-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 md:gap-12 gap-8">

                <div className="max-md:grid max-md:place-items-center">
                    <h2 className={`md:text-xl text-lg font-semibold text-[#F5F5F5] ${protest.className}`}>
                        Case<span className="font-bold">Vault</span>
                    </h2>
                    <p className="text-sm text-gray-400 mt-2 leading-tight max-md:text-center max-md:max-w-xs md:min-w-xs">
                        A platform for documenting, analyzing, and learning from real-world cases.
                    </p>
                </div>

                <nav aria-label="Site" className="flex flex-col items-center text-center">
                    <h3 className="font-semibold text-white text-md mb-3">Navigation</h3>
                    <div className="flex flex-col space-y-2 text-sm">
                        <Link href="/" className={linkClass}>Home</Link>
                        <Link href="/explore" className={linkClass}>Explore</Link>
                        <Link href="/writecase" className={linkClass}>Write Case</Link>
                        <Link href="/profile" className={linkClass}>My Vault</Link>
                    </div>
                </nav>

                <nav aria-label="Legal" className="flex flex-col items-center text-center">
                    <h3 className="text-md font-semibold text-[#F5F5F5] mb-3">Legal</h3>
                    <div className="flex flex-col space-y-2 text-sm">
                        <Link href="/about" className={linkClass}>About</Link>
                        <Link href="/privacy" className={linkClass}>Privacy Policy</Link>
                        <Link href="/terms" className={linkClass}>Terms of Use</Link>
                    </div>
                </nav>

                <div className="flex flex-col items-center gap-4">
                    <h3 className="text-md font-semibold text-[#F5F5F5]">Contact</h3>

                    <a
                        href="mailto:casevaultinfo@gmail.com"
                        className="flex items-center gap-3 text-gray-300 hover:text-amber-500 transition"
                    >
                        <Mail className="w-5 h-5 text-[#55fff6]" />
                        <span className="text-sm">casevaultinfo@gmail.com</span>
                    </a>

                    <Link href="/contact" className={`text-sm ${linkClass}`}>
                        Send us a message
                    </Link>

                    <a
                        href="https://x.com/Nonni_d3v"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="CaseVault on X"
                        className="w-10 h-10 rounded-full bg-gray-800 text-white flex items-center justify-center text-lg hover:bg-gray-700 transition"
                    >
                        <FaXTwitter />
                    </a>
                </div>
            </div>

            <div className="text-center md:text-sm text-gray-400 py-4 border-t border-gray-500 text-xs">
                © {new Date().getFullYear()} CaseVault. All rights reserved.
            </div>
        </footer>
    )
}

export default Footer