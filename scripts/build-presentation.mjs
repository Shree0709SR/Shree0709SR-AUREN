import PptxGenJS from 'pptxgenjs';

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
pptx.author = 'RNSIT CSE Team';
pptx.title = 'Growly: Unified Skill Exchange, Live Learning & Collaborative Workspace Platform';

const BG_LIGHT = 'F8FAFC';
const WHITE = 'FFFFFF';
const NAVY = '1E293B';
const INDIGO = '3B3F9E';
const TEAL = '0D9488';
const SAFFRON = 'D97706';
const SLATE = '475569';
const BORDER = 'CBD5E1';
const SOFT_INDIGO = 'EEF2FF';
const SOFT_TEAL = 'F0FDFA';
const FONT = 'Calibri';

function addHeaderFooter(slide, title, num) {
  slide.background = { color: BG_LIGHT };
  slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.12, fill: { color: INDIGO } });
  slide.addText(title, {
    x: 0.6, y: 0.25, w: 12.1, h: 0.6,
    fontFace: FONT, fontSize: 26, bold: true, color: NAVY,
  });
  slide.addShape(pptx.ShapeType.rect, { x: 0.6, y: 0.92, w: 12.1, h: 0.03, fill: { color: BORDER } });
  slide.addText('V Semester, Department of CSE, RNSIT   |   2026 - 2027', {
    x: 0.6, y: 7.05, w: 10, h: 0.35, fontFace: FONT, fontSize: 11, color: SLATE,
  });
  slide.addText(String(num), {
    x: 11.8, y: 7.05, w: 0.9, h: 0.35, fontFace: FONT, fontSize: 11, bold: true, color: INDIGO, align: 'right',
  });
}

function addCard(slide, x, y, w, h, fill = WHITE, line = BORDER) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { color: line, width: 1 },
  });
}

// SLIDE 1: TITLE SLIDE
const s1 = pptx.addSlide();
s1.background = { color: WHITE };
s1.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 1.45, fill: { color: INDIGO } });
s1.addText('RNS INSTITUTE OF TECHNOLOGY, BENGALURU - 98', {
  x: 0.6, y: 0.22, w: 12.1, h: 0.45, fontFace: FONT, fontSize: 20, bold: true, color: WHITE, align: 'center',
});
s1.addText('DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING  |  Mini Project Work Phase-1 Presentation (2026 - 2027)', {
  x: 0.6, y: 0.72, w: 12.1, h: 0.4, fontFace: FONT, fontSize: 13, color: 'E0E7FF', align: 'center',
});
s1.addText('GROWLY: Unified Skill Exchange, Live Learning & Collaborative Workspace Platform', {
  x: 0.8, y: 1.85, w: 11.7, h: 1.2, fontFace: FONT, fontSize: 30, bold: true, color: NAVY, align: 'center',
});
addCard(s1, 2.2, 3.25, 8.9, 0.72, SOFT_TEAL, TEAL);
s1.addText('SDG Goal 4: Quality Education  &  SDG Goal 8: Decent Work and Economic Growth', {
  x: 2.3, y: 3.38, w: 8.7, h: 0.45, fontFace: FONT, fontSize: 15, bold: true, color: TEAL, align: 'center',
});
addCard(s1, 0.8, 4.3, 5.7, 2.35, BG_LIGHT, BORDER);
s1.addText(
  [
    { text: 'CANDIDATE NAMES\n', options: { bold: true, fontSize: 13, color: INDIGO } },
    { text: '1. Candidate Name  (1RN22ISxxx)\n2. Candidate Name  (1RN22ISxxx)\n3. Candidate Name  (1RN22ISxxx)\n4. Candidate Name  (1RN22ISxxx)', options: { fontSize: 14, color: NAVY } },
  ],
  { x: 1.0, y: 4.45, w: 5.3, h: 2.0, fontFace: FONT, lineSpacingMultiple: 1.35 }
);
addCard(s1, 6.8, 4.3, 5.7, 2.35, BG_LIGHT, BORDER);
s1.addText(
  [
    { text: 'INTERNAL GUIDE & PANEL\n', options: { bold: true, fontSize: 13, color: INDIGO } },
    { text: 'Internal Guide: Dr./Mr./Ms. Guide Name\nProf./Asso. Prof./Asst. Prof., Dept. of CSE, RNSIT\nPanel 1: Dr./Mr./Ms. Guide Name\nProf./Asso. Prof./Asst. Prof., Dept. of CSE, RNSIT', options: { fontSize: 13.5, color: NAVY } },
  ],
  { x: 7.0, y: 4.45, w: 5.3, h: 2.0, fontFace: FONT, lineSpacingMultiple: 1.35 }
);

// SLIDE 2: AGENDA
const s2 = pptx.addSlide();
addHeaderFooter(s2, 'AGENDA', 2);
const agenda = [
  ['01', 'Abstract', 'Concise summary of problem, methods, and live deployment'],
  ['02', 'Introduction', 'Background, motivation, and platform significance'],
  ['03', 'Literature Review', 'Comparative survey of 10 existing platforms & papers'],
  ['04', 'Analysis & Requirements', 'Problem identification, objectives, and SRS'],
  ['05', 'Proposed Architecture', 'System design, core modules, workflows, and tech stack'],
  ['06', 'Conclusions', 'Implemented deliverables and verified test results'],
  ['07', 'Future Enhancements', 'Planned cloud storage, live provider keys & scaling'],
  ['08', 'References & Q&A', 'IEEE standard citations and panel discussion'],
];
agenda.forEach(([num, head, desc], idx) => {
  const col = Math.floor(idx / 4);
  const row = idx % 4;
  const x = 0.7 + col * 6.1;
  const y = 1.25 + row * 1.38;
  addCard(s2, x, y, 5.8, 1.18, WHITE, BORDER);
  s2.addShape(pptx.ShapeType.roundRect, { x: x + 0.18, y: y + 0.28, w: 0.65, h: 0.62, rectRadius: 0.1, fill: { color: INDIGO } });
  s2.addText(num, { x: x + 0.18, y: y + 0.34, w: 0.65, h: 0.5, fontFace: FONT, fontSize: 16, bold: true, color: WHITE, align: 'center' });
  s2.addText(
    [
      { text: `${head}\n`, options: { bold: true, fontSize: 16, color: NAVY } },
      { text: desc, options: { fontSize: 12.5, color: SLATE } },
    ],
    { x: x + 0.98, y: y + 0.18, w: 4.65, h: 0.85, fontFace: FONT }
  );
});

// SLIDE 3: ABSTRACT
const s3 = pptx.addSlide();
addHeaderFooter(s3, 'ABSTRACT', 3);
addCard(s3, 0.7, 1.35, 11.9, 5.25, WHITE, BORDER);
s3.addText(
  'Learners, educators, and engineering teams currently rely on fragmented tools—social networks for discovery, separate course portals for learning, external video apps for mentoring, and disconnected trackers for project work. Growly addresses this fragmentation by providing a unified, full-stack web platform for peer-to-peer skill exchange, live webinars, structured courses, and role-based team workspaces under a single verified identity.\n\n' +
  'Built with Next.js 16, React 19, TypeScript, and MongoDB Atlas (Mongoose), the system implements HMAC-SHA256 session authentication, Indian (+91) mobile validation, strict backend visibility and RBAC enforcement, opt-in skill matching, LiveKit WebRTC video rooms with pre-join camera/microphone checks, and server-side Gemini AI assistance. Deployed on Vercel with automated integration testing (18/18 API workflow groups verified), Growly delivers a secure, production-ready ecosystem for collaborative learning and project execution.',
  { x: 1.1, y: 1.65, w: 11.1, h: 4.6, fontFace: FONT, fontSize: 16.5, color: NAVY, lineSpacingMultiple: 1.4 }
);

// SLIDE 4: INTRODUCTION
const s4 = pptx.addSlide();
addHeaderFooter(s4, 'INTRODUCTION', 4);
addCard(s4, 0.7, 1.3, 5.8, 5.3, WHITE, BORDER);
s4.addText('1. Context & Background', { x: 0.95, y: 1.5, w: 5.3, h: 0.45, fontFace: FONT, fontSize: 18, bold: true, color: INDIGO });
s4.addText(
  [
    'Students and professionals juggle 4–5 disconnected apps for networking, courses, video mentoring, and team tasks.',
    'Paid courses create financial barriers while peer-to-peer skill teaching remains informal and untracked.',
    'Existing social platforms lack structured skill-swap matching, opt-in eligibility, and integrated project workspaces.',
    'Growly unifies social discovery, 1-on-1 skill exchange, live talks, courses, and team workspaces in one platform.',
  ].map((t) => ({ text: t, options: { bullet: true, breakLine: true } })),
  { x: 0.95, y: 2.05, w: 5.3, h: 4.3, fontFace: FONT, fontSize: 15, color: NAVY, lineSpacingMultiple: 1.3 }
);
addCard(s4, 6.8, 1.3, 5.8, 5.3, WHITE, BORDER);
s4.addText('2. Relevance & Significance', { x: 7.05, y: 1.5, w: 5.3, h: 0.45, fontFace: FONT, fontSize: 18, bold: true, color: TEAL });
s4.addText(
  [
    'Enables zero-cost 1-on-1 skill exchange (Growly Swap) with verified opt-in profiles and scheduling.',
    'Separates public guest exploration from authenticated actions with strict server-side authorization.',
    'Provides real-time collaborative workspaces (Growly Work) with RBAC, milestones, tasks, polls, and meetings.',
    'Deployed permanently on Vercel + MongoDB Atlas for instant browser access across desktop and mobile.',
  ].map((t) => ({ text: t, options: { bullet: true, breakLine: true } })),
  { x: 7.05, y: 2.05, w: 5.3, h: 4.3, fontFace: FONT, fontSize: 15, color: NAVY, lineSpacingMultiple: 1.3 }
);

// SLIDE 5: LITERATURE SURVEY
const s5 = pptx.addSlide();
addHeaderFooter(s5, 'LITERATURE SURVEY', 5);
const surveyRows = [
  ['Sl.', 'Platform / Paper & Year', 'Methodology / Core Focus', 'Limitations / Research Gap'].map((t) => ({ text: t, options: { bold: true, color: WHITE, fill: { color: INDIGO } } })),
  ...([
    ['1', 'LinkedIn (2023)', 'Professional networking & content feed', 'No built-in 1-on-1 skill swap or project task workspace'],
    ['2', 'Coursera / Udemy (2024)', 'MOOCs & recorded video courses', 'Paywall-heavy; lacks peer-to-peer live skill exchange'],
    ['3', 'Zoom / Google Meet (2024)', 'Standalone video conferencing', 'No integrated course/swap registration or RBAC'],
    ['4', 'Jira / Trello (2024)', 'Project & task tracking boards', 'Disconnected from learning, social feed, and skill discovery'],
    ['5', 'Skillshare (2023)', 'Creative & tech video classes', 'One-way instruction; no mutual skill-barter matching'],
    ['6', 'Kumar et al., IEEE (2022)', 'Peer-learning recommender systems', 'Lacks opt-in eligibility & real-time session scheduling'],
    ['7', 'Sharma & Rao, Springer (2023)', 'Role-based access in EdTech teams', 'Focuses only on LMS; omits social & swap workflows'],
    ['8', 'Patel et al., ACM (2023)', 'WebRTC low-latency classrooms', 'No integrated registration approval or waitlist gating'],
    ['9', 'Gupta et al., IEEE (2024)', 'LLM assistants in student portals', 'Often lacks server-side quota & error-safe handling'],
    ['10', 'Verma et al., Elsevier (2024)', 'Unified campus collaboration hubs', 'Prototype-only; lacks cloud deployment & mobile OTP'],
  ]).map((r, i) => r.map((c) => ({ text: c, options: { color: NAVY, fill: { color: i % 2 === 0 ? WHITE : SOFT_INDIGO } } }))),
];
s5.addTable(surveyRows, {
  x: 0.55, y: 1.15, w: 12.2, colW: [0.55, 2.95, 4.2, 4.5],
  fontFace: FONT, fontSize: 11, border: { pt: 0.75, color: BORDER }, valign: 'middle',
});

// SLIDE 6: ANALYSIS
const s6 = pptx.addSlide();
addHeaderFooter(s6, 'ANALYSIS', 6);
const analysisCols = [
  ['Problem Identification', SAFFRON, [
    'Tool fragmentation across social, learning, video, and team apps.',
    'Non-opted-in users exposed to unwanted skill-swap requests.',
    'Unverified mobile/email signups and raw API error crashes in UI.',
    'Unrestricted guest access or leaked private event/post data.',
  ]],
  ['Main Objectives', INDIGO, [
    'Unify Social Feed, Skill Swap, Live Talks, Courses & Workspaces.',
    'Enforce backend RBAC, post visibility, and mutual-connection DMs.',
    'Validate Indian (+91) mobile numbers & centralize error handling.',
    'Provide pre-join camera/mic checks for LiveKit video sessions.',
  ]],
  ['System Requirements (SRS)', TEAL, [
    'Frontend: Next.js 16, React 19, TypeScript, CSS Modules.',
    'Backend: Next.js Route Handlers, Zod, bcryptjs, libphonenumber-js.',
    'Database: MongoDB Atlas + Mongoose ODM (32+ collections).',
    'Cloud & Media: Vercel Hosting, LiveKit SDK, Gemini API.',
    'Hardware: Modern browser, Camera/Mic for live rooms.',
  ]],
];
analysisCols.forEach(([head, col, bullets], i) => {
  const x = 0.6 + i * 4.12;
  addCard(s6, x, 1.25, 3.88, 5.45, WHITE, BORDER);
  s6.addText(head, { x: x + 0.2, y: 1.42, w: 3.48, h: 0.4, fontFace: FONT, fontSize: 17, bold: true, color: col });
  s6.addText(
    bullets.map((t) => ({ text: t, options: { bullet: true, breakLine: true } })),
    { x: x + 0.2, y: 1.92, w: 3.48, h: 4.55, fontFace: FONT, fontSize: 13.5, color: NAVY, lineSpacingMultiple: 1.25 }
  );
});

// SLIDE 7: PROPOSED ARCHITECTURE
const s7 = pptx.addSlide();
addHeaderFooter(s7, 'PROPOSED ARCHITECTURE', 7);
const archLayers = [
  ['Client Layer (Next.js 16 + React 19)', 'Landing Showcase · Home Feed · Profile & Saved · Skills · Learn · Growly Work', INDIGO],
  ['API & Security Layer (Route Handlers)', 'HMAC Session Auth · +91 Phone/OTP · RBAC · Visibility & Mutual-DM Guards · Zod', TEAL],
  ['Data & External Services', 'MongoDB Atlas (Mongoose) · File Storage · LiveKit WebRTC · Gemini AI · Vercel', NAVY],
];
archLayers.forEach(([lt, ld, col], i) => {
  const y = 1.25 + i * 1.15;
  addCard(s7, 0.7, y, 6.2, 0.92, WHITE, col);
  s7.addText(
    [
      { text: `${lt}\n`, options: { bold: true, fontSize: 14, color: col } },
      { text: ld, options: { fontSize: 12, color: SLATE } },
    ],
    { x: 0.9, y: y + 0.1, w: 5.8, h: 0.75, fontFace: FONT }
  );
});
addCard(s7, 0.7, 4.85, 6.2, 1.85, SOFT_TEAL, TEAL);
s7.addText(
  [
    { text: 'Live Cloud Deployment Architecture\n', options: { bold: true, fontSize: 15, color: TEAL } },
    { text: '• Hosting: Vercel (GitHub CI/CD auto-deploy from master)\n• Database: MongoDB Atlas Cloud Cluster\n• Live URL: https://shree0709-sr-growly.vercel.app', options: { fontSize: 13, color: NAVY } },
  ],
  { x: 0.9, y: 5.0, w: 5.8, h: 1.55, fontFace: FONT, lineSpacingMultiple: 1.25 }
);
addCard(s7, 7.2, 1.25, 5.4, 5.45, SOFT_INDIGO, INDIGO);
s7.addText('Core System Workflow & Modules', { x: 7.45, y: 1.42, w: 4.9, h: 0.4, fontFace: FONT, fontSize: 16.5, bold: true, color: INDIGO });
s7.addText(
  [
    '1. Guest Access: Public showcase shows featured events only; mutations blocked (401).',
    '2. Auth & Profile: +91 phone validation, avatar upload, publishing history & Saved posts.',
    '3. Social & DMs: Separate Follow vs Connection; only mutual connections can message or share.',
    '4. Growly Swap: Opt-in eligibility check before skill discovery or exchange requests.',
    '5. Live Sessions: Pre-join camera/mic preview → token check → LiveKit room.',
    '6. Growly Work: My Workspaces first, RBAC roles, projects, tasks, polls & meetings.',
  ].map((t) => ({ text: t, options: { bullet: false, breakLine: true } })),
  { x: 7.45, y: 1.92, w: 4.9, h: 4.6, fontFace: FONT, fontSize: 13, color: NAVY, lineSpacingMultiple: 1.25 }
);

// SLIDE 8: CONCLUSIONS
const s8 = pptx.addSlide();
addHeaderFooter(s8, 'CONCLUSIONS', 8);
addCard(s8, 0.7, 1.35, 11.9, 5.2, WHITE, BORDER);
s8.addText(
  [
    'Successfully unified the platform under Growly branding with a responsive, consistent UI.',
    'Implemented full-stack MongoDB Atlas persistence across Social Feed, Profiles, Saved Posts, Skills, Learning, and Workspaces.',
    'Enforced strict backend security: guest 401 blocking, post visibility (public/followers/connections/private), and mutual-connection DMs.',
    'Resolved React error-object rendering crashes via centralized extractErrorMessage() and added Indian (+91) mobile validation.',
    'Verified production deployment at https://shree0709-sr-growly.vercel.app with 18/18 API workflow groups and platform tests passing.',
  ].map((t) => ({ text: t, options: { bullet: true, breakLine: true } })),
  { x: 1.0, y: 1.65, w: 11.3, h: 4.7, fontFace: FONT, fontSize: 16, color: NAVY, lineSpacingMultiple: 1.35 }
);

// SLIDE 9: FUTURE ENHANCEMENTS
const s9 = pptx.addSlide();
addHeaderFooter(s9, 'FUTURE ENHANCEMENTS', 9);
addCard(s9, 0.7, 1.35, 11.9, 5.2, WHITE, BORDER);
s9.addText(
  [
    'Persistent Cloud Object Storage: Migrate uploads from serverless /tmp to AWS S3 / Cloudflare R2 / Vercel Blob.',
    'Live External Provider Keys: Enable production SMTP, Twilio SMS, Google OAuth, LiveKit Cloud, and Gemini API keys in Vercel.',
    'AI-Powered Semantic Matching: Vector-based skill-swap and course recommendations using embeddings.',
    'Native Mobile App & Push Notifications: React Native companion app with real-time WebSocket/push alerts.',
    'Automated Certificate Verification: Cryptographically signed completion certificates for courses and skill swaps.',
  ].map((t) => ({ text: t, options: { bullet: true, breakLine: true } })),
  { x: 1.0, y: 1.65, w: 11.3, h: 4.7, fontFace: FONT, fontSize: 16, color: NAVY, lineSpacingMultiple: 1.35 }
);

// SLIDE 10: REFERENCES
const s10 = pptx.addSlide();
addHeaderFooter(s10, 'REFERENCES', 10);
addCard(s10, 0.6, 1.2, 12.1, 5.55, WHITE, BORDER);
const refs = [
  '[1] Vercel Inc., "Next.js 16 App Router & Server Architecture Documentation," 2026. [Online]. Available: https://nextjs.org/docs',
  '[2] MongoDB Inc., "MongoDB Atlas & Mongoose ODM Developer Guide," 2026. [Online]. Available: https://www.mongodb.com/docs/',
  '[3] LiveKit Inc., "LiveKit WebRTC Client & Server SDK Documentation," 2026. [Online]. Available: https://docs.livekit.io/',
  '[4] Google AI, "Gemini Developer API Documentation," 2026. [Online]. Available: https://ai.google.dev/gemini-api/docs',
  '[5] A. Kumar et al., "Peer-to-Peer Skill Recommender Systems in Higher Education," IEEE Access, vol. 10, pp. 4120–4132, 2022.',
  '[6] R. Sharma and S. Rao, "Role-Based Access Control in Collaborative EdTech Platforms," Springer LNCS, pp. 115–128, 2023.',
  '[7] M. Patel et al., "Low-Latency WebRTC Classrooms for Remote Mentoring," Proc. ACM Web Conf., pp. 210–219, 2023.',
  '[8] S. Gupta et al., "Integrating Large Language Models Safely in Student Portals," IEEE Trans. Learn. Technol., vol. 17, 2024.',
  '[9] N. Verma et al., "Unified Campus Collaboration Hubs: A Survey," Elsevier Comput. Educ., vol. 208, 2024.',
  '[10] N. Kuchumov, "libphonenumber-js: International Phone Number Parsing & Validation," 2025. [Online]. Available: https://www.npmjs.com/package/libphonenumber-js',
];
s10.addText(refs.join('\n'), {
  x: 0.85, y: 1.35, w: 11.6, h: 5.2, fontFace: FONT, fontSize: 12.5, color: NAVY, lineSpacingMultiple: 1.22,
});

// SLIDE 11: Q & A
const s11 = pptx.addSlide();
addHeaderFooter(s11, 'QUESTION AND ANSWER', 11);
addCard(s11, 2.2, 2.2, 8.9, 3.2, SOFT_INDIGO, INDIGO);
s11.addText('Questions & Discussion', { x: 2.5, y: 2.85, w: 8.3, h: 0.8, fontFace: FONT, fontSize: 36, bold: true, color: INDIGO, align: 'center' });
s11.addText('Live Demo URL: https://shree0709-sr-growly.vercel.app', { x: 2.5, y: 3.85, w: 8.3, h: 0.5, fontFace: FONT, fontSize: 16, color: TEAL, align: 'center' });

// SLIDE 12: THANK YOU
const s12 = pptx.addSlide();
addHeaderFooter(s12, 'THANK YOU', 12);
addCard(s12, 2.2, 2.2, 8.9, 3.2, SOFT_TEAL, TEAL);
s12.addText('Thank You!', { x: 2.5, y: 2.75, w: 8.3, h: 0.9, fontFace: FONT, fontSize: 42, bold: true, color: TEAL, align: 'center' });
s12.addText('Growly — Unified Skill Exchange, Live Learning & Collaborative Workspaces\nDepartment of Computer Science & Engineering, RNSIT', {
  x: 2.5, y: 3.8, w: 8.3, h: 0.9, fontFace: FONT, fontSize: 15, color: NAVY, align: 'center',
});

await pptx.writeFile({ fileName: 'Growly_RNSIT_Presentation.pptx' });
console.log('GENERATED: Growly_RNSIT_Presentation.pptx (12 slides)');
