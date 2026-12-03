import type { Project } from "./projects"

/** The picture of a project: a wide screenshot, a phone screen on a tinted ground, or a typeset placeholder. */
export default function ProjectVisual({ p, alt = "" }: { p: Project; alt?: string }) {
  const fit = p.image ? (p.fit ?? "cover") : "ph"
  return (
    <div className={`nb-pv nb-pv--${fit}`} style={{ ["--tone" as string]: p.tone, ["--ink" as string]: p.ink }}>
      {p.image ? (
        <img src={p.image} alt={alt} draggable={false} decoding="async" />
      ) : (
        <span className="nb-pv__name">{p.title}</span>
      )}
    </div>
  )
}
