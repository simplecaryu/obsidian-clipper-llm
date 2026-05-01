# obsidian-clipper-llm

Chrome extension that summarizes any web page (including LLM chat sessions) with Claude Sonnet 4.6 via OpenRouter, then appends the summary to your Obsidian daily note.

Press `Alt+S` on any tab → optionally type a focus prompt → press Enter → the summary lands in today's daily note.

## How it works

```
[Alt+S] → popup → background SW
   ├─ extracts page (selection > site-specific chat extractor > Readability > body)
   ├─ POST openrouter.ai/api/v1/chat/completions  (Claude Sonnet 4.6)
   └─ POST 127.0.0.1/periodic/daily/  (Obsidian Local REST API plugin)
```

No build step, no bundler, no npm dependencies. Plain ES modules + the vendored Mozilla `Readability.js`.

## Requirements

- Chrome (or any Chromium browser supporting Manifest V3)
- [Obsidian](https://obsidian.md/) running on the same machine
- [Local REST API](https://github.com/coddingtonbear/obsidian-local-rest-api) community plugin (installed and enabled inside Obsidian)
- Obsidian's **Daily Notes** core plugin enabled, with a folder + date format configured
- An [OpenRouter](https://openrouter.ai/) API key with credit on `anthropic/claude-sonnet-4.6` (or any model you prefer)

## Install

1. Clone this repo:
   ```bash
   git clone https://github.com/simplecaryu/obsidian-clipper-llm.git
   ```
2. Open `chrome://extensions` → toggle **Developer mode** → click **Load unpacked** → select the cloned folder (the one that contains `manifest.json`).
3. Click the puzzle-piece icon → pin **Obsidian Clipper**.

## Configure

Open the extension's options page (right-click the icon → Options) and fill in:

| Field | Value |
|---|---|
| OpenRouter API Key | `sk-or-v1-...` |
| OpenRouter Model Slug | `anthropic/claude-sonnet-4.6` (default) |
| Obsidian Base URL | `http://127.0.0.1:27123` (HTTP) or `https://127.0.0.1:27124` (HTTPS) |
| Obsidian REST API Token | Bearer token from the Local REST API plugin settings |
| Daily Note Heading | `## Web Clips` (default) — clips are appended under this section |
| Max Page Chars | `30000` — page text is truncated to this length before sending to the LLM |

Click **Save**, then **Test Connection** — both lines should say OK.

> **Tip — HTTPS vs HTTP**: the Local REST API plugin uses a self-signed cert on its HTTPS port. Chrome's extension service worker often refuses self-signed certs even after you accept them in a tab. If `Alt+S` returns "Failed to fetch" over HTTPS but Test Connection passes, switch to the plugin's HTTP server (enable it in plugin settings) and use `http://127.0.0.1:27123`. Loopback HTTP is fine since the traffic never leaves your machine.

## Usage

- **Default summary**: open a page, press `Alt+S`, hit Enter on the empty textarea.
- **Focused summary**: press `Alt+S`, type something like `key takeaways only` or `extract action items` or `code snippets I should save`, press Enter.
- **Selection-only**: highlight text on the page first, then `Alt+S` + Enter — only the selection is sent to the LLM.
- **Chat sites**: ChatGPT, Claude.ai, Gemini, DeepSeek, and Grok have site-specific extractors that grab conversation turns instead of running Readability. The extracted markdown preserves user/assistant turns.

The popup shows status: `Extracting…` → `Summarizing…` → `Saved to YYYY-MM-DD.md`. If Obsidian is unreachable, a **Copy summary** button appears so the LLM output is never lost.

## Keyboard shortcut

Default: `Alt+S`. Rebind at `chrome://extensions/shortcuts`.

## Configuration storage

All settings live in `chrome.storage.local`. They never leave your browser except for:
- The page text + your focus prompt → sent to `openrouter.ai`
- The summary + page metadata → sent to your local Obsidian instance

No telemetry, no third-party servers other than OpenRouter.

## Troubleshooting

- **"Failed to fetch"** on Test Connection or `Alt+S` → most likely a self-signed cert issue with the HTTPS endpoint. Switch to HTTP (see Configure tip above).
- **HTTP 400 from Obsidian** → Daily Notes core plugin not enabled, or the configured date format produces an invalid path.
- **HTTP 401** → wrong Obsidian token. Reset it in plugin settings, paste new value into options.
- **OpenRouter 402** → out of credit on the chosen model.
- **Chat-site extractor returns nothing** → site DOM may have changed; selection-mode (highlight then `Alt+S`) always works as a fallback.
- **Popup closes before "Saved" appears** → Chrome popups close on focus loss. Work still completes in the background; the clip lands in Obsidian. Add `chrome.notifications` permission if you want a toast (TODO).

## Project layout

```
.
├── manifest.json              # MV3, Alt+S command, host permissions
├── src/
│   ├── background.js          # SW: extract → OpenRouter → Obsidian
│   ├── content.js             # injected; site-aware page extraction
│   ├── popup.{html,js,css}    # chat-style input on click/shortcut
│   ├── options.{html,js}      # settings + Test Connection
│   ├── lib/
│   │   ├── openrouter.js      # POST /api/v1/chat/completions
│   │   ├── obsidian.js        # POST /periodic/daily/
│   │   └── readability.js     # Mozilla Readability (Apache 2.0)
│   └── icons/                 # 16/32/48/128 PNGs
├── LICENSE                    # Apache 2.0
├── NOTICE                     # third-party attribution
└── README.md
```

## License

Apache License 2.0 — see [LICENSE](./LICENSE).

This project bundles Mozilla `Readability.js`, which is also Apache 2.0; see [NOTICE](./NOTICE) for attribution.
