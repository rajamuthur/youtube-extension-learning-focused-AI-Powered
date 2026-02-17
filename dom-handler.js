/**
 * DOM Handler for YouTube Learning Firewall
 * Manages DOM interactions, selectors, and dynamic content handling
 */

class DOMHandler {
    constructor() {
        this.selectors = {
            // Home page video items (individual videos, not the grid)
            homeVideo: 'ytd-rich-item-renderer, ytd-grid-video-renderer, ytd-video-renderer',
            // Search results
            searchVideo: 'ytd-video-renderer',
            // Common video title (home and search often use different structures)
            videoTitle: '#video-title, #video-title-link',
            // Channel name (updated for accuracy)
            channelName: '#channel-name, .ytd-channel-name, ytd-channel-name',
            // Sidebar recommendations
            sidebarVideo: 'ytd-compact-video-renderer',
            // Playlist items (list view and sidebar panel)
            // AND Playlist containers (the "card" representing a whole playlist in search/channel)
            playlistVideo: 'ytd-playlist-video-renderer, ytd-playlist-panel-video-renderer, ytd-playlist-renderer, ytd-grid-playlist-renderer',
            // Shorts (Shelf and individual items in player AND grid items)
            shortsShelf: 'ytd-rich-shelf-renderer[is-shorts], ytd-reel-shelf-renderer',
            shortsVideo: 'ytd-reel-video-renderer, ytd-reel-item-renderer, ytd-rich-item-renderer[is-slim-media]'
        };

        this.hiddenClass = 'ylf-hidden';
        this.blurClass = 'ylf-blur';
    }

    /**
     * Extract metadata from a video element
     * @param {HTMLElement} videoElement 
     * @returns {Object|null}
     */
    extractMetadata(videoElement) {
        try {
            // Try multiple title selectors
            // YouTube is moving to .yt-core-attributed-string for text
            let titleEl = videoElement.querySelector(this.selectors.videoTitle);
            if (!titleEl) titleEl = videoElement.querySelector('h3, #video-title-link, a#video-title, .yt-core-attributed-string.link-format');

            // Shorts Item fallback
            if (!titleEl) {
                // Determine if it's a short
                const isShort = videoElement.tagName.toLowerCase().includes('reel') ||
                    videoElement.hasAttribute('is-slim-media') ||
                    videoElement.querySelector('a[href*="/shorts/"]');

                if (isShort) {
                    titleEl = videoElement.querySelector('.headline, .ytd-reel-item-renderer .yt-core-attributed-string');
                }
            }

            const channelEl = videoElement.querySelector(this.selectors.channelName);

            if (!titleEl) {
                // Debugging: Log only if it seems like a real video container
                // to avoid noise on wrappers.
                // console.log('No title found for element', videoElement);
                return null;
            }

            const title = titleEl.textContent.trim() || titleEl.getAttribute('title') || titleEl.getAttribute('aria-label') || '';
            const channelName = channelEl ? channelEl.textContent.trim() : '';

            // console.log('Found metadata:', { title, channelName });

            // Attempt to get description snippet
            const descEl = videoElement.querySelector(this.selectors.description);
            const description = descEl ? descEl.textContent.trim() : '';

            return { title, channelName, description, element: videoElement };
        } catch (e) {
            console.warn('Failed to extract metadata', e);
            return null;
        }
    }

    /**
     * Hide a video element
     * @param {HTMLElement} element 
     * @param {string} reason 
     */
    hideElement(element, reason) {
        if (!element) return;

        // Check if already processed to avoid layout trashing
        if (element.classList.contains(this.hiddenClass)) return;

        element.style.setProperty('display', 'none', 'important');
        element.classList.add(this.hiddenClass);
        element.setAttribute('data-ylf-reason', reason);

        // Optional: Replace with placeholder or just hide
        // For now, we just hide to clean up the UI
    }

    /**
     * Show a video element (if previously hidden)
     * @param {HTMLElement} element 
     */
    showElement(element) {
        if (!element) return;
        element.style.display = '';
        element.classList.remove(this.hiddenClass);
        element.removeAttribute('data-ylf-reason');
    }

    /**
     * Process a list of specific elements
     * @param {NodeList|Array} elements 
     * @param {Function} processor - Callback (element) => void
     */
    processElements(elements, processor) {
        Array.from(elements).forEach(element => {
            // Skip if already processed, unless we want to re-evaluate
            if (element.getAttribute('data-ylf-processed')) return;

            processor(element);
            element.setAttribute('data-ylf-processed', 'true');
        });
    }

    /**
     * Observe DOM changes
     * @param {Function} callback 
     */
    observe(callback) {
        const observer = new MutationObserver((mutations) => {
            let shouldTrigger = false;
            for (const mutation of mutations) {
                if (mutation.addedNodes.length > 0) {
                    shouldTrigger = true;
                    break;
                }
            }
            if (shouldTrigger) {
                callback();
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        return observer;
    }
}

window.DOMHandler = DOMHandler;
