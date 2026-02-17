/**
 * Options Page Logic
 */

document.addEventListener('DOMContentLoaded', async () => {
    // Elements
    const els = {
        optEnabled: document.getElementById('optEnabled'),
        aiEnabled: document.getElementById('aiEnabled'),
        aiProvider: document.getElementById('aiProvider'),
        aiModel: document.getElementById('aiModel'),
        aiApiKey: document.getElementById('aiApiKey'),
        verifyApiBtn: document.getElementById('verifyApiBtn'),
        apiStatus: document.getElementById('apiStatus'),
        scheduleEnabled: document.getElementById('scheduleEnabled'),
        startTime: document.getElementById('startTime'),
        endTime: document.getElementById('endTime'),
        dayCheckboxes: document.querySelectorAll('.day-checkbox'),
        whitelistContainer: document.getElementById('whitelistContainer'),
        newWhitelistItem: document.getElementById('newWhitelistItem'),
        addWhitelistBtn: document.getElementById('addWhitelistBtn'),

        eduKeywordsContainer: document.getElementById('eduKeywordsContainer'),
        newEduKeyword: document.getElementById('newEduKeyword'),
        addEduBtn: document.getElementById('addEduBtn'),
        eduSelectAll: document.getElementById('eduSelectAll'),
        eduDeleteBtn: document.getElementById('eduDeleteBtn'),

        entKeywordsContainer: document.getElementById('entKeywordsContainer'),
        newEntKeyword: document.getElementById('newEntKeyword'),
        addEntBtn: document.getElementById('addEntBtn'),
        entSelectAll: document.getElementById('entSelectAll'),
        entDeleteBtn: document.getElementById('entDeleteBtn'),

        saveAll: document.getElementById('saveAll'),
        restoreDefaults: document.getElementById('restoreDefaults'),
        saveNotification: document.getElementById('saveNotification')
    };

    // State
    let settings = await StorageManager.getSettings();
    const aiFilter = new AIFilter(); // For verification
    let isAiVerified = false;

    // Initialize UI
    loadSettingsToUI();

    // --- Handlers ---

    // Invalidate verification on any change to AI settings
    const invalidateAiVerification = () => {
        if (isAiVerified) {
            isAiVerified = false;
            showApiStatus('Changed - Please Verify', false);
        }
    };

    els.aiProvider.addEventListener('change', invalidateAiVerification);
    els.aiApiKey.addEventListener('input', invalidateAiVerification);
    els.aiModel.addEventListener('input', invalidateAiVerification);

    // Verify API Key
    els.verifyApiBtn.addEventListener('click', async () => {
        const provider = els.aiProvider.value;
        const key = els.aiApiKey?.value.trim() || '';
        const model = els.aiModel?.value.trim() || '';

        if (!key) {
            showApiStatus('Please enter a key', false);
            return;
        }

        showApiStatus('Verifying...', null, true); // Loading state

        // Configure filter temporarily for verification
        aiFilter.configure({
            aiProvider: provider,
            aiApiKey: key,
            aiModel: model,
            aiEnabled: true
        });

        const isValid = await aiFilter.verifyKey(provider, key);

        if (isValid) {
            showApiStatus('Verified! Ready to Save.', true);
            isAiVerified = true;
        } else {
            showApiStatus('Invalid API Key ❌', false);
            isAiVerified = false;
        }
    });

    // ... (Item Adding Logic and Bulk Actions remain same) ...

    // --- Item Adding Logic ---

    function addItem(inputEl, settingKey, renderFn) {
        const val = inputEl.value.trim().toLowerCase();
        if (val) {
            if (!settings[settingKey]) settings[settingKey] = [];
            if (!settings[settingKey].includes(val)) {
                settings[settingKey].unshift(val); // Add to TOP
                renderFn();
                inputEl.value = '';
            }
        }
    }

    // Bulk Actions Setup
    function setupBulkActions(selectAllEl, deleteBtnEl, containerEl, settingKey, renderFn) {
        if (!selectAllEl || !deleteBtnEl) return;

        selectAllEl.addEventListener('change', (e) => {
            const checked = e.target.checked;
            containerEl.querySelectorAll('.item-checkbox').forEach(cb => {
                cb.checked = checked;
            });
        });

        deleteBtnEl.addEventListener('click', () => {
            const checkedBoxes = containerEl.querySelectorAll('.item-checkbox:checked');
            if (checkedBoxes.length === 0) return;

            if (!confirm(`Delete ${checkedBoxes.length} items?`)) return;

            const valuesToDelete = Array.from(checkedBoxes).map(cb => cb.value);
            settings[settingKey] = settings[settingKey].filter(item => !valuesToDelete.includes(item));

            renderFn();
            selectAllEl.checked = false;
        });
    }

    setupBulkActions(els.eduSelectAll, els.eduDeleteBtn, els.eduKeywordsContainer, 'educationalKeywords', renderKeywords);
    setupBulkActions(els.entSelectAll, els.entDeleteBtn, els.entKeywordsContainer, 'entertainmentKeywords', renderKeywords);

    // Add Whitelist Item
    els.addWhitelistBtn.addEventListener('click', () => {
        addItem(els.newWhitelistItem, 'customWhitelist', renderWhitelist);
    });

    // Add Educational Keyword
    els.addEduBtn.addEventListener('click', () => {
        addItem(els.newEduKeyword, 'educationalKeywords', renderKeywords);
    });

    // Add Entertainment Keyword
    els.addEntBtn.addEventListener('click', () => {
        addItem(els.newEntKeyword, 'entertainmentKeywords', renderKeywords);
    });

    // Enter Key Shortcuts
    els.newWhitelistItem.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') els.addWhitelistBtn.click();
    });
    els.newEduKeyword.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') els.addEduBtn.click();
    });
    els.newEntKeyword.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') els.addEntBtn.click();
    });

    // Save All
    els.saveAll.addEventListener('click', async () => {
        // Validation: Check empty lists
        if (settings.educationalKeywords.length === 0 && !settings.customWhitelist.length) {
            if (!confirm("You have no Allowed Keywords (Topics) and no Whitelisted Channels. ALL videos will be blocked. Is this intended?")) {
                return;
            }
        }

        // Validation: AI Configuration
        const isAiEnabled = els.aiEnabled.checked;
        const aiApiKeyVal = els.aiApiKey?.value.trim() || '';
        const aiModelVal = els.aiModel?.value.trim() || '';

        if (isAiEnabled) {
            if (!aiApiKeyVal) {
                alert("AI Filtering is enabled. Please enter a valid API Key.");
                return;
            }
            if (!aiModelVal) {
                alert("AI Filtering is enabled. Please enter a Model Name.");
                return;
            }

            // STRICT VERIFICATION CHECK
            if (!isAiVerified) {
                alert("Please click 'Verify' to validate your API settings before saving.");
                return;
            }
        }

        // Gather values
        const newSettings = {
            enabled: els.optEnabled.checked,
            aiEnabled: isAiEnabled,
            aiProvider: els.aiProvider.value,
            // If AI is disabled, we make fields optional/empty as requested? 
            // Or just save what is there. User said "no need to retain... make it optional".
            // We'll save whatever is in the box, but if it's empty and disabled, that's fine.
            aiModel: aiModelVal,
            aiApiKey: aiApiKeyVal,
            schedule: {
                enabled: els.scheduleEnabled.checked,
                startTime: els.startTime.value,
                endTime: els.endTime.value,
                days: Array.from(els.dayCheckboxes)
                    .filter(cb => cb.checked)
                    .map(cb => parseInt(cb.value))
            },
            customWhitelist: settings.customWhitelist,
            educationalKeywords: settings.educationalKeywords,
            entertainmentKeywords: settings.entertainmentKeywords
        };

        await StorageManager.updateSettings(newSettings);
        settings = newSettings; // Update local state

        showSaveNotification();
    });

    // Restore Defaults
    els.restoreDefaults.addEventListener('click', async () => {
        if (confirm("Are you sure you want to reset all settings to default values? This cannot be undone.")) {
            const defaults = CONFIG.DEFAULT_SETTINGS;
            settings = JSON.parse(JSON.stringify(defaults)); // Deep clone

            // Also reset defaultsLoaded so it treats it as fresh
            await chrome.storage.sync.set({ defaultsLoaded: false });

            loadSettingsToUI();
            // Don't auto-save, let user review? Or just save? 
            // Usually restore defaults implies saving.
            await StorageManager.updateSettings(settings);
            showSaveNotification();
        }
    });

    // ...

    function loadSettingsToUI() {
        els.optEnabled.checked = settings.enabled;

        // AI
        els.aiEnabled.checked = settings.aiEnabled;
        els.aiEnabled.disabled = false; // Always enable the toggle for user interaction
        els.aiProvider.value = settings.aiProvider || 'gemini';
        els.aiModel.value = settings.aiModel || ''; // Ensure model is loaded
        els.aiApiKey.value = settings.aiApiKey || '';

        // Initial visual indicator if key exists
        if (settings.aiApiKey && settings.aiEnabled) {
            // Assume valid if it was saved and enabled
            isAiVerified = true;
            showApiStatus('Saved & Verified', true, true);
        } else if (settings.aiApiKey) {
            // Saved but not enabled? Treat as valid for now, but user can verify
            isAiVerified = true;
            showApiStatus('Key saved locally', true, true);
        }

        // Schedule
        if (settings.schedule) {
            // ... (rest of function)
            els.scheduleEnabled.checked = settings.schedule.enabled;
            els.startTime.value = settings.schedule.startTime || '09:00';
            els.endTime.value = settings.schedule.endTime || '17:00';

            const days = settings.schedule.days || [];
            els.dayCheckboxes.forEach(cb => {
                cb.checked = days.includes(parseInt(cb.value));
            });
        }

        // Load Defaults if lists are empty - REMOVED AUTO-RESTORE
        // We now respect empty lists as valid user choices (Strict Mode)

        if (!settings.educationalKeywords) settings.educationalKeywords = [];
        if (!settings.entertainmentKeywords) settings.entertainmentKeywords = [];

        renderWhitelist();
        renderKeywords();
    }

    function renderWhitelist() {
        renderList(settings.customWhitelist, els.whitelistContainer, 'whitelist');
    }

    function renderKeywords() {
        renderList(settings.educationalKeywords, els.eduKeywordsContainer, 'edu');
        renderList(settings.entertainmentKeywords, els.entKeywordsContainer, 'ent');
    }

    function renderList(list, container, type) {
        container.innerHTML = '';
        const items = list || [];

        if (items.length === 0) {
            container.innerHTML = '<div style="color: #666; font-style: italic; padding: 10px;">No items</div>';
            return;
        }

        items.forEach(item => {
            const div = document.createElement('div');
            div.className = 'list-item';

            // Checkbox for bulk actions (only for keywords)
            let checkboxHtml = '';
            if (type === 'edu' || type === 'ent') {
                checkboxHtml = `<input type="checkbox" class="item-checkbox" value="${item}" style="width: auto; margin-right: 10px;">`;
            }

            div.innerHTML = `
                <div style="display: flex; align-items: center;">
                    ${checkboxHtml}
                    <span>${item}</span>
                </div>
                <span class="remove-btn" data-type="${type}" data-val="${item}">×</span>
            `;
            container.appendChild(div);
        });

        // Delegated event for remove
        container.querySelectorAll('.remove-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const val = e.target.getAttribute('data-val');
                const t = e.target.getAttribute('data-type');

                if (t === 'whitelist') {
                    settings.customWhitelist = settings.customWhitelist.filter(x => x !== val);
                    renderWhitelist();
                } else if (t === 'edu') {
                    settings.educationalKeywords = settings.educationalKeywords.filter(x => x !== val);
                    renderKeywords();
                } else if (t === 'ent') {
                    settings.entertainmentKeywords = settings.entertainmentKeywords.filter(x => x !== val);
                    renderKeywords();
                }
            });
        });
    }

    function showApiStatus(msg, isSuccess, isLoading = false) {
        els.apiStatus.textContent = msg;
        if (isLoading) {
            els.apiStatus.className = 'verify-status'; // Neutral
        } else {
            els.apiStatus.className = isSuccess ? 'verify-status verify-success' : 'verify-status verify-error';
        }
    }

    function showSaveNotification() {
        els.saveNotification.style.display = 'block';
        els.saveNotification.style.animation = 'fadeIn 0.5s';
        setTimeout(() => {
            els.saveNotification.style.display = 'none';
        }, 2000);
    }

});
