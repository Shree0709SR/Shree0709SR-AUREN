// ============================================================
// HUNAR MOCK DATA — All demo data for the platform
// ============================================================

export interface MockUser {
  id: string;
  name: string;
  email?: string;
  avatar?: string;
  initials: string;
  headline: string;
  city: string;
  teaches: string[];
  wants: string[];
  level: string;
  rating: number;
  reviews: number;
  swapsDone: number;
  isVerified: boolean;
  matchReason?: string;
  online?: boolean;
}

export interface MockPost {
  id: string;
  author: MockUser;
  type: 'text' | 'skill-offer' | 'achievement' | 'job' | 'announcement' | 'sponsored';
  content: string;
  image?: string;
  tags?: string[];
  likes: number;
  comments: number;
  shares: number;
  time: string;
  isLiked?: boolean;
  isSaved?: boolean;
  sponsorLabel?: string;
}

export interface MockWebinar {
  id: string;
  title: string;
  host: MockUser;
  description: string;
  date: string;
  time: string;
  duration: string;
  price: number;
  currency: string;
  seats: number;
  seatsLeft: number;
  category: string;
  tags: string[];
  isLive: boolean;
  isRegistered: boolean;
  viewerCount?: number;
  isDemo?: boolean;
  poster?: string;
}

export interface MockCourse {
  id: string;
  title: string;
  instructor: MockUser;
  description: string;
  level: string;
  duration: string;
  lessons: number;
  price: number;
  currency: string;
  rating: number;
  students: number;
  tags: string[];
  progress?: number;
  nextLesson?: string;
  isFree: boolean;
  isEnrolled: boolean;
  thumbnail?: string;
}

export interface MockTask {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'inprogress' | 'review' | 'done';
  priority: 'low' | 'medium' | 'high';
  assignee: MockUser;
  deadline: string;
  tags: string[];
}

export interface MockWorkspace {
  id: string;
  name: string;
  company: string;
  description: string;
  progress: number;
  deadline: string;
  members: MockUser[];
  tasks: MockTask[];
  stage: string;
}

// ── Users ────────────────────────────────────────────────────
export const mockUsers: MockUser[] = [
  {
    id: 'u1',
    name: 'Priya Nair',
    initials: 'PN',
    headline: 'Full-Stack Engineer & Educator · Bangalore',
    city: 'Bangalore',
    teaches: ['React', 'Node.js', 'TypeScript'],
    wants: ['Machine Learning', 'Python'],
    level: 'Expert',
    rating: 4.9,
    reviews: 47,
    swapsDone: 32,
    isVerified: true,
    matchReason: 'Teaches React, wants Machine Learning — matches your swap!',
    online: true,
  },
  {
    id: 'u2',
    name: 'Arjun Sharma',
    initials: 'AS',
    headline: 'CS Student at IIT Delhi · New Delhi',
    city: 'New Delhi',
    teaches: ['Python', 'Data Structures', 'C++'],
    wants: ['React', 'Web Development'],
    level: 'Intermediate',
    rating: 4.7,
    reviews: 18,
    swapsDone: 11,
    isVerified: false,
    matchReason: 'Teaches Python · You want Python. 1-on-1 swap!',
    online: true,
  },
  {
    id: 'u3',
    name: 'Meera Krishnan',
    initials: 'MK',
    headline: 'UX Designer & Figma Expert · Chennai',
    city: 'Chennai',
    teaches: ['Figma', 'UI Design', 'User Research'],
    wants: ['React', 'Frontend Development'],
    level: 'Expert',
    rating: 4.8,
    reviews: 29,
    swapsDone: 20,
    isVerified: true,
    matchReason: 'Teaches Figma, wants React — perfect swap opportunity!',
    online: false,
  },
  {
    id: 'u4',
    name: 'Rahul Mehta',
    initials: 'RM',
    headline: 'Product Manager & Agile Coach · Pune',
    city: 'Pune',
    teaches: ['Product Management', 'Agile', 'Scrum'],
    wants: ['Data Analysis', 'SQL'],
    level: 'Expert',
    rating: 4.6,
    reviews: 35,
    swapsDone: 28,
    isVerified: true,
    matchReason: 'Teaches Product Management · Great mentor for your career!',
    online: false,
  },
  {
    id: 'u5',
    name: 'Ananya Singh',
    initials: 'AS',
    headline: 'Data Scientist at Flipkart · Hyderabad',
    city: 'Hyderabad',
    teaches: ['Machine Learning', 'Python', 'SQL'],
    wants: ['Leadership', 'Communication'],
    level: 'Expert',
    rating: 4.9,
    reviews: 52,
    swapsDone: 41,
    isVerified: true,
    matchReason: 'Teaches ML · Your top requested skill!',
    online: true,
  },
  {
    id: 'u6',
    name: 'Vikram Patel',
    initials: 'VP',
    headline: 'DevOps Engineer & Cloud Architect · Mumbai',
    city: 'Mumbai',
    teaches: ['AWS', 'Docker', 'Kubernetes', 'CI/CD'],
    wants: ['Mobile Development', 'React Native'],
    level: 'Expert',
    rating: 4.7,
    reviews: 23,
    swapsDone: 16,
    isVerified: false,
    matchReason: 'Teaches AWS · Build real cloud skills!',
    online: false,
  },
];

// ── Posts ───────────────────────────────────────────────────
export const mockPosts: MockPost[] = [
  {
    id: 'p1',
    author: mockUsers[0],
    type: 'skill-offer',
    content: '🚀 Offering free React + TypeScript sessions this week! I\'ll teach you modern React patterns, hooks, and TypeScript in exchange for Machine Learning concepts. DM me or send a swap request. Limited to 3 sessions!',
    tags: ['React', 'TypeScript', 'SkillSwap'],
    likes: 84,
    comments: 23,
    shares: 12,
    time: '2 hours ago',
    isLiked: true,
  },
  {
    id: 'p2',
    author: mockUsers[4],
    type: 'achievement',
    content: '🎉 Just completed my 40th skill swap session on Hunar! From teaching Python to learning about design thinking — this community is incredible. Thank you to everyone who\'ve been on this learning journey with me. 🙏',
    tags: ['Milestone', 'Community', 'Learning'],
    likes: 213,
    comments: 47,
    shares: 31,
    time: '5 hours ago',
  },
  {
    id: 'p3',
    author: mockUsers[2],
    type: 'announcement',
    content: '📢 Free Figma Masterclass this Saturday! Learn advanced prototyping, auto-layout and design systems in 2 hours. I\'ve helped 200+ students land design jobs. Register now — only 20 seats left!',
    tags: ['Figma', 'UXDesign', 'FreeWebinar'],
    likes: 156,
    comments: 38,
    shares: 55,
    time: '1 day ago',
  },
  {
    id: 'p4',
    author: mockUsers[1],
    type: 'text',
    content: 'Hot take: The best way to learn programming is to teach it. I\'ve been swapping Python basics on Hunar for 3 months and my own understanding has deepened more than from any course. Try teaching what you\'re learning! 💡',
    tags: ['Learning', 'Python', 'Teaching'],
    likes: 94,
    comments: 29,
    shares: 18,
    time: '1 day ago',
  },
  {
    id: 'p5',
    author: mockUsers[0],
    type: 'sponsored',
    content: 'Upskill your engineering team with curated React, Node.js and DevOps courses. Teams of 10+ get 40% off. Used by 500+ companies across India.',
    tags: ['Teams', 'B2B'],
    likes: 12,
    comments: 3,
    shares: 2,
    time: 'Sponsored',
    sponsorLabel: 'Sponsored · TechSkills Pro',
  },
  {
    id: 'p6',
    author: mockUsers[3],
    type: 'job',
    content: '🔍 Hiring: Junior Product Manager at AgriTech Innovations (Pune)\n• 0–2 years experience\n• Strong analytical skills\n• Passionate about agriculture and technology\n• ₹8–12 LPA\n\nApply through the link or DM me.',
    tags: ['Hiring', 'ProductManager', 'Pune'],
    likes: 67,
    comments: 15,
    shares: 44,
    time: '2 days ago',
  },
  {
    id: 'p7',
    author: mockUsers[5],
    type: 'text',
    content: 'AWS Tip of the Day 🌟\n\nUse AWS Lambda + API Gateway for simple APIs instead of running an EC2 24/7. For low-traffic APIs you\'ll save 80%+ on costs and get automatic scaling.\n\nWhat cloud tricks are you using? Share below! 👇',
    tags: ['AWS', 'CloudTips', 'DevOps'],
    likes: 128,
    comments: 42,
    shares: 37,
    time: '2 days ago',
  },
];

// ── Webinars ─────────────────────────────────────────────────
export const mockWebinars: MockWebinar[] = [
  {
    id: 'w1',
    title: 'React 19 Deep Dive: What\'s New & How to Upgrade',
    host: mockUsers[0],
    description: 'Join Priya for a live session covering all new React 19 features — Server Components, improved Suspense, the new compiler, and migration tips.',
    date: 'Today',
    time: 'Live Now',
    duration: '90 min',
    price: 0,
    currency: 'INR',
    seats: 500,
    seatsLeft: 342,
    category: 'Web Development',
    tags: ['React', 'JavaScript', 'Frontend'],
    isLive: true,
    isRegistered: false,
    viewerCount: 158,
  },
  {
    id: 'w2',
    title: 'Figma Masterclass: From Wireframe to Production',
    host: mockUsers[2],
    description: 'Learn advanced Figma techniques: auto-layout, design systems, prototyping, and developer handoff in one power-packed session.',
    date: 'Sat, Dec 7',
    time: '10:00 AM IST',
    duration: '2 hours',
    price: 0,
    currency: 'INR',
    seats: 50,
    seatsLeft: 18,
    category: 'Design',
    tags: ['Figma', 'UI/UX', 'Design'],
    isLive: false,
    isRegistered: false,
  },
  {
    id: 'w3',
    title: 'Machine Learning for Beginners: Build Your First Model',
    host: mockUsers[4],
    description: 'Start your ML journey! We\'ll build a real model from scratch using Python and scikit-learn. No prior ML experience needed.',
    date: 'Sun, Dec 8',
    time: '3:00 PM IST',
    duration: '2.5 hours',
    price: 299,
    currency: '₹',
    seats: 100,
    seatsLeft: 67,
    category: 'Data Science',
    tags: ['ML', 'Python', 'AI'],
    isLive: false,
    isRegistered: true,
  },
  {
    id: 'w4',
    title: 'Weekly Hunar Demo — See the Platform in Action',
    host: mockUsers[0],
    description: 'Join this live weekly demo to see all features of Hunar, ask questions, and learn how to get the most out of your account.',
    date: 'Every Friday',
    time: '5:00 PM IST',
    duration: '45 min',
    price: 0,
    currency: 'INR',
    seats: 1000,
    seatsLeft: 800,
    category: 'Demo',
    tags: ['Demo', 'Platform', 'Tutorial'],
    isLive: false,
    isRegistered: false,
    isDemo: true,
  },
];

// ── Courses ──────────────────────────────────────────────────
export const mockCourses: MockCourse[] = [
  {
    id: 'c1',
    title: 'Complete React & TypeScript Bootcamp',
    instructor: mockUsers[0],
    description: 'Master modern React with TypeScript. Build 5 real projects from scratch. Hooks, Context, Redux, and more.',
    level: 'Intermediate',
    duration: '24 hours',
    lessons: 68,
    price: 1499,
    currency: '₹',
    rating: 4.9,
    students: 2341,
    tags: ['React', 'TypeScript', 'Frontend'],
    isFree: false,
    isEnrolled: true,
    progress: 35,
    nextLesson: 'Chapter 4: Advanced Hooks & Custom Hooks',
  },
  {
    id: 'c2',
    title: 'Python for Data Science & Machine Learning',
    instructor: mockUsers[4],
    description: 'Learn Python from zero to data science hero. NumPy, Pandas, Matplotlib, scikit-learn, and real projects.',
    level: 'Beginner',
    duration: '32 hours',
    lessons: 94,
    price: 0,
    currency: '₹',
    rating: 4.8,
    students: 5678,
    tags: ['Python', 'ML', 'Data Science'],
    isFree: true,
    isEnrolled: false,
  },
  {
    id: 'c3',
    title: 'UI/UX Design Fundamentals with Figma',
    instructor: mockUsers[2],
    description: 'Go from zero design knowledge to creating beautiful, user-centered interfaces. Includes real client projects.',
    level: 'Beginner',
    duration: '18 hours',
    lessons: 52,
    price: 999,
    currency: '₹',
    rating: 4.7,
    students: 1892,
    tags: ['Figma', 'UI Design', 'UX'],
    isFree: false,
    isEnrolled: true,
    progress: 68,
    nextLesson: 'Chapter 7: Building a Design System',
  },
  {
    id: 'c4',
    title: 'AWS Cloud Practitioner + Solutions Architect',
    instructor: mockUsers[5],
    description: 'Prepare for AWS certifications while building real cloud infrastructure. Includes exam prep quizzes.',
    level: 'Intermediate',
    duration: '28 hours',
    lessons: 82,
    price: 1999,
    currency: '₹',
    rating: 4.6,
    students: 1234,
    tags: ['AWS', 'Cloud', 'DevOps'],
    isFree: false,
    isEnrolled: false,
  },
];

// ── Workspace / Tasks ──────────────────────────────────────
export const mockTasks: MockTask[] = [
  {
    id: 't1',
    title: 'Design IoT sensor dashboard UI',
    description: 'Create wireframes and high-fidelity designs for the main sensor monitoring dashboard.',
    status: 'inprogress',
    priority: 'high',
    assignee: mockUsers[2],
    deadline: 'Dec 5',
    tags: ['Design', 'IoT', 'Dashboard'],
  },
  {
    id: 't2',
    title: 'Set up AWS IoT Core pipeline',
    description: 'Configure AWS IoT Core, Kinesis streams, and Lambda processors for real-time sensor data.',
    status: 'inprogress',
    priority: 'high',
    assignee: mockUsers[5],
    deadline: 'Dec 8',
    tags: ['AWS', 'Backend', 'IoT'],
  },
  {
    id: 't3',
    title: 'Build React frontend for farmer dashboard',
    description: 'Implement the main dashboard with charts, alerts and sensor feeds using React and Recharts.',
    status: 'todo',
    priority: 'medium',
    assignee: mockUsers[0],
    deadline: 'Dec 12',
    tags: ['React', 'Frontend'],
  },
  {
    id: 't4',
    title: 'Write ML model for crop yield prediction',
    description: 'Train a regression model using historical weather and soil data to predict crop yield.',
    status: 'todo',
    priority: 'medium',
    assignee: mockUsers[4],
    deadline: 'Dec 15',
    tags: ['ML', 'Python', 'Data'],
  },
  {
    id: 't5',
    title: 'Product requirements document',
    description: 'Write PRD covering all user flows, feature specs, and success metrics for v1.0.',
    status: 'review',
    priority: 'high',
    assignee: mockUsers[3],
    deadline: 'Dec 3',
    tags: ['Product', 'Documentation'],
  },
  {
    id: 't6',
    title: 'User research interviews (5 farmers)',
    description: 'Conduct and document 5 user research interviews with farmers in Maharashtra.',
    status: 'done',
    priority: 'high',
    assignee: mockUsers[3],
    deadline: 'Nov 28',
    tags: ['Research', 'UX'],
  },
];

export const mockWorkspace: MockWorkspace = {
  id: 'ws1',
  name: 'Smart Agriculture Management System',
  company: 'AgriTech Innovations',
  description: 'A comprehensive IoT + ML platform for real-time crop monitoring, yield prediction, and smart irrigation management for Indian farmers.',
  progress: 42,
  deadline: 'Jan 15, 2027',
  members: mockUsers.slice(0, 6),
  tasks: mockTasks,
  stage: 'Phase 2: Core Development',
};

// ── Skill categories ─────────────────────────────────────────
export const skillCategories = [
  { id: 'tech', label: 'Technology', emoji: '💻', skills: ['React', 'Python', 'Node.js', 'TypeScript', 'AWS', 'Docker', 'Java', 'Go', 'Rust', 'Flutter'] },
  { id: 'design', label: 'Design', emoji: '🎨', skills: ['Figma', 'UI Design', 'UX Research', 'Illustration', 'Branding', 'Motion Design', 'Blender'] },
  { id: 'data', label: 'Data & AI', emoji: '📊', skills: ['Machine Learning', 'SQL', 'Data Analysis', 'TensorFlow', 'Statistics', 'Power BI', 'Tableau'] },
  { id: 'business', label: 'Business', emoji: '📈', skills: ['Product Management', 'Agile', 'Marketing', 'Sales', 'Finance', 'Entrepreneurship', 'Consulting'] },
  { id: 'creative', label: 'Creative', emoji: '✨', skills: ['Photography', 'Video Editing', 'Content Writing', 'Music Production', 'Graphic Design'] },
  { id: 'language', label: 'Languages', emoji: '🗣️', skills: ['English', 'Hindi', 'Tamil', 'Spanish', 'French', 'German', 'Japanese'] },
];

// ── Intent options ────────────────────────────────────────────
export const intentOptions = [
  { id: 'learn', emoji: '📚', title: 'Learn a skill', desc: 'Find people and courses to learn from' },
  { id: 'teach', emoji: '🎓', title: 'Teach a skill', desc: 'Share your knowledge and earn' },
  { id: 'swap', emoji: '🔄', title: 'Swap skills', desc: 'Trade skills with others for free' },
  { id: 'work', emoji: '🤝', title: 'Find work & teammates', desc: 'Join projects and companies' },
  { id: 'events', emoji: '🎤', title: 'Host events or courses', desc: 'Create webinars and courses' },
  { id: 'business', emoji: '📢', title: 'Promote my business', desc: 'Reach skilled professionals' },
];

// ── Stats ────────────────────────────────────────────────────
export const platformStats = {
  users: '2,40,000+',
  swaps: '18,000+',
  courses: '1,200+',
  webinars: '5,400+',
  cities: '120+',
};

// ============================================================
// DETAIL DATA — courses, talks, workspaces
// ============================================================

export interface MockLesson {
  id: string;
  title: string;
  duration: string;
  type: 'video' | 'quiz' | 'project';
  isFreePreview?: boolean;
  completed?: boolean;
}

export interface MockModule {
  id: string;
  title: string;
  lessons: MockLesson[];
}

export const mockCourseModules: Record<string, MockModule[]> = {
  c1: [
    {
      id: 'm1', title: 'Getting Started with React 19 + TypeScript',
      lessons: [
        { id: 'l1', title: 'Welcome & course roadmap', duration: '6 min', type: 'video', isFreePreview: true, completed: true },
        { id: 'l2', title: 'Setting up Vite, TypeScript and ESLint', duration: '14 min', type: 'video', isFreePreview: true, completed: true },
        { id: 'l3', title: 'Your first typed component', duration: '18 min', type: 'video', completed: true },
        { id: 'l4', title: 'Checkpoint quiz: JSX & props', duration: '8 min', type: 'quiz', completed: true },
      ],
    },
    {
      id: 'm2', title: 'State, Effects & Data Fetching',
      lessons: [
        { id: 'l5', title: 'useState patterns that scale', duration: '22 min', type: 'video', completed: true },
        { id: 'l6', title: 'useEffect without tears', duration: '26 min', type: 'video', completed: true },
        { id: 'l7', title: 'Fetching data with Suspense', duration: '31 min', type: 'video' },
        { id: 'l8', title: 'Build: live search component', duration: '45 min', type: 'project' },
      ],
    },
    {
      id: 'm3', title: 'Advanced Hooks & Custom Hooks',
      lessons: [
        { id: 'l9', title: 'Why custom hooks exist', duration: '12 min', type: 'video' },
        { id: 'l10', title: 'useReducer for complex state', duration: '24 min', type: 'video' },
        { id: 'l11', title: 'Building useDebounce & useLocalStorage', duration: '34 min', type: 'video' },
        { id: 'l12', title: 'Checkpoint quiz: hook rules', duration: '10 min', type: 'quiz' },
      ],
    },
    {
      id: 'm4', title: 'Context, Performance & Shipping',
      lessons: [
        { id: 'l13', title: 'Context vs. Zustand vs. Redux', duration: '28 min', type: 'video' },
        { id: 'l14', title: 'Splitting context without prop drilling', duration: '25 min', type: 'video' },
        { id: 'l15', title: 'Profiling and memoisation in practice', duration: '30 min', type: 'video' },
        { id: 'l16', title: 'Capstone: ship a production dashboard', duration: '1 hr 20 min', type: 'project' },
      ],
    },
  ],
  c2: [
    {
      id: 'm1', title: 'Python Foundations',
      lessons: [
        { id: 'l1', title: 'Installing Python and Jupyter', duration: '10 min', type: 'video', isFreePreview: true, completed: true },
        { id: 'l2', title: 'Variables, lists, dicts and loops', duration: '32 min', type: 'video', isFreePreview: true, completed: true },
        { id: 'l3', title: 'Functions and comprehensions', duration: '28 min', type: 'video' },
        { id: 'l4', title: 'Quiz: Python basics', duration: '12 min', type: 'quiz' },
      ],
    },
    {
      id: 'm2', title: 'Data Wrangling with Pandas',
      lessons: [
        { id: 'l5', title: 'DataFrames and Series', duration: '24 min', type: 'video' },
        { id: 'l6', title: 'Cleaning messy real-world data', duration: '38 min', type: 'video' },
        { id: 'l7', title: 'Project: analyse IPL stats', duration: '50 min', type: 'project' },
      ],
    },
    {
      id: 'm3', title: 'Your First Machine Learning Model',
      lessons: [
        { id: 'l8', title: 'Train/test split and scikit-learn', duration: '26 min', type: 'video' },
        { id: 'l9', title: 'Linear regression from scratch', duration: '42 min', type: 'video' },
        { id: 'l10', title: 'Evaluating models responsibly', duration: '30 min', type: 'video' },
        { id: 'l11', title: 'Capstone: crop yield predictor', duration: '1 hr', type: 'project' },
      ],
    },
  ],
  c3: [
    {
      id: 'm1', title: 'Design Thinking & Figma Basics',
      lessons: [
        { id: 'l1', title: 'What UX actually means', duration: '12 min', type: 'video', isFreePreview: true, completed: true },
        { id: 'l2', title: 'Figma interface tour', duration: '18 min', type: 'video', isFreePreview: true, completed: true },
        { id: 'l3', title: 'Frames, shapes and constraints', duration: '25 min', type: 'video', completed: true },
        { id: 'l4', title: 'Quiz: Figma fundamentals', duration: '8 min', type: 'quiz', completed: true },
      ],
    },
    {
      id: 'm2', title: 'Layouts, Auto Layout & Components',
      lessons: [
        { id: 'l5', title: 'Auto layout is just flexbox', duration: '22 min', type: 'video', completed: true },
        { id: 'l6', title: 'Components, variants and properties', duration: '36 min', type: 'video', completed: true },
        { id: 'l7', title: 'Project: build a reusable card system', duration: '45 min', type: 'project', completed: true },
      ],
    },
    {
      id: 'm3', title: 'Prototyping & Developer Handoff',
      lessons: [
        { id: 'l8', title: 'Interactive prototypes in minutes', duration: '28 min', type: 'video' },
        { id: 'l9', title: 'Design tokens and Dev Mode', duration: '24 min', type: 'video' },
        { id: 'l10', title: 'Capstone: redesign a checkout flow', duration: '1 hr 10 min', type: 'project' },
      ],
    },
  ],
  c4: [
    {
      id: 'm1', title: 'Cloud Fundamentals & AWS Accounts',
      lessons: [
        { id: 'l1', title: 'How the cloud changed computing', duration: '15 min', type: 'video', isFreePreview: true },
        { id: 'l2', title: 'IAM users, roles and least privilege', duration: '30 min', type: 'video' },
        { id: 'l3', title: 'Regions, AZs and the shared responsibility model', duration: '22 min', type: 'video' },
        { id: 'l4', title: 'Quiz: cloud concepts', duration: '10 min', type: 'quiz' },
      ],
    },
    {
      id: 'm2', title: 'Core Services: EC2, S3, VPC',
      lessons: [
        { id: 'l5', title: 'Launching your first EC2 instance', duration: '35 min', type: 'video' },
        { id: 'l6', title: 'S3 storage classes and lifecycles', duration: '28 min', type: 'video' },
        { id: 'l7', title: 'Designing a secure VPC', duration: '44 min', type: 'video' },
        { id: 'l8', title: 'Project: static site with CloudFront', duration: '55 min', type: 'project' },
      ],
    },
    {
      id: 'm3', title: 'Serverless & Certification Prep',
      lessons: [
        { id: 'l9', title: 'Lambda, API Gateway and DynamoDB', duration: '48 min', type: 'video' },
        { id: 'l10', title: 'Exam blueprint walkthrough', duration: '32 min', type: 'video' },
        { id: 'l11', title: 'Practice exam: 65 questions', duration: '1 hr 30 min', type: 'quiz' },
      ],
    },
  ],
};

export interface MockTalkDetail {
  agenda: { time: string; title: string }[];
  learnPoints: string[];
  requirements: string[];
  hostBio: string;
  questions: { id: string; user: MockUser; text: string; votes: number; answered?: boolean }[];
  poll: { question: string; options: { id: string; label: string; votes: number }[] };
}

export const mockTalkDetails: Record<string, MockTalkDetail> = {
  w1: {
    agenda: [
      { time: '0:00', title: 'Welcome + the React 19 release story' },
      { time: '0:10', title: 'Server Components in practice' },
      { time: '0:30', title: 'The new compiler: what you can delete' },
      { time: '0:50', title: 'Live migration walkthrough' },
      { time: '1:10', title: 'Audience Q&A' },
    ],
    learnPoints: [
      'What actually changed in React 19 and what stayed the same',
      'How to upgrade an existing app incrementally',
      'When Server Components help — and when they hurt',
      'A repeatable migration checklist you can use at work',
    ],
    requirements: ['Comfortable with React 18 basics', 'Node.js installed locally', 'Curiosity about the compiler'],
    hostBio: 'Priya is a full-stack engineer and educator from Bangalore. She has shipped React apps for fintech and edtech teams and has taught over 1,200 learners through Hunar swaps and live talks.',
    questions: [
      { id: 'q1', user: mockUsers[1], text: 'Does React 19 break existing class components?', votes: 24, answered: true },
      { id: 'q2', user: mockUsers[2], text: 'How do Server Components interact with a design-system library?', votes: 18 },
      { id: 'q3', user: mockUsers[3], text: 'Is the compiler stable enough for production yet?', votes: 15 },
      { id: 'q4', user: mockUsers[5], text: 'Any gotchas when deploying to Vercel vs. self-hosted?', votes: 9 },
    ],
    poll: {
      question: 'What are you most excited about in React 19?',
      options: [
        { id: 'o1', label: 'The compiler', votes: 84 },
        { id: 'o2', label: 'Server Components', votes: 61 },
        { id: 'o3', label: 'Improved Suspense', votes: 38 },
        { id: 'o4', label: 'Actions & forms', votes: 27 },
      ],
    },
  },
  w2: {
    agenda: [
      { time: '0:00', title: 'Warm-up: a messy wireframe' },
      { time: '0:15', title: 'Auto layout, constraints and responsive frames' },
      { time: '0:45', title: 'Design systems: components and variants' },
      { time: '1:15', title: 'Live critique of attendee screens' },
      { time: '1:45', title: 'Handoff with Dev Mode' },
    ],
    learnPoints: [
      'Turn a rough wireframe into a polished, responsive screen',
      'Build a small design system that stays consistent',
      'Prototype interactions without writing code',
      'Hand off specs developers will actually use',
    ],
    requirements: ['A free Figma account', 'Figma desktop app (recommended)', 'One screen you want critiqued'],
    hostBio: 'Meera is a product designer from Chennai. She has led design systems work for SaaS startups and mentors early-career designers on Hunar.',
    questions: [
      { id: 'q1', user: mockUsers[0], text: 'How do you name components so devs understand them?', votes: 12, answered: true },
      { id: 'q2', user: mockUsers[1], text: 'Auto layout vs. grid — when do you pick each?', votes: 9 },
      { id: 'q3', user: mockUsers[4], text: 'Can you show variable modes for dark mode?', votes: 7 },
    ],
    poll: {
      question: 'Where does your design handoff usually break down?',
      options: [
        { id: 'o1', label: 'Spacing and layout specs', votes: 44 },
        { id: 'o2', label: 'Component naming', votes: 31 },
        { id: 'o3', label: 'Missing edge cases', votes: 52 },
        { id: 'o4', label: 'It works fine today', votes: 12 },
      ],
    },
  },
  w3: {
    agenda: [
      { time: '0:00', title: 'What machine learning really is' },
      { time: '0:20', title: 'Your first dataset and train/test split' },
      { time: '0:50', title: 'Training a model with scikit-learn' },
      { time: '1:20', title: 'Reading metrics without fooling yourself' },
      { time: '1:45', title: 'Q&A and next steps' },
    ],
    learnPoints: [
      'Build and evaluate a working ML model in one sitting',
      'Understand overfitting, bias and variance in plain language',
      'Know which Python libraries to reach for and why',
      'Get a study path for your next 30 days of ML',
    ],
    requirements: ['Basic Python syntax', 'Google Colab account (free)', 'No maths degree required'],
    hostBio: 'Ananya is a data scientist at Flipkart and has mentored 40+ learners through Hunar swaps. She specialises in making ML approachable for career switchers.',
    questions: [
      { id: 'q1', user: mockUsers[2], text: 'Do I need linear algebra before this session?', votes: 20, answered: true },
      { id: 'q2', user: mockUsers[3], text: 'How much data do I need for a useful model?', votes: 14 },
      { id: 'q3', user: mockUsers[1], text: 'Will the notebook be shared after the talk?', votes: 11 },
    ],
    poll: {
      question: 'What would you like to build first with ML?',
      options: [
        { id: 'o1', label: 'A recommendation engine', votes: 58 },
        { id: 'o2', label: 'A price predictor', votes: 41 },
        { id: 'o3', label: 'An image classifier', votes: 37 },
        { id: 'o4', label: 'A chatbot', votes: 63 },
      ],
    },
  },
  w4: {
    agenda: [
      { time: '0:00', title: 'Product tour: swap, learn, work' },
      { time: '0:15', title: 'Live walkthrough of a swap request' },
      { time: '0:25', title: 'How credits and matching work' },
      { time: '0:35', title: 'Open Q&A with the Hunar team' },
    ],
    learnPoints: [
      'See the full Hunar workflow end to end',
      'Learn how to get your first skill swap this week',
      'Understand credits, verification and pricing',
      'Ask the team anything live',
    ],
    requirements: ['A Hunar account (free)', 'Your questions'],
    hostBio: 'The Hunar team runs a weekly open demo so new members can see the platform in action and ask questions directly.',
    questions: [
      { id: 'q1', user: mockUsers[5], text: 'Can companies sponsor swaps for their teams?', votes: 8 },
      { id: 'q2', user: mockUsers[1], text: 'How does verification work for students?', votes: 6 },
    ],
    poll: {
      question: 'Which Hunar module do you want to explore next?',
      options: [
        { id: 'o1', label: 'Skill swaps', votes: 42 },
        { id: 'o2', label: 'Live talks', votes: 23 },
        { id: 'o3', label: 'Courses', votes: 19 },
        { id: 'o4', label: 'Workspaces', votes: 31 },
      ],
    },
  },
};

export interface MockMilestone {
  id: string;
  title: string;
  description: string;
  status: 'done' | 'active' | 'upcoming';
  date: string;
  tasksTotal: number;
  tasksDone: number;
}

export interface MockDecisionPoll {
  id: string;
  question: string;
  author: MockUser;
  options: { id: string; label: string; votes: number }[];
  endsIn: string;
  votedOptionId?: string;
}

export interface MockDocument {
  id: string;
  name: string;
  type: 'doc' | 'sheet' | 'design' | 'pdf';
  size: string;
  updated: string;
  updatedBy: MockUser;
}

export interface MockActivityItem {
  id: string;
  user: MockUser;
  action: string;
  target: string;
  time: string;
}

export interface MockWorkspaceExtras {
  milestones: MockMilestone[];
  polls: MockDecisionPoll[];
  documents: MockDocument[];
  activity: MockActivityItem[];
  health: { label: string; value: string }[];
}

export const mockWorkspaces: MockWorkspace[] = [
  mockWorkspace,
  {
    id: 'ws2',
    name: 'Rural Fintech Onboarding Flow',
    company: 'PaySetu',
    description: 'A multilingual, low-bandwidth onboarding flow for first-time digital banking users in tier-3 towns.',
    progress: 68,
    deadline: 'Feb 28, 2027',
    members: [mockUsers[2], mockUsers[3], mockUsers[1], mockUsers[4]],
    tasks: mockTasks.slice(0, 4),
    stage: 'Phase 3: Pilot rollout',
  },
  {
    id: 'ws3',
    name: 'Creator Commerce Storefront',
    company: 'Hunar Labs',
    description: 'Helping creators sell cohorts, digital downloads and 1:1 sessions directly from their Hunar profile.',
    progress: 25,
    deadline: 'Mar 20, 2027',
    members: [mockUsers[0], mockUsers[5], mockUsers[3]],
    tasks: mockTasks.slice(2, 6),
    stage: 'Phase 1: Discovery',
  },
];

export const mockWorkspaceExtras: Record<string, MockWorkspaceExtras> = {
  ws1: {
    milestones: [
      { id: 'ms1', title: 'Discovery & farmer interviews', description: 'Five field interviews completed across Maharashtra.', status: 'done', date: 'Nov 12 – Nov 28', tasksTotal: 5, tasksDone: 5 },
      { id: 'ms2', title: 'Core development', description: 'Sensor dashboard, AWS pipeline and ML model in parallel.', status: 'active', date: 'Dec 1 – Dec 31', tasksTotal: 6, tasksDone: 2 },
      { id: 'ms3', title: 'Field pilot with 20 farms', description: 'Deploy hardware and validate irrigation alerts.', status: 'upcoming', date: 'Jan 5 – Jan 20', tasksTotal: 4, tasksDone: 0 },
      { id: 'ms4', title: 'Public launch', description: 'Playbook, pricing and support desk go live.', status: 'upcoming', date: 'Feb 1 – Feb 15', tasksTotal: 6, tasksDone: 0 },
    ],
    polls: [
      {
        id: 'dp1', question: 'Which sensor vendor should we use for the pilot?', author: mockUsers[5],
        options: [
          { id: 'o1', label: 'AgriSense Pro (?2,400/unit)', votes: 4 },
          { id: 'o2', label: 'SoilLink Lite (?1,650/unit)', votes: 7 },
          { id: 'o3', label: 'Build our own prototype', votes: 2 },
        ],
        endsIn: '2 days left',
      },
      {
        id: 'dp2', question: 'How should the dashboard show irrigation alerts?', author: mockUsers[2],
        options: [
          { id: 'o1', label: 'SMS + dashboard banner', votes: 9 },
          { id: 'o2', label: 'WhatsApp bot only', votes: 5 },
          { id: 'o3', label: 'Push notification in app', votes: 3 },
        ],
        endsIn: 'Closed', votedOptionId: 'o1',
      },
    ],
    documents: [
      { id: 'd1', name: 'Product requirements document v1.2', type: 'doc', size: '84 KB', updated: '2 days ago', updatedBy: mockUsers[3] },
      { id: 'd2', name: 'Sensor field test results', type: 'sheet', size: '1.2 MB', updated: '5 days ago', updatedBy: mockUsers[5] },
      { id: 'd3', name: 'Dashboard wireframes — round 3', type: 'design', size: '18 MB', updated: '1 day ago', updatedBy: mockUsers[2] },
      { id: 'd4', name: 'Crop yield model notes', type: 'pdf', size: '640 KB', updated: '1 week ago', updatedBy: mockUsers[4] },
    ],
    activity: [
      { id: 'a1', user: mockUsers[2], action: 'updated', target: 'Dashboard wireframes — round 3', time: '1 day ago' },
      { id: 'a2', user: mockUsers[3], action: 'commented on', target: 'Product requirements document v1.2', time: '2 days ago' },
      { id: 'a3', user: mockUsers[5], action: 'moved', target: 'Set up AWS IoT Core pipeline ? In Progress', time: '3 days ago' },
      { id: 'a4', user: mockUsers[4], action: 'shared', target: 'Crop yield model notes', time: '1 week ago' },
      { id: 'a5', user: mockUsers[1], action: 'completed', target: 'User research interviews (5 farmers)', time: '1 week ago' },
    ],
    health: [
      { label: 'On-time task rate', value: '88%' },
      { label: 'Avg. response time', value: '1.8 hrs' },
      { label: 'Open blockers', value: '1' },
    ],
  },
  ws2: {
    milestones: [
      { id: 'ms1', title: 'Language & accessibility research', description: 'Validated 4 languages with 30 first-time users.', status: 'done', date: 'Oct 2 – Nov 4', tasksTotal: 7, tasksDone: 7 },
      { id: 'ms2', title: 'Design & prototype', description: 'Low-bandwidth flows and offline OTP fallback.', status: 'done', date: 'Nov 5 – Dec 1', tasksTotal: 9, tasksDone: 9 },
      { id: 'ms3', title: 'Pilot rollout', description: 'Rolling out to 500 users across 3 districts.', status: 'active', date: 'Dec 2 – Feb 10', tasksTotal: 12, tasksDone: 5 },
      { id: 'ms4', title: 'Regulatory sign-off', description: 'KYC and RBI compliance audit.', status: 'upcoming', date: 'Feb 11 – Feb 28', tasksTotal: 5, tasksDone: 0 },
    ],
    polls: [
      {
        id: 'dp1', question: 'Which language should the pilot launch with first?',
        author: mockUsers[3],
        options: [
          { id: 'o1', label: 'Marathi', votes: 8 },
          { id: 'o2', label: 'Hindi', votes: 6 },
          { id: 'o3', label: 'Kannada', votes: 5 },
        ],
        endsIn: '1 day left',
      },
    ],
    documents: [
      { id: 'd1', name: 'Pilot rollout plan', type: 'doc', size: '120 KB', updated: 'today', updatedBy: mockUsers[3] },
      { id: 'd2', name: 'Language testing grid', type: 'sheet', size: '310 KB', updated: '4 days ago', updatedBy: mockUsers[4] },
      { id: 'd3', name: 'Onboarding prototype v4', type: 'design', size: '22 MB', updated: '2 days ago', updatedBy: mockUsers[2] },
    ],
    activity: [
      { id: 'a1', user: mockUsers[3], action: 'created', target: 'Pilot rollout plan', time: 'today' },
      { id: 'a2', user: mockUsers[2], action: 'shared', target: 'Onboarding prototype v4', time: '2 days ago' },
      { id: 'a3', user: mockUsers[4], action: 'updated', target: 'Language testing grid', time: '4 days ago' },
    ],
    health: [
      { label: 'On-time task rate', value: '93%' },
      { label: 'Avg. response time', value: '45 min' },
      { label: 'Open blockers', value: '0' },
    ],
  },
  ws3: {
    milestones: [
      { id: 'ms1', title: 'Creator interviews', description: '12 creator conversations on pricing and payouts.', status: 'done', date: 'Dec 1 – Dec 15', tasksTotal: 4, tasksDone: 4 },
      { id: 'ms2', title: 'Storefront prototype', description: 'Single-page storefront with checkout preview.', status: 'active', date: 'Dec 16 – Jan 20', tasksTotal: 8, tasksDone: 1 },
      { id: 'ms3', title: 'Private beta', description: 'Invite 50 creators and measure conversion.', status: 'upcoming', date: 'Jan 21 – Feb 20', tasksTotal: 6, tasksDone: 0 },
      { id: 'ms4', title: 'Launch', description: 'Public rollout with Razorpay payouts.', status: 'upcoming', date: 'Mar 1 – Mar 20', tasksTotal: 7, tasksDone: 0 },
    ],
    polls: [
      {
        id: 'dp1', question: 'What should creators be able to sell first?',
        author: mockUsers[0],
        options: [
          { id: 'o1', label: '1:1 sessions', votes: 11 },
          { id: 'o2', label: 'Cohort courses', votes: 9 },
          { id: 'o3', label: 'Digital downloads', votes: 4 },
        ],
        endsIn: '4 days left',
      },
    ],
    documents: [
      { id: 'd1', name: 'Creator pricing research', type: 'doc', size: '96 KB', updated: '3 days ago', updatedBy: mockUsers[0] },
      { id: 'd2', name: 'Storefront prototype', type: 'design', size: '9 MB', updated: 'yesterday', updatedBy: mockUsers[0] },
    ],
    activity: [
      { id: 'a1', user: mockUsers[0], action: 'updated', target: 'Storefront prototype', time: 'yesterday' },
      { id: 'a2', user: mockUsers[3], action: 'commented on', target: 'Creator pricing research', time: '3 days ago' },
    ],
    health: [
      { label: 'On-time task rate', value: '76%' },
      { label: 'Avg. response time', value: '3.2 hrs' },
      { label: 'Open blockers', value: '2' },
    ],
  },
};
