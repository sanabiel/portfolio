import { useRef, useState } from "react"
import { JakartaTime } from "@/components/hero/HeroScroll"
import "./contact.css"

const EMAIL = "nabielflx@gmail.com"
const RESUME = "/resume/Nabiel-Ahmad-Ardhityo-Resume.pdf"

const Arrow = ({ down }: { down?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
    {down ? (
      <path d="M9 3v11m-5-5 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M5 13 13 5M6.5 5H13v6.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    )}
  </svg>
)

export default function ContactSection() {
  const [copied, setCopied] = useState(false)
  const timer = useRef(0)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      window.location.href = `mailto:${EMAIL}`
    }
  }

  return (
    <section id="contact" data-bg="#131313" className="nb-contact" aria-labelledby="contact-title">
      <div className="nb-contact__main">
        <h2 id="contact-title" className="nb-contact__title">
          Let's talk<span>.</span>
        </h2>
        <p className="nb-contact__lead">The quickest way to reach me is email.</p>

        <div className="nb-contact__mailRow">
          <a className="nb-contact__mail" href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
          <button type="button" className="nb-contact__copy" onClick={copy}>
            {copied ? "Copied" : "Copy"}
          </button>
          <span className="nb-sr" role="status">
            {copied ? "Email address copied" : ""}
          </span>
        </div>
      </div>

      <div className="nb-contact__grid">
        <div>
          <h3>Elsewhere</h3>
          <ul>
            <li>
              <a href="https://www.linkedin.com/in/nabiel-ahmad-b30987247" target="_blank" rel="noreferrer">
                LinkedIn <Arrow />
              </a>
            </li>
            <li>
              <a href="https://github.com/sanabiel" target="_blank" rel="noreferrer">
                GitHub <Arrow />
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h3>Based in</h3>
          <p>
            Jakarta, Indonesia
            <br />
            <span className="nb-contact__time">
              <JakartaTime /> local time
            </span>
          </p>
        </div>
        <div>
          <h3>Languages</h3>
          <p>
            Indonesian
            <br />
            English
          </p>
        </div>
        <div className="nb-contact__resume">
          <a className="nb-cta" href={RESUME} download>
            Download resume
            <span className="nb-cta__arrow" aria-hidden="true">
              <Arrow down />
            </span>
          </a>
          <span className="nb-contact__file">PDF, 2 pages</span>
        </div>
      </div>

      <footer className="nb-contact__foot">
        <p>© 2026 Nabiel Ahmad Ardhityo</p>
        <a href="#top">
          Back to top
          <svg width="14" height="14" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M9 15V4m-5 5 5-5 5 5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </footer>
    </section>
  )
}
