import { useEffect, useLayoutEffect, useRef, useState } from "react"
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
  const [reduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )

  // The section is as tall as the sideways distance the cards travel, plus one screen.
  useLayoutEffect(() => {
    const section = sectionRef.current
    const track = trackRef.current
    if (!section || !track || reduced) return
    let travel = 0
    const measure = () => {
      travel = Math.max(0, track.scrollWidth - track.clientWidth)
      section.style.height = `${window.innerHeight + travel}px`
      apply()
    }
    const apply = () => {
      const top = section.getBoundingClientRect().top
      const p = travel > 0 ? Math.min(1, Math.max(0, -top / travel)) : 0
      track.style.transform = `translate3d(${-p * travel}px,0,0)`
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(track)
    window.addEventListener("scroll", apply, { passive: true })
    window.addEventListener("resize", measure)
    return () => {
      ro.disconnect()
      window.removeEventListener("scroll", apply)
      window.removeEventListener("resize", measure)
    }
  }, [reduced])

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
      className={`nb-skills${reduced ? " is-static" : ""}${seen ? " is-seen" : ""}`}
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

        <div ref={trackRef} className="nb-skills__track">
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
