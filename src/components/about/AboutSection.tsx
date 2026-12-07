import { Suspense, lazy, startTransition, useEffect, useRef, useState } from "react"
import "./about.css"

const Lanyard = lazy(() => import("./Lanyard"))

const LINKS = [
  { label: "Email me", href: "mailto:nabielflx@gmail.com" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/nabiel-ahmad-b30987247" },
  { label: "GitHub", href: "https://github.com/sanabiel" },
]

export default function AboutSection() {
  const ref = useRef<HTMLElement>(null)
  const [load, setLoad] = useState(false) // build the 3D scene early, while the visitor reads the hero
  const [seen, setSeen] = useState(false) // drop the lanyard once the section is on screen
  const [onScreen, setOnScreen] = useState(false) // only animate the 3D scene while it can be seen
  const reduced =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

  useEffect(() => {
    const el = ref.current
    if (!el) return
    // Setting up three.js and the physics engine takes a moment of main-thread work. Doing it
    // right after the page settles keeps that stall out of the scroll into this section.
    const go = () => startTransition(() => setLoad(true))
    const ric = "requestIdleCallback" in window
    const idle = ric ? window.requestIdleCallback(go, { timeout: 2500 }) : window.setTimeout(go, 1200)
    const near = new IntersectionObserver(([e]) => e.isIntersecting && go(), { rootMargin: "150% 0px" })
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: "0px 0px -30% 0px" })
    const vis = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: "10% 0px" })
    near.observe(el)
    io.observe(el)
    vis.observe(el)
    return () => {
      if (ric) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
      near.disconnect()
      io.disconnect()
      vis.disconnect()
    }
  }, [])

  return (
    <section ref={ref} id="about" data-bg="#1a1410" className={`nb-about${seen ? " is-seen" : ""}`} aria-labelledby="about-title">
      <div className="nb-about__wrap">
        <div className="nb-about__text">
          <h2 id="about-title" className="nb-about__title">
            Hi, I'm Nabiel<span>.</span>
          </h2>
          <p className="nb-about__lead">
            I'm a Computer Science graduate from Universitas Indonesia, based in West Jakarta.
          </p>
          <p className="nb-about__lead">
            I'm curious about why people use things the way they do, and what would make it easier for them. That
            curiosity is what led me to product management: talking to users, working out what they actually need, and
            getting the team to build toward it. The part I enjoy most is seeing that work change something for the
            people who use it.
          </p>
          <p className="nb-about__lead">
            I'm happiest when I'm learning something new, so I keep picking projects that stretch what I know.
          </p>
          <p className="nb-about__lead">Away from the laptop I play tennis and hang out with friends.</p>
          <div className="nb-about__foot">
            <p className="nb-about__meta">Jakarta, Indonesia · Indonesian &amp; English</p>
            <ul className="nb-about__links">
              {LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href} target={l.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="nb-lanyard" aria-label="ID card on a lanyard. Drag it to swing it." role="img">
          {load && (
            <Suspense fallback={null}>
              <Lanyard drop={!reduced} active={seen && onScreen} />
            </Suspense>
          )}
        </div>
      </div>
    </section>
  )
}
