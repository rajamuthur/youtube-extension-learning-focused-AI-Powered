/**
 * Configuration and Constants for YouTube Learning Firewall
 */

const CONFIG = {
  // extensive list of educational keywords to score content
  EDUCATIONAL_KEYWORDS: [
    "tutorial", "course", "lecture", "learn", "how to", "guide", "explanation",
    "math", "science", "physics", "chemistry", "biology", "history", "geography",
    "literature", "coding", "programming", "python", "javascript", "development",
    "engineering", "documentary", "analysis", "review", "educational", "lesson",
    "class", "study", "research", "experiment", "technology", "finance", "investing",
    "economics", "philosophy", "psychology", "health", "fitness", "nutrition",
    "diy", "craft", "art", "music theory", "language", "grammar", "vocabulary",
    "exam", "preparation", "tips", "tricks", "walkthrough", "crash course",
    "ted talk", "interview", "podcast", "news", "update", "deep dive",
    "system", "design", "architecture", "cloud", "aws", "azure", "google",
    "roadmap", "career", "job", "salary", "future", "ai", "ml", "data"
  ],

  // Specific keywords that strongly indicate non-educational/entertainment content
  ENTERTAINMENT_KEYWORDS: [
    "funny", "prank", "comedy", "meme", "fail", "reaction", "challenge",
    "vlog", "gameplay", "stream", "live", "fortnite", "minecraft", "roblox",
    "gta", "highlight", "compilation", "drama", "gossip", "celebrity",
    "music video", "lyrics", "remix", "cover", "dance", "tiktok", "shorts",
    "unboxing", "haul", "toy", "asmr", "mukbang",
    "song", "mix", "movie", "cinema", "trailer", "full video",
    "blockbuster", "entertainment", "show", "series", "episode",
    "standup", "comedy", "roast", "bloopers", "behind the scenes"
  ],

  // Core Categories
  CATEGORIES: {
    EDUCATION: "Education",
    SCIENCE: "Science & Technology",
    HISTORY: "History",
    PROGRAMMING: "Programming",
    DIY: "How-to & Style",
    NEWS: "News & Politics",
    OTHER_EDUCATIONAL: "Other Learning"
  },

  // Default Settings
  DEFAULT_SETTINGS: {
    enabled: true,
    mode: 'strict', // 'strict', 'moderate'
    aiEnabled: false,
    aiProvider: 'gemini', // 'gemini', 'openai', 'groq'
    aiApiKey: '',
    customWhitelist: [], // Channel IDs or names to always allow
    customBlacklist: [],
    schedule: {
      enabled: false,
      startTime: '09:00',
      endTime: '17:00',
      days: [1, 2, 3, 4, 5] // Mon-Fri
    },
    allowedCategories: ['Education', 'Science & Technology', 'History', 'Programming', 'How-to & Style'],
    educationalKeywords: [
      "tutorial", "course", "lecture", "learn", "how to", "guide", "explanation", "math", "science", "physics", "chemistry", "biology", "history", "geography", "literature", "coding", "programming", "python", "javascript", "development", "engineering", "documentary", "analysis", "review", "educational", "lesson", "class", "study", "research", "experiment", "technology", "finance", "investing", "economics", "philosophy", "psychology", "health", "fitness", "nutrition", "diy", "craft", "art", "music theory", "language", "grammar", "vocabulary", "exam", "preparation", "tips", "tricks", "walkthrough", "crash course", "ted talk", "interview", "podcast", "news", "update", "deep dive", "system", "design", "architecture", "cloud", "aws", "azure", "google", "roadmap", "career", "job", "salary", "future", "ai", "ml", "data"
    ],
    entertainmentKeywords: [
      "funny", "prank", "comedy", "meme", "fail", "reaction", "challenge", "vlog", "gameplay", "stream", "live", "fortnite", "minecraft", "roblox", "gta", "highlight", "compilation", "drama", "gossip", "celebrity", "music video", "lyrics", "remix", "cover", "dance", "tiktok", "shorts", "unboxing", "haul", "toy", "asmr", "mukbang", "song", "mix", "movie", "cinema", "trailer", "full video", "blockbuster", "entertainment", "show", "series", "episode", "standup", "comedy", "roast", "bloopers", "behind the scenes"
    ]
  },

  // AI Provider Configs
  AI_PROVIDERS: {
    gemini: {
      name: 'Google Gemini',
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
      model: 'gemini-pro'
    },
    openai: {
      name: 'OpenAI',
      url: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-3.5-turbo'
    },
    groq: {
      name: 'Groq',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      model: 'llama-3.1-8b-instant'
    }
  }
};

// Start export for module environment (if needed in future for tests)
if (typeof module !== 'undefined') {
  module.exports = CONFIG;
}
