import * as Yup from "yup"

// today's date in the visitor's own time zone, as YYYY-MM-DD
export const todayLocal = () => {
    const d = new Date()
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
    return d.toISOString().slice(0, 10)
}

export const caseSchema = Yup.object({
    title: Yup.string()
        .trim()
        .required("This is a required field")
        .min(3, "Too short")
        .max(30, "Max of 30 characters"),
    category: Yup.string().required("Select one"),
    description: Yup.string()
        .trim()
        .required("This is a required field")
        .min(30, "Tell us a bit more (at least 30 characters)")
        .max(5000, "Max of 5000 characters"),
    date: Yup.string()
        .required("Pick the incident date")
        .test("not-future", "The date can't be in the future", (v) => !v || v <= todayLocal()),
})