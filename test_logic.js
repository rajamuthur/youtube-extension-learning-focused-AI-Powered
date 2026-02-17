
// Mock Config
const CONFIG = {
    EDUCATIONAL_KEYWORDS: ["default", "education"],
    ENTERTAINMENT_KEYWORDS: ["default", "entertainment"]
};

// Paste Classifier Code (Simplified or imported if possible, but copy-paste is safer for standalone)
class ContentClassifier {
    constructor() {
        this.educationalKeywords = CONFIG.EDUCATIONAL_KEYWORDS || [];
        this.entertainmentKeywords = CONFIG.ENTERTAINMENT_KEYWORDS || [];
        this.whitelist = [];
    }

    updateWhitelist(whitelist) {
        this.whitelist = whitelist || [];
    }

    updateKeywords(eduKeywords, entKeywords) {
        if (eduKeywords) this.educationalKeywords = eduKeywords;
        if (entKeywords) this.entertainmentKeywords = entKeywords;
    }

    classify(videoData) {
        const { title, channelName, description } = videoData;

        // Check whitelist first
        if (this.isWhitelisted(channelName)) {
            return { isEducational: true, score: 100, reason: 'Whitelisted Channel' };
        }

        let score = -50;

        const lowerTitle = title.toLowerCase();
        const lowerChannel = channelName ? channelName.toLowerCase() : '';
        const lowerDesc = description ? description.toLowerCase() : '';

        // Check Blocked Keywords (Entertainment) - Strict Veto
        for (const keyword of this.entertainmentKeywords) {
            if (lowerTitle.includes(keyword) || lowerChannel.includes(keyword)) {
                score -= 1000;
                return { isEducational: false, score, reason: `Blocked keyword: "${keyword}"` };
            }
        }

        // Check Allowed Keywords (Educational)
        let matchFound = false;
        let matchedKeyword = '';

        for (const keyword of this.educationalKeywords) {
            if (lowerTitle.includes(keyword) || lowerChannel.includes(keyword) || lowerDesc.includes(keyword)) {
                score += 100;
                matchFound = true;
                matchedKeyword = keyword;
                break;
            }
        }

        const threshold = 10;
        return {
            isEducational: score >= threshold,
            score,
            reason: score >= threshold
                ? `Matches allowed keyword: "${matchedKeyword}"`
                : (matchFound ? `Low score despite match ("${matchedKeyword}")` : 'No allowed keywords found')
        };
    }

    isWhitelisted(channelName) {
        if (!channelName) return false;
        return this.whitelist.some(w =>
            channelName.toLowerCase().includes(w.toLowerCase()) ||
            w.toLowerCase().includes(channelName.toLowerCase())
        );
    }
}

// TEST LOGIC
const classifier = new ContentClassifier();

console.log("--- Initial State (Defaults) ---");
console.log("Edu:", classifier.educationalKeywords);
console.log("Ent:", classifier.entertainmentKeywords);

// User Scenario:
// Inclusive (Edu): ['song']
// Exclusive (Ent): ['job']
console.log("\n--- Applying User Settings ---");
const userEdu = ['song'];
const userEnt = ['job'];
classifier.updateKeywords(userEdu, userEnt);
console.log("Edu:", classifier.educationalKeywords);
console.log("Ent:", classifier.entertainmentKeywords);

const testCases = [
    { title: "How to get a coding job", expected: false }, // Has 'job' -> Blocked
    { title: "My favorite song", expected: true },         // Has 'song', no 'job' -> Allowed
    { title: "Job interview song", expected: false },      // Has 'job' AND 'song' -> Blocked (Ent priority)
    { title: "Random content", expected: false },          // No match -> Blocked (Default -50)
    { title: "Learning to sing", expected: false }         // 'learning' removed from default -> Blocked
];

console.log("\n--- Running Tests ---");
let passed = 0;
testCases.forEach(tc => {
    const result = classifier.classify({ title: tc.title, channelName: '', description: '' });
    const isPass = result.isEducational === tc.expected;
    if (isPass) passed++;
    console.log(`Title: "${tc.title}" | Expected: ${tc.expected} | Got: ${result.isEducational} | Reason: ${result.reason} | [${isPass ? 'PASS' : 'FAIL'}]`);
});

console.log(`\nResult: ${passed}/${testCases.length} Passed`);
