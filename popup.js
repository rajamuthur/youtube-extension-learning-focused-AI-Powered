/**
 * Popup Logic
 */

document.addEventListener('DOMContentLoaded', async () => {
    const toggle = document.getElementById('enabledCheckbox');
    const mainToggleDiv = document.getElementById('mainToggle');
    const statusDisplay = document.getElementById('statusDisplay');
    const openOptionsBtn = document.getElementById('openOptions');
    const advancedSettingsLink = document.getElementById('advancedSettings');
    const aiFeatureItem = document.getElementById('aiFeatureItem');
    const blockedCard = document.getElementById('blockedCard');
    const historyModal = document.getElementById('historyModal');
    const closeHistory = document.getElementById('closeHistory');
    const historyList = document.getElementById('historyList');

    // Schedule Elements
    const scheduleEnabled = document.getElementById('scheduleEnabled');
    const scheduleControls = document.getElementById('scheduleControls');
    const startTimeIn = document.getElementById('startTime');
    const endTimeIn = document.getElementById('endTime');
    const daySelectContainer = document.getElementById('daySelectContainer');

    // Load Initial Settings
    const settings = await StorageManager.getSettings();

    // Initialize UI State
    updateUI(settings);
    initScheduleUI(settings);

    // --- Blocked History Logic ---
    blockedCard.addEventListener('click', async () => {
        historyModal.style.display = 'block';
        await loadHistory();
    });

    closeHistory.addEventListener('click', () => {
        historyModal.style.display = 'none';
    });

    async function loadHistory() {
        const data = await chrome.storage.local.get('blockedHistory');
        const history = data.blockedHistory || [];

        historyList.innerHTML = '';
        if (history.length === 0) {
            historyList.innerHTML = '<div style="color: #666; text-align: center; padding: 20px;">No blocked items recorded yet.</div>';
            return;
        }

        history.forEach(item => {
            const div = document.createElement('div');
            div.style.cssText = 'padding: 8px; border-bottom: 1px solid #333; margin-bottom: 4px;';

            const timeStr = new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            div.innerHTML = `
                <div style="color: var(--danger-color); font-weight: 500; margin-bottom: 2px;">${escapeHtml(item.title)}</div>
                <div style="display: flex; justify-content: space-between; color: #888; font-size: 11px;">
                   <span>${escapeHtml(item.channel || 'Unknown')}</span>
                   <span>${timeStr} - ${item.reason}</span>
                </div>
            `;
            historyList.appendChild(div);
        });
    }

    function escapeHtml(text) {
        if (!text) return '';
        return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }

    // --- Schedule Logic ---
    function initScheduleUI(settings) {
        const sched = settings.schedule || { enabled: false, startTime: '09:00', endTime: '17:00', days: [1, 2, 3, 4, 5] };

        scheduleEnabled.checked = sched.enabled;
        scheduleControls.style.display = sched.enabled ? 'block' : 'none';

        startTimeIn.value = sched.startTime;
        endTimeIn.value = sched.endTime;

        // Render Days
        const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
        daySelectContainer.innerHTML = '';
        days.forEach((label, idx) => {
            const dLabel = document.createElement('label');
            dLabel.style.cssText = `
                display: flex; align-items: center; justify-content: center;
                width: 20px; height: 20px; border-radius: 4px;
                background: ${sched.days.includes(idx) ? 'var(--primary-color)' : '#333'};
                color: ${sched.days.includes(idx) ? 'black' : '#888'};
                font-size: 10px; cursor: pointer; user-select: none;
            `;
            dLabel.textContent = label;
            dLabel.onclick = () => toggleDay(idx, dLabel);
            daySelectContainer.appendChild(dLabel);
        });

        // Listeners
        scheduleEnabled.addEventListener('change', async (e) => {
            sched.enabled = e.target.checked;
            scheduleControls.style.display = sched.enabled ? 'block' : 'none';
            await saveSchedule(sched);
        });

        startTimeIn.addEventListener('change', async (e) => {
            sched.startTime = e.target.value;
            await saveSchedule(sched);
        });

        endTimeIn.addEventListener('change', async (e) => {
            sched.endTime = e.target.value;
            await saveSchedule(sched);
        });
    }

    async function toggleDay(dayIndex, labelEl) {
        const settings = await StorageManager.getSettings();
        let days = settings.schedule.days || [];

        if (days.includes(dayIndex)) {
            days = days.filter(d => d !== dayIndex);
            labelEl.style.background = '#333';
            labelEl.style.color = '#888';
        } else {
            days.push(dayIndex);
            labelEl.style.background = 'var(--primary-color)';
            labelEl.style.color = 'black';
        }

        settings.schedule.days = days;
        await StorageManager.updateSettings({ schedule: settings.schedule });
    }

    async function saveSchedule(schedData) {
        const current = await StorageManager.getSettings();
        current.schedule = { ...current.schedule, ...schedData };
        await StorageManager.updateSettings({ schedule: current.schedule });

        // Notify user
        showNotification();

        // Notify Content Script to update immediately without reload
        chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
            if (tabs[0]) {
                chrome.tabs.sendMessage(tabs[0].id, {
                    action: 'settingsUpdated',
                    settings: current
                }).catch(() => { }); // Ignore if content script not ready
            }
        });
    }

    function showNotification() {
        const toast = document.getElementById('notificationToast');
        if (toast) {
            toast.style.opacity = '1';
            setTimeout(() => {
                toast.style.opacity = '0';
            }, 2000);
        }
    }

    // Event Listeners
    toggle.addEventListener('change', async (e) => {
        const enabled = e.target.checked;
        await StorageManager.updateSettings({ enabled });
        updateUI({ ...settings, enabled }); // Optimistic update

        // Animate status change
        triggerStatusAnimation(enabled);
    });

    // Toggle container click to toggle checkbox
    mainToggleDiv.addEventListener('click', (e) => {
        if (e.target !== toggle && e.target.className !== 'slider') {
            toggle.checked = !toggle.checked;
            toggle.dispatchEvent(new Event('change'));
        }
    });

    openOptionsBtn.addEventListener('click', () => {
        window.open(chrome.runtime.getURL('options.html'));
    });

    advancedSettingsLink.addEventListener('click', (e) => {
        e.preventDefault();
        window.open(chrome.runtime.getURL('options.html'));
    });

    function updateUI(currentSettings) {
        toggle.checked = currentSettings.enabled;

        // Status Text
        if (currentSettings.enabled) {
            statusDisplay.textContent = 'Learning Mode Active';
            statusDisplay.className = 'status active';
        } else {
            statusDisplay.textContent = 'Learning Mode Disabled';
            statusDisplay.className = 'status inactive';
        }

        // Features
        if (currentSettings.aiEnabled) {
            aiFeatureItem.style.display = 'flex';
        } else {
            aiFeatureItem.style.display = 'none';
        }
    }

    // Update Stats
    async function updateStats() {
        const data = await chrome.storage.local.get('stats');
        console.log('Popup Stats Data:', data); // DEBUG
        const stats = data.stats || { blocked: 0, learningMinutes: 0 };
        const blockedCountEl = document.getElementById('blockedCount');
        const learningTimeEl = document.getElementById('learningTime');

        if (blockedCountEl) blockedCountEl.textContent = stats.blocked || 0;

        // Calculate hours/minutes
        const mins = stats.learningMinutes || 0;
        const hours = Math.floor(mins / 60);
        const displayTime = hours > 0 ? `${hours}h` : `${mins}m`;
        if (learningTimeEl) learningTimeEl.textContent = displayTime;
    }

    updateStats();
    setInterval(updateStats, 2000); // Poll for updates

    function triggerStatusAnimation(enabled) {
        statusDisplay.style.animation = 'none';
        statusDisplay.offsetHeight; /* trigger reflow */
        statusDisplay.style.animation = 'pulse 0.5s';
    }

    // Poll for updates (e.g. if background changes settings via schedule)
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'sync' && changes.settings) {
            updateUI(changes.settings.newValue);
        }
    });

});
