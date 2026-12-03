import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { PROJECTS } from "./projects"
import ProjectDetail from "./ProjectDetail"
import ProjectVisual from "./ProjectVisual"
import "./projects.css"

const N = PROJECTS.length
const mod = (n: number, m: number) => ((n % m) + m) % m

/** Paint a project into a 32×20 canvas once. Scaled up by CSS it becomes a soft glow that costs
 * almost nothing to draw or fade, unlike a CSS blur over a full-screen image. */
const painted = new WeakSet<HTMLCanvasElement>()
function paintGlow(c: HTMLCanvasElement, src: string | null, tone: string) {
  if (painted.has(c)) return
  painted.add(c)
  const ctx = c.getContext("2d")
  if (!ctx) return
  ctx.fillStyle = tone
  ctx.fillRect(0, 0, 32, 20)
  if (!src) return
  const img = new Image()
  img.onload = () => {
    ctx.filter = "blur(1.5px)"
    const s = Math.max(36 / img.width, 24 / img.height)
    ctx.drawImage(img, 16 - (img.width * s) / 2, 10 - (img.height * s) / 2, img.width * s, img.height * s)
  }
  img.src = src
}

export default function ProjectsSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const bandRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<HTMLButtonElement[]>([])
  const glowRef = useRef<HTMLDivElement>(null)
  const goToRef = useRef<(i: number) => void>(() => {})
  const dragged = useRef(false)
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  const origin = useRef<DOMRect | null>(null)
  const [reduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )

  // The row: an endless ring of cards. `pos` is how far the ring has turned, in px. Wheel,
  // drag and keys move `target`; a short rAF loop eases `pos` toward it and stops when settled.
  useLayoutEffect(() => {
    const band = bandRef.current
    const cards = cardRefs.current
    if (!band || cards.length !== N) return
    let step = 1
    let half = 1
    let total = 1
    let R = 1 // radius of the cylinder the cards sit on
    let depth = 0 // how far the chosen card sinks back
    const shades = cards.map((c) => c.querySelector<HTMLElement>(".nb-proj__shade"))
    let pos = 0
    let target = 0
    let raf = 0
    let snapT = 0
    let last = -1
    let dragging = false

    const render = () => {
      for (let i = 0; i < N; i++) {
        const el = cards[i]
        const arc = mod(i * step - pos + total / 2, total) - total / 2
        // We stand inside a cylinder: the chosen card is the far wall, the ones beside it wrap
        // round toward us, turned to face the middle.
        const t = arc / R
        if (Math.abs(t) > 1.35) {
          el.style.visibility = "hidden"
          continue
        }
        el.style.visibility = ""
        const x = R * Math.sin(t)
        const z = R * (1 - Math.cos(t)) - depth
        el.style.transform = `translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${((-t * 180) / Math.PI).toFixed(2)}deg)`
        const sh = shades[i]
        if (sh) sh.style.opacity = Math.min(0.55, Math.abs(t) * 0.5).toFixed(3)
      }
      const a = mod(Math.round(pos / step), N)
      if (a !== last) {
        last = a
        setActive(a)
      }
    }
    const tick = () => {
      raf = 0
      const d = target - pos
      pos = reduced || Math.abs(d) < 0.2 ? target : pos + d * 0.13
      render()
      if (pos !== target || dragging) raf = requestAnimationFrame(tick)
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    const snap = () => {
      target = Math.round(target / step) * step
      kick()
    }
    const goTo = (i: number) => {
      const cur = Math.round(target / step)
      let k = mod(i - cur, N)
      if (k > N / 2) k -= N
      target = (cur + k) * step
      kick()
    }
    goToRef.current = goTo

    const measure = () => {
      const gap = parseFloat(getComputedStyle(band).getPropertyValue("--gap")) || 28
      const ratio = pos / step
      step = cards[0].offsetWidth + gap
      total = step * N
      half = band.clientWidth / 2
      // tighter on narrow screens so the neighbours still peek in from the sides
      R = Math.max(half * 1.45, step * 1.65)
      depth = R * 0.14
      pos = target = Math.round(ratio) * step
      render()
    }

    // Wheel: the row takes the scroll only once it sits fully on screen, so a visitor scrolling
    // down the page settles on the section first instead of being caught halfway.
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return
      const r = band.getBoundingClientRect()
      if (r.top < -2 || r.bottom > window.innerHeight + 2) return
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (!d) return
      e.preventDefault()
      target += d * (e.deltaMode === 1 ? 32 : 1)
      kick()
      window.clearTimeout(snapT)
      snapT = window.setTimeout(snap, 160)
    }

    // Drag with mouse, pen or a sideways swipe (vertical swipes stay with the page: touch-action pan-y)
    let pid = -1
    let sx = 0
    let sTarget = 0
    let lastX = 0
    let lastT = 0
    let vel = 0
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return
      pid = e.pointerId
      dragging = true
      dragged.current = false
      sx = lastX = e.clientX
      sTarget = target
      lastT = performance.now()
      vel = 0
      window.clearTimeout(snapT)
    }
    const move = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pid) return
      const dx = e.clientX - sx
      if (!dragged.current && Math.abs(dx) > 5) {
        dragged.current = true
        band.setPointerCapture(pid)
        band.classList.add("is-dragging")
      }
      if (!dragged.current) return
      pos = target = sTarget - dx
      const now = performance.now()
      vel = 0.8 * vel + 0.2 * ((e.clientX - lastX) / Math.max(1, now - lastT))
      lastX = e.clientX
      lastT = now
      kick()
    }
    const up = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pid) return
      dragging = false
      band.classList.remove("is-dragging")
      if (dragged.current) {
        target -= vel * 260
        snap()
      }
    }
    const cancel = (e: PointerEvent) => {
      if (e.pointerId !== pid) return
      dragging = false
      band.classList.remove("is-dragging")
      snap()
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(band)
    band.addEventListener("wheel", onWheel, { passive: false })
    band.addEventListener("pointerdown", down)
    band.addEventListener("pointermove", move)
    band.addEventListener("pointerup", up)
    band.addEventListener("pointercancel", cancel)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(snapT)
      ro.disconnect()
      band.removeEventListener("wheel", onWheel)
      band.removeEventListener("pointerdown", down)
      band.removeEventListener("pointermove", move)
      band.removeEventListener("pointerup", up)
      band.removeEventListener("pointercancel", cancel)
    }
  }, [reduced])

  // cards fade up once, as the section arrives
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: "0px 0px -25% 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const openProject = (i: number) => {
    if (dragged.current) return
    const frame = cardRefs.current[i]?.querySelector(".nb-pv")
    origin.current = frame ? frame.getBoundingClientRect() : null
    goToRef.current(i)
    setOpen(i)
  }
  const closeProject = () => {
    const i = open
    setOpen(null)
    if (i !== null) requestAnimationFrame(() => cardRefs.current[i]?.focus({ preventScroll: true }))
  }
  const stepProject = (d: number) => {
    if (open === null) return
    const i = mod(open + d, N)
    origin.current = null
    goToRef.current(i)
    setOpen(i)
  }

  const p = PROJECTS[active]

  return (
    <section
      ref={sectionRef}
      id="projects"
      data-bg="#110d0a"
      className={`nb-proj${seen ? " is-seen" : ""}`}
      aria-labelledby="projects-title"
    >
      {/* the centred project, blurred into the background */}
      <div ref={glowRef} className="nb-proj__glow" aria-hidden="true">
        {PROJECTS.map((q, i) => (
          <canvas
            key={q.slug}
            width={32}
            height={20}
            ref={(c) => c && paintGlow(c, q.image, q.tone)}
            className={`nb-proj__glowItem${i === active ? " is-on" : ""}`}
          />
        ))}
      </div>

      <div className="nb-proj__head">
        <h2 id="projects-title" className="nb-proj__title">
          Selected work<span>.</span>
        </h2>
      </div>

      <div
        ref={bandRef}
        className="nb-proj__band"
        role="region"
        aria-roledescription="carousel"
        aria-label="Projects. Scroll, drag or use the arrow keys to browse."
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault()
            goToRef.current(active + 1)
            cardRefs.current[mod(active + 1, N)]?.focus({ preventScroll: true })
          } else if (e.key === "ArrowLeft") {
            e.preventDefault()
            goToRef.current(active - 1)
            cardRefs.current[mod(active - 1, N)]?.focus({ preventScroll: true })
          }
        }}
      >
        <div className="nb-proj__ring">
          {PROJECTS.map((q, i) => (
            <button
              key={q.slug}
              ref={(el) => {
                if (el) cardRefs.current[i] = el
              }}
              type="button"
              className={`nb-proj__card${i === active ? " is-active" : ""}${i === open ? " is-lifted" : ""}`}
              style={{ ["--i" as string]: i }}
              aria-label={`${q.title}, ${q.kind}. Open project`}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && goToRef.current(i)}
              onClick={() => openProject(i)}
            >
              <ProjectVisual p={q} />
              <span className="nb-proj__shade" aria-hidden="true" />
              <span className="nb-proj__open" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 18 18">
                  <path d="M5 13 13 5M6.5 5H13v6.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="nb-proj__caption" aria-live="polite">
        <p key={p.slug} className="nb-proj__name">
          {p.title}
          <span>{p.kind}</span>
        </p>
      </div>

      {open !== null && (
        <ProjectDetail
          index={open}
          total={N}
          origin={origin.current}
          cardRect={(i) => cardRefs.current[i]?.querySelector(".nb-pv")?.getBoundingClientRect() ?? null}
          reduced={reduced}
          onClose={closeProject}
          onStep={stepProject}
        />
      )}
    </section>
  )
}
