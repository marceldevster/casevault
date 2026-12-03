// Keeps the picture's shape, shrinks its longest side, saves as JPEG.
export const resizeToMax = (file, maxSide = 1280) =>
    new Promise((resolve, reject) => {
        const img = new Image()
        const url = URL.createObjectURL(file)

        img.onload = () => {
            const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
            const w = Math.round(img.width * scale)
            const h = Math.round(img.height * scale)

            const canvas = document.createElement("canvas")
            canvas.width = w
            canvas.height = h
            canvas.getContext("2d").drawImage(img, 0, 0, w, h)

            URL.revokeObjectURL(url)
            canvas.toBlob(
                (blob) => (blob ? resolve(blob) : reject(new Error("resize-failed"))),
                "image/jpeg",
                0.85
            )
        }

        img.onerror = () => {
            URL.revokeObjectURL(url)
            reject(new Error("bad-image"))
        }

        img.src = url
    })

// Uploads one photo to Cloudinary and returns its link.
export const uploadCaseImage = async (file) => {
    const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
    const preset = process.env.NEXT_PUBLIC_CLOUDINARY_CASES_PRESET
    if (!cloud || !preset) throw new Error("upload-not-configured")

    const blob = await resizeToMax(file)

    const form = new FormData()
    form.append("file", blob)
    form.append("upload_preset", preset)

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
        method: "POST",
        body: form,
    })
    if (!res.ok) throw new Error("upload-failed")

    const data = await res.json()
    return data.secure_url
}

// Small square copy of a photo (Cloudinary makes it on the fly).
export const thumb = (url, size = 400) =>
    typeof url === "string" && url.includes("/upload/")
        ? url.replace("/upload/", `/upload/c_fill,w_${size},h_${size},q_auto,f_auto/`)
        : url

// Full-shape copy limited to a width (for the case page).
export const fit = (url, width = 900) =>
    typeof url === "string" && url.includes("/upload/")
        ? url.replace("/upload/", `/upload/c_limit,w_${width},q_auto,f_auto/`)
        : url