export interface ProjectItem {
  slug: string;
  number: string;
  title: string;
  url: string;
  image?: string;
  bannerImage?: string;
  width: number;
  height: number;
  description: string;
  experiment?: boolean;
}

export const site = {
  name: "M. Hassaan Qureshi",
  short: "HQ",
  role: "FRONT-END DEVELOPER & QA ENGINEER",
  jobTitle: "Front-End Developer & QA Engineer",
  title: "M. Hassaan Qureshi | Front-End Developer & QA Engineer",
  description:
    "Portfolio of M. Hassaan Qureshi, Front-End Developer and QA Engineer, specializing in Next.js, React, TypeScript, and modern web applications.",
  url: (process.env.PUBLIC_SITE_URL ?? "").replace(/\/$/, ""), // T12; empty = noindex everywhere
  github: "", // T1
  linkedin: "", // T2
  email: "hassaanharoon03@gmail.com",
  mailTo: process.env.MAIL_TO || "hassaanharoon03@gmail.com",
  cv: "", // T4, e.g. "/resume.pdf" once supplied
  photo: "", // T13
  city: "Karachi",
  university: "Federal Urdu University of Science and Technology",
  accent: { day: "#0B6B57", night: "#7CF5D0" },
  pet: {
    option: "A" as "A" | "B" | "C",
    body: "#F1E8D8",
    belly: "#FFF8ED",
    eyes: "#123C47",
    glow: "#FFC98A",
    glb: "",
  }, // T7
  showHost: true, // T9
  loaderRepeat: "skip" as "skip" | "show", // T14
  projects: [
    {
      slug: "rent-a-ride",
      number: "01",
      title: "Rent-A-Ride Platform",
      url: "https://rent-a-ride-revamp.vercel.app/",
      image: "/images/rent-a-ride-revamp.png",
      bannerImage: "/images/banners/rent-a-ride-revamp.webp",
      width: 1345,
      height: 605,
      description:
        'Built a production-grade "Rent-a-Ride" platform with Next.js and MongoDB, incorporating user authentication, booking workflows, and database optimizations.',
    },
    {
      slug: "zetrixa-pos",
      number: "02",
      title: "Zetrixa POS",
      url: "https://zetrixa-pos-ebon.vercel.app/",
      image: "/images/zetrixa-pos.png",
      bannerImage: "/images/banners/zetrixa-pos.webp",
      description:
        "Point-of-sale software for Pakistani retail shops, with counter sales, inventory tracking, multi-branch support, and offline operation.",
      width: 1343,
      height: 636,
    },
    {
      slug: "zetrixa-digital-revamp",
      number: "03",
      title: "Zetrixa Digital Revamp",
      url: "https://zetrixa-revamp-lemon.vercel.app/",
      image: "/images/zetrixa-digital-revamp.png",
      bannerImage: "/images/banners/zetrixa-digital-revamp.webp",
      description:
        "Full redesign of the website for Zetrixa Digital, a software company in Karachi.",
      width: 1353,
      height: 627,
    },
    {
      slug: "comforty",
      number: "04",
      title: "Comforty Furniture Store",
      url: "https://sanity-comforty.vercel.app/",
      image: "/images/comforty.png",
      bannerImage: "/images/banners/comforty.webp",
      width: 1891,
      height: 820,
      description: "",
    },
    {
      slug: "exclusive",
      number: "05",
      title: "Exclusive E-Commerce",
      url: "https://exclusive-shop-2-0.vercel.app/",
      image: "/images/exclusive.png",
      bannerImage: "/images/banners/exclusive.webp",
      width: 1879,
      height: 819,
      description: "",
    },
    {
      slug: "blog",
      number: "06",
      title: "Modern Blog Platform",
      url: "https://blog-web-20.vercel.app/",
      image: "/images/blog.png",
      bannerImage: "/images/banners/blog.webp",
      width: 1889,
      height: 823,
      description: "",
    },
    {
      slug: "fashion-shop",
      number: "07",
      title: "Fashion Shop",
      url: "https://fashion-shop-sepia.vercel.app/",
      image: "/images/fashion.png",
      bannerImage: "/images/banners/fashion-shop.webp",
      width: 1884,
      height: 820,
      description: "",
    },
    {
      slug: "amazon-clone",
      number: "08",
      title: "Amazon E-Commerce Clone",
      url: "https://amazon-clone-j3fv.vercel.app/",
      image: "/images/amazon.png",
      bannerImage: "/images/banners/amazon-clone.webp",
      width: 1891,
      height: 812,
      description: "",
    },
    {
      slug: "resume-builder",
      number: "09",
      title: "Interactive Resume Builder",
      url: "https://hackathon-milestone-500.vercel.app/",
      image: "/images/resume.png",
      bannerImage: "/images/banners/resume-builder.webp",
      width: 1849,
      height: 811,
      description: "",
    },
    {
      slug: "weather-app",
      number: "10",
      title: "TypeScript Weather App",
      url: "https://weather-app-typescript-theta.vercel.app/",
      image: "/images/weather.png",
      bannerImage: "/images/banners/weather-app.webp",
      width: 1890,
      height: 788,
      description: "",
      experiment: true,
    },
    {
      slug: "dice-game",
      number: "11",
      title: "React Dice Game",
      url: "https://dice-game-react-two.vercel.app/",
      image: "/images/dice.png",
      bannerImage: "/images/banners/dice-game.webp",
      width: 1324,
      height: 819,
      description: "",
      experiment: true,
    },
  ] as ProjectItem[],
  skills: [
    "Next.js",
    "React",
    "Python",
    "HTML5",
    "MongoDB",
    "Figma",
    "CSS3",
    "JavaScript",
    "Node JS",
    "Express JS",
    "TypeScript",
    "Sanity CMS",
    "Tailwind CSS",
    "Bootstrap",
  ] as const,
  tools: ["Windows", "GitHub", "Streamlit", "VS Code", "Google Colab", "Vercel"] as const,
} as const;

export const navItems = [
  { id: "home", number: "01", label: "Home", pillLabel: "HOME" },
  { id: "about", number: "02", label: "About Me", pillLabel: "ABOUT" },
  { id: "projects", number: "03", label: "Projects", pillLabel: "PROJECTS" },
  { id: "skills", number: "04", label: "Skills", pillLabel: "SKILLS" },
  { id: "education", number: "05", label: "Education", pillLabel: "EDUCATION" },
  { id: "contact", number: "06", label: "Contact", pillLabel: "CONTACT" },
] as const;

export const copy = {
  skipToContent: "Skip to content",
  eyebrow: "Welcome to my portfolio",
  h1Lines: ["M. HASSAAN", "QURESHI"] as const,
  heroSkills: ["Next.js", "React", "TypeScript"] as const,
  scrollCue: "Scroll",
  downloadCv: "Download CV",
  contactBtn: "Contact",
  viewProjects: "View projects",
  hello: "Hi, I'm Hassaan!",
  menuOpen: "Menu",
  menuClose: "Close",
  viewProject: "View project",
  backToProjects: "Back to projects",
  nextProject: "Next project",
  visit: "Visit",
  experimentLabel: "Experiment",
  sent: "Sent",
  about: {
    headingFirst: "About",
    headingMuted: "Me",
    introBeforeName: "Hi, I'm ",
    introName: "M. Hassaan Qureshi",
    introAfterName:
      ", a passionate front-end and full-stack developer and Computer Science graduate from Federal Urdu University of Science and Technology, Karachi. I specialize in building modern, performant web applications using React.js, Next.js, JavaScript, TypeScript, and Tailwind CSS.",
    goal: "Goal: Building seamless digital experiences bridging creativity with technology.",
    closing: "Let's build something amazing together!",
  },
  experience: {
    currentLabel: "01 / Currently Employed",
    currentTitle: "Associate QA Engineer",
    currentCompany: "Hudasoft Inc.",
    currentText:
      "Designing and executing functional, regression, and UI test cases, logging reproducible defects, and collaborating with engineering teams to ensure reliable releases.",
    expLabel: "02 / Professional Experience",
    expTextBefore: "Completed a Cloud App Development & Maintenance internship at ",
    expCompany: "Systems Limited",
    expTextAfter:
      ', developing full-stack applications. Built a production-grade "Rent-a-Ride" platform with Next.js and MongoDB, incorporating user authentication, booking workflows, and database optimizations.',
    learnLabel: "03 / Continuous Learning",
    learnText:
      "Enrolled in the Governor Sindh Initiative for AI, Web 3.0, and Metaverse (GIAIC). Experienced with Python, C programming, and cloud infrastructure setup.",
  },
  projectsSection: {
    headingFirst: "Projects",
    headingMuted: "",
  },
  skillsSection: {
    skillsFirst: "Skills &",
    skillsMuted: "Technologies",
    toolsFirst: "Tools",
    toolsMuted: "I Use",
  },
  educationSection: {
    headingFirst: "Education &",
    headingMuted: "Credentials",
    items: [
      {
        tag: "Degree Program",
        title: "BSCS – Federal Urdu University, Karachi",
        dates: "Feb 2022 – Feb 2026",
        body: "Bachelor of Science in Computer Science focusing on software architecture, web development, and algorithms.",
      },
      {
        tag: "Specialization Initiative",
        title: "Web 3.0 & Generative AI – GIAIC Program",
        dates: "Dec 2023 – Aug 2025",
        body: "Advanced training in full-stack web applications, Artificial Intelligence, Web 3.0 technologies, and cloud computing.",
      },
    ],
  },
  contactSection: {
    headingFirst: "Get In",
    headingMuted: "Touch",
    lead: "Have a project or opportunity in mind? Tell me about it and I'll reply by email.",
    fields: {
      name: "Your Name",
      email: "Your Email",
      message: "Your Message",
    },
    placeholders: {
      name: "Jane Doe",
      email: "jane@company.com",
      message: "What are you building, and how can I help?",
    },
    submit: "Send message",
    sending: "Sending…",
    another: "Send another message",
    emailInstead: "Send it by email instead",
    or: "Or email me at",
    messages: {
      name: "Please enter your name.",
      email: "Please enter your email.",
      emailInvalid: "Please enter a valid email address.",
      message: "Please enter a message.",
      fail: "Your message wasn't sent. What you wrote is still here.",
      successTitle: "Message sent",
      success: "Thanks for getting in touch. I'll reply to your email soon.",
    },
  },
  footer: {
    copyright: "© 2026 M. Hassaan Qureshi",
    backToTop: "Back to top",
  },
  notFound: {
    title: "Page not found | M. Hassaan Qureshi",
    heading: "This street lamp went out.",
    line: "",
    link: "Back home",
  },
} as const;
