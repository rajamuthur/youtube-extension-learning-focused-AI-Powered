
// Mock Chrome Storage
const storageMock = {
    data: {},
    get: async (keys) => {
        if (typeof keys === 'string') keys = [keys];
        const res = {};
        keys.forEach(k => res[k] = storageMock.data[k]);
        return res;
    },
    set: async (items) => {
        Object.assign(storageMock.data, items);
    }
};

global.chrome = {
    storage: {
        sync: storageMock
    }
};

// Mock Config
const CONFIG = {
    DEFAULT_SETTINGS: {
        educationalKeywords: ['defaultEdu'],
        entertainmentKeywords: ['defaultEnt']
    }
};
global.CONFIG = CONFIG;

// Paste StorageManager Code (Simplified for test)
const StorageManager = {
    init: async () => {
        const result = await chrome.storage.sync.get(['settings', 'defaultsLoaded']);
        if (!result.defaultsLoaded) {
            await chrome.storage.sync.set({
                settings: CONFIG.DEFAULT_SETTINGS,
                defaultsLoaded: true
            });
            return CONFIG.DEFAULT_SETTINGS;
        }
        return result.settings || CONFIG.DEFAULT_SETTINGS;
    },
    updateSettings: async (newSettings) => {
        const current = await StorageManager.getSettings();
        const updated = { ...current, ...newSettings };
        await chrome.storage.sync.set({ settings: updated });
        return updated;
    },
    getSettings: async () => {
        const result = await chrome.storage.sync.get('settings');
        return result.settings || CONFIG.DEFAULT_SETTINGS;
    }
};

async function testStoragePersistence() {
    console.log("--- Test 1: First Run (Defaults) ---");
    const initSettings = await StorageManager.init();
    console.log("Defaults Loaded:", storageMock.data.defaultsLoaded === true);
    console.log("Edu Keywords:", initSettings.educationalKeywords);

    if (initSettings.educationalKeywords[0] !== 'defaultEdu') throw new Error("Defaults not loaded");

    console.log("\n--- Test 2: User Clears Lists (Save Empty) ---");
    await StorageManager.updateSettings({
        educationalKeywords: [],
        entertainmentKeywords: []
    });

    // Simulate Page Reload (init called again)
    console.log("...Simulating Reload...");
    const reloadSettings = await StorageManager.init();

    console.log("Edu Keywords after reload:", reloadSettings.educationalKeywords);

    if (reloadSettings.educationalKeywords.length === 0) {
        console.log("PASS: Empty list persisted!");
    } else {
        console.log("FAIL: Defaults restored unexpectedly!");
        console.log("Got:", reloadSettings.educationalKeywords);
        throw new Error("Persistence failed");
    }

    console.log("\n--- Test 3: Restore Defaults ---");
    // Simulate Restore Button Logic
    await chrome.storage.sync.set({ defaultsLoaded: false }); // Reset flag
    const restoredSettings = await StorageManager.init();

    console.log("Edu Keywords after restore:", restoredSettings.educationalKeywords);
    if (restoredSettings.educationalKeywords[0] === 'defaultEdu') {
        console.log("PASS: Defaults restored!");
    } else {
        console.log("FAIL: Defaults NOT restored.");
    }
}

testStoragePersistence().catch(e => console.error(e));
