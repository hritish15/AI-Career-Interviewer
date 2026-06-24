import { useState, useEffect, useRef, KeyboardEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles, ArrowRight, ChevronRight, Star, TrendingUp,
  DollarSign, BookOpen, Users, Zap, Target, Award,
  RotateCcw, Send, CheckCircle, MessageCircle, X, Bot
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Phase = "landing" | "chat" | "results";

interface Message {
  id: string;
  from: "bot" | "user";
  text: string;
  options?: Option[];
  multiSelect?: boolean;
  isQuestion?: boolean; // student typed this freely
}

interface Option {
  id: string;
  label: string;
  emoji: string;
}

interface Answer {
  questionId: string;
  selected: string[];
}

interface Career {
  title: string;
  emoji: string;
  match: number;
  salary: string;
  growth: string;
  description: string;
  skills: string[];
  majors: string[];
  color: string;
}

// ─── AI Response Engine ───────────────────────────────────────────────────────

const AI_RESPONSES: Array<{ keywords: string[]; reply: string }> = [
  // Greetings
  { keywords: ["hello", "hi ", "hey", "hii", "helo", "sup", "hola", "what's up", "whats up"],
    reply: "Hey! 👋 I'm your AI Career Advisor. Ask me anything — salary ranges, what a career feels like day-to-day, how long it takes to qualify, which skills matter... I'm here for all of it!" },

  // Gratitude
  { keywords: ["thank", "thanks", "helpful", "great", "awesome", "nice", "cool", "perfect"],
    reply: "Happy to help! 😊 Keep going with the quiz — every answer sharpens your career matches. What else is on your mind?" },

  // Unsure / lost
  { keywords: ["not sure", "confused", "don't know", "no idea", "lost", "clueless", "undecided", "can't decide", "idk"],
    reply: "That's completely normal — most students feel this way! 💙 That's exactly why I exist. Just answer the quiz questions honestly and I'll find patterns you might not see in yourself yet. There are no wrong answers!" },

  // Salary & money
  { keywords: ["salary", "earn", "income", "money", "pay", "wage", "highest paid", "best paid"],
    reply: "💰 Great question! Here's a quick salary snapshot:\n• Software Engineer: $95k–$180k\n• Data Scientist: $100k–$170k\n• Doctor/Physician: $200k–$350k+\n• Lawyer: $80k–$200k\n• UX Designer: $75k–$140k\n• Psychologist: $80k–$130k\n• Environmental Scientist: $65k–$120k\n\nYour result cards will show ranges for your specific matches!" },

  // Software / coding / programming
  { keywords: ["software", "coding", "code", "programming", "developer", "web dev", "frontend", "backend"],
    reply: "💻 Software Engineering is one of the most in-demand careers in the world. Day-to-day: you write code, solve problems, work in teams, and build things millions of people use. Entry-level roles start at $80k; senior engineers can hit $200k+. A CS degree helps but bootcamps work too — skills matter more than the path!" },

  // Doctor / medicine
  { keywords: ["doctor", "medicine", "medical", "physician", "mbbs", "mbchb", "surgeon"],
    reply: "⚕️ Medicine is one of the most respected and rewarding paths — but it demands serious commitment:\n• 4 years undergrad (pre-med/Biology)\n• 4 years medical school\n• 3–7 years residency\n\nTotal: 11–15 years of training. Pay-off: $200k–$400k/year and the ability to genuinely save lives. If you love biology and have empathy + precision, it could be your calling!" },

  // Engineer / engineering
  { keywords: ["engineer", "engineering", "mechanical", "civil", "electrical", "biomedical"],
    reply: "⚙️ Engineering is huge — here are the main branches:\n• Software: apps, AI, systems → $95k–$180k\n• Mechanical: machines, robotics → $80k–$140k\n• Civil: bridges, infrastructure → $70k–$120k\n• Electrical: electronics, power → $85k–$150k\n• Biomedical: medical devices → $75k–$140k\n\nAll require strong math. Which sounds most interesting to you?" },

  // Lawyer / law
  { keywords: ["lawyer", "law", "legal", "attorney", "barrister", "solicitor"],
    reply: "⚖️ Law is intellectually intense and well-paid:\n• 4 years undergrad (any major)\n• 3 years law school (JD)\n• Pass the bar exam\n\nStarting salary: ~$80k; Big Law firms: $200k+. Best for people who love reading, arguing logically, research, and advocacy. Strong writing is essential." },

  // AI / data / machine learning
  { keywords: ["ai", "artificial intelligence", "machine learning", "data science", "data scientist", "ml"],
    reply: "🤖 AI & Data Science are the hottest careers of this decade:\n• ML Engineer: $130k–$220k\n• Data Scientist: $100k–$170k\n• AI Researcher: $150k–$300k\n\nYou'll need strong math (statistics, linear algebra) and programming (Python). A degree in CS, Math, or Statistics is the usual route — though online masters programs are increasingly respected!" },

  // Designer / UX / creative
  { keywords: ["design", "designer", "ux", "ui", "graphic", "visual", "creative", "art", "artist", "animation"],
    reply: "🎨 Creative careers are more lucrative than people think:\n• UX/UI Designer: $75k–$140k\n• Graphic Designer: $50k–$90k\n• Animator: $60k–$110k\n• Art Director: $90k–$150k\n\nUX Design is the fastest-growing creative field — it blends psychology, visual design, and business strategy. You don't always need a degree; a strong portfolio is what gets you hired." },

  // Psychology / mental health
  { keywords: ["psychology", "mental health", "counselor", "therapist", "psychiatrist", "psychologist"],
    reply: "🧠 Psychology is deeply fulfilling work:\n• School Counselor: $60k–$80k\n• Clinical Psychologist: $80k–$130k\n• Psychiatrist (MD + specialization): $220k–$300k\n\nFor a Clinical Psychologist you need a doctoral degree (PhD or PsyD) which takes 5–7 years after undergrad. The demand is growing fast — mental health awareness has massively increased career opportunities." },

  // Business / entrepreneurship
  { keywords: ["business", "entrepreneur", "startup", "company", "mba", "management", "marketing"],
    reply: "🚀 Business paths are incredibly diverse:\n• Marketing Manager: $70k–$130k\n• Financial Analyst: $65k–$120k\n• Management Consultant: $90k–$200k\n• Entrepreneur: $0 → unlimited\n\nAn MBA can accelerate your career but isn't mandatory. The most important traits for entrepreneurship: resilience, a tolerance for uncertainty, and the ability to sell your vision." },

  // Environment / nature / sustainability
  { keywords: ["environment", "climate", "nature", "sustainability", "green", "ecology", "renewable", "conservation"],
    reply: "🌿 Environmental careers are growing fast:\n• Environmental Scientist: $65k–$120k\n• Renewable Energy Engineer: $80k–$140k\n• Sustainability Consultant: $75k–$130k\n• Conservation Biologist: $55k–$100k\n\nMost roles need a degree in Environmental Science, Biology, or Engineering. This field matters more every year — it's a career with real purpose." },

  // Gaming / game design
  { keywords: ["game", "gaming", "game design", "game dev", "esports", "unity", "unreal"],
    reply: "🎮 Game design is a real career! Paths include:\n• Game Developer (code): $75k–$150k\n• Game Designer (systems/story): $65k–$120k\n• 3D Artist / Animator: $60k–$110k\n• QA Tester (entry point): $40k–$70k\n\nTop studios: EA, Riot, Ubisoft, CD Projekt. Indie is also viable. Study CS, Digital Media, or use Unity/Unreal to build a portfolio — it's highly competitive but absolutely a real path." },

  // Teaching / education
  { keywords: ["teacher", "teaching", "education", "professor", "lecturer", "school"],
    reply: "📚 Teaching is one of the most impactful careers:\n• K-12 Teacher: $45k–$80k\n• University Lecturer: $65k–$120k\n• Corporate Trainer: $65k–$100k\n\nMost countries require a teaching degree or certification. The emotional reward is huge — and many teachers love summers off and strong job security. If you love explaining things and watching people grow, this could be your path!" },

  // Finance / accounting
  { keywords: ["finance", "financial", "accounting", "accountant", "economist", "banking", "investment"],
    reply: "📊 Finance careers pay very well:\n• Accountant (CPA): $65k–$120k\n• Financial Analyst: $70k–$130k\n• Investment Banker: $100k–$300k+\n• Actuary: $90k–$160k\n\nInvestment banking is extremely demanding (80+ hour weeks) but the pay reflects it. Accounting is stable and in demand everywhere. Study Finance, Economics, or Accounting." },

  // Nursing / healthcare support
  { keywords: ["nurse", "nursing", "paramedic", "pharmacy", "pharmacist", "healthcare"],
    reply: "🏥 Healthcare support roles are in massive demand:\n• Registered Nurse: $70k–$110k\n• Nurse Practitioner: $110k–$150k\n• Pharmacist: $120k–$160k\n• Paramedic: $40k–$75k\n\nNursing is one of the most stable careers globally — hospitals always need nurses. A nursing degree takes 3–4 years and the job market is excellent worldwide." },

  // Journalism / writing / media
  { keywords: ["journalism", "journalist", "writer", "writing", "media", "news", "content", "blog"],
    reply: "✍️ Writing & media careers:\n• Journalist: $45k–$90k\n• Content Writer/Strategist: $55k–$100k\n• Copywriter: $55k–$110k\n• Author: varies widely\n\nThe media industry is tough but digital content creation is booming. Strong writing + SEO knowledge + social media skills open a lot of doors. A portfolio matters more than your degree here." },

  // Architecture
  { keywords: ["architect", "architecture", "building", "construction", "interior design"],
    reply: "🏛️ Architecture combines art, engineering, and problem solving:\n• Architect: $75k–$140k\n• Interior Designer: $55k–$100k\n• Urban Planner: $65k–$110k\n\nArchitecture requires a 5-year professional degree (B.Arch) plus 2–3 years of internship before licensing. It's a long road but uniquely satisfying — your work literally shapes cities." },

  // Remote work / freelance
  { keywords: ["remote", "work from home", "freelance", "digital nomad", "travel", "anywhere"],
    reply: "🌍 Many careers now support full remote work:\n• Most tech roles (Developer, Designer, Data Analyst)\n• Content writing, copywriting\n• Marketing and social media\n• Consulting and coaching\n\nFreelancing is a real path — platforms like Upwork, Toptal, and Fiverr let you start without a job. The key is building a portfolio and client reputation early." },

  // Introvert / shy
  { keywords: ["shy", "introvert", "quiet", "anxious", "social anxiety", "introverted"],
    reply: "💙 Being introverted is a genuine strength in many careers. Some of the highest-paying jobs are perfect for introverts:\n• Software Engineer (deep focus work)\n• Data Scientist (analytical, independent)\n• Writer / Researcher\n• Accountant\n• Architect\n\nYou don't need to be an extrovert to be wildly successful. Many top CEOs and innovators identify as introverts!" },

  // Fastest growing / future jobs
  { keywords: ["future", "growing", "demand", "trending", "in demand", "hot career", "best career", "jobs of the future"],
    reply: "🚀 Fastest-growing careers right now:\n1. AI / Machine Learning Engineer\n2. Cybersecurity Analyst\n3. Data Scientist\n4. Nurse Practitioner\n5. Solar Energy Technician\n6. UX Designer\n7. Mental Health Counselor\n\nTech and healthcare dominate the near future. Sustainability is rising fast. Complete your quiz and I'll match you to what fits YOUR strengths!" },

  // How long / duration / years
  { keywords: ["how long", "years", "duration", "how many years", "time to become"],
    reply: "⏱️ Time to enter various careers:\n• Software Engineer: 4 yrs CS degree or 6–12 month bootcamp\n• Doctor: 11–15 years (undergrad + med school + residency)\n• Lawyer: 7 years (undergrad + law school + bar)\n• Psychologist: 8–10 years (undergrad + PhD/PsyD)\n• Nurse: 3–4 years\n• Accountant (CPA): 4–5 years\n• Data Scientist: 4 years + online courses\n\nWant details on a specific one?" },

  // Degree / major / study
  { keywords: ["major", "degree", "what to study", "which subject", "which course", "university", "college"],
    reply: "🎓 Choosing a major tips:\n• Follow your interests first — burnt-out students rarely succeed\n• Think about the skills it builds, not just the job title\n• Most careers accept multiple majors (e.g., CS, Math, or Physics can all lead to Data Science)\n• You can always specialize with a master's or certification later\n\nFinish the quiz and I'll recommend specific majors for your top career matches!" },

  // Skills to build
  { keywords: ["skill", "learn", "practice", "build", "develop", "what should i learn"],
    reply: "🛠️ Skills that pay off in almost any career:\n• Communication (written + verbal)\n• Data literacy (Excel, basic stats)\n• Coding basics (Python is the most versatile)\n• Critical thinking & problem solving\n• Networking & personal branding\n\nFor specific careers, the skills differ a lot. Tell me which career you're curious about and I'll give you a focused list!" },

  // Passion / love / enjoy
  { keywords: ["passion", "love doing", "enjoy", "fun", "excited about", "interests"],
    reply: "❤️ Following your passion matters — but the sweet spot is WHERE your passion meets real-world demand. Ask yourself:\n1. What would I do even if I wasn't paid?\n2. What problems do I love solving?\n3. What do people ask ME for help with?\n\nThe answers often reveal a career path you haven't considered yet. Keep going with the quiz — your answers will help me connect those dots!" },

  // Salary negotiation
  { keywords: ["negotiate", "negotiation", "raise", "ask for more", "counter offer"],
    reply: "💼 Salary negotiation tips:\n• Always research market rates first (Glassdoor, LinkedIn Salary)\n• Don't give a number first — ask what the budget is\n• Anchor high — you can always come down\n• Justify with your skills and value, not personal needs\n• Get the offer in writing before discussing further\n\nStudents underestimate this skill — it can be worth $10k–$50k over your career start!" },

  // Gap year / time off
  { keywords: ["gap year", "take a break", "travel year", "year off"],
    reply: "✈️ A gap year can be incredibly valuable if used intentionally:\n• Intern or volunteer in a field you're curious about\n• Travel and gain perspective\n• Build a portfolio or side project\n• Learn a language or technical skill\n\nEmployers generally respect gap years when you can articulate what you learned. Just have a clear story for the interview!" },
];

function getAIResponse(input: string): string {
  const lower = input.toLowerCase();
  for (const item of AI_RESPONSES) {
    if (item.keywords.some((kw) => lower.includes(kw))) {
      return item.reply;
    }
  }
  return "That's a thoughtful question! The best career advice I can give: look for the intersection of what you love, what you're good at, and what pays well. If you want specific guidance, try asking me about a particular field (e.g. 'Tell me about data science') or a concern ('I'm an introvert, what careers suit me?'). I'm here to help! 🌟";
}

// ─── Questions ────────────────────────────────────────────────────────────────

const QUESTIONS: Message[] = [
  {
    id: "subjects",
    from: "bot",
    text: "First up — what subjects light you up? Pick everything that gets you excited!",
    multiSelect: true,
    options: [
      { id: "science", label: "Science & Biology", emoji: "🔬" },
      { id: "tech", label: "Tech & Coding", emoji: "💻" },
      { id: "math", label: "Math & Logic", emoji: "📐" },
      { id: "arts", label: "Arts & Design", emoji: "🎨" },
      { id: "writing", label: "Writing & Languages", emoji: "✍️" },
      { id: "business", label: "Business & Economics", emoji: "📊" },
      { id: "social", label: "People & Psychology", emoji: "🧠" },
      { id: "environment", label: "Nature & Environment", emoji: "🌿" },
    ],
  },
  {
    id: "workstyle",
    from: "bot",
    text: "Your dream work vibe — how do you picture a typical day?",
    options: [
      { id: "remote", label: "Remote, anywhere in the world", emoji: "🌍" },
      { id: "office", label: "Buzzing office with a team", emoji: "🏢" },
      { id: "outdoor", label: "Outdoors & on the move", emoji: "🏔️" },
      { id: "lab", label: "Lab or research setting", emoji: "⚗️" },
      { id: "studio", label: "Creative studio space", emoji: "🎭" },
      { id: "flexible", label: "Flexible mix of everything", emoji: "🔀" },
    ],
  },
  {
    id: "skills",
    from: "bot",
    text: "Be honest — what are you genuinely good at? (Pick all that apply)",
    multiSelect: true,
    options: [
      { id: "problem", label: "Problem solving", emoji: "🧩" },
      { id: "creative", label: "Creative thinking", emoji: "💡" },
      { id: "communication", label: "Communication", emoji: "🗣️" },
      { id: "leadership", label: "Leadership", emoji: "👑" },
      { id: "analysis", label: "Data & analysis", emoji: "📈" },
      { id: "empathy", label: "Empathy & listening", emoji: "❤️" },
      { id: "technical", label: "Technical skills", emoji: "⚙️" },
      { id: "organized", label: "Organization & planning", emoji: "📋" },
    ],
  },
  {
    id: "values",
    from: "bot",
    text: "What matters MOST to you in a career? (Pick up to 2)",
    multiSelect: true,
    options: [
      { id: "money", label: "High earning potential", emoji: "💰" },
      { id: "impact", label: "Making a real impact", emoji: "🌟" },
      { id: "creativity", label: "Creative freedom", emoji: "🎯" },
      { id: "stability", label: "Job security & stability", emoji: "🏡" },
      { id: "growth", label: "Fast career growth", emoji: "🚀" },
      { id: "balance", label: "Work-life balance", emoji: "⚖️" },
    ],
  },
  {
    id: "personality",
    from: "bot",
    text: "Last one! Which description fits you best?",
    options: [
      { id: "analyzer", label: "The Analyzer — I love digging deep into data", emoji: "🔍" },
      { id: "creator", label: "The Creator — I make things from scratch", emoji: "🎨" },
      { id: "helper", label: "The Helper — I love supporting others", emoji: "🤝" },
      { id: "leader", label: "The Leader — I like driving decisions", emoji: "🏆" },
      { id: "builder", label: "The Builder — I love making systems work", emoji: "🔧" },
      { id: "explorer", label: "The Explorer — I chase new discoveries", emoji: "🌐" },
    ],
  },
];

// ─── Career Matching ──────────────────────────────────────────────────────────

const CAREERS: Career[] = [
  {
    title: "Software Engineer",
    emoji: "💻",
    match: 0,
    salary: "$95k – $180k",
    growth: "+25% by 2030",
    description: "Design and build the digital world — from apps to AI systems.",
    skills: ["Problem Solving", "Coding", "System Design", "Teamwork"],
    majors: ["Computer Science", "Software Engineering", "IT"],
    color: "#7c3aed",
  },
  {
    title: "UX/UI Designer",
    emoji: "🎨",
    match: 0,
    salary: "$75k – $140k",
    growth: "+13% by 2030",
    description: "Craft beautiful, intuitive experiences people love using every day.",
    skills: ["Creativity", "Empathy", "Visual Design", "Research"],
    majors: ["Graphic Design", "HCI", "Psychology", "Fine Arts"],
    color: "#f43f5e",
  },
  {
    title: "Data Scientist",
    emoji: "📊",
    match: 0,
    salary: "$100k – $170k",
    growth: "+36% by 2030",
    description: "Turn mountains of data into insights that change how companies think.",
    skills: ["Math", "Programming", "Statistics", "Communication"],
    majors: ["Statistics", "Math", "Computer Science", "Economics"],
    color: "#06b6d4",
  },
  {
    title: "Clinical Psychologist",
    emoji: "🧠",
    match: 0,
    salary: "$80k – $130k",
    growth: "+10% by 2030",
    description: "Help people understand themselves and overcome mental health challenges.",
    skills: ["Empathy", "Communication", "Analysis", "Patience"],
    majors: ["Psychology", "Social Work", "Counseling"],
    color: "#10b981",
  },
  {
    title: "Environmental Scientist",
    emoji: "🌿",
    match: 0,
    salary: "$65k – $120k",
    growth: "+8% by 2030",
    description: "Protect our planet — study ecosystems, fight climate change, drive policy.",
    skills: ["Science", "Field Research", "Writing", "Problem Solving"],
    majors: ["Environmental Science", "Biology", "Geography"],
    color: "#84cc16",
  },
  {
    title: "Entrepreneur",
    emoji: "🚀",
    match: 0,
    salary: "Varies widely",
    growth: "Unlimited ceiling",
    description: "Build something from zero. Take risks, lead teams, disrupt industries.",
    skills: ["Leadership", "Creativity", "Resilience", "Business Acumen"],
    majors: ["Business", "Engineering", "Any field"],
    color: "#fbbf24",
  },
  {
    title: "Healthcare Professional",
    emoji: "⚕️",
    match: 0,
    salary: "$85k – $250k",
    growth: "+13% by 2030",
    description: "Save lives, ease suffering, and be there when it matters most.",
    skills: ["Science", "Empathy", "Precision", "Decision Making"],
    majors: ["Biology", "Chemistry", "Pre-Med", "Nursing"],
    color: "#f97316",
  },
  {
    title: "Content Creator / Marketer",
    emoji: "✨",
    match: 0,
    salary: "$55k – $120k",
    growth: "+10% by 2030",
    description: "Craft stories and campaigns that capture attention and build brands.",
    skills: ["Writing", "Creativity", "Communication", "Strategy"],
    majors: ["Communications", "Marketing", "Journalism", "English"],
    color: "#ec4899",
  },
];

function computeMatches(answers: Answer[]): Career[] {
  const scores: Record<string, number> = {};
  CAREERS.forEach((c) => (scores[c.title] = 0));

  const get = (qid: string) => answers.find((a) => a.questionId === qid)?.selected ?? [];

  const subjects = get("subjects");
  const workstyle = get("workstyle");
  const skills = get("skills");
  const values = get("values");
  const personality = get("personality");

  if (subjects.includes("tech")) { scores["Software Engineer"] += 25; scores["Data Scientist"] += 15; }
  if (subjects.includes("math")) { scores["Software Engineer"] += 10; scores["Data Scientist"] += 20; }
  if (subjects.includes("arts")) { scores["UX/UI Designer"] += 25; scores["Content Creator / Marketer"] += 15; }
  if (subjects.includes("science")) { scores["Environmental Scientist"] += 20; scores["Healthcare Professional"] += 20; }
  if (subjects.includes("social")) { scores["Clinical Psychologist"] += 25; scores["Healthcare Professional"] += 10; }
  if (subjects.includes("writing")) { scores["Content Creator / Marketer"] += 25; }
  if (subjects.includes("business")) { scores["Entrepreneur"] += 20; scores["Content Creator / Marketer"] += 10; }
  if (subjects.includes("environment")) { scores["Environmental Scientist"] += 25; }

  if (workstyle.includes("remote")) { scores["Software Engineer"] += 10; scores["Content Creator / Marketer"] += 10; }
  if (workstyle.includes("studio")) { scores["UX/UI Designer"] += 15; scores["Content Creator / Marketer"] += 15; }
  if (workstyle.includes("lab")) { scores["Data Scientist"] += 15; scores["Environmental Scientist"] += 15; }
  if (workstyle.includes("outdoor")) { scores["Environmental Scientist"] += 20; }
  if (workstyle.includes("office")) { scores["Entrepreneur"] += 5; scores["Clinical Psychologist"] += 5; }

  if (skills.includes("technical")) { scores["Software Engineer"] += 20; scores["Data Scientist"] += 15; }
  if (skills.includes("creative")) { scores["UX/UI Designer"] += 20; scores["Content Creator / Marketer"] += 15; scores["Entrepreneur"] += 10; }
  if (skills.includes("empathy")) { scores["Clinical Psychologist"] += 25; scores["Healthcare Professional"] += 15; }
  if (skills.includes("analysis")) { scores["Data Scientist"] += 20; scores["Software Engineer"] += 10; }
  if (skills.includes("communication")) { scores["Content Creator / Marketer"] += 15; scores["Clinical Psychologist"] += 10; }
  if (skills.includes("leadership")) { scores["Entrepreneur"] += 25; }
  if (skills.includes("problem")) { scores["Software Engineer"] += 15; scores["Data Scientist"] += 10; }
  if (skills.includes("organized")) { scores["Healthcare Professional"] += 10; scores["Environmental Scientist"] += 10; }

  if (values.includes("money")) { scores["Software Engineer"] += 15; scores["Data Scientist"] += 15; scores["Healthcare Professional"] += 10; }
  if (values.includes("impact")) { scores["Healthcare Professional"] += 20; scores["Environmental Scientist"] += 20; scores["Clinical Psychologist"] += 15; }
  if (values.includes("creativity")) { scores["UX/UI Designer"] += 20; scores["Entrepreneur"] += 15; scores["Content Creator / Marketer"] += 15; }
  if (values.includes("growth")) { scores["Software Engineer"] += 10; scores["Entrepreneur"] += 20; scores["Data Scientist"] += 10; }
  if (values.includes("stability")) { scores["Healthcare Professional"] += 15; scores["Clinical Psychologist"] += 15; }
  if (values.includes("balance")) { scores["Content Creator / Marketer"] += 10; scores["Environmental Scientist"] += 10; }

  if (personality.includes("analyzer")) { scores["Data Scientist"] += 20; scores["Software Engineer"] += 10; }
  if (personality.includes("creator")) { scores["UX/UI Designer"] += 20; scores["Content Creator / Marketer"] += 20; scores["Entrepreneur"] += 10; }
  if (personality.includes("helper")) { scores["Clinical Psychologist"] += 25; scores["Healthcare Professional"] += 20; }
  if (personality.includes("leader")) { scores["Entrepreneur"] += 25; }
  if (personality.includes("builder")) { scores["Software Engineer"] += 20; scores["Environmental Scientist"] += 10; }
  if (personality.includes("explorer")) { scores["Environmental Scientist"] += 20; scores["Data Scientist"] += 10; }

  const maxScore = Math.max(...Object.values(scores));
  return CAREERS.map((c) => ({
    ...c,
    match: Math.round(Math.min(99, (scores[c.title] / maxScore) * 100)),
  })).sort((a, b) => b.match - a.match);
}

// ─── Shared components ────────────────────────────────────────────────────────

function FloatingOrb({ className }: { className: string }) {
  return <div className={`absolute rounded-full blur-3xl opacity-20 pointer-events-none ${className}`} />;
}

function MemphisShape({ type, className }: { type: "circle" | "triangle" | "zigzag" | "dot"; className: string }) {
  return (
    <div className={`absolute pointer-events-none opacity-30 ${className}`}>
      {type === "circle" && <div className="w-full h-full rounded-full border-4 border-current" />}
      {type === "dot" && <div className="w-full h-full rounded-full bg-current" />}
      {type === "triangle" && (
        <svg viewBox="0 0 40 40" fill="none" className="w-full h-full">
          <polygon points="20,2 38,36 2,36" stroke="currentColor" strokeWidth="3" fill="none" />
        </svg>
      )}
      {type === "zigzag" && (
        <svg viewBox="0 0 60 20" fill="none" className="w-full h-full">
          <polyline points="0,18 10,2 20,18 30,2 40,18 50,2 60,18" stroke="currentColor" strokeWidth="3" fill="none" />
        </svg>
      )}
    </div>
  );
}

// ─── Free-ask input bar ───────────────────────────────────────────────────────

function AskBar({ onSend, placeholder = "Ask me anything about careers..." }: { onSend: (text: string) => void; placeholder?: string }) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function submit() {
    const trimmed = value.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setValue("");
    inputRef.current?.focus();
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") submit();
  }

  return (
    <div className="flex items-center gap-2 bg-secondary/60 border border-violet-500/30 rounded-2xl px-4 py-2.5 focus-within:border-violet-500/70 transition-colors duration-200">
      <MessageCircle size={15} className="text-violet-400 flex-shrink-0" />
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKey}
        placeholder={placeholder}
        className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none font-[Outfit,sans-serif]"
      />
      <motion.button
        onClick={submit}
        whileTap={{ scale: 0.9 }}
        disabled={!value.trim()}
        className={`p-1.5 rounded-lg transition-colors ${value.trim() ? "bg-violet-600 text-white hover:bg-violet-500" : "text-muted-foreground"}`}
      >
        <Send size={13} />
      </motion.button>
    </div>
  );
}

// ─── Landing ──────────────────────────────────────────────────────────────────

function LandingScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 overflow-hidden">
      <FloatingOrb className="w-[600px] h-[600px] bg-violet-500 top-[-200px] left-[-200px]" />
      <FloatingOrb className="w-[400px] h-[400px] bg-emerald-400 bottom-[-100px] right-[-100px]" />
      <FloatingOrb className="w-[300px] h-[300px] bg-pink-500 top-[40%] right-[10%]" />

      <MemphisShape type="circle" className="w-16 h-16 text-violet-400 top-20 right-[20%]" />
      <MemphisShape type="triangle" className="w-12 h-12 text-emerald-400 top-[30%] left-[8%]" />
      <MemphisShape type="dot" className="w-4 h-4 text-pink-400 top-[60%] left-[15%]" />
      <MemphisShape type="dot" className="w-6 h-6 text-yellow-400 top-[20%] left-[40%]" />
      <MemphisShape type="zigzag" className="w-20 h-8 text-violet-400 bottom-[25%] left-[10%]" />
      <MemphisShape type="circle" className="w-8 h-8 text-cyan-400 bottom-[35%] right-[25%]" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="relative z-10 text-center max-w-2xl"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="inline-flex items-center gap-2 bg-violet-500/20 border border-violet-500/40 rounded-full px-4 py-2 mb-8"
        >
          <Sparkles size={16} className="text-violet-400" />
          <span className="text-violet-300 text-sm font-mono tracking-widest uppercase">AI-Powered</span>
        </motion.div>

        <h1 className="text-6xl md:text-8xl font-black mb-4 leading-none tracking-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>
          <span className="text-foreground">Find Your</span>
          <br />
          <span className="bg-gradient-to-r from-violet-400 via-pink-400 to-emerald-400 bg-clip-text text-transparent">
            Dream Career
          </span>
        </h1>

        <p className="text-muted-foreground text-lg md:text-xl mb-10 max-w-lg mx-auto leading-relaxed">
          Answer 5 quick questions, ask anything you want, and our AI reveals the careers made for YOU — with salaries, skills, and your roadmap.
        </p>

        <motion.button
          onClick={onStart}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.97 }}
          className="group inline-flex items-center gap-3 bg-gradient-to-r from-violet-600 to-violet-500 hover:from-violet-500 hover:to-violet-400 text-white px-8 py-4 rounded-2xl text-lg font-bold transition-all duration-200 shadow-lg shadow-violet-500/30"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          <Zap size={20} />
          Start My Journey
          <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
        </motion.button>

        <div className="mt-10 flex items-center justify-center gap-8 text-sm text-muted-foreground font-mono">
          <div className="flex items-center gap-2"><CheckCircle size={14} className="text-emerald-400" /> 5 questions</div>
          <div className="flex items-center gap-2"><MessageCircle size={14} className="text-violet-400" /> Ask anything</div>
          <div className="flex items-center gap-2"><CheckCircle size={14} className="text-emerald-400" /> Free forever</div>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Chat bubble ──────────────────────────────────────────────────────────────

function ChatBubble({ message, isNew }: { message: Message; isNew: boolean }) {
  const isBot = message.from === "bot";
  return (
    <motion.div
      initial={isNew ? { opacity: 0, y: 14, scale: 0.96 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={`flex gap-3 ${isBot ? "justify-start" : "justify-end"}`}
    >
      {isBot && (
        <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-violet-400 flex items-center justify-center shadow-lg shadow-violet-500/30 mt-0.5">
          <Sparkles size={15} className="text-white" />
        </div>
      )}
      <div
        className={`max-w-[80%] px-5 py-3 rounded-2xl text-sm leading-relaxed ${
          isBot
            ? "bg-card border border-violet-500/20 text-foreground rounded-tl-sm"
            : message.isQuestion
            ? "bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-tr-sm"
            : "bg-gradient-to-r from-violet-600 to-violet-500 text-white rounded-tr-sm"
        }`}
        style={{ fontFamily: "'Outfit', sans-serif" }}
      >
        {message.isQuestion && (
          <span className="flex items-center gap-1 text-emerald-200 text-xs font-mono mb-1">
            <MessageCircle size={10} /> Question
          </span>
        )}
        {message.text}
      </div>
      {!isBot && (
        <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-secondary flex items-center justify-center mt-0.5">
          <span className="text-sm">🎓</span>
        </div>
      )}
    </motion.div>
  );
}

function OptionButton({ option, selected, onToggle }: { option: Option; selected: boolean; onToggle: (id: string) => void }) {
  return (
    <motion.button
      onClick={() => onToggle(option.id)}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium border transition-all duration-150 text-left ${
        selected
          ? "border-violet-500 bg-violet-500/20 text-violet-200"
          : "border-border bg-secondary/50 text-muted-foreground hover:border-violet-500/50 hover:text-foreground hover:bg-secondary"
      }`}
      style={{ fontFamily: "'Outfit', sans-serif" }}
    >
      <span className="text-lg">{option.emoji}</span>
      <span>{option.label}</span>
      {selected && <CheckCircle size={14} className="ml-auto text-violet-400" />}
    </motion.button>
  );
}

// ─── Suggested questions chips ────────────────────────────────────────────────

const SUGGESTED: string[] = [
  "Which careers earn the most?",
  "I have no idea what I want",
  "How long does it take to become a doctor?",
  "What jobs can I do remotely?",
  "I'm shy — what careers suit me?",
];

function SuggestedChips({ onSelect }: { onSelect: (q: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2 mb-3">
      {SUGGESTED.map((q) => (
        <button
          key={q}
          onClick={() => onSelect(q)}
          className="text-xs px-3 py-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 hover:border-violet-500/60 transition-all duration-150 font-mono"
        >
          {q}
        </button>
      ))}
    </div>
  );
}

// ─── Chat screen ──────────────────────────────────────────────────────────────

function ChatScreen({ onComplete }: { onComplete: (answers: Answer[]) => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [newMsgIds, setNewMsgIds] = useState<Set<string>>(new Set());
  const [typing, setTyping] = useState(false);
  const [done, setDone] = useState(false);
  const [showSuggested, setShowSuggested] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  const progress = (currentQ / QUESTIONS.length) * 100;

  useEffect(() => { showQuestion(0); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, typing]);

  function addMsg(msg: Message) {
    setNewMsgIds((prev) => new Set([...prev, msg.id]));
    setMessages((prev) => [...prev, msg]);
  }

  function showQuestion(idx: number) {
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      if (idx === 0) {
        const intro: Message = {
          id: "intro",
          from: "bot",
          text: "Hey! I'm your AI Career Advisor 🎯 Let's figure out what career is made for you. You can answer my questions OR type anything you're curious about — I'm here to chat!",
        };
        const q = { ...QUESTIONS[idx], id: QUESTIONS[idx].id + "-q" };
        setNewMsgIds(new Set([intro.id, q.id]));
        setMessages([intro, q]);
      } else {
        const q = { ...QUESTIONS[idx], id: QUESTIONS[idx].id + "-q" };
        addMsg(q);
      }
      setSelected([]);
    }, 700);
  }

  function handleToggle(optionId: string) {
    const q = QUESTIONS[currentQ];
    if (q.multiSelect) {
      setSelected((prev) => prev.includes(optionId) ? prev.filter((x) => x !== optionId) : [...prev, optionId]);
    } else {
      setSelected([optionId]);
    }
  }

  function handleSubmit() {
    if (selected.length === 0) return;
    const q = QUESTIONS[currentQ];
    const userLabel = selected.map((s) => q.options?.find((o) => o.id === s)?.label ?? s).join(", ");
    addMsg({ id: "user-" + Date.now(), from: "user", text: userLabel });
    const newAnswers = [...answers, { questionId: q.id, selected }];
    setAnswers(newAnswers);
    const next = currentQ + 1;
    if (next < QUESTIONS.length) {
      setCurrentQ(next);
      showQuestion(next);
    } else {
      setDone(true);
      setTyping(true);
      setTimeout(() => {
        setTyping(false);
        addMsg({
          id: "final-" + Date.now(),
          from: "bot",
          text: "Amazing! I've analyzed everything you shared. Your personalized career matches are ready — let's see what's waiting for you! ✨",
        });
        setTimeout(() => onComplete(newAnswers), 1000);
      }, 900);
    }
  }

  function handleFreeQuestion(text: string) {
    setShowSuggested(false);
    addMsg({ id: "fq-" + Date.now(), from: "user", text, isQuestion: true });
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      addMsg({ id: "fa-" + Date.now(), from: "bot", text: getAIResponse(text) });
    }, 900 + Math.random() * 400);
  }

  const currentQuestion = QUESTIONS[currentQ];
  const questionRendered = messages.some((m) => m.id === currentQuestion.id + "-q");

  return (
    <div className="relative min-h-screen flex flex-col max-w-2xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-violet-400 flex items-center justify-center">
          <Sparkles size={17} className="text-white" />
        </div>
        <div className="flex-1">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Career AI</span>
            <span className="text-xs font-mono text-violet-400">{Math.min(currentQ + 1, QUESTIONS.length)}/{QUESTIONS.length}</span>
          </div>
          <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 rounded-full"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 flex flex-col gap-4 overflow-y-auto pb-4" style={{ scrollbarWidth: "none" }}>
        {messages.map((msg) => (
          <ChatBubble key={msg.id} message={msg} isNew={newMsgIds.has(msg.id)} />
        ))}
        {typing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 justify-start">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-violet-400 flex items-center justify-center">
              <Sparkles size={15} className="text-white" />
            </div>
            <div className="bg-card border border-violet-500/20 px-5 py-3 rounded-2xl rounded-tl-sm flex gap-1.5 items-center">
              {[0, 0.2, 0.4].map((delay, i) => (
                <motion.span key={i} className="w-2 h-2 rounded-full bg-violet-400"
                  animate={{ y: [0, -6, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay }} />
              ))}
            </div>
          </motion.div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Bottom input area */}
      {!done && !typing && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-4 space-y-3">
          {/* Options for current question */}
          {questionRendered && (
            <>
              {currentQuestion.multiSelect && (
                <p className="text-xs text-muted-foreground font-mono tracking-widest uppercase text-center">
                  Select all that apply
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {currentQuestion.options?.map((opt) => (
                  <OptionButton key={opt.id} option={opt} selected={selected.includes(opt.id)} onToggle={handleToggle} />
                ))}
              </div>
              <motion.button
                onClick={handleSubmit}
                disabled={selected.length === 0}
                whileHover={selected.length > 0 ? { scale: 1.02 } : {}}
                whileTap={selected.length > 0 ? { scale: 0.97 } : {}}
                className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-sm transition-all ${
                  selected.length > 0
                    ? "bg-gradient-to-r from-violet-600 to-violet-500 text-white shadow-lg shadow-violet-500/30"
                    : "bg-secondary text-muted-foreground cursor-not-allowed"
                }`}
                style={{ fontFamily: "'Outfit', sans-serif" }}
              >
                <Send size={15} />
                {currentQ === QUESTIONS.length - 1 ? "Reveal My Careers!" : "Next Question"}
                <ChevronRight size={15} />
              </motion.button>
            </>
          )}

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs font-mono text-muted-foreground">or ask me anything</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Suggested chips */}
          {showSuggested && <SuggestedChips onSelect={handleFreeQuestion} />}

          {/* Free text input */}
          <AskBar onSend={handleFreeQuestion} placeholder="e.g. What do software engineers do day-to-day?" />
        </motion.div>
      )}
    </div>
  );
}

// ─── Career card ──────────────────────────────────────────────────────────────

function CareerCard({ career, rank, delay }: { career: Career; rank: number; delay: number }) {
  const [expanded, setExpanded] = useState(rank === 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: "easeOut" }}
      className="bg-card border border-border rounded-2xl overflow-hidden hover:border-violet-500/40 transition-colors duration-200"
    >
      <button onClick={() => setExpanded(!expanded)} className="w-full text-left p-5">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
            style={{ background: `${career.color}20`, border: `1px solid ${career.color}40` }}
          >
            {career.emoji}
          </div>
          <div className="flex-1 min-w-0">
            {rank === 0 && (
              <span className="text-xs font-mono bg-gradient-to-r from-violet-500 to-pink-500 text-white px-2 py-0.5 rounded-full mb-1 inline-block">
                #1 Match
              </span>
            )}
            {rank === 1 && (
              <span className="text-xs font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full mb-1 inline-block">
                Runner-Up
              </span>
            )}
            <h3 className="font-bold text-foreground text-lg" style={{ fontFamily: "'Outfit', sans-serif" }}>
              {career.title}
            </h3>
          </div>
          <div className="text-right flex-shrink-0">
            <div className="text-2xl font-black" style={{ color: career.color, fontFamily: "'Outfit', sans-serif" }}>
              {career.match}%
            </div>
            <div className="text-xs text-muted-foreground font-mono">match</div>
          </div>
        </div>
        <div className="mt-3 h-2 bg-secondary rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: `linear-gradient(90deg, ${career.color}, ${career.color}80)` }}
            initial={{ width: 0 }}
            animate={{ width: `${career.match}%` }}
            transition={{ delay: delay + 0.2, duration: 0.8, ease: "easeOut" }}
          />
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 border-t border-border pt-4 space-y-4">
              <p className="text-muted-foreground text-sm leading-relaxed">{career.description}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-secondary/50 rounded-xl p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <DollarSign size={12} className="text-emerald-400" />
                    <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Salary</span>
                  </div>
                  <div className="text-sm font-bold text-foreground" style={{ fontFamily: "'Outfit', sans-serif" }}>{career.salary}</div>
                </div>
                <div className="bg-secondary/50 rounded-xl p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <TrendingUp size={12} className="text-violet-400" />
                    <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Job Growth</span>
                  </div>
                  <div className="text-sm font-bold text-foreground" style={{ fontFamily: "'Outfit', sans-serif" }}>{career.growth}</div>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <Star size={12} className="text-yellow-400" />
                  <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Key Skills</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {career.skills.map((s) => (
                    <span key={s} className="text-xs px-2.5 py-1 bg-secondary rounded-lg text-muted-foreground font-mono">{s}</span>
                  ))}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <BookOpen size={12} className="text-cyan-400" />
                  <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Suggested Majors</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {career.majors.map((m) => (
                    <span key={m} className="text-xs px-2.5 py-1 bg-violet-500/10 border border-violet-500/20 rounded-lg text-violet-300 font-mono">{m}</span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── Results Q&A panel ────────────────────────────────────────────────────────

const RESULT_SUGGESTIONS = [
  "What skills should I build now?",
  "What degree do I need?",
  "Can I switch careers later?",
];

function ResultsQA() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ from: "bot" | "user"; text: string; id: string }[]>([
    { from: "bot", id: "welcome", text: "Got questions about your results? Ask me anything — salary negotiations, required degrees, day-to-day life in a role, switching paths... I'm here! 💬" },
  ]);
  const [typing, setTyping] = useState(false);
  const [newIds, setNewIds] = useState<Set<string>>(new Set(["welcome"]));
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, typing]);

  function handleSend(text: string) {
    const userMsg = { from: "user" as const, text, id: "u-" + Date.now() };
    setNewIds((p) => new Set([...p, userMsg.id]));
    setMessages((p) => [...p, userMsg]);
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      const reply = { from: "bot" as const, text: getAIResponse(text), id: "b-" + Date.now() };
      setNewIds((p) => new Set([...p, reply.id]));
      setMessages((p) => [...p, reply]);
    }, 850 + Math.random() * 350);
  }

  return (
    <>
      {/* Floating button */}
      <motion.button
        onClick={() => setOpen(true)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-gradient-to-r from-violet-600 to-violet-500 text-white px-4 py-3 rounded-2xl shadow-xl shadow-violet-500/40 font-bold text-sm"
        style={{ fontFamily: "'Outfit', sans-serif" }}
      >
        <Bot size={18} />
        Ask AI
        <motion.span
          className="w-2 h-2 rounded-full bg-emerald-400"
          animate={{ scale: [1, 1.4, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      </motion.button>

      {/* Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-20 right-6 z-50 w-80 sm:w-96 bg-card border border-violet-500/30 rounded-3xl shadow-2xl shadow-violet-500/20 flex flex-col overflow-hidden"
            style={{ maxHeight: "520px" }}
          >
            {/* Panel header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-secondary/40">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-violet-400 flex items-center justify-center">
                <Sparkles size={14} className="text-white" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-bold text-foreground" style={{ fontFamily: "'Outfit', sans-serif" }}>Career AI</div>
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span className="text-xs text-muted-foreground font-mono">Online</span>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground transition-colors">
                <X size={16} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ scrollbarWidth: "none" }}>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={newIds.has(msg.id) ? { opacity: 0, y: 10 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-2 ${msg.from === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.from === "bot" && (
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-violet-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Sparkles size={12} className="text-white" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] px-3.5 py-2.5 rounded-xl text-xs leading-relaxed ${
                      msg.from === "bot"
                        ? "bg-secondary text-foreground rounded-tl-sm"
                        : "bg-gradient-to-r from-violet-600 to-violet-500 text-white rounded-tr-sm"
                    }`}
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    {msg.text}
                  </div>
                </motion.div>
              ))}
              {typing && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-2">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-violet-400 flex items-center justify-center flex-shrink-0">
                    <Sparkles size={12} className="text-white" />
                  </div>
                  <div className="bg-secondary px-3.5 py-2.5 rounded-xl rounded-tl-sm flex gap-1 items-center">
                    {[0, 0.15, 0.3].map((d, i) => (
                      <motion.span key={i} className="w-1.5 h-1.5 rounded-full bg-violet-400"
                        animate={{ y: [0, -4, 0] }} transition={{ duration: 0.5, repeat: Infinity, delay: d }} />
                    ))}
                  </div>
                </motion.div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Suggestions + input */}
            <div className="p-3 border-t border-border space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {RESULT_SUGGESTIONS.slice(0, 3).map((s) => (
                  <button
                    key={s}
                    onClick={() => handleSend(s)}
                    className="text-xs px-2.5 py-1 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 transition-colors font-mono"
                  >
                    {s}
                  </button>
                ))}
              </div>
              <AskBar onSend={handleSend} placeholder="Ask about your careers..." />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Results screen ───────────────────────────────────────────────────────────

function ResultsScreen({ answers, onRestart }: { answers: Answer[]; onRestart: () => void }) {
  const careers = computeMatches(answers).slice(0, 5);
  const top = careers[0];

  return (
    <div className="relative min-h-screen max-w-2xl mx-auto px-4 py-8 overflow-hidden">
      <FloatingOrb className="w-[400px] h-[400px] bg-violet-500 top-[-100px] right-[-100px]" />
      <FloatingOrb className="w-[300px] h-[300px] bg-emerald-400 bottom-[0] left-[-100px]" />

      <div className="relative z-10 pb-24">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, delay: 0.2 }} className="text-6xl mb-4">🎉</motion.div>
          <h1 className="text-4xl md:text-5xl font-black mb-2 leading-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>
            <span className="bg-gradient-to-r from-violet-400 via-pink-400 to-emerald-400 bg-clip-text text-transparent">Your Results Are In!</span>
          </h1>
          <p className="text-muted-foreground">Based on your unique profile — tap any card to expand details</p>
        </motion.div>

        {/* Top match hero */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-br from-violet-600/20 to-violet-500/5 border border-violet-500/40 rounded-3xl p-6 mb-6 relative overflow-hidden"
        >
          <MemphisShape type="circle" className="w-20 h-20 text-violet-400 top-[-20px] right-[-20px]" />
          <div className="flex items-center gap-2 mb-3">
            <Award size={15} className="text-yellow-400" />
            <span className="text-xs font-mono text-yellow-400 uppercase tracking-widest">Your #1 Career Match</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-5xl">{top.emoji}</span>
            <div>
              <h2 className="text-3xl font-black text-foreground" style={{ fontFamily: "'Outfit', sans-serif" }}>{top.title}</h2>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={13} className={i < Math.round(top.match / 20) ? "text-yellow-400 fill-yellow-400" : "text-muted"} />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground font-mono">{top.match}% compatibility</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="grid grid-cols-3 gap-3 mb-6">
          {[
            { icon: <Target size={15} className="text-violet-400" />, label: "Top Match", value: `${top.match}%` },
            { icon: <Users size={15} className="text-emerald-400" />, label: "Matches", value: `${careers.length}` },
            { icon: <TrendingUp size={15} className="text-pink-400" />, label: "Avg Growth", value: "+15%" },
          ].map((stat) => (
            <div key={stat.label} className="bg-card border border-border rounded-2xl p-3 text-center">
              <div className="flex justify-center mb-1">{stat.icon}</div>
              <div className="text-xl font-black text-foreground" style={{ fontFamily: "'Outfit', sans-serif" }}>{stat.value}</div>
              <div className="text-xs text-muted-foreground font-mono">{stat.label}</div>
            </div>
          ))}
        </motion.div>

        {/* Career cards */}
        <h3 className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-4">All Your Matches</h3>
        <div className="space-y-3 mb-8">
          {careers.map((career, i) => (
            <CareerCard key={career.title} career={career} rank={i} delay={0.5 + i * 0.1} />
          ))}
        </div>

        <motion.button
          onClick={onRestart}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          className="w-full flex items-center justify-center gap-2 py-4 border border-border rounded-2xl text-muted-foreground hover:text-foreground hover:border-violet-500/50 transition-all font-medium"
          style={{ fontFamily: "'Outfit', sans-serif" }}
        >
          <RotateCcw size={15} />
          Start Over with Different Answers
        </motion.button>
      </div>

      {/* Floating AI chat */}
      <ResultsQA />
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [phase, setPhase] = useState<Phase>("landing");
  const [answers, setAnswers] = useState<Answer[]>([]);

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap";
    document.head.appendChild(link);
    return () => { document.head.removeChild(link); };
  }, []);

  return (
    <div className="min-h-screen bg-background" style={{ fontFamily: "'Outfit', sans-serif" }}>
      <AnimatePresence mode="wait">
        {phase === "landing" && (
          <motion.div key="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.3 }}>
            <LandingScreen onStart={() => setPhase("chat")} />
          </motion.div>
        )}
        {phase === "chat" && (
          <motion.div key="chat" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.35 }}>
            <ChatScreen onComplete={(a) => { setAnswers(a); setPhase("results"); }} />
          </motion.div>
        )}
        {phase === "results" && (
          <motion.div key="results" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
            <ResultsScreen answers={answers} onRestart={() => { setAnswers([]); setPhase("landing"); }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
