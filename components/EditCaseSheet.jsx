"use client"
import { useEffect, useState } from "react"
import Dialog from "@mui/material/Dialog"
import Drawer from "@mui/material/Drawer"
import useMediaQuery from "@mui/material/useMediaQuery"
import { Formik, Form, Field, ErrorMessage } from "formik"
import { doc, updateDoc, serverTimestamp } from "firebase/firestore"
import { LuX, LuLoaderCircle } from "react-icons/lu"
import { db } from "@/config/firebase"
import { caseSchema, todayLocal } from "@/lib/caseSchema"

const fieldClass =
    "w-full rounded-md border border-gray-400 bg-transparent px-3 py-2.5 text-base text-[#f5f5f5] placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#55fff6]"
const labelClass = "block text-sm text-[#f5f5f5] mb-1 mt-4 font-semibold"
const errorClass = "mt-1 text-xs text-red-300"

function EditForm({ data, onClose, onSaved }) {
    const [error, setError] = useState("")

    return (
        <Formik
            enableReinitialize
            initialValues={{
                title: data.title || "",
                category: data.category || "",
                description: data.description || "",
                date: data.date || "",
            }}
            validationSchema={caseSchema}
            onSubmit={async (values, { setSubmitting }) => {
                setError("")

                const changes = {
                    title: values.title.trim(),
                    category: values.category,
                    description: values.description.trim(),
                    date: values.date,
                }

                try {
                    await updateDoc(doc(db, "cases", data.id), {
                        ...changes,
                        updatedAt: serverTimestamp(),
                    })
                    onSaved?.(data.id, changes)
                } catch (err) {
                    console.error("Could not update case:", err)
                    setError("We couldn't save your changes. Please try again.")
                } finally {
                    setSubmitting(false)
                }
            }}
        >
            {({ values, isSubmitting, dirty }) => (
                <Form noValidate>
                    <label htmlFor="edit-title" className={labelClass}>Case title</label>
                    <Field id="edit-title" name="title" placeholder="Enter case title" className={fieldClass} />
                    <ErrorMessage name="title" component="p" className={errorClass} />

                    <label htmlFor="edit-category" className={labelClass}>Category</label>
                    <Field
                        as="select"
                        id="edit-category"
                        name="category"
                        className={`${fieldClass} [&>option]:bg-white [&>option]:text-gray-900`}
                    >
                        <option value="">Select category</option>
                        <option value="business">Business</option>
                        <option value="technology">Technology</option>
                        <option value="law">Law</option>
                        <option value="social">Social</option>
                        <option value="personal">Personal</option>
                    </Field>
                    <ErrorMessage name="category" component="p" className={errorClass} />

                    <label htmlFor="edit-description" className={labelClass}>Case description</label>
                    <Field
                        as="textarea"
                        id="edit-description"
                        name="description"
                        rows={6}
                        maxLength={5000}
                        placeholder="Describe the case in detail..."
                        className={`${fieldClass} resize-none`}
                    />
                    <div className="flex items-start justify-between gap-3">
                        <ErrorMessage name="description" component="p" className={errorClass} />
                        <p className="ml-auto mt-1 text-xs text-gray-300">
                            {values.description.length} / 5000
                        </p>
                    </div>

                    <label htmlFor="edit-date" className={labelClass}>Incident date</label>
                    <Field
                        id="edit-date"
                        type="date"
                        name="date"
                        max={todayLocal()}
                        className={`${fieldClass} [color-scheme:dark]`}
                    />
                    <ErrorMessage name="date" component="p" className={errorClass} />

                    {error && (
                        <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>
                    )}

                    <button
                        type="submit"
                        disabled={isSubmitting || !dirty}
                        className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-[#F97316] py-2.5 text-sm font-semibold text-[#0F172A] transition hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {isSubmitting ? (
                            <>
                                <LuLoaderCircle className="animate-spin" /> Saving...
                            </>
                        ) : (
                            "Save changes"
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={onClose}
                        className="mt-3 w-full text-sm text-gray-300 hover:text-white cursor-pointer"
                    >
                        Cancel
                    </button>
                </Form>
            )}
        </Formik>
    )
}

export default function EditCaseSheet({ caseItem, onClose, onSaved }) {
    const isDesktop = useMediaQuery("(min-width:768px)", { noSsr: true })

    // keep showing the last case while the sheet slides away
    const [last, setLast] = useState(caseItem)
    useEffect(() => {
        if (caseItem) setLast(caseItem)
    }, [caseItem])

    const open = Boolean(caseItem)
    const data = caseItem || last
    if (!data) return null

    const content = (
        <div className="relative px-5 sm:px-8 pt-3 md:pt-8 pb-8 text-[#f5f5f5]">
            {/* grab handle: phones only */}
            <div className="w-10 h-1 bg-gray-500 rounded-full mx-auto mb-4 md:hidden" />

            <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full text-gray-300 hover:bg-white/10 cursor-pointer"
            >
                <LuX className="text-xl" />
            </button>

            <h2 className="text-xl font-semibold text-center">Edit case</h2>

            <EditForm key={data.id} data={data} onClose={onClose} onSaved={onSaved} />
        </div>
    )

    // Tablet and desktop: a centered window
    if (isDesktop) {
        return (
            <Dialog
                open={open}
                onClose={onClose}
                fullWidth
                maxWidth="sm"
                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: "16px",
                            bgcolor: "#233D4C",
                            backgroundImage: "none",
                            m: 2,
                        },
                    },
                }}
            >
                {content}
            </Dialog>
        )
    }

    // Phones: slides up from the bottom
    return (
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
    )
}