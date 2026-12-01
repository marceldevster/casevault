"use client"
import { useEffect, useState } from "react"
import { useAuth } from "@/context/AuthContext"
import Toast from "@/components/Toast"

const fieldClass =
    "w-full rounded-xl border border-white/60 bg-transparent px-5 py-4 text-base text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-[#55fff6]"

export default function ContactForm() {
    const { user } = useAuth()

    const [name, setName] = useState("")
    const [email, setEmail] = useState("")
    const [message, setMessage] = useState("")
    const [website, setWebsite] = useState("") // hidden trap field
    const [sending, setSending] = useState(false)
    const [error, setError] = useState("")
    const [toastOpen, setToastOpen] = useState(false)

    // fill in the details of a signed-in visitor
    useEffect(() => {
        if (!user) return
        setName((prev) => prev || user.displayName || "")
        setEmail((prev) => prev || user.email || "")
    }, [user])

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")

        try {
            setSending(true)

            const res = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, message, website }),
            })
            const data = await res.json().catch(() => ({}))

            if (res.status === 400) {
                return setError(data.error || "Please check your details.")
            }
            if (res.status === 429) {
                return setError("You just sent a message. Please wait a minute and try again.")
            }
            if (!res.ok) throw new Error("failed")

            setMessage("")
            setToastOpen(true)
        } catch (err) {
            console.error(err)
            setError("We couldn't send your message right now. Please try again in a moment.")
        } finally {
            setSending(false)
        }
    }

    return (
        <>
            <form
                onSubmit={handleSubmit}
                noValidate
                className="relative rounded-3xl bg-[#233D4C] p-6 md:p-10 shadow-xl"
            >
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-6">
                    Send us a Message
                </h2>

                {/* trap field for bots */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                    <label>
                        Website
                        <input
                            type="text"
                            tabIndex={-1}
                            autoComplete="off"
                            value={website}
                            onChange={(e) => setWebsite(e.target.value)}
                        />
                    </label>
                </div>

                <div className="space-y-4">
                    <input
                        type="text"
                        aria-label="Your name"
                        autoComplete="name"
                        placeholder="Your Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={80}
                        className={fieldClass}
                    />

                    <input
                        type="email"
                        aria-label="Your email"
                        autoComplete="email"
                        placeholder="Your Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        maxLength={120}
                        className={fieldClass}
                    />

                    <textarea
                        aria-label="Your message"
                        placeholder="Tell us how we can help..."
                        rows={6}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        maxLength={2000}
                        className={`${fieldClass} resize-none`}
                    />
                </div>

                <div role="alert" className="min-h-6 mt-4 text-sm">
                    {error && <p className="text-red-300">{error}</p>}
                </div>

                <button
                    type="submit"
                    disabled={sending}
                    className="mt-2 w-full rounded-xl bg-white py-4 text-base font-semibold text-[#233D4C] transition hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                    {sending ? "Sending..." : "Send Message"}
                </button>
            </form>

            <Toast
                open={toastOpen}
                onClose={() => setToastOpen(false)}
                type="success"
                title="Message sent"
                text="Thank you! We'll get back to you as soon as possible."
            />
        </>
    )
}