import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { PROJECTS } from "./projects"
import ProjectVisual from "./ProjectVisual"

type Props = {
  index: number
  total: number
  origin: DOMRect | null
  /** where the card for a project sits now, so the picture can fly back to it on close */
  cardRect: (i: number) => DOMRect | null
  reduced: boolean
  onClose: () => void
  onStep: (d: number) => void
}

const Arrow = ({ flip }: { flip?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M13 8H3m4-4L3 8l4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const EASE = "cubic-bezier(0.65, 0, 0.2, 1)"
const box = (r: DOMRect) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` })

/** Move the picture between two rectangles by its real size (not a scale), so the screenshot
 * inside never stretches: it lifts out of the page as a fixed box for the trip. */
function fly(el: HTMLElement, from: DOMRect, to: DOMRect, duration: number, easing = EASE) {
  el.style.position = "fixed"
  el.style.zIndex = "3"
  return el.animate(
    [
      { ...box(from), borderRadius: "16px" },
      { ...box(to), borderRadius: "18px" },
    ],
    { duration, easing, fill: "forwards" },
  )
}
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** Scroll each element back to its start over `ms`, so the drum tilt unrolls on the way. */
function rewind(els: HTMLElement[], ms: number) {
  const from = els.map((e) => [e.scrollTop, e.scrollLeft])
  if (!ms) return Promise.resolve()
  // scroll snap would pull every step to the nearest picture and make the strip jump
  els.forEach((e) => (e.style.scrollSnapType = "none"))
  return new Promise<void>((done) => {
    const t0 = performance.now()
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms)
      const left = 1 - easeInOut(k)
      els.forEach((e, i) => {
        e.scrollTop = from[i][0] * left
        e.scrollLeft = from[i][1] * left
      })
      if (k < 1) requestAnimationFrame(step)
      else done()
    }
    requestAnimationFrame(step)
  })
}

const land = (el: HTMLElement, a: Animation) => {
  a.cancel()
  el.style.position = ""
  el.style.zIndex = ""
}

/** One project, full screen: the picture on the left, what it was and what I did on a paper panel. */
export default function ProjectDetail({ index, total, origin, cardRect, reduced, onClose, onStep }: Props) {
  const p = PROJECTS[index]
  const prev = PROJECTS[(index - 1 + total) % total]
  const next = PROJECTS[(index + 1) % total]
  const rootRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const [leaving, setLeaving] = useState(false)
  const flight = useRef<Animation | null>(null)
  const mediaRef = useRef<HTMLDivElement>(null)
  const stopReel = useRef<() => void>(() => {})
  const closing = useRef(false)
  const shots = p.gallery ?? []

  // Closing runs in order, so nothing pops: the text slides out and the other pictures step back
  // and fade; if the column was scrolled it rolls back to the top, unrolling the tilt as it goes;
  // then the first picture flies into its card and only then does the dark ground fade.
  const close = () => {
    if (closing.current) return
    if (reduced) return onClose()
    closing.current = true
    const root = rootRef.current
    const box = mediaRef.current
    const scrollers = [box, root].filter((e): e is HTMLDivElement => !!e)
    const dist = Math.max(0, ...scrollers.map((e) => Math.max(e.scrollTop, e.scrollLeft)))
    const back = dist > 1 ? Math.round(Math.min(520, 280 + dist * 0.16)) : 0
    root?.style.setProperty("--back", `${back}ms`)
    setLeaving(true)

    box?.querySelectorAll<HTMLElement>(".nb-pd__tile:not(.is-lead)").forEach((t, i) => {
      t.animate([{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: "0 28px" }], {
        duration: 380,
        delay: Math.min(i, 5) * 45,
        easing: "cubic-bezier(0.5, 0, 0.75, 0)",
        fill: "forwards",
      })
    })

    rewind(scrollers, back).then(() => {
      stopReel.current()
      const el = frameRef.current
      const to = cardRect(index)
      if (!el || !to) return onClose()
      if (flight.current) land(el, flight.current)
      // a softer curve on the way back, so the fastest moment of the trip is not a jolt
      const a = fly(el, el.getBoundingClientRect(), to, 800, "cubic-bezier(0.45, 0, 0.15, 1)")
      a.onfinish = onClose
    })
  }

  // on open the picture leaves the card in the middle of the row, grows, and settles on the left
  useLayoutEffect(() => {
    const el = frameRef.current
    if (!el || !origin || reduced) return
    const to = el.getBoundingClientRect()
    const a = fly(el, origin, to, 900)
    flight.current = a
    a.onfinish = () => {
      land(el, a)
      flight.current = null
    }
    return () => {
      // StrictMode runs this twice in dev: undo the first flight so the second measures the real slot
      if (flight.current === a) {
        land(el, a)
        flight.current = null
      }
    }
    // only on open; stepping to the next project swaps the content in place
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The pictures roll over the top and bottom edges of their column like pages on a drum:
  // a tile tips back as it leaves at the top and tips up into place as it comes in at the bottom.
  useEffect(() => {
    const box = mediaRef.current
    if (!box) return
    box.scrollTop = 0
    box.scrollLeft = 0
    const tiles = Array.from(box.querySelectorAll<HTMLElement>(".nb-pd__tile"))
    const shades = tiles.map((t) => t.querySelector<HTMLElement>(".nb-pd__shade"))
    const wide = window.matchMedia("(min-width: 821px)")
    let raf = 0
    let on = true
    const flat = () => {
      tiles.forEach((t, i) => {
        t.style.transform = ""
        const s = shades[i]
        if (s) s.style.opacity = ""
      })
    }
    const run = () => {
      raf = 0
      if (!on) return
      if (!wide.matches) return flat()
      const b = box.getBoundingClientRect()
      const pad = parseFloat(getComputedStyle(box).paddingTop) || 0
      const top = b.top + pad * 0.5
      const bottom = b.bottom - pad * 0.5
      tiles.forEach((t, i) => {
        // measure without the tilt so the tilt never feeds back into itself
        const y = t.offsetTop - box.scrollTop + b.top
        const h = t.offsetHeight
        let tf = ""
        let shade = 0
        if (y < top) {
          const k = Math.min(1, (top - y) / h)
          tf = `perspective(1300px) rotateX(${(k * 72).toFixed(2)}deg)`
          t.style.transformOrigin = "50% 100%"
          shade = k * 0.6
        } else if (y + h > bottom) {
          const k = Math.min(1, (y + h - bottom) / h)
          tf = `perspective(1300px) rotateX(${(-k * 38).toFixed(2)}deg)`
          t.style.transformOrigin = "50% 0%"
          shade = k * 0.35
        }
        t.style.transform = tf
        const s = shades[i]
        if (s) s.style.opacity = shade ? shade.toFixed(3) : ""
      })
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(run)
    }
    // before the first picture flies it must be flat; the others are already fading where they are
    stopReel.current = () => {
      on = false
      cancelAnimationFrame(raf)
      tiles[0].style.transform = ""
      if (shades[0]) shades[0].style.opacity = ""
    }
    if (!reduced) {
      run()
      box.addEventListener("scroll", schedule, { passive: true })
      window.addEventListener("resize", schedule)
    }
    return () => {
      on = false
      cancelAnimationFrame(raf)
      box.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [index, reduced])

  // Freeze the page behind where it is: overflow alone does not stop Safari, iOS or a trackpad's
  // momentum, so the body is pinned in place and put back at the same spot on close.
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const y = window.scrollY
    const keep = [html.style.overflow, body.style.position, body.style.top, body.style.left, body.style.right, body.style.width]
    html.style.overflow = "hidden"
    Object.assign(body.style, { position: "fixed", top: `-${y}px`, left: "0", right: "0", width: "100%" })
    backRef.current?.focus({ preventScroll: true })
    return () => {
      html.style.overflow = keep[0]
      Object.assign(body.style, { position: keep[1], top: keep[2], left: keep[3], right: keep[4], width: keep[5] })
      const behaviour = html.style.scrollBehavior
      html.style.scrollBehavior = "auto"
      window.scrollTo(0, y)
      html.style.scrollBehavior = behaviour
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close()
      else if (e.key === "ArrowRight") onStep(1)
      else if (e.key === "ArrowLeft") onStep(-1)
      else if (e.key === "Tab" && rootRef.current) {
        const f = rootRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex="0"]')
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const facts: [string, string][] = [["Role", p.role]]
  if (p.team) facts.push(["Team", p.team])
  if (p.context) facts.push(["Where", p.context])
  const tools = p.stack ? p.stack.split(", ") : []

  return createPortal(
    <div
      ref={rootRef}
      className={`nb-pd${leaving ? " is-leaving" : ""}${shots.length > 1 ? " has-reel" : ""}`}
      style={shots.length ? { ["--lead-ratio" as string]: shots[0].ratio } : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby="nb-pd-title"
    >
      <div
        ref={mediaRef}
        className={`nb-pd__media${shots.length > 1 ? " has-reel" : ""}`}
        tabIndex={shots.length > 1 ? 0 : undefined}
        aria-label={shots.length > 1 ? `${p.title}, ${shots.length} pictures` : undefined}
      >
        <div key={p.slug} className="nb-pd__reel">
          <div
            className={`nb-pd__tile is-lead${shots.length ? " is-sized" : ""}`}
            style={shots.length ? { ["--ratio" as string]: shots[0].ratio } : undefined}
          >
            <div ref={frameRef} className="nb-pd__frame">
              <ProjectVisual p={p} alt={shots[0]?.alt ?? `${p.title}, screen from the project`} />
            </div>
            <span className="nb-pd__shade" aria-hidden="true" />
          </div>
          {shots.slice(1).map((s) => (
            <figure
              key={s.src}
              className={`nb-pd__tile${s.span === "half" ? " is-half" : ""}`}
              style={{ ["--ratio" as string]: s.ratio, ["--bg" as string]: s.bg ?? p.tone }}
            >
              <img
                src={s.src}
                alt={s.alt}
                loading="lazy"
                decoding="async"
                draggable={false}
                className={s.fit === "contain" ? "is-contain" : undefined}
              />
              <span className="nb-pd__shade" aria-hidden="true" />
            </figure>
          ))}
        </div>
      </div>

      <div className="nb-pd__panel">
        <button ref={backRef} type="button" className="nb-pd__back" onClick={close}>
          <Arrow />
          All projects
        </button>

        <div key={p.slug} className="nb-pd__content">
          <p className="nb-pd__eyebrow">
            {p.kind} <span aria-hidden="true">·</span> {p.year}
          </p>
          <h2 id="nb-pd-title" className="nb-pd__title">
            {p.title}
            <span>.</span>
          </h2>
          <p className="nb-pd__lede">{p.lede}</p>
          {p.body.map((t) => (
            <p key={t.slice(0, 24)} className="nb-pd__body">
              {t}
            </p>
          ))}

          <dl className="nb-pd__facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          {tools.length > 0 && (
            <ul className="nb-pd__tags" aria-label="Tools">
              {tools.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}

          {p.links?.map((l) => (
            <a key={l.href} className="nb-pd__cta" href={l.href} target="_blank" rel="noreferrer">
              {l.text ?? (l.label.startsWith("Figma") ? "Open the Figma prototype" : `Visit ${l.label}`)}
              <span className="nb-pd__ctaArrow" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 18 18">
                  <path d="M5 13 13 5M6.5 5H13v6.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </a>
          ))}
        </div>

        <nav className="nb-pd__steps" aria-label="Other projects">
          <button type="button" onClick={() => onStep(-1)}>
            <small>
              <Arrow /> Previous
            </small>
            <span>{prev.title}</span>
          </button>
          <button type="button" onClick={() => onStep(1)}>
            <small>
              Next <Arrow flip />
            </small>
            <span>{next.title}</span>
          </button>
        </nav>
      </div>
    </div>,
    document.body,
  )
}
