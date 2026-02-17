/**
 * Classifier Engine for YouTube Learning Firewall
 * Analyzes video metadata to determine if it's educational
 */

class ContentClassifier {
    constructor() {
        this.educationalKeywords = CONFIG.EDUCATIONAL_KEYWORDS || [];
        this.entertainmentKeywords = CONFIG.ENTERTAINMENT_KEYWORDS || [];
        this.whitelist = [];
    }

    /**
     * Update whitelist from settings
     * @param {Array} whitelist 
     */
    updateWhitelist(whitelist) {
        this.whitelist = whitelist || [];
    }

    /**
     * Update keywords from settings
     * @param {Array} eduKeywords 
     * @param {Array} entKeywords 
     */
    updateKeywords(eduKeywords, entKeywords) {
        if (eduKeywords) this.educationalKeywords = eduKeywords;
        if (entKeywords) this.entertainmentKeywords = entKeywords;
    }

    /**
     * Main classification method
     * @param {Object} videoData - { title, channelName, category (if available), description }
     * @returns {Object} - { isEducational: boolean, score: number, reason: string }
     */
    classify(videoData) {
        const { title, channelName, description } = videoData;

        // Check whitelist first
        if (this.isWhitelisted(channelName)) {
            return { isEducational: true, score: 100, reason: 'Whitelisted Channel' };
        }

        // Initialize details: Default Block (Mode A)
        // Everything is hidden unless explicitly allowed
        let score = -50;

        const lowerTitle = title.toLowerCase();
        const lowerChannel = channelName ? channelName.toLowerCase() : '';
        const lowerDesc = description ? description.toLowerCase() : '';

        // Check Blocked Keywords (Entertainment) - Strict Veto
        for (const keyword of this.entertainmentKeywords) {
            if (lowerTitle.includes(keyword) || lowerChannel.includes(keyword)) {
                score -= 1000; // Immediate disqualification
                return { isEducational: false, score, reason: `Blocked keyword: "${keyword}"` };
            }
        }

        // Check Allowed Keywords (Educational) - ticket to pass
        let matchFound = false;
        let matchedKeyword = '';

        for (const keyword of this.educationalKeywords) {
            if (lowerTitle.includes(keyword) || lowerChannel.includes(keyword) || lowerDesc.includes(keyword)) {
                score += 100; // Overcomes the -50 default
                matchFound = true;
                matchedKeyword = keyword;
                // We can break here if we just need one match, or keep adding for ranking.
                // For a firewall, one match is enough to allow.
                break;
            }
        }

        // Strict Threshold
        const threshold = 10;

        // If no keywords matched, score stays -50 -> Hidden.
        // If match found, score becomes 50 -> Shown.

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

// Export for use in content script
window.ContentClassifier = ContentClassifier;
