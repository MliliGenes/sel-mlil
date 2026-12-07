export interface Checkpoint {
    id: number;
    dateRange: string;
    title: string;
    organization: string;
    type: "Education" | "Work";
    summary: string;
    details: string[];
    techSkills: string[];
    link: string;
}

export const checkpoints: Checkpoint[] = [
    {
        id: 1,
        dateRange: "2021 – 2021",
        title: "University Studies",
        organization: "University",
        type: "Education",
        summary:
            "Enrolled right after high school graduation, left after 2 months to pursue a different path.",
        details: [
            "Started higher education right after high school",
            "Realized traditional university path wasn't the right fit",
            "Dropped out after 2 months to explore alternatives",
        ],
        techSkills: [],
        link: "",
    },
    {
        id: 2,
        dateRange: "2021 – 2022",
        title: "Freelance Graphic Designer",
        organization: "Freelancer.com / Fiverr",
        type: "Work",
        summary:
            "Freelanced as a graphic designer, taking on branding and packaging gigs.",
        details: [
            "Designed logos and brand guidelines for small clients",
            "Worked on packaging design projects",
            "Operated simultaneously on Freelancer.com and Fiverr",
        ],
        techSkills: ["Graphic Design", "Branding", "Packaging Design"],
        link: "",
    },
    {
        id: 3,
        dateRange: "2022 – 2024",
        title: "Technicien Spécialisé en Développement Digital",
        organization: "ISTA / OFPPT",
        type: "Education",
        summary:
            "2-year specialized program in digital development, returned to formal education after freelancing.",
        details: [
            "Ranked among top students, 1st year: 18.63/20",
            "2nd year: 16.8/20",
            "Discovered a strong direction toward software development",
        ],
        techSkills: ["Web Development", "Programming Fundamentals"],
        link: "https://ismo.ma/",
    },
    {
        id: 4,
        dateRange: "Apr 2024 – May 2024",
        title: "Frontend Developer Intern",
        organization: "Viral Wave Agency",
        type: "Work",
        summary:
            "Remote internship building frontend features for an e-commerce web app.",
        details: [
            "Contributed to an e-commerce web app for Lipaes",
            "Collaborated with the team on user-facing features",
            "Focused on responsive, smooth interface integration",
        ],
        techSkills: ["Frontend Development", "Responsive Design"],
        link: "",
    },
    {
        id: 5,
        dateRange: "Nov 2024 – Present",
        title: "Software Engineering Student",
        organization: "1337 (42 Network)",
        type: "Education",
        summary:
            "Peer-to-peer, project-based common core curriculum; nearing completion.",
        details: [
            "Built systems, networking, and web projects (webserv, chess engine, LAN chat, etc.)",
            "Currently finishing remaining common core projects",
            "Found the environment where skills and creativity finally clicked",
        ],
        techSkills: ["C", "C++", "WebAssembly", "Systems Programming"],
        link: "https://1337.ma/en/",
    },
    {
        id: 6,
        dateRange: "Oct 2024 – Jan 2025",
        title: "UX/UI Designer (Freelance, Dev Team)",
        organization: "OCP Achat / 1337 Admin Dashboard",
        type: "Work",
        summary:
            "Joined a dev team as UX/UI designer, building platforms alongside 1337 studies.",
        details: [
            "Designed and helped build OCP Achat, a purchase request platform for OCP",
            "Redesigned the 1337 admission admin dashboard",
            "Brought artistic and creative vision to product design work",
        ],
        techSkills: ["UX/UI Design", "Product Design"],
        link: "",
    },
    {
        id: 7,
        dateRange: "Jul 2025",
        title: "Visual Identity Designer",
        organization: "Leet Solutions",
        type: "Work",
        summary:
            "Designed the logo and futuristic visual identity for Leet Solutions, a 1337-affiliated startup.",
        details: [
            "Created the brand logo",
            "Defined a futuristic visual look for the startup",
        ],
        techSkills: ["Branding", "Logo Design", "Visual Identity"],
        link: "https://www.leetsolutions.ma/",
    },
];