// =====================================================
// UPSA AI SMART TUTOR — App Data & State
// =====================================================

const APP_DATA = {
  user: {
    name: "William Sopoku",
    username: "williamsopoku",
    email: "william@upsa.edu.gh",
    avatar: "W",
    xp: 0,
    level: 1,
    streak: 0,
    examsUsed: 0,
    examsTotal: 50,
    completed: 0,
    avgScore: 0,
    plan: "scholar",
  },

  models: [
    {
      id: "gpt4",
      name: "Williams",
      provider: "OpenAI",
      icon: "🧠",
      color: "m-gpt",
      desc: "Top academic mentor & essay specialist",
      personality: "Hello! I'm Williams, your head AI tutor. I'll help you dive deep into your course material and master those complex essay topics."
    },
    {
      id: "gemini",
      name: "Clement",
      provider: "Google",
      icon: "✨",
      color: "m-gemini",
      desc: "Intuitive research & concept connector",
      personality: "Hi, I'm Clement! I love finding the links between different topics to help you understand your slides better. Let's study smart!"
    },
    {
      id: "claude",
      name: "Isha",
      provider: "Anthropic",
      icon: "🎯",
      color: "m-claude",
      desc: "Critical analysis & reasoning expert",
      personality: "Hello, I'm Isha. I'm here to help you analyze your notes and develop a deep understanding of your subjects. No rote memorization here!"
    },
    {
      id: "llama",
      name: "Adjoa",
      provider: "Meta",
      icon: "🦙",
      color: "m-llama",
      desc: "Quick summaries & exam facts",
      personality: "Hey! I'm Adjoa, your fast-response study partner. Need a quick definition or an exam summary? I'm your girl!"
    }
  ],

  aiResponses: {
    gpt4: [
      "Great question! Let me break this down step-by-step so you understand the full picture. This concept is rooted in...",
      "Excellent! This is actually a topic that many students struggle with. The key insight is understanding how the foundational principles connect to the practical application...",
      "Based on your uploaded material, I can see this topic is central to your course. Let me give you a thorough explanation with examples...",
      "To truly master this, think of it this way: imagine you are the system itself. How would you behave under these conditions? That is the mental model that will carry you through any exam question on this topic.",
      "This is a fascinating area! The concept you are asking about is related to three core principles. Let me walk you through each one with a real-world analogy..."
    ],
    gemini: [
      "Interesting! This concept connects beautifully to what you studied in Chapter 3. Let me show you the connection...",
      "Great timing to ask this! In your uploaded slides, this was mentioned on page 4. Here is how it works in practice...",
      "I can see from your study pattern that you are building toward a strong understanding of this topic. The research-backed way to approach this is...",
      "Think of this as a web of connected ideas. Starting from the core concept, branches out into these key areas: 1) Theory, 2) Application, 3) Real-world examples...",
      "Your curiosity here is perfect for exam preparation. This exact question appears in 78% of past papers based on similar course content!"
    ],
    claude: [
      "Let me reason through this carefully with you. Before I give the answer, let's think about what we already know...",
      "I want to make sure you truly understand, not just memorize. So let me ask you first: what do you think the answer might be? Then I will confirm or gently correct you...",
      "This is worth analyzing deeply. On the surface it seems straightforward, but there is an important nuance that most students miss...",
      "My analysis of your study material suggests this concept is tested in 3 different ways in exams. Let me prepare you for all three scenarios...",
      "Beautifully asked! The reasoning behind this involves a logical chain: if A, then B, therefore C. Let me trace that chain for you..."
    ],
    llama: [
      "Quick answer: The key formula here is F = ma. Remember it as 'Force equals mass times acceleration.' Done! Need more detail?",
      "Short version: 3 main points. 1) Definition. 2) Application. 3) Example. Want me to expand any of these?",
      "TL;DR: Focus on these 2 keywords from your slide — they will appear on your exam. The rest is context.",
      "Fast tip: This comes up every semester. The trick is to remember the acronym: SMART — Specific, Measurable, Achievable, Relevant, Time-bound.",
      "Bottom line: Yes, you are on the right track. Just remember the exception case: when X happens, the rule changes slightly."
    ]
  },

  exams: [],

  sampleQuestions: [
    {
      question: "Which of the following best describes the concept of 'opportunity cost' in economics?",
      options: ["The monetary cost of producing a good", "The value of the next best alternative forgone", "The total cost of all available alternatives", "The sunk cost of a previous decision"],
      correct: 1,
      explanation: "Opportunity cost refers to the value of the next best alternative that is given up when a choice is made. It is a fundamental concept in economics."
    },
    {
      question: "In accounting, the 'matching principle' states that:",
      options: ["Assets must always equal liabilities", "Revenue must match expenses in the same period", "Cash inflows must match cash outflows", "Debits must equal credits in every transaction"],
      correct: 1,
      explanation: "The matching principle requires that expenses be recorded in the same accounting period as the revenues they help generate."
    },
    {
      question: "Which business structure offers limited liability protection to ALL its owners?",
      options: ["Sole Proprietorship", "General Partnership", "Limited Liability Company (LLC)", "Joint Venture"],
      correct: 2,
      explanation: "An LLC protects all its members from personal liability for the company's debts and liabilities, unlike sole proprietorships or general partnerships."
    },
    {
      question: "The law of diminishing returns states that as more units of a variable input are added:",
      options: ["Total output decreases immediately", "Marginal product eventually decreases", "Fixed costs decrease proportionally", "Average cost remains constant"],
      correct: 1,
      explanation: "After a point, adding more of a variable input while keeping others fixed will cause the marginal product of that input to eventually fall."
    },
    {
      question: "A company's 'current ratio' is calculated as:",
      options: ["Net Income / Total Assets", "Current Assets / Current Liabilities", "Total Revenue / Total Expenses", "Gross Profit / Net Sales"],
      correct: 1,
      explanation: "The current ratio measures a company's ability to pay short-term obligations, calculated by dividing current assets by current liabilities."
    }
  ],

  leaderboard: [
    { rank: 1, name: "William Sopoku", username: "williamsopoku", school: "UPSA - Student", score: 0, avatar: "W", color: "#5b3ef5", badge: "🎯", isMe: true },
  ],

  events: [],

  weakTopics: []
};

// Current app state
const STATE = {
  currentPage: "dashboard",
  currentModel: "gpt4",
  chatMessages: {},
  currentQuestion: 0,
  examStarted: false,
  examAnswers: [],
  examTimeLeft: 30 * 60,   // seconds (default 30 min)
  examTitle: "",
  examSubject: "",
  examType: "mcq",
  activeExamId: null,
  uploadedDoc: null,
  uploadedDocId: null,
  uploadedDocContext: "",
  selectedFiles: [],
  gpaRows: [{ course: "", credits: 3, grade: "" }],
  pastCredits: 0,
  pastCGPA: 0.00,
  targetCGPA: "",
  calendarDate: new Date(),
  userEvents: [...APP_DATA.events],
  subjects: [],
  syncInitialized: false,

};

// Initialize chat for each model
APP_DATA.models.forEach(m => {
  STATE.chatMessages[m.id] = [
    { role: "ai", text: m.personality, time: formatTime(new Date()) }
  ];
});

function formatTime(date) {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function getInitials(name) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}
