"use client"
import { useState } from "react"
import SwipeableDrawer from "@mui/material/SwipeableDrawer"
import ClientComments from "./ClientComments"
import { ListFilter, MessageSquare } from "lucide-react"

export default function CommentsDrawer({ postId, count = 0, onCountChange }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* COMMENT BUTTON */}
      <button
        type="button"
        aria-label="Open comments"
        onClick={() => setOpen(true)}
        className="dark:text-gray-300 text-gray-500 cursor-pointer"
      >
        <MessageSquare className="w-4 h-4 md:w-5 md:h-5" />
      </button>

      {/* DRAWER */}
      <SwipeableDrawer
        anchor="bottom"
        open={open}
        onClose={() => setOpen(false)}
        onOpen={() => setOpen(true)}
        PaperProps={{
            style: {
                borderTopLeftRadius: "16px",
                borderTopRightRadius: "16px",
            },
        }}
      >
        <div className="p-4 bg-[#f5f5f5] dark:bg-neutral-900">

        <div className="h-[70vh] w-full overflow-y-auto bg-[#f5f5f5] dark:bg-neutral-900">
            <div className="sticky top-0 bg-[#f5f5f5] z-50 dark:bg-neutral-900">
            <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-1 "></div>
            <h2 className="text-gray-700 text-sm font-semibold text-center mb-2 flex items-center justify-center gap-1 dark:bg-neutral-900 dark:text-gray-300">
              {count > 0 ? ` ${count} ` : ""}comments <ListFilter className="h-3 w-3" />
            </h2>

            </div>
            <div className="max-w-2xl mx-auto">
              {open && (
                <ClientComments
                  id={postId}
                  onCountChange={onCountChange}
                  key={open ? "open" : "closed"}
                />
              )}
            </div>
        </div>
        </div>
      </SwipeableDrawer>
    </>
  )
}