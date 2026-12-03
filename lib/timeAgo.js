export default function timeAgo(timestamp) {
    if (!timestamp) return ""

    const past =
        typeof timestamp?.toDate === "function"
            ? timestamp.toDate()
            : new Date(timestamp)

    if (isNaN(past.getTime())) return ""

    const seconds = Math.max(0, Math.floor((Date.now() - past.getTime()) / 1000))
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (days >= 365) {
        return `${past.getFullYear()}-${past.getMonth() + 1}-${past.getDate()}`
    }
    if (days >= 30) {
        return `${past.getDate()}-${past.getMonth() + 1}`
    }

    if (seconds < 60) return `${seconds}s`
    if (minutes < 60) return `${minutes}m`
    if (hours < 24) return `${hours}h`

    return `${days}d`
}