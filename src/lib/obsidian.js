function trimSlash(value) {
  return value.replace(/\/+$/, '');
}

export async function appendToDaily({ baseUrl, token, markdown }) {
  if (!baseUrl) throw new Error('Missing Obsidian base URL');
  if (!token) throw new Error('Missing Obsidian API token');

  const url = `${trimSlash(baseUrl)}/periodic/daily/`;
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'text/markdown'
      },
      body: markdown
    });
  } catch (err) {
    throw new Error(`POST ${url} failed at transport: ${err?.message || err}. Possible causes: Daily Notes core plugin disabled, wrong port (HTTP vs HTTPS), self-signed cert not accepted in this profile.`);
  }

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`POST ${url} → ${response.status}: ${text || response.statusText}`);
  }

  return true;
}

export async function testObsidian({ baseUrl, token }) {
  if (!baseUrl) throw new Error('Missing Obsidian base URL');
  const response = await fetch(trimSlash(baseUrl) + '/', {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  if (!response.ok) throw new Error(`Obsidian test failed: ${response.status}`);
  return response.text();
}
