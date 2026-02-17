/**
 * Background Service Worker
 */

const ALARM_NAME = 'ylf_schedule_check';

// Initialize
chrome.runtime.onInstalled.addListener(() => {
    console.log('YouTube Learning Firewall: Installed');
    chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });
});

// Alarm Handler
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === ALARM_NAME) {
        await checkSchedule();
    }
});

// Message Handler
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === 'log') {
        console.log('Content Log:', msg.data);
    }
});

async function checkSchedule() {
    try {
        const data = await chrome.storage.sync.get('settings');
        const settings = data.settings;

        if (!settings || !settings.schedule || !settings.schedule.enabled) return;

        const now = new Date();
        const currentDay = now.getDay(); // 0-6
        const currentTime = now.getHours() * 60 + now.getMinutes();

        const [startH, startM] = settings.schedule.startTime.split(':').map(Number);
        const [endH, endM] = settings.schedule.endTime.split(':').map(Number);

        const startTotal = startH * 60 + startM;
        const endTotal = endH * 60 + endM;

        // Check Day
        // Note: settings.schedule.days might be [1, 2, 3, 4, 5]
        if (!settings.schedule.days.includes(currentDay)) return;

        // Check Time
        const inTime = currentTime >= startTotal && currentTime < endTotal;

        if (inTime && !settings.enabled) {
            // Force Enable
            settings.enabled = true;
            await chrome.storage.sync.set({ settings });
            notifyTabs(settings);
            console.log('Schedule: Enabled Learning Mode');
        }
        // We don't auto-disable for now to avoid disrupting user if they want to keep learning

    } catch (e) {
        console.error('Schedule check failed', e);
    }
}

function notifyTabs(settings) {
    chrome.tabs.query({ url: '*://*.youtube.com/*' }, (tabs) => {
        for (const tab of tabs) {
            chrome.tabs.sendMessage(tab.id, {
                action: 'settingsUpdated',
                settings
            }).catch(() => { });
        }
    });
}
