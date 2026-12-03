export default function Logo({ size = 32, className = "" }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 64 64"
            aria-hidden="true"
            className={className}
        >
            <rect width="64" height="64" rx="14" fill="#233D4C" />
            <circle
                cx="32" cy="32" r="17" fill="none" stroke="#F97316"
                strokeWidth="7" strokeLinecap="round" strokeDasharray="80 100"
                transform="rotate(45 32 32)"
            />
            <circle cx="32" cy="32" r="3.5" fill="#55fff6" />
        </svg>
    )
}