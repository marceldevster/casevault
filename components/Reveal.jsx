"use client"
import { useEffect, useRef, useState } from "react"

// Number of grid columns right now (matches md:grid-cols-2 lg:grid-cols-3)
export function useColumns() {
  const [cols, setCols] = useState(1)

  useEffect(() => {
    const md = window.matchMedia("(min-width: 768px)")
    const lg = window.matchMedia("(min-width: 1024px)")
    const update = () => setCols(lg.matches ? 3 : md.matches ? 2 : 1)

    update()
    md.addEventListener("change", update)
    lg.addEventListener("change", update)
    return () => {
      md.removeEventListener("change", update)
      lg.removeEventListener("change", update)
    }
  }, [])

  return cols
}

// Where a card starts before it slides into place
const FROM = {
  left: "-translate-x-16",
  right: "translate-x-16",
  bottom: "translate-y-16",
}

export default function Reveal({ index = 0, cols = 1, children }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)

  const col = index % cols
  const dir =
    cols === 1 ? "bottom"
    : cols === 2 ? (col === 0 ? "left" : "right")
    : col === 0 ? "left" : col === 1 ? "bottom" : "right"

  useEffect(() => {
    const el = ref.current
    if (!el) return

    // people who turned off animations in their system just see the cards
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true)
          observer.disconnect()
        }
      },
      { threshold: 0.15 }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: shown ? `${col * 80}ms` : "0ms" }}
      className={`transition duration-700 ease-out ${
        shown
          ? "opacity-100 translate-x-0 translate-y-0"
          : `opacity-0 will-change-transform ${FROM[dir]}`
      }`}
    >
      {children}
    </div>
  )
}