/**
 * Storage Manager for YouTube Learning Firewall
 * Handles all interactions with chrome.storage.sync
 */

const StorageManager = {
    /**
     * Initialize storage with default settings if not present
     */
    init: async () => {
        try {
            const result = await chrome.storage.sync.get(['settings', 'defaultsLoaded']);
            if (!result.defaultsLoaded) {
                await chrome.storage.sync.set({
                    settings: CONFIG.DEFAULT_SETTINGS,
                    defaultsLoaded: true
                });
                console.log('Settings initialized with defaults');
                return CONFIG.DEFAULT_SETTINGS;
            }
            return result.settings || CONFIG.DEFAULT_SETTINGS;
        } catch (error) {
            console.error('Failed to initialize storage:', error);
            return CONFIG.DEFAULT_SETTINGS;
        }
    },

    /**
     * Get current settings
     * @returns {Promise<Object>} The current settings object
     */
    getSettings: async () => {
        try {
            const result = await chrome.storage.sync.get('settings');
            const stored = result.settings || {};

            // Deep merge logic to ensure nested objects (like schedule) are merged, not overwritten
            const merged = { ...CONFIG.DEFAULT_SETTINGS, ...stored };

            // Specifically handle schedule deep merge
            if (CONFIG.DEFAULT_SETTINGS.schedule && stored.schedule) {
                merged.schedule = { ...CONFIG.DEFAULT_SETTINGS.schedule, ...stored.schedule };
            }

            return merged;
        } catch (error) {
            console.error('Error fetching settings:', error);
            return CONFIG.DEFAULT_SETTINGS;
        }
    },

    /**
     * Update settings
     * @param {Object} newSettings - Partial or full settings object to update
     */
    updateSettings: async (newSettings) => {
        try {
            const current = await StorageManager.getSettings();
            const updated = { ...current, ...newSettings };
            await chrome.storage.sync.set({ settings: updated });

            // Notify other parts of the extension
            chrome.runtime.sendMessage({ action: 'settingsUpdated', settings: updated }).catch(() => {
                // Ignore error if no receiver sits on the other end (e.g., popup closed)
            });

            return updated;
        } catch (error) {
            console.error('Error updating settings:', error);
            throw error;
        }
    },

    /**
     * Add channel to whitelist
     * @param {string} channelName 
     */
    addToWhitelist: async (channelName) => {
        const settings = await StorageManager.getSettings();
        const whitelist = new Set(settings.customWhitelist || []);
        whitelist.add(channelName);
        return await StorageManager.updateSettings({ customWhitelist: Array.from(whitelist) });
    },

    /**
     * Remove channel from whitelist
     * @param {string} channelName 
     */
    removeFromWhitelist: async (channelName) => {
        const settings = await StorageManager.getSettings();
        const whitelist = settings.customWhitelist || [];
        const updatedWhitelist = whitelist.filter(name => name !== channelName);
        return await StorageManager.updateSettings({ customWhitelist: updatedWhitelist });
    }
};

window.StorageManager = StorageManager;
