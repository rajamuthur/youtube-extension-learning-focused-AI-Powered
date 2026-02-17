/**
 * AI Filter Module
 * Handles interactions with various AI providers for content classification
 */

class AIFilter {
    constructor() {
        this.provider = 'gemini';
        this.apiKey = '';
        this.isEnabled = false;
        this.cache = new Map(); // Simple in-memory cache for session
    }

    configure(settings) {
        this.provider = settings.aiProvider || 'gemini';
        this.apiKey = settings.aiApiKey || '';
        this.isEnabled = settings.aiEnabled && this.apiKey.length > 0;
        // Prioritize custom model from settings, fallback to config default
        this.model = settings.aiModel || CONFIG.AI_PROVIDERS[this.provider]?.model;
    }

    /**
     * Verify API Key
     * @param {string} provider 
     * @param {string} key 
     * @returns {Promise<boolean>}
     */
    async verifyKey(provider, key) {
        try {
            const config = CONFIG.AI_PROVIDERS[provider];
            if (!config) return false;

            let valid = false;
            // Use configured model or default from config
            const modelToUse = this.model || config.model;

            if (provider === 'gemini') {
                let url = config.url;
                if (modelToUse && modelToUse !== config.model) {
                    url = url.replace(config.model, modelToUse);
                }
                url += `?key=${key}`;

                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: "Hello" }] }]
                    })
                });
                valid = response.ok;
            } else if (provider === 'openai' || provider === 'groq') {
                const response = await fetch(config.url, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${key}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        model: modelToUse,
                        messages: [{ role: "user", content: "Hello" }],
                        max_tokens: 5
                    })
                });
                valid = response.ok;
            }

            return valid;
        } catch (e) {
            console.error('API Verification failed:', e);
            return false;
        }
    }

    /**
     * Analyze content using AI
     * @param {Object} videoData 
     * @returns {Promise<Object>} { isEducational, confidence, reason }
     */
    async analyze(videoData) {
        if (!this.isEnabled) return null;

        const cacheKey = `${videoData.title}-${videoData.channelName}`;
        if (this.cache.has(cacheKey)) return this.cache.get(cacheKey);

        try {
            const systemPrompt = `
        You are a strict YouTube content firewall. 
        Your job is to ALLOW only videos that match the user's specific interests and BLOCK everything else.
        
        USER'S ALLOWED TOPICS: ${JSON.stringify(this.educationalKeywords)}
        USER'S BLOCKED TOPICS: ${JSON.stringify(this.entertainmentKeywords)}

        Rules:
        1. If the video title/channel strictly matches any "ALLOWED TOPIC", return isEducational: true.
        2. If the video matches any "BLOCKED TOPIC", return isEducational: false.
        3. If it matches NEITHER, return isEducational: false (Default Block).
        4. Be context-aware. "Python" (coding) is allowed, "Python" (snake attack) is blocked if context implies entertainment.
        
        Return JSON only: { "isEducational": boolean, "reason": "short string" }
        `;

            let result = { isEducational: true, reason: 'AI fallback' };

            if (this.provider === 'gemini') {
                result = await this.callGemini(prompt);
            } else if (this.provider === 'openai' || this.provider === 'groq') {
                result = await this.callOpenAIChatCompat(prompt);
            }

            this.cache.set(cacheKey, result);
            return result;
        } catch (error) {
            console.error('AI Analysis failed:', error);
            return null; // Fallback to keyword classifier
        }
    }

    async callGemini(prompt) {
        const config = CONFIG.AI_PROVIDERS.gemini;
        // Allows for custom model injection if needed, though gemini-pro is standard for this endpoint
        // For standard Gemini API, model is in URL. If user provided a custom model like 'gemini-1.5-pro',
        // we might need to adjust the URL pattern.
        // Current: .../models/gemini-pro:generateContent
        // We will replace 'gemini-pro' with this.model if it exists

        let url = config.url;
        if (this.model && this.model !== config.model) {
            url = url.replace(config.model, this.model);
        }

        url += `?key=${this.apiKey}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) throw new Error('Invalid Gemini response');

        return this.parseResponse(text);
    }

    async callOpenAIChatCompat(prompt) {
        const config = CONFIG.AI_PROVIDERS[this.provider];

        const response = await fetch(config.url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: this.model || config.model, // Use custom model
                messages: [{ role: "user", content: prompt }],
                max_tokens: 100
            })
        });

        const data = await response.json();
        const text = data.choices?.[0]?.message?.content;
        if (!text) throw new Error('Invalid API response');

        return this.parseResponse(text);
    }

    parseResponse(text) {
        try {
            // Clean up markdown code blocks if present
            const jsonStr = text.replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(jsonStr);
        } catch (e) {
            console.warn('Failed to parse AI JSON', e);
            // Fallback heuristics based on text content
            const lower = text.toLowerCase();
            return {
                isEducational: lower.includes('true') || lower.includes('educational'),
                reason: 'Failed to parse JSON, used text heuristic'
            };
        }
    }
}

window.AIFilter = AIFilter;
