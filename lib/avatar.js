// Automatic avatar: initials on a colored background, made from the name.
export const defaultAvatar = (name = "user") =>
    `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name)}`

// Crops to a centered square and shrinks to 256px so uploads stay small.
export const resizeToSquare = (file, size = 256) =>
    new Promise((resolve, reject) => {
        const img = new Image()
        const url = URL.createObjectURL(file)

        img.onload = () => {
            const side = Math.min(img.width, img.height)
            const sx = (img.width - side) / 2
            const sy = (img.height - side) / 2

            const canvas = document.createElement("canvas")
            canvas.width = size
            canvas.height = size
            canvas.getContext("2d").drawImage(img, sx, sy, side, side, 0, 0, size, size)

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

// Uploads to Cloudinary and returns the image link.
export const uploadAvatar = async (file) => {
    const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
    const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
    if (!cloud || !preset) throw new Error("upload-not-configured")

    const blob = await resizeToSquare(file)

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