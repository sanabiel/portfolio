import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { ArrowRight } from "lucide-react"
import "./hero.css"
import { useActiveSection } from "../flow/useSectionFlow"

/** Swap this for a real photo (any jpg/png/webp in /public/images). */
export const HERO_IMAGE = "/images/hero-placeholder.svg"
const HERO_ALT = "Placeholder for Nabiel's photo"

const LEDE = "A Computer Science graduate who designs, builds and ships"
const INTRO: { text: string; display?: boolean }[] = [
  { text: "I'm" },
  { text: "Nabiel", display: true },
  { text: "Ahmad", display: true },
  { text: "Ardhityo,", display: true },
  ..."a Computer Science graduate from Universitas Indonesia who takes products from user research to shipped code."
    .split(" ")
    .map((text) => ({ text })),
]
const NAV = [
  { label: "About", href: "#about" },
  { label: "Skills", href: "#skills" },
  { label: "Projects", href: "#projects" },
  { label: "Experience", href: "#experience" },
  { label: "Contact", href: "#contact" },
]

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const on = () => setReduced(mq.matches)
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return reduced
}

export function JakartaTime() {
  const fmt = () =>
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" }).format(new Date())
  const [t, setT] = useState(fmt)
  useEffect(() => {
    const id = window.setInterval(() => setT(fmt()), 15000)
    return () => window.clearInterval(id)
  }, [])
  return <b>{t}</b>
}

export function SiteNav() {
  const [compact, setCompact] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  useActiveSection(
    NAV.map((n) => n.href.slice(1)),
    setActive,
  )
  useEffect(() => {
    const on = () => setCompact(window.scrollY > 40)
    on()
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [])
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", esc)
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", esc)
      document.body.style.overflow = ""
    }
  }, [open])

  return (
    <>
      <header className={`nb-nav${compact || open ? " is-compact" : ""}`}>
        <nav className="nb-nav__bar" aria-label="Main">
          <a href="#top" className="nb-logo" onClick={() => setOpen(false)}>
            NABIEL<span>.</span>
          </a>
          <ul className="nb-nav__links">
            {NAV.map((n) => (
              <li key={n.href}>
                <a href={n.href} aria-current={active === n.href.slice(1) ? "true" : undefined}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="nb-nav__right">
            <button
              type="button"
              className="nb-menu-btn"
              aria-expanded={open}
              aria-controls="nb-sheet"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? "Close" : "Menu"}
            </button>
            <a href="#contact" className="nb-cta">
              Get in touch
              <span className="nb-cta__arrow" aria-hidden="true">
                <ArrowRight size={18} strokeWidth={2.25} />
              </span>
            </a>
          </div>
        </nav>
      </header>
      {open && (
        <div id="nb-sheet" className="nb-sheet">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)}>
              {n.label}
            </a>
          ))}
        </div>
      )}
    </>
  )
}

/** Letters wrapped for the 3D cursor effect; `start` offsets the entrance stagger. */
function Letters({ text, start, register }: { text: string; start: number; register: (el: HTMLSpanElement | null) => void }) {
  return (
    <span className="nb-word" aria-hidden="true">
      {[...text].map((c, i) => (
        <span key={i} className="nb-ch" ref={register}>
          <span className="nb-ch__in" style={{ ["--i" as string]: start + i }}>
            {c}
          </span>
        </span>
      ))}
    </span>
  )
}

type Rect = { x: number; y: number; w: number; h: number }

export default function HeroScroll() {
  const reduced = useReducedMotion()
  const trackRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLSpanElement>(null)
  const mediaRef = useRef<HTMLDivElement>(null)
  const shadeRef = useRef<HTMLDivElement>(null)
  const introRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const ledeRef = useRef<HTMLParagraphElement>(null)
  const stripRef = useRef<HTMLUListElement>(null)
  const wordRefs = useRef<HTMLSpanElement[]>([])
  const letterEls = useRef<HTMLSpanElement[]>([])
  const slot = useRef<Rect>({ x: 0, y: 0, w: 0, h: 0 })
  const progress = useRef(0)

  // collect letter spans once per render (StrictMode safe)
  letterEls.current = []
  const registerLetter = (el: HTMLSpanElement | null) => {
    if (el && !letterEls.current.includes(el)) letterEls.current.push(el)
  }

  /* ---------- Scroll: photo grows from the slot to full screen, then the intro reads in ---------- */
  useLayoutEffect(() => {
    const track = trackRef.current
    const stage = stageRef.current
    const media = mediaRef.current
    if (!track || !stage || !media) return

    const measure = () => {
      const s = slotRef.current?.getBoundingClientRect()
      const st = stage.getBoundingClientRect()
      if (s) slot.current = { x: s.left - st.left, y: s.top - st.top, w: s.width, h: s.height }
    }

    const apply = () => {
      const W = stage.clientWidth
      const H = stage.clientHeight
      const total = track.offsetHeight - H
      const v = reduced || total <= 0 ? 0 : clamp(-track.getBoundingClientRect().top / total)
      progress.current = v

      const e = easeInOut(range(v, 0.02, 0.5))
      const r = slot.current
      media.style.left = `${lerp(r.x, 0, e)}px`
      media.style.top = `${lerp(r.y, 0, e)}px`
      media.style.width = `${lerp(r.w, W, e)}px`
      media.style.height = `${lerp(r.h, H, e)}px`
      media.style.borderRadius = `${lerp(window.innerWidth < 640 ? 14 : 22, 0, e)}px`
      media.style.transform = `rotate(${lerp(-4, 0, e)}deg)`

      const out = range(v, 0.04, 0.32)
      if (titleRef.current) {
        titleRef.current.style.opacity = `${1 - out}`
        titleRef.current.style.filter = out > 0.01 ? `blur(${out * 10}px)` : ""
        titleRef.current.style.scale = `${1 + out * 0.18}`
      }
      if (ledeRef.current) {
        ledeRef.current.style.opacity = `${1 - range(v, 0.02, 0.18)}`
        ledeRef.current.style.transform = `translateY(${-range(v, 0.02, 0.18) * 40}px)`
      }
      if (stripRef.current) stripRef.current.style.opacity = `${1 - range(v, 0.02, 0.14)}`

      if (shadeRef.current) shadeRef.current.style.opacity = `${range(v, 0.42, 0.6)}`
      if (introRef.current) introRef.current.style.opacity = `${range(v, 0.48, 0.56)}`
      const words = wordRefs.current
      const read = range(v, 0.54, 0.9) * words.length
      words.forEach((w, i) => {
        if (w) w.style.opacity = `${lerp(0.18, 1, clamp(read - i))}`
      })
    }

    measure()
    apply()
    const onScroll = () => apply()
    const onResize = () => {
      measure()
      apply()
    }
    const ro = new ResizeObserver(onResize)
    ro.observe(stage)
    if (slotRef.current) ro.observe(slotRef.current)
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onResize)
    document.fonts?.ready.then(onResize)
    return () => {
      ro.disconnect()
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
    }
  }, [reduced])

  /* ---------- Cursor: the title tilts toward the pointer, nearby letters lift off the page ---------- */
  useEffect(() => {
    const stage = stageRef.current
    const title = titleRef.current
    if (!stage || !title || reduced) return
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return

    type L = { el: HTMLSpanElement; cx: number; cy: number; z: number; rx: number; ry: number }
    let letters: L[] = []
    const target = { x: 0, y: 0, active: false }
    const tilt = { x: 0, y: 0 }
    let raf = 0
    let running = false

    const cache = () => {
      // measure with transforms cleared so the centres are the resting positions
      const prev = title.style.transform
      title.style.transform = "none"
      letters = letterEls.current.map((el) => {
        const t = el.style.transform
        el.style.transform = "none"
        const r = el.getBoundingClientRect()
        el.style.transform = t
        return { el, cx: r.left + r.width / 2, cy: r.top + r.height / 2, z: 0, rx: 0, ry: 0 }
      })
      title.style.transform = prev
    }

    const tick = () => {
      const R = Math.max(180, window.innerWidth * 0.16)
      const fade = 1 - range(progress.current, 0.0, 0.08)
      const W = window.innerWidth
      const H = window.innerHeight
      const tx = target.active ? ((target.x / W) * 2 - 1) * fade : 0
      const ty = target.active ? ((target.y / H) * 2 - 1) * fade : 0
      tilt.x = lerp(tilt.x, tx, 0.08)
      tilt.y = lerp(tilt.y, ty, 0.08)
      title.style.transform = `rotateY(${tilt.x * 9}deg) rotateX(${-tilt.y * 7}deg)`

      let moving = Math.abs(tilt.x - tx) > 0.001 || Math.abs(tilt.y - ty) > 0.001
      for (const l of letters) {
        const dx = target.x - l.cx
        const dy = target.y - l.cy
        const d = Math.hypot(dx, dy)
        const inf = target.active ? Math.pow(clamp(1 - d / R), 2) * fade : 0
        const z = inf * 110
        const ry = clamp(dx / R, -1, 1) * 28 * inf
        const rx = -clamp(dy / R, -1, 1) * 28 * inf
        l.z = lerp(l.z, z, 0.14)
        l.rx = lerp(l.rx, rx, 0.14)
        l.ry = lerp(l.ry, ry, 0.14)
        if (Math.abs(l.z - z) > 0.05) moving = true
        const depth = l.z / 110
        l.el.style.transform = `translateZ(${l.z.toFixed(2)}px) rotateX(${l.rx.toFixed(2)}deg) rotateY(${l.ry.toFixed(2)}deg)`
        if (depth > 0.02) {
          const steps = Math.round(depth * 7)
          const sh: string[] = []
          for (let s = 1; s <= steps; s++) sh.push(`${(-l.ry / 28) * s * 0.6}px ${s * 0.9}px 0 ${s === steps ? "#ff5a1f" : "#3a2a22"}`)
          l.el.style.textShadow = sh.join(",")
        } else if (l.el.style.textShadow) {
          l.el.style.textShadow = ""
        }
      }
      if (moving || target.active) raf = requestAnimationFrame(tick)
      else running = false
    }
    const start = () => {
      if (!running) {
        running = true
        raf = requestAnimationFrame(tick)
      }
    }
    const onMove = (e: PointerEvent) => {
      if (!letters.length) cache()
      target.x = e.clientX
      target.y = e.clientY
      target.active = true
      start()
    }
    const onLeave = () => {
      target.active = false
      start()
    }
    const recache = () => {
      letters = []
    }
    stage.addEventListener("pointermove", onMove)
    stage.addEventListener("pointerleave", onLeave)
    window.addEventListener("resize", recache)
    window.addEventListener("scroll", recache, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      stage.removeEventListener("pointermove", onMove)
      stage.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("resize", recache)
      window.removeEventListener("scroll", recache)
    }
  }, [reduced])

  return (
    <section
      ref={trackRef}
      id="top"
      data-bg="#131313"
      className="nb-hero"
      style={{ height: reduced ? "auto" : "320vh" }}
      aria-label="Introduction"
    >
      <div ref={stageRef} className="nb-hero__stage" style={reduced ? { position: "relative" } : undefined}>
        <div className="nb-hero__center">
          <p ref={ledeRef} className="nb-hero__lede">
            <span className="nb-hero__lede-in">{LEDE}</span>
          </p>
          <h1 ref={titleRef} className="nb-title" aria-label="Nabiel Portfolio">
            <span className="nb-title__row nb-title__row--sans">
              <Letters text="NABIEL" start={0} register={registerLetter} />
              <span ref={slotRef} className="nb-slot" aria-hidden="true" />
            </span>
            <span className="nb-title__row nb-title__row--display">
              <Letters text="Portfolio" start={6} register={registerLetter} />
              <span className="nb-dot" aria-hidden="true">.</span>
            </span>
          </h1>
        </div>

        <ul ref={stripRef} className="nb-strip nb-strip-in" aria-label="Roles">
          <li>iOS Developer</li>
          <li className="nb-strip__extra">Full-stack</li>
          <li className="nb-strip__extra">Product &amp; PM</li>
          <li className="nb-strip__extra">UI/UX Design</li>
          <li>
            Jakarta <JakartaTime />
          </li>
        </ul>

        <div ref={mediaRef} className="nb-media">
          <div className="nb-media__pop">
            <img className="nb-media__img" src={HERO_IMAGE} alt={HERO_ALT} />
            <div ref={shadeRef} className="nb-media__shade" />
            <div ref={introRef} className="nb-intro">
              <p>
                {INTRO.map((w, i) => (
                  <span
                    key={i}
                    ref={(el) => {
                      if (el) wordRefs.current[i] = el
                    }}
                    className={`nb-intro__w${w.display ? " nb-intro__w--display" : ""}`}
                  >
                    {w.text}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>
      </div>

      {reduced && (
        <div style={{ padding: "64px var(--nb-gutter) 96px" }}>
          <p style={{ maxWidth: "40ch", margin: "0 auto", fontSize: "clamp(22px,3vw,40px)", lineHeight: 1.2, textAlign: "center" }}>
            {INTRO.map((w) => w.text).join(" ")}
          </p>
        </div>
      )}
    </section>
  )
}
