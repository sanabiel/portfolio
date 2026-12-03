import { useEffect } from "react"

/**
 * One continuous page background. Each `main > section` names its colour in `data-bg`
 * (sections without one count as white); as a section's top edge rises through the
 * viewport, the page colour blends from the previous section's colour to its own.
 * Sections keep their own backgrounds transparent so the blend shows through.
 */
const hex = (h: string) => {
  const v = h.replace("#", "")
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16))
}
const smooth = (t: number) => t * t * (3 - 2 * t)

export function useSectionFlow() {
  useEffect(() => {
    // The colour lives on its own fixed layer: repainting a flat colour layer is nearly free,
    // where changing the body background would repaint everything in view on every frame.
    const layer = document.createElement("div")
    layer.className = "nb-flow-bg"
    layer.setAttribute("aria-hidden", "true")
    document.body.prepend(layer)
    const root = document.documentElement
    let raf = 0
    let last = ""
    const run = () => {
      raf = 0
      const secs = Array.from(document.querySelectorAll<HTMLElement>("main > section"))
      if (!secs.length) return
      const H = window.innerHeight
      let c = hex(secs[0].dataset.bg ?? "#ffffff")
      for (let i = 1; i < secs.length; i++) {
        const top = secs[i].getBoundingClientRect().top
        // starts when the top edge is 70% down the screen, done at 15%
        const t = Math.min(1, Math.max(0, (H * 0.7 - top) / (H * 0.55)))
        if (t <= 0) break
        const n = hex(secs[i].dataset.bg ?? "#ffffff")
        const k = smooth(t)
        c = c.map((v, j) => Math.round(v + (n[j] - v) * k))
      }
      const col = `rgb(${c[0]}, ${c[1]}, ${c[2]})`
      if (col === last) return
      last = col
      layer.style.backgroundColor = col
      // text flips to ink once the page colour is light enough (relative luminance ~0.18,
      // where ink and paper read about equally well), so type never sits on a mismatched ground
      const lum = c.map((v) => {
        const s = v / 255
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      })
      const L = 0.2126 * lum[0] + 0.7152 * lum[1] + 0.0722 * lum[2]
      const tone = L > 0.18 ? "light" : "dark"
      if (root.dataset.tone !== tone) root.dataset.tone = tone
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(run)
    }
    run()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      layer.remove()
    }
  }, [])
}

/** The id of the nav section under the upper part of the viewport, for the nav's current state. */
export function useActiveSection(ids: string[], onChange: (id: string | null) => void) {
  useEffect(() => {
    const run = () => {
      const line = window.innerHeight * 0.4
      let found: string | null = null
      for (const id of ids) {
        const el = document.getElementById(id)
        if (!el) continue
        const r = el.getBoundingClientRect()
        if (r.top <= line && r.bottom > line) found = id
      }
      onChange(found)
    }
    run()
    window.addEventListener("scroll", run, { passive: true })
    window.addEventListener("resize", run)
    return () => {
      window.removeEventListener("scroll", run)
      window.removeEventListener("resize", run)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(",")])
}
