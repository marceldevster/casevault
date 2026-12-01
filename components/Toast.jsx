"use client"
import Snackbar from "@mui/material/Snackbar"
import Slide from "@mui/material/Slide"
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded"
import ErrorRoundedIcon from "@mui/icons-material/ErrorRounded"
import CloseRoundedIcon from "@mui/icons-material/CloseRounded"

export default function Toast({
    open,
    onClose,
    type = "success", // "success" | "error"
    title,
    text,
    duration = 4500,
}) {
    const isError = type === "error"

    return (
        <Snackbar
            open={open}
            autoHideDuration={duration}
            onClose={(_, reason) => {
                if (reason === "clickaway") return
                onClose?.()
            }}
            anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
            slots={{ transition: Slide }}
            slotProps={{ transition: { direction: "up" } }}
            sx={{
                // keeps it clear of the iPhone home bar
                "&.MuiSnackbar-anchorOriginBottomCenter": {
                    bottom: "calc(env(safe-area-inset-bottom, 0px) + 16px)",
                },
            }}
        >
            <div
                role={isError ? "alert" : "status"}
                className="flex w-[min(92vw,26rem)] items-start gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 shadow-lg dark:border-neutral-700 dark:bg-neutral-800 dark:text-gray-100"
            >
                {isError ? (
                    <ErrorRoundedIcon className="mt-0.5 shrink-0 text-red-500" />
                ) : (
                    <CheckCircleRoundedIcon className="mt-0.5 shrink-0 text-emerald-500" />
                )}

                <div className="min-w-0 flex-1 text-sm">
                    {title && <p className="font-semibold">{title}</p>}
                    {text && <p className="text-gray-600 dark:text-gray-300">{text}</p>}
                </div>

                <button
                    type="button"
                    aria-label="Close"
                    onClick={() => onClose?.()}
                    className="shrink-0 rounded-full p-1 text-gray-500 hover:bg-black/5 dark:text-gray-300 dark:hover:bg-white/10 cursor-pointer"
                >
                    <CloseRoundedIcon fontSize="small" />
                </button>
            </div>
        </Snackbar>
    )
}