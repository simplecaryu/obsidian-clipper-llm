(() => {
  if (window.__obsidianClipperContentLoaded) return;
  window.__obsidianClipperContentLoaded = true;
  const hostname = window.location.hostname.toLowerCase();

  const toMarkdown = (pairs) =>
    pairs
      .filter((p) => p && p.text)
      .map((p) => `**${p.role}:**\n${p.text.trim()}`)
      .join("\n\n");

  function extractChatGPT() {
    const turns = [];
    document.querySelectorAll('[data-message-author-role]').forEach((node) => {
      const role = node.getAttribute('data-message-author-role') || 'message';
      const text = node.innerText?.trim();
      if (text) turns.push({ role, text });
    });
    return toMarkdown(turns);
  }

  function extractClaude() {
    const turns = [];
    document.querySelectorAll('[data-testid="user-message"], [data-testid="assistant-message"]').forEach((node) => {
      const role = node.getAttribute('data-testid')?.includes('user') ? 'user' : 'assistant';
      const text = node.innerText?.trim();
      if (text) turns.push({ role, text });
    });
    if (!turns.length) {
      document.querySelectorAll('main [class*="message"], main article').forEach((node) => {
        const text = node.innerText?.trim();
        if (text) turns.push({ role: 'message', text });
      });
    }
    return toMarkdown(turns);
  }

  function extractGemini() {
    const turns = [];
    document.querySelectorAll('user-query, model-response, [data-test-id="conversation-turn"]').forEach((node) => {
      const tag = node.tagName.toLowerCase();
      const role = tag.includes('user') ? 'user' : tag.includes('model') ? 'assistant' : 'message';
      const text = node.innerText?.trim();
      if (text) turns.push({ role, text });
    });
    return toMarkdown(turns);
  }

  function extractDeepSeek() {
    const turns = [];
    document.querySelectorAll('[class*="message"], [class*="chat-item"]').forEach((node) => {
      const cls = node.className || '';
      const role = /user/i.test(cls) ? 'user' : /assistant|bot/i.test(cls) ? 'assistant' : 'message';
      const text = node.innerText?.trim();
      if (text) turns.push({ role, text });
    });
    return toMarkdown(turns);
  }

  function extractGrok() {
    const turns = [];
    document.querySelectorAll('[data-testid="conversation-item"], article').forEach((node) => {
      const text = node.innerText?.trim();
      if (!text) return;
      const role = /grok/i.test(text.slice(0, 40)) ? 'assistant' : 'user';
      turns.push({ role, text });
    });
    return toMarkdown(turns);
  }

  const SITE_EXTRACTORS = {
    'chat.openai.com': extractChatGPT,
    'chatgpt.com': extractChatGPT,
    'claude.ai': extractClaude,
    'gemini.google.com': extractGemini,
    'chat.deepseek.com': extractDeepSeek,
    'x.com': extractGrok
  };

  function extractReadability(maxChars) {
    if (typeof Readability !== 'function') return '';
    try {
      const doc = document.cloneNode(true);
      const parsed = new Readability(doc).parse();
      if (parsed?.textContent) return parsed.textContent.slice(0, maxChars);
    } catch (_err) {
      return '';
    }
    return '';
  }

  function extractBody(maxChars) {
    return (document.body?.innerText || '').trim().slice(0, maxChars);
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== 'EXTRACT_PAGE') return;

    const maxChars = Number.isFinite(message.maxChars) ? message.maxChars : 30000;
    const selection = window.getSelection?.().toString().trim() || '';

    let text = '';
    let method = '';

    if (selection) {
      text = selection.slice(0, maxChars);
      method = 'selection';
    } else {
      const extractor = SITE_EXTRACTORS[hostname];
      if (extractor) {
        text = (extractor() || '').slice(0, maxChars);
        method = text ? `site:${hostname}` : '';
      }

      if (!text) {
        text = extractReadability(maxChars);
        method = text ? 'readability' : '';
      }

      if (!text) {
        text = extractBody(maxChars);
        method = 'body';
      }
    }

    sendResponse({
      ok: Boolean(text),
      title: document.title || 'Untitled',
      url: location.href,
      text,
      method
    });
    return true;
  });
})();
