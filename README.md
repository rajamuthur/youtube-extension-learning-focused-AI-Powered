# YouTube Learning Firewall + AI

A robust Chrome Extension that transforms YouTube into a distraction-free learning environment. It uses strict keyword filtering, channel whitelisting, and optional AI analysis to block entertainment content while allowing educational videos.

## Features

- **Strict Mode Firewall**: Blocks ALL videos by default unless they match your "Allowed Keywords" or come from "Whitelisted Channels".
- **AI-Powered Filtering**: (Optional) Uses Google Gemini, OpenAI, or Groq to contextually analyze video titles and descriptions for high-accuracy filtering.
- **Custom Whitelist**: Always allow specific channels (e.g., "Veritasium", "FreeCodeCamp") regardless of keywords.
- **Scheduled Learning**: Automatically enable the firewall only during specific days and hours (e.g., Mon-Fri, 9 AM - 5 PM).
- **Shorts & Playlist Filtering**: effectively filters Shorts shelves, search results, and playlist items.

---

## Installation

1.  Clone or download this repository.
2.  Open Chrome and navigate to `chrome://extensions/`.
3.  Enable **Developer mode** (top right).
4.  Click **Load unpacked**.
5.  Select the `youtubelearningfirewall` folder.

---

## User Workflows

### 1. Setting Up Strict Firewall Mode (Custom Only)
By default, the extension comes with a pre-filled list of educational keywords. To create a strict, custom environment:

1.  Click the extension icon and select **"Advanced Settings"**.
2.  In the **Allowed Keywords** section, check **"Select All"** and click **"Delete Selected"**.
3.  Do the same for **Blocked Keywords**.
4.  Add *only* the specific topics you want to see (e.g., "coding", "physics", "song").
    *   *Note: If you add "song", videos with "song" in the title will appear.*
5.  (Optional) Add specific veto words to **Blocked Keywords** (e.g., "job").
    *   *Result: A video titled "Job interview song" will be BLOCKED because "job" is in the blocked list, overriding the allowed "song" keyword.*
6.  Click **"Save All Settings"**.
    *   *Your lists will persist exactly as you saved them. Defaults will NOT auto-load.*

### 2. Using AI Filtering
To improve accuracy beyond simple keywords:

1.  Go to **Advanced Settings**.
2.  Enable **AI-Powered Filtering**.
3.  Select your provider (e.g., **Google Gemini**).
4.  Enter your **API Key** (Get one from [Google AI Studio](https://aistudio.google.com/)).
5.  Enter a **Model Name** (e.g., `gemini-pro`).
6.  Click **"Verify"** to test the key.
7.  Click **"Save All Settings"**.

### 3. Restoring Defaults
If you want to reset the extension to its original factory settings:
1.  Go to **Advanced Settings**.
2.  Scroll to the bottom.
3.  Click the gray **"Restore Defaults"** button.
4.  Confirm the dialog.

---

## Technical Walkthrough

### Core Files

- **`manifest.json`**: The extension configuration. Defines permissions (`storage`, `scripting`, `alarms`), host permissions (`*.youtube.com`), and background scripts.
- **`content.js`**: The main script injected into YouTube.
    - Observes DOM changes using `DOMHandler`.
    - Extracts metadata (title, channel) from video elements.
    - Calls `Classifier` or `AIFilter` to decide if a video should be shown.
    - Hides non-educational videos via CSS.
- **`background.js`**: Runs in the background. form the service worker.
    - Handles the **Schedule** logic (checking time/day via `chrome.alarms`).
    - managing communication between popup/options and content scripts.
- **`storage.js`**: Manages `chrome.storage.sync`.
    - Handles saving/loading settings.
    - **Crucial Logic**: Checks `defaultsLoaded` flag. If false, loads defaults. If true, respects user's empty lists.
- **`dom-handler.js`**: Handles the messy parts of YouTube's DOM.
    - Contains CSS selectors for Videos, Shorts, Playlists, and Search Results.
    - Includes logic to extract titles from new YouTube layouts (e.g., `.yt-core-attributed-string`).
- **`classifier.js`**: The local ranking engine.
    - Scores videos based on weighted keywords.
    - `+100` for Allowed Keywords.
    - `-1000` for Blocked Keywords (Immediate Veto).
    - `-50` Baseline (Default Block strategy).
- **`ai-filter.js`**: Interface for LLM APIs.
    - Constructs prompts: *"Analyze this video title/description. Is it educational? JSON boolean response."*
    - Caches results to reduce API calls and latency.

### How AI Integration Works
The `AIFilter` class (`ai-filter.js`) sends video metadata to the selected LLM.

**Prompt Strategy**:
> "Analyze the following video metadata and determine if it is educational content suitable for a learning environment.
> Title: {title}
> Channel: {channel}
> Respond ONLY with valid JSON..."

This allows the extension to understand nuance that keywords miss (e.g., discerning "Python programming tutorial" vs "Python snake attack").

---

## Troubleshooting

- **"Videos aren't blocking!"**: Check if the extension is **Enabled** in the popup. Also check if the video channel is in your **Whitelist**.
- **"My lists keep resetting!"**: Update the extension. We fixed a bug in versions `>1.0.2` where empty lists caused defaults to reload. Now, empty lists are respected.
- **"Shorts aren't filtering"**: YouTube changes their HTML often. Ensure you are using the latest version of `dom-handler.js` which targets `.yt-core-attributed-string`.


### Demo
![alt text](image.png)
![alt text](image-1.png)
![alt text](image-2.png)
![alt text](image-3.png)
![alt text](image-4.png)
![alt text](image-5.png)
![alt text](image-6.png)