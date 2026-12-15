"use client"
import { useEffect, useState } from "react"
import Dialog from "@mui/material/Dialog"
import Drawer from "@mui/material/Drawer"
import useMediaQuery from "@mui/material/useMediaQuery"
import { LuX } from "react-icons/lu"
import { auth } from "@/config/firebase"
import Toast from "@/components/Toast"

const REASONS = [
    { value: "harassment", label: "Harassment or hate" },
    { value: "private-info", label: "Shares private information" },
    { value: "misleading", label: "False or misleading" },
    { value: "graphic", label: "Graphic or sexual content" },
    { value: "spam", label: "Spam or scam" },
    { value: "other", label: "Something else" },
]

function ReportForm({ target, onClose, onSent }) {
    const [reason, setReason] = useState("")
    const [details, setDetails] = useState("")
    const [sending, setSending] = useState(false)
    const [error, setError] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")

        if (!reason) return setError("Choose a reason.")

        try {
            setSending(true)

            const token = await auth.currentUser?.getIdToken()
            if (!token) return setError("Please sign in to send a report.")

            const res = await fetch("/api/report", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    type: target.type,
                    caseId: target.caseId,
                    commentId: target.commentId,
                    reason,
                    details,
                }),
            })
            if (!res.ok) throw new Error(String(res.status))

            onSent?.()
        } catch (err) {
            console.error(err)
            setError("We couldn't send your report. Please try again.")
        } finally {
            setSending(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            <p className="mt-4 text-sm text-gray-200 text-center">
                Why are you reporting this {target.type}?
            </p>

            <div className="mt-4 space-y-2">
                {REASONS.map((r) => (
                    <label
                        key={r.value}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm ${reason === r.value
                            ? "border-[#F97316] bg-[#F97316]/10"
                            : "border-gray-500"
                            }`}
                    >
                        <input
                            type="radio"
                            name="reason"
                            value={r.value}
                            checked={reason === r.value}
                            onChange={() => setReason(r.value)}
                            className="h-4 w-4 accent-[#F97316]"
                        />
                        {r.label}
                    </label>
                ))}
            </div>

            <label htmlFor="report-details" className="block text-sm font-semibold mt-5 mb-1">
                More details (optional)
            </label>
            <textarea
                id="report-details"
                rows={3}
                maxLength={500}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="w-full resize-none rounded-md border border-gray-400 bg-transparent px-3 py-2.5 text-base text-[#f5f5f5] placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#55fff6]"
                placeholder="Tell us what's wrong"
            />

            {error && (
                <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>
            )}

            <button
                type="submit"
                disabled={sending}
                className="mt-5 w-full rounded-md bg-[#F97316] py-2.5 text-sm font-semibold text-[#0F172A] transition hover:opacity-80 disabled:opacity-50 cursor-pointer"
            >
                {sending ? "Sending..." : "Send report"}
            </button>

            <button
                type="button"
                onClick={onClose}
                className="mt-3 w-full text-sm text-gray-300 hover:text-white cursor-pointer"
            >
                Cancel
            </button>
        </form>
    )
}

export default function ReportSheet({ target, onClose }) {
    const isDesktop = useMediaQuery("(min-width:768px)", { noSsr: true })

    const [last, setLast] = useState(target)
    const [toastOpen, setToastOpen] = useState(false)

    useEffect(() => {
        if (target) setLast(target)
    }, [target])

    const open = Boolean(target)
    const data = target || last

    const handleSent = () => {
        onClose?.()
        setToastOpen(true)
    }

    const content = data && (
        <div className="relative px-5 sm:px-8 pt-3 md:pt-8 pb-8 text-[#f5f5f5]">
            <div className="w-10 h-1 bg-gray-500 rounded-full mx-auto mb-4 md:hidden" />

            <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full text-gray-300 hover:bg-white/10 cursor-pointer"
            >
                <LuX className="text-xl" />
            </button>

            <h2 className="text-xl font-semibold text-center">Report</h2>

            <ReportForm
                key={`${data.type}-${data.commentId || data.caseId}`}
                target={data}
                onClose={onClose}
                onSent={handleSent}
            />
        </div>
    )

    return (
        <>
            {data && isDesktop && (
                <Dialog
                    open={open}
                    onClose={onClose}
                    fullWidth
                    maxWidth="xs"
                    slotProps={{
                        paper: {
                            sx: { borderRadius: "16px", bgcolor: "#233D4C", backgroundImage: "none", m: 2 },
                        },
                    }}
                >
                    {content}
                </Dialog>
            )}

            {data && !isDesktop && (
                <Drawer
                    anchor="bottom"
                    open={open}
                    onClose={onClose}
                    slotProps={{
                        paper: {
                            sx: {
                                borderTopLeftRadius: 24,
                                borderTopRightRadius: 24,
                                maxHeight: "92dvh",
                                width: "100%",
                                maxWidth: 560,
                                mx: "auto",
                                overflowY: "auto",
                                bgcolor: "#233D4C",
                                backgroundImage: "none",
                            },
                        },
                    }}
                >
                    {content}
                </Drawer>
            )}

            <Toast
                open={toastOpen}
                onClose={() => setToastOpen(false)}
                type="success"
                title="Report sent"
                text="Thank you. We'll take a look."
            />
        </>
    )
}