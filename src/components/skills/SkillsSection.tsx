import { useEffect, useRef, useState } from "react"
import "./skills.css"

type Card = { title: string; body: string; tags: string[]; tone: "orange" | "ink" | "peach" | "cognac" | "char" }

const CARDS: Card[] = [
  {
    title: "Languages I write",
    body: "Swift is the one I use most right now, at the Apple Developer Academy.",
    tags: ["Swift", "Java", "JavaScript", "Python", "Go", "C++", "SQL"],
    tone: "orange",
  },
  {
    title: "Frameworks",
    body: "SwiftUI and HealthKit for Heace, .NET for Herbi at Bank Indonesia, Django and Vue.js for the Paxel LMS.",
    tags: ["SwiftUI", "HealthKit", ".NET", "Django", "Vue.js", "Node.js", "Express.js", "Tailwind CSS"],
    tone: "ink",
  },
  {
    title: "Data & tools",
    body: "Pandas and Matplotlib got me through 3M+ BTN transaction records. Supabase runs Heace's backend.",
    tags: ["SQL Server", "PostgreSQL", "Supabase", "Pandas", "Matplotlib", "Git", "CI/CD"],
    tone: "peach",
  },
  {
    title: "Product & design",
    body: "I wrote the PRD for an AR learning app and tested Rèlic's flow with more than ten people.",
    tags: ["UI/UX design", "Figma", "User research", "Concept testing", "Requirements", "UML", "Scrum"],
    tone: "cognac",
  },
  {
    title: "Languages I speak",
    body: "Indonesian is my first language. I work in English every day.",
    tags: ["Indonesian, native", "English, professional"],
    tone: "char",
  },
]

const TILT = [-2.2, 1.6, -1.2, 2, -1.6]

export default function SkillsSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLSpanElement>(null)

  // The row scrolls sideways on its own (trackpad, touch, shift + wheel, or a mouse drag); up and
  // down stay with the page. The bar under the title follows how far along the row is.
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    let raf = 0
    const paint = () => {
      raf = 0
      const travel = track.scrollWidth - track.clientWidth
      const p = travel > 0 ? track.scrollLeft / travel : 0
      if (barRef.current) barRef.current.style.transform = `scaleX(${Math.max(0.06, p).toFixed(3)})`
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint)
    }

    // a mouse has no sideways swipe, so it can drag the row instead
    let pid = -1
    let sx = 0
    let sl = 0
    let moved = false
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return
      pid = e.pointerId
      sx = e.clientX
      sl = track.scrollLeft
      moved = false
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pid) return
      const dx = e.clientX - sx
      if (!moved && Math.abs(dx) > 5) {
        moved = true
        track.setPointerCapture(pid)
        track.classList.add("is-dragging")
      }
      if (moved) track.scrollLeft = sl - dx
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pid) return
      pid = -1
      track.classList.remove("is-dragging")
    }

    paint()
    track.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    track.addEventListener("pointerdown", down)
    track.addEventListener("pointermove", move)
    track.addEventListener("pointerup", up)
    track.addEventListener("pointercancel", up)
    return () => {
      cancelAnimationFrame(raf)
      track.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      track.removeEventListener("pointerdown", down)
      track.removeEventListener("pointermove", move)
      track.removeEventListener("pointerup", up)
      track.removeEventListener("pointercancel", up)
    }
  }, [])

  // tilt the cards in once, as the section arrives
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: "0px 0px -25% 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section
      ref={sectionRef}
      id="skills"
      data-bg="#efe6da"
      className={`nb-skills${seen ? " is-seen" : ""}`}
      aria-labelledby="skills-title"
    >
      <div className="nb-skills__stage">
        <header className="nb-skills__head">
          <h2 id="skills-title" className="nb-skills__title">
            What I work with<span>.</span>
          </h2>
          <div className="nb-skills__progress" aria-hidden="true">
            <span ref={barRef} />
          </div>
        </header>

        <div ref={trackRef} className="nb-skills__track" tabIndex={0} aria-label="Skills, scroll sideways for more">
          {CARDS.map((c, i) => (
            <article
              key={c.title}
              className={`nb-skill nb-skill--${c.tone}`}
              style={{ ["--tilt" as string]: `${TILT[i % TILT.length]}deg`, ["--i" as string]: i }}
            >
              <h3 className="nb-skill__title">{c.title}</h3>
              <div className="nb-skill__foot">
                <p className="nb-skill__body">{c.body}</p>
                <ul className="nb-skill__tags">
                  {c.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
