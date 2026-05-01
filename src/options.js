const ids = [
  'openrouterApiKey',
  'openrouterModel',
  'obsidianBaseUrl',
  'obsidianToken',
  'dailyHeading',
  'maxPageChars'
];

const defaults = {
  openrouterModel: 'anthropic/claude-sonnet-4.6',
  obsidianBaseUrl: 'https://127.0.0.1:27124',
  dailyHeading: '## Web Clips',
  maxPageChars: 30000
};

const statusEl = document.getElementById('status');

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.style.color = isError ? '#b91c1c' : '#166534';
}

async function loadSettings() {
  const stored = await chrome.storage.local.get(ids);
  for (const id of ids) {
    const el = document.getElementById(id);
    const value = stored[id] ?? defaults[id] ?? '';
    el.value = value;
  }
}

async function saveSettings() {
  const payload = {};
  for (const id of ids) {
    const el = document.getElementById(id);
    payload[id] = id === 'maxPageChars' ? Number(el.value || 30000) : el.value;
  }
  await chrome.storage.local.set(payload);
  setStatus('Saved.');
}

async function probe(label, doFetch, hint) {
  try {
    const res = await doFetch();
    if (!res.ok) return `${label} FAIL (HTTP ${res.status})`;
    return `${label} OK`;
  } catch (err) {
    const msg = err?.message || String(err);
    return `${label} FAIL (${msg})${hint ? ` — ${hint}` : ''}`;
  }
}

async function testConnection() {
  const values = await chrome.storage.local.get(ids);
  const baseUrl = (values.obsidianBaseUrl || defaults.obsidianBaseUrl).replace(/\/+$/, '');

  const [routerLine, obsidianLine] = await Promise.all([
    probe(
      'OpenRouter',
      () => fetch('https://openrouter.ai/api/v1/models', {
        headers: { Authorization: `Bearer ${values.openrouterApiKey || ''}` }
      }),
      'check API key / network'
    ),
    probe(
      'Obsidian',
      () => fetch(baseUrl + '/', {
        headers: values.obsidianToken ? { Authorization: `Bearer ${values.obsidianToken}` } : {}
      }),
      baseUrl.startsWith('https://127.0.0.1')
        ? `open ${baseUrl}/ in a tab and accept the self-signed cert, or switch to http://127.0.0.1:27123`
        : 'is Obsidian running with the Local REST API plugin enabled?'
    )
  ]);

  const failed = routerLine.includes('FAIL') || obsidianLine.includes('FAIL');
  setStatus(`${routerLine}\n${obsidianLine}`, failed);
}

document.getElementById('saveBtn').addEventListener('click', saveSettings);
document.getElementById('testBtn').addEventListener('click', testConnection);
loadSettings();
