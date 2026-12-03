import HeroScroll, { SiteNav } from "@/components/hero/HeroScroll"
import AboutSection from "@/components/about/AboutSection"
import SkillsSection from "@/components/skills/SkillsSection"
import ProjectsSection from "@/components/projects/ProjectsSection"
import ExperienceSection from "@/components/experience/ExperienceSection"
import ContactSection from "@/components/contact/ContactSection"
import { useSectionFlow } from "@/components/flow/useSectionFlow"

export default function Home() {
  useSectionFlow()

  return (
    <div className="relative min-h-screen">
      <SiteNav />
      <main>
        <HeroScroll />
        <AboutSection />
        <SkillsSection />
        <ProjectsSection />
        <ExperienceSection />
        <ContactSection />
      </main>
    </div>
  )
}
