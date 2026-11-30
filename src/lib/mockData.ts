// ============================================================
// HUNAR MOCK DATA — All demo data for the platform
// ============================================================

export interface MockUser {
  id: string;
  name: string;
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
