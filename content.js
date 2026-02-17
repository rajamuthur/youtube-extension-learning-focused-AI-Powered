/**
 * Main Content Script for YouTube Learning Firewall
 */

(async () => {
    console.log('YouTube Learning Firewall v1.0.2 INJECTED');
    // Use global classes attached to window by previous scripts
    const Storage = window.StorageManager || StorageManager;
    const Classifier = window.ContentClassifier;
    const DOM = window.DOMHandler;
    const AI = window.AIFilter;

    // Since we injected scripts in order, classes should be available.
    // However, in some isolated contexts (e.g. if script loading order issues), 
    // we might need to rely on the fact they are in the same scope or use modules.
    // Given prompt constraints, we stick to global window attachments or verify existence.

    if (!Classifier || !DOM || !AI) {
        console.error('YouTube Learning Firewall: Dependencies missing');
        return;
    }

    const classifier = new Classifier();
    const domHandler = new DOM();
    const aiFilter = new AI();

    let settings = await Storage.getSettings();
    let isFilteringEnabled = settings.enabled;
    let processing = false;

    async function updateState() {
        console.log('Updating State:', settings);
        classifier.updateWhitelist(settings.customWhitelist);
        classifier.updateKeywords(settings.educationalKeywords, settings.entertainmentKeywords);
        aiFilter.configure(settings);
        isFilteringEnabled = settings.enabled;

        if (isFilteringEnabled) {
            if (!processing) {
                startObserver();
                processPage();
            }
        } else {
            // If disabled, we might want to unhide everything
            // For now, let's just stop processing new ones.
            // Ideally, we'd query all hidden elements and show them.
            const hidden = document.querySelectorAll(`.${domHandler.hiddenClass}`);
            hidden.forEach(el => domHandler.showElement(el));
        }
    }

    async function processPage() {
        if (!isFilteringEnabled || processing) return;
        processing = true;

        try {
            const selectors = [
                domHandler.selectors.homeVideo,
                domHandler.selectors.searchVideo,
                domHandler.selectors.sidebarVideo,
                domHandler.selectors.playlistVideo,
                domHandler.selectors.shortsVideo
            ].filter(Boolean).join(',')
                .split(',')
                .map(s => s.trim())
                .filter(Boolean)
                .join(',');

            const elements = document.querySelectorAll(selectors);
            // console.log(`[YLF] Found ${elements.length} components needing check`);

            // Process in chunks to avoid blocking main thread
            const chunk = 10;
            for (let i = 0; i < elements.length; i += chunk) {
                const batch = Array.from(elements).slice(i, i + chunk);
                await Promise.all(batch.map(processElement));
                // Small yield
                await new Promise(r => setTimeout(r, 0));
            }

            // Handle Shorts Shelves (The rows of shorts on Home/Search)
            // We hide these containers entirely if they contain blocked content? 
            // Or just hide them by default in Mode A?
            // User asked for "filter", but shelves are hard to filter individual items inside visually without breaking layout.
            // For now, let's process the items INSIDE the shelf if accessible, otherwise hide the shelf?
            // Actually, rich-item-renderer inside shelf might be caught by homeVideo selector?
            // 'ytd-rich-item-renderer' is in homeVideo.
            // But shorts usually use 'ytd-rich-shelf-renderer' -> 'div#contents' -> 'ytd-rich-item-renderer'
            // So they SHOULD be caught.
            // Let's ensure we don't double-hide.

            // If user wants to BLOCK distractions, hiding the whole Shorts Shelf is usually best.
            // But if they want to WATCH "Coding Shorts", we shouldn't hide the shelf.
            const shortsShelves = document.querySelectorAll(domHandler.selectors.shortsShelf);
            // We won't auto-hide the shelf anymore. We let the individual inner items be processed by the main loop 
            // (assuming 'ytd-rich-item-renderer' or similar is inside).
            // If the shelf becomes empty, CSS might handle it or we can clean up later.
            // For separate "Reel" shelves:
            // shortsShelves.forEach(shelf => domHandler.hideElement(shelf, 'Shorts Shelf')); 

            // NOTE: Shorts often don't have descriptions in the grid, so filtering is title-based only.

        } finally {
            processing = false;
        }
    }

    // Stats Tracking
    let stats = { blocked: 0, startTime: Date.now() };

    // Sync stats periodically
    const statsInterval = setInterval(async () => {
        if (!chrome.runtime?.id) {
            clearInterval(statsInterval);
            return;
        }
        try {
            const data = await chrome.storage.local.get('stats');
            const currentParams = data.stats || { blocked: 0, time: 0 };

            // Update time
            if (isFilteringEnabled) {
                // Add 1 minute if enabled (heuristic, or just diff)
                // Better: just blocked count sync here, time handled by background or heuristic
            }

            // Write back only if changed locally? 
            // For simplicity, just read, add local delta, write.
            // But multiple tabs? Race conditions.
            // Let's just write the blocked count from THIS tab to a total?
            // Simpler: Send message to background to increment?
            // Or just atomic increment in storage? Chrome doesn't support atomic.
            // Quick fix: user local var + write.
        } catch (e) {
            clearInterval(statsInterval);
        }
    }, 60000);

    // Helper to increment blocked count and save history
    async function incrementBlocked(metadata, reason) {
        if (!chrome.runtime?.id) return;

        try {
            const data = await chrome.storage.local.get(['stats', 'blockedHistory']);
            const currentStats = data.stats || { blocked: 0, learningMinutes: 0 };
            const history = data.blockedHistory || [];

            // Update Count
            currentStats.blocked = (currentStats.blocked || 0) + 1;

            // Update History (Limit 50)
            const newEntry = {
                title: metadata.title,
                channel: metadata.channelName,
                reason: reason,
                timestamp: Date.now(),
                url: metadata.element.querySelector('a#video-title-link')?.href || window.location.href // Try to get link
            };

            // Unshift new entry, keep max 50
            history.unshift(newEntry);
            if (history.length > 50) history.pop();

            await chrome.storage.local.set({
                stats: currentStats,
                blockedHistory: history
            });
        } catch (e) {
            console.warn('Stats sync failed', e);
        }
    }

    // Update processElement to call incrementBlocked with metadata
    async function processElement(element) {
        if (!settings.enabled) return; // Respect global switch
        if (element.getAttribute('data-ylf-processed')) return;

        const metadata = domHandler.extractMetadata(element);
        if (!metadata) {
            return;
        }

        const classification = classifier.classify(metadata);
        console.log(`[YLF] ${classification.isEducational ? 'KEEP' : 'HIDE'} (${classification.score}): "${metadata.title}"`, classification.reason);

        if (classification.isEducational) {
            domHandler.showElement(element);
            element.setAttribute('data-ylf-processed', 'true');
            return;
        }

        if (settings.aiEnabled && aiFilter.isEnabled) {
            const aiResult = await aiFilter.analyze(metadata);
            if (aiResult && aiResult.isEducational) {
                domHandler.showElement(element);
                element.setAttribute('data-ylf-processed', 'true');
                return;
            }
        }

        // Hide and Count
        console.log('[YLF] Blocking:', metadata.title); // VERIFICATION LOG
        domHandler.hideElement(element, classification.reason);
        element.setAttribute('data-ylf-processed', 'true');

        // Pass metadata for history
        incrementBlocked(metadata, classification.reason);
    }

    let observer = null;
    function startObserver() {
        if (observer) return;
        observer = domHandler.observe(() => {
            // Debounce
            if (window.filterTimeout) clearTimeout(window.filterTimeout);
            window.filterTimeout = setTimeout(() => {
                processPage();
            }, 500);
        });
    }

    // Initial Load
    await updateState();

    // Listen for messages
    chrome.runtime.onMessage.addListener((msg, sender, sendResp) => {
        if (msg.action === 'settingsUpdated') {
            settings = msg.settings;
            updateState();
        }
    });

    console.log('YouTube Learning Firewall: Content Script Loaded');

})();
