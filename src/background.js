import { chatCompletion } from './lib/openrouter.js';
import { appendToDaily } from './lib/obsidian.js';

const DEFAULTS = {
  openrouterModel: 'anthropic/claude-sonnet-4.6',
  obsidianBaseUrl: 'https://127.0.0.1:27124',
  dailyHeading: '## Web Clips',
  maxPageChars: 30000,
  maxTokens: 1500
};

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

function timeStamp() {
  return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
}

function buildPrompt({ title, url, text, focusPrompt }) {
  const system = [
    'You summarize web content for Obsidian daily notes.',
    'Output concise markdown with bullet points.',
    'Keep crucial details and notable quotes.',
    'Include actionable items when present.'
  ].join(' ');

  const focusLine = focusPrompt?.trim()
    ? `Focus the summary on: ${focusPrompt.trim()}`
    : 'Summarize the page generally.';

  const user = `Title: ${title}\nURL: ${url}\n\n${focusLine}\n\nContent:\n${text}`;
  return [
    { role: 'system', content: system },
    { role: 'user', content: user }
  ];
}

async function getSettings() {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULTS).concat(['openrouterApiKey', 'obsidianToken']));
  return { ...DEFAULTS, ...stored };
}

async function ensureContent(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['src/lib/readability.js']
  });
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['src/content.js']
  });
}

async function sendExtraction(tabId, maxChars) {
  const result = await chrome.tabs.sendMessage(tabId, { type: 'EXTRACT_PAGE', maxChars });
  if (!result?.ok || !result?.text) throw new Error('Could not extract page content');
  return result;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'SUMMARIZE_AND_SAVE') return;

  (async () => {
    const settings = await getSettings();
    if (!settings.openrouterApiKey) throw new Error('Open options to set OpenRouter API key.');
    if (!settings.obsidianToken) throw new Error('Open options to set Obsidian API token.');

    await ensureContent(message.tabId);
    const extracted = await sendExtraction(message.tabId, settings.maxPageChars);

    const messages = buildPrompt({
      title: extracted.title,
      url: extracted.url,
      text: extracted.text,
      focusPrompt: message.focusPrompt || ''
    });

    const summary = await chatCompletion({
      apiKey: settings.openrouterApiKey,
      model: settings.openrouterModel,
      messages,
      maxTokens: settings.maxTokens,
      extensionId: chrome.runtime.id
    });

    const focus = (message.focusPrompt || '').trim();
    const note = [
      settings.dailyHeading,
      `### [${extracted.title}](${extracted.url}) - ${timeStamp()}`,
      focus ? `*Focus: ${focus}*` : '',
      '',
      summary,
      '',
      '---',
      ''
    ].filter((line, idx) => line !== '' || idx > 1).join('\n');

    try {
      await appendToDaily({
        baseUrl: settings.obsidianBaseUrl,
        token: settings.obsidianToken,
        markdown: note
      });
    } catch (error) {
      return {
        ok: false,
        error: error.message || String(error),
        summary,
        obsidianFailed: true
      };
    }

    return {
      ok: true,
      summary,
      dateFile: `${todayStamp()}.md`
    };
  })()
    .then((result) => sendResponse(result))
    .catch((error) => sendResponse({ ok: false, error: error.message || String(error) }));

  return true;
});
