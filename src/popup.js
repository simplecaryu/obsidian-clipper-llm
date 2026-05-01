const promptEl = document.getElementById('focusPrompt');
const submitBtn = document.getElementById('submitBtn');
const copyBtn = document.getElementById('copyBtn');
const statusEl = document.getElementById('status');

let lastSummary = '';

function setStatus(text, cls = '') {
  statusEl.textContent = text;
  statusEl.className = cls;
}

async function summarize() {
  copyBtn.classList.add('hidden');
  setStatus('Extracting...');

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    setStatus('No active tab found.', 'err');
    return;
  }

  const focusPrompt = promptEl.value;
  const summarizingTimer = setTimeout(() => setStatus('Summarizing...'), 250);

  const response = await chrome.runtime.sendMessage({
    type: 'SUMMARIZE_AND_SAVE',
    tabId: tab.id,
    focusPrompt
  });
  clearTimeout(summarizingTimer);

  if (!response?.ok) {
    if (response?.summary) {
      lastSummary = response.summary;
    }
    setStatus(response?.error || 'Unknown error.', 'err');
    if (response?.obsidianFailed && lastSummary) {
      copyBtn.classList.remove('hidden');
    }
    return;
  }

  lastSummary = response.summary || '';
  setStatus(`Saved to ${response.dateFile}`, 'ok');
}

submitBtn.addEventListener('click', summarize);
copyBtn.addEventListener('click', async () => {
  if (!lastSummary) return;
  await navigator.clipboard.writeText(lastSummary);
  setStatus('Summary copied to clipboard.', 'ok');
});

promptEl.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  if (event.shiftKey) return;
  event.preventDefault();
  summarize();
});

promptEl.focus();
