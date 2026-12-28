// ─────────────────────────────────────────────────────────────
// EDIT THIS FILE to change what the site says.
// Everything here comes from Suraj's resume, unless a comment says otherwise.
// ─────────────────────────────────────────────────────────────

export const person = {
  name: 'Suraj',
  fullName: 'Suraj Murali',
  role: 'MERN stack developer',
  experience: '2+ years of experience',
  headline: 'I build software that runs 24/7 and makes life easier.',
  email: 'surajmuralisriram@gmail.com',
  // Where contact form messages are delivered. After activation, FormSubmit emails you a
  // random code that you can put here instead of the address.
  formTarget: 'surajmuralisriram@gmail.com',
  phone: '9342216329',
  phoneLink: 'tel:+919342216329',
  // The file in the `public` folder. Replace it to update your resume.
  resume: '/Suraj_Murali_Resume.pdf',
}

// Your 3D player. Change these until he looks like you.
export const player = {
  number: '07',
  // Put a photo in the `public` folder and write its name here, for example '/me.jpg'.
  // It appears on the big stadium screen behind you.
  photo: '',
  look: {
    // Matched to Suraj's photo.
    skin: '#c78f6a',
    hair: '#17151a',
    hairStyle: 'swept', // 'swept', 'quiff', 'short', 'curly' or 'none'
    beard: 'jawline', // 'none', 'jawline', 'stubble' or 'full'
    moustache: true,
    brows: 'thick', // 'thick' or 'normal'
    mouth: 'full', // 'full' or 'smile'
    nose: 'broad', // 'broad' or 'normal'
    eyes: 'calm', // 'calm' or 'wide'
    wideJaw: true,
    glasses: false,
  },
}

// Logos: put the image files in public/logos with these names.
// Until a file is there, the site simply shows the name without a logo.
export const logos = {
  intech: '/logos/intech.png',
  avasoft: '/logos/avasoft.png',
  iitBombay: '/logos/iit-bombay.png',
  besant: '/logos/besant.png',
}

// Small captions under the player, one for each defender he beats.
export const abilities = [
  { title: 'Team player', text: 'Clear communication, from first idea to launch.' },
  { title: 'Production debugger', text: 'I find the root cause and fix it fast.' },
  { title: 'AI-powered builder', text: 'I use AI to build and ship faster.' },
]

// Shown big on screen when he goes down for the penalty.
export const fallWords = 'Good problem solver'

// What the supporters hold up, stand by stand.
export const banners = {
  // Behind the goal: one big banner, three medium, two small
  goal: {
    big: 'Next goal: your team, your project',
    medium: ['Open to work', 'MERN stack developer', 'Open for projects'],
    small: [person.phone, person.email],
  },
  goalSides: ['React.js', 'Next.js', 'Node.js', 'TypeScript'],
  // Behind him on the home page
  home: ['Node.js, Express.js', 'TypeScript', 'React.js', 'MERN stack developer', 'Next.js', 'MongoDB'],
  sides: [
    'React.js', 'Next.js', 'TypeScript', 'Node.js, Express.js', 'MongoDB', 'PostgreSQL, MySQL', 'AWS', 'Docker, CI/CD',
    'Redis, BullMQ', 'Socket.IO', 'Redux Toolkit', 'TanStack Query', 'JWT, OAuth 2.0', 'Jest, Playwright', 'Prisma ORM', 'React Hooks',
  ],
}
// The small cards single supporters hold.
export const signs = ['React.js', 'Next.js', 'Node.js', 'MERN', 'AWS', 'MongoDB']

// The advertising boards round the pitch. The first list is behind the goal.
export const boards = {
  goal: ['React.js', 'Next.js', 'Node.js', 'MongoDB', 'TypeScript', 'React.js', 'Express.js', 'JavaScript', 'AWS'],
  around: [
    'React.js', 'Next.js', 'JavaScript', 'TypeScript', 'Redux Toolkit', 'TanStack Query', 'Material UI', 'HTML5', 'CSS3',
    'Node.js', 'Express.js', 'REST APIs', 'WebSockets', 'Socket.IO', 'Redis', 'BullMQ', 'MongoDB', 'Mongoose', 'PostgreSQL',
    'MySQL', 'Prisma ORM', 'JWT', 'OAuth 2.0', 'RBAC', 'AWS EC2', 'AWS S3', 'AWS RDS', 'AWS Lambda', 'CloudWatch', 'Docker',
    'CI/CD', 'GitHub Actions', 'Git', 'Postman', 'Jest', 'Playwright', 'React Testing Library', 'Azure AI', 'Python',
  ],
}

export const playerFacts = [
  ['Position', 'Full stack'],
  ['Experience', '2+ years'],
  ['Home ground', 'Chennai'],
]

export const links = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/suraj-murali-sri/' },
  { label: 'GitHub', href: 'https://github.com/SurajMurali2003' },
]

export const about = [
  'I’m Suraj Murali, a full stack developer building production web applications with React.js, Next.js, TypeScript, Node.js and Express.js.',
  'I build reusable responsive interfaces, REST APIs and database schemas, connect third-party services with OAuth 2.0, and run it all on AWS and Docker.',
  'When something breaks in production, I look for the root cause and fix that.',
]

export const jobs = [
  {
    role: 'Full Stack Engineer',
    company: 'Intech Systems Chennai Pvt. Ltd.',
    logo: logos.intech,
    dates: 'Feb 2025 to now',
    text: 'I build ERP features for invoices, quotations, inventory, production and reporting with React.js, Next.js, Node.js and MongoDB.',
    results: [
      ['40%', 'faster API responses'],
      ['60%', 'better app performance'],
      ['80%', 'fewer shipment mismatches'],
    ],
  },
  {
    role: 'Software Engineer Trainee',
    company: 'AVASoft',
    logo: logos.avasoft,
    dates: 'Sep 2024 to Dec 2024',
    text: 'I built and debugged full stack features with React.js, Node.js, Express.js, REST APIs and SQL, working in an Agile team.',
  },
]

// Add href: 'https://...' to a project to show a link under it.
export const projects = [
  {
    name: 'Field Workforce Tracking System',
    tag: 'Workforce Tracking',
    logo: logos.intech,
    logoName: 'Intech Systems',
    text: 'Tracks field teams live on a map. It checks each visit by location, records routes and flags fraud, with background jobs handling the heavy work.',
    tech: 'React.js, Node.js, Express.js, TypeScript, MongoDB, Redis, BullMQ, Socket.IO, WebSockets, AWS, Docker',
  },
  {
    name: 'AI-Powered Logistics Automation Platform',
    tag: 'Logistics Automation',
    logo: logos.intech,
    logoName: 'Intech Systems',
    text: 'Reads invoices with Azure AI, then checks prices, tax and totals against business rules. It cut manual work by 90% and went from 20 to 80 invoices an hour.',
    tech: 'React.js, Node.js, Express.js, TypeScript, MongoDB, Azure AI Document Intelligence, REST APIs',
  },
  {
    name: 'Engineer Operations and Reporting Platform (AEDRS)',
    tag: 'Engineer Operations',
    text: 'Runs field engineers’ work from job assignment to invoice, with live approvals, utilization dashboards and large backups sent straight to OneDrive. Atomic MongoDB transactions keep the data consistent.',
    tech: 'React.js, Node.js, Express.js, MongoDB, Mongoose, Socket.IO, TanStack Query, Material UI, Microsoft Graph API, Web Push, REST APIs',
  },
  {
    name: 'Inventory Management and Discount Approval System',
    tag: 'Inventory and Discounts',
    text: 'Tracks stock levels, shows what needs reordering and supports purchase planning. Discount requests move through one clear approval flow.',
    tech: 'React.js, Node.js, Express.js, MongoDB, REST APIs',
  },
]

// The four teammates on the pitch.
export const skills = [
  { name: 'MongoDB', text: 'Schema design, aggregation, indexing, Mongoose' },
  { name: 'Express', text: 'REST APIs, middleware, validation, error handling' },
  { name: 'React', text: 'Next.js, Hooks, Redux Toolkit, TanStack Query, Material UI' },
  { name: 'Node.js', text: 'Services, business logic, Redis, BullMQ, Socket.IO' },
]
export const moreSkills = [
  ['Languages', 'JavaScript (ES6+), TypeScript, SQL, HTML5, CSS3, Python (basic)'],
  ['Databases', 'PostgreSQL, MySQL, Prisma ORM, query optimization'],
  ['Cloud', 'AWS EC2, S3, RDS, Lambda, CloudWatch, Docker, CI/CD, GitHub Actions'],
  ['Security', 'JWT, OAuth 2.0, RBAC'],
  ['Testing', 'Jest, React Testing Library, Playwright, Postman'],
  ['AI', 'Azure AI Document Intelligence, OCR, GitHub Copilot, Claude Code, Codex'],
]

// Shown while the ball is in the air, and listed at the end of Skills.
export const certifications = [
  {
    name: 'Software Conceptual Design',
    by: 'IIT Bombay',
    logo: logos.iitBombay,
    note: 'Jun 2025 to Aug 2025, scored 81%',
  },
  {
    // From Suraj's message, not in the resume.
    name: 'Full Stack Development',
    by: 'Besant Technologies',
    logo: logos.besant,
    note: '',
  },
]

export const education = {
  degree: 'Bachelor of Arts, Criminology',
  school: 'University of Madras, Chennai',
  note: '2021 to 2023, 85%',
}

// Off the pitch, in Suraj's words.
export const interests = [
  { name: 'Personal and freelance projects', sticker: '/stickers/coding.webp', text: 'Following my passion for building cool software.' },
  { name: 'Football', sticker: '/stickers/football.webp', text: 'I play life like the game: defend well, then score.' },
  { name: 'Running and workouts', sticker: '/stickers/workout.webp', text: 'Strong body, strong mind. Nothing I can’t tackle.' },
]

// Order here is the order of play, from your own half to the goal.
export const sections = [
  { id: 'home', label: 'Home', side: 'left' },
  { id: 'about', label: 'About', side: 'right' },
  { id: 'work', label: 'Work', side: 'left' },
  { id: 'projects', label: 'Projects', side: 'right' },
  { id: 'skills', label: 'Skills', side: 'left' },
  { id: 'interests', label: 'Interests', side: 'right' },
  { id: 'contact', label: 'Contact', side: 'left' },
]
