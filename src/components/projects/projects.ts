/**
 * Project data for the carousel and the detail view. Everything here comes from the CV or the
 * old site; nothing is estimated. Projects without a picture yet (image: null) show a typeset
 * placeholder in their tone until a screenshot is added.
 *
 * A gallery holds every picture of a project in the order the detail view shows them; its first
 * picture is also the card in the carousel. Pictures come from the "Porto" page in Figma.
 */
export type Shot = {
  src: string
  /** how wide the tile is next to its height; a pair of halves share the same ratio */
  ratio: number
  alt: string
  /** a half tile sits next to another half; a full tile takes the whole row */
  span?: "full" | "half"
  /** contain keeps the whole picture on the tile colour; cover (default) fills the tile */
  fit?: "cover" | "contain"
  bg?: string
}

export type Project = {
  slug: string
  title: string
  kind: string // the short line under the card
  /** one line that says what it is, above the longer story */
  lede: string
  body: string[]
  year: string
  role: string
  team?: string
  context?: string
  stack?: string
  links?: { label: string; href: string; text?: string }[]
  image: string | null
  gallery?: Shot[]
  /** cover: a wide screenshot that fills the card. inset: a phone screen on a tinted ground */
  fit?: "cover" | "inset"
  tone: string
  ink: string
}

export const PROJECTS: Project[] = [
  {
    slug: "relic",
    title: "Rèlic",
    kind: "iOS app",
    lede: "Shared photo rolls and scrapbooks for friends who hang out.",
    body: [
      "Rèlic is an iOS app for shared photo rolls and collaborative scrapbooks. I led the UI/UX design: I mapped the journey of a friends' hangout into three core features and designed the user flow end to end.",
      "Before we built it, we tested the concept with more than ten people, including live tests at partner events.",
    ],
    year: "2026",
    role: "UI/UX design lead",
    context: "Apple Developer Academy",
    stack: "Figma",
    image: "/projects/relic-03.webp",
    fit: "cover",
    gallery: [
      { src: "/projects/relic-03.webp", ratio: 2343 / 1666, alt: "Rèlic on iPad: a trivia night scrapbook made of the group's photos" },
      { src: "/projects/relic-01.webp", ratio: 4 / 3, span: "half", alt: "Rèlic on an iPhone held in one hand" },
      { src: "/projects/relic-02.webp", ratio: 4 / 3, span: "half", alt: "The shared disposable camera screen in Rèlic" },
      { src: "/projects/relic-05.webp", ratio: 16 / 9, alt: "The Rèlic one-pager: background, how it works and the tech stack" },
      { src: "/projects/relic-04.webp", ratio: 3 / 4, span: "half", alt: "The Rèlic stand at the exhibition" },
      { src: "/projects/relic-06.webp", ratio: 3 / 4, span: "half", fit: "contain", bg: "#2b2118", alt: "A scrapbook page in Rèlic, ready to decorate" },
    ],
    links: [{ label: "YouTube", href: "https://youtu.be/MGvvsDhm8i0", text: "Watch the demo video" }],
    tone: "#e2d3b6",
    ink: "#2a1406",
  },
  {
    slug: "heace",
    title: "Heace",
    kind: "watchOS app",
    lede: "Heatstroke warnings on a marathon runner's wrist.",
    body: [
      "Heace is a standalone watchOS app that warns marathon runners when their heatstroke risk climbs. The risk engine is grounded in WBGT (wet-bulb globe temperature) and the Physiological Strain Index.",
      "I built it in SwiftUI with HealthKit, on a Supabase backend.",
    ],
    year: "2026",
    role: "iOS developer",
    context: "Apple Developer Academy",
    stack: "SwiftUI, HealthKit, Supabase",
    image: "/projects/heace-01.webp",
    fit: "cover",
    gallery: [
      { src: "/projects/heace-01.webp", ratio: 4 / 3, alt: "Heace on two Apple Watches: a run in progress and a high heatstroke warning" },
      { src: "/projects/heace-02.webp", ratio: 4 / 5, span: "half", alt: "The Heace app on an iPhone held in one hand" },
      { src: "/projects/heace-03.webp", ratio: 4 / 5, span: "half", alt: "A marathon route map in the Heace app" },
      { src: "/projects/heace-04.webp", ratio: 2465 / 1386, alt: "The Heace team in front of their exhibition board" },
    ],
    links: [{ label: "YouTube", href: "https://youtu.be/kfqgGaGGYg8", text: "Watch the demo video" }],
    tone: "#161616",
    ink: "#f6f1ea",
  },
  {
    slug: "antar",
    title: "AntAR",
    kind: "AR learning app",
    lede: "An AR learning app, shaped by kids, teachers and parents.",
    body: [
      "I was the project manager for a team of five. I wrote the PRD, the user stories and the acceptance criteria, and coordinated the storyboard and the interviews with children, teachers and parents.",
    ],
    year: "2026",
    role: "Project manager",
    team: "5 people",
    context: "Apple Developer Academy",
    image: "/projects/antar-01.webp",
    fit: "cover",
    gallery: [
      { src: "/projects/antar-01.webp", ratio: 2343 / 1666, alt: "The AntAR start screen on an iPhone" },
      { src: "/projects/antar-02.webp", ratio: 3 / 4, span: "half", alt: "AntAR in AR on an iPhone held in one hand" },
      { src: "/projects/antar-03.webp", ratio: 3 / 4, span: "half", alt: "The AntAR team with the game on screens behind them" },
    ],
    tone: "#ffc893",
    ink: "#2a1406",
  },
  {
    slug: "herbi",
    title: "Herbi",
    kind: "Internal web app",
    lede: "Qurban programmes, off the spreadsheets.",
    body: [
      "Bank Indonesia employees tracked their Qurban (Eid al-Adha livestock) programmes in spreadsheets. Herbi replaces them with a web application.",
      "I ran the whole cycle: gathered the functional and non-functional requirements with stakeholders, modelled the system in UML, prototyped the UI in Figma, and built it with .NET and SQL Server.",
    ],
    year: "2025",
    role: "Full-stack developer intern",
    context: "Bank Indonesia, Digital Development and Innovation",
    stack: ".NET, SQL Server, Figma, UML",
    image: "/projects/herbi-01.webp",
    fit: "cover",
    gallery: [
      { src: "/projects/herbi-01.webp", ratio: 2615 / 1599, alt: "The Herbi home page: Ayo kurban bersama Herbi" },
      { src: "/projects/herbi-02.webp", ratio: 2371 / 1563, fit: "contain", bg: "#ffffff", alt: "The Qurban programme list in Herbi on a MacBook" },
      { src: "/projects/herbi-03.webp", ratio: 2371 / 1563, fit: "contain", bg: "#ffffff", alt: "The Herbi admin dashboard on a MacBook" },
    ],
    tone: "#1d4560",
    ink: "#fff4e8",
  },
  {
    slug: "bale-poin",
    title: "Bale Poin redesign",
    kind: "Mobile banking feature",
    lede: "3 million transactions behind one rewards redesign.",
    body: [
      "Bale Poin is the rewards programme inside BTN's Bale mobile banking app. I analysed more than 3 million of its transaction records in Python, found how reward points relate to account balance, and grouped customers into tiers.",
      "Then I redesigned the feature in Figma from the product requirements document, through weekly reviews with internal teams and IT vendors.",
    ],
    year: "2025",
    role: "IT support intern",
    team: "Solo",
    context: "BTN, Retail Funding Division",
    stack: "Python, Pandas, Matplotlib, Figma",
    links: [
      {
        label: "Figma prototype",
        href: "https://www.figma.com/proto/9wdc4hvgqimaZHBCNvQhL8/Bale-BTN---new-code?node-id=30-4265&p=f&t=FyxCiozEfSHaXknO-1&scaling=scale-down&content-scaling=fixed&page-id=0%3A1&starting-point-node-id=30%3A4265&show-proto-sidebar=1",
      },
    ],
    image: "/images/btn2.png",
    fit: "inset",
    tone: "#ffcfa8",
    ink: "#2a1406",
  },
  {
    slug: "paxel-lms",
    title: "Paxel LMS",
    kind: "Learning platform",
    lede: "An internal learning platform for Paxel's employees.",
    body: [
      "We built Paxel's internal learning management system with Django and Vue.js: course management, user roles and progress tracking, with a Git workflow and automated tests for the core features.",
      "I was also the Scrum Master, running the stand-ups, sprint planning and retrospectives.",
    ],
    year: "2025",
    role: "Developer and Scrum Master",
    team: "5 people",
    context: "Information Systems Development Project course",
    stack: "Django, Vue.js, Git",
    links: [{ label: "paxel-lms.vercel.app", href: "https://paxel-lms.vercel.app/" }],
    image: "/images/paxel.jpg",
    fit: "cover",
    tone: "#f6f1ea",
    ink: "#131313",
  },
  {
    slug: "dekoruma-crm",
    title: "Dekoruma CRM",
    kind: "Customer service prototype",
    lede: "Complaint handling for Dekoruma's customer service.",
    body: [
      "A Figma prototype for how Dekoruma handles complaints: ticket tracking, live chat, and a dashboard for customer service response. The design came out of user research.",
    ],
    year: "2024",
    role: "Design and user research",
    team: "3 people",
    context: "Customer Relationship Management course",
    stack: "Figma",
    links: [
      {
        label: "Figma prototype",
        href: "https://www.figma.com/proto/vBiroW5bNKCYTEeKyscPhd/FIGMA-MHP?node-id=29-549&p=f&t=b2EtllOV27qIsao4-1&scaling=scale-down&content-scaling=fixed&page-id=0%3A1&starting-point-node-id=29%3A549",
      },
    ],
    image: "/images/dekoruma.png",
    fit: "inset",
    tone: "#2b2520",
    ink: "#f6f1ea",
  },
  {
    slug: "easelder",
    title: "EasElder",
    kind: "Mobile app prototype",
    lede: "Daily care and emergencies for families looking after elderly parents.",
    body: [
      "A mobile app prototype for caregivers and family members who look after elderly relatives. It covers their daily healthcare needs and what to do in an emergency.",
    ],
    year: "2024",
    role: "UI/UX design",
    team: "5 people",
    stack: "Figma",
    links: [
      {
        label: "Figma prototype",
        href: "https://www.figma.com/proto/YvnBj2XFS2PkTLGrWC8SCx/EasElder?node-id=1502-21039&p=f&t=0wdnSCESW1M4toBB-1&scaling=min-zoom&content-scaling=fixed&page-id=1502%3A460&starting-point-node-id=1502%3A21039&show-proto-sidebar=1",
      },
    ],
    image: "/images/easelder.jpg",
    fit: "inset",
    tone: "#a85c2c",
    ink: "#fff4e8",
  },
]
