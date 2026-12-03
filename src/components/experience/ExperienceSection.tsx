import { useLayoutEffect, useRef, useState } from "react"
import "./experience.css"

type Role = { when: string; now?: boolean; where: string; place: string; role: string; did: string }

// newest first; everything here is from the CV
const ROLES: Role[] = [
  {
    when: "Mar 2026 – now",
    now: true,
    where: "Apple Developer Academy",
    place: "Tangerang",
    role: "Learner: iOS developer, project manager, UI/UX designer",
    did: "Built Heace for watchOS, managed the AntAR team and led the design of Rèlic.",
  },
  {
    when: "Aug 2025 – Jul 2026",
    where: "Fasilkom UI",
    place: "Depok",
    role: "Teaching assistant, Digital Product Management and IT Service Management",
    did: "Designed the assignments and grading rubrics for two courses, ran tutorials and gave each student feedback on their work.",
  },
  {
    when: "Jul – Dec 2025",
    where: "Bank Indonesia",
    place: "Jakarta",
    role: "Full-stack developer intern, Digital Development and Innovation",
    did: "Built Herbi, a web app that replaced the spreadsheets for Qurban programmes, from requirements to .NET code.",
  },
  {
    when: "Jan – Apr 2025",
    where: "BTN",
    place: "Jakarta",
    role: "IT support intern, Retail Funding Division",
    did: "Analysed 3M+ Bale Poin transactions in Python, then redesigned the feature in Figma.",
  },
  {
    when: "Jun – Dec 2024",
    where: "BEM Fasilkom UI",
    place: "Depok",
    role: "Head of the Human Resources Bureau",
    did: "Ran Sekolah BEM (162 applicants), internal seminars for 158 members and the annual work meeting.",
  },
  {
    when: "May – Nov 2024",
    where: "COMPFEST 16",
    place: "Depok",
    role: "Person in charge of the seminar team",
    did: "Ran seminars, workshops and talkshows for 2,000+ participants, with partners including Grab and Home Credit Indonesia.",
  },
  {
    when: "2022 – 2026",
    where: "Universitas Indonesia",
    place: "Depok",
    role: "Bachelor of Computer Science, GPA 3.41",
    did: "Coursework in e-commerce, CRM, project management, databases, and AI and data science.",
  },
]

export default function ExperienceSection() {
  const listRef = useRef<HTMLOListElement>(null)
  const [reduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )

  // Every card sticks at the same line, so the pile never grows taller and leaves the screen in
  // one piece. Cards underneath are lifted, shrunk and dimmed by how many cards now lie on top
  // of them; only the top three of those stay visible as edges, deeper ones fade out.
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list || reduced) return
    const MAX = 3
    const cards = Array.from(list.querySelectorAll<HTMLElement>(".nb-exp__card"))
    const inners = cards.map((c) => c.firstElementChild as HTMLElement)
    const veils = cards.map((c) => c.querySelector<HTMLElement>(".nb-exp__veil"))
    let raf = 0
    let top = 0
    let strip = 14
    const run = () => {
      raf = 0
      const arrive = cards.map((c) => {
        const r = c.getBoundingClientRect()
        return Math.min(1, Math.max(0, 1 - (r.top - top) / (r.height * 0.9)))
      })
      let depth = 0
      for (let i = cards.length - 1; i >= 0; i--) {
        // depth of card i = sum of arrivals of the cards after it
        const d = Math.min(depth, MAX + 1)
        const shown = Math.min(d, MAX)
        const fade = d > MAX ? Math.max(0, 1 - (d - MAX)) : 1
        inners[i].style.transform =
          d > 0.001 ? `translateY(${(-shown * strip).toFixed(2)}px) scale(${(1 - shown * 0.045).toFixed(4)})` : ""
        inners[i].style.opacity = fade < 1 ? fade.toFixed(3) : ""
        const v = veils[i]
        if (v) v.style.opacity = (shown * 0.17).toFixed(3)
        depth += arrive[i]
      }
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(run)
    }
    const measure = () => {
      top = parseFloat(getComputedStyle(cards[0]).top) || 0
      strip = parseFloat(getComputedStyle(list).getPropertyValue("--strip")) || 14
      schedule()
    }
    measure()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", measure)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", measure)
    }
  }, [reduced])

  return (
    <section id="experience" data-bg="#f6f1ea" className="nb-exp" aria-labelledby="experience-title">
      <div className="nb-exp__side">
        <h2 id="experience-title" className="nb-exp__title">
          Experience<span>.</span>
        </h2>
      </div>

      <ol ref={listRef} className="nb-exp__list">
        {ROLES.map((r, i) => (
          <li key={r.where} className="nb-exp__card" style={{ ["--i" as string]: i }}>
            <article className="nb-exp__inner">
              <div className="nb-exp__top">
                <span className={`nb-exp__when${r.now ? " is-now" : ""}`}>{r.when}</span>
                <span className="nb-exp__place">{r.place}</span>
              </div>
              <h3 className="nb-exp__where">{r.where}</h3>
              <p className="nb-exp__role">{r.role}</p>
              <p className="nb-exp__did">{r.did}</p>
              <span className="nb-exp__veil" aria-hidden="true" />
            </article>
          </li>
        ))}
        <li className="nb-exp__tail" aria-hidden="true" />
      </ol>
    </section>
  )
}
