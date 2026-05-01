export async function chatCompletion({ apiKey, model, messages, maxTokens = 1500, extensionId }) {
  if (!apiKey) throw new Error('Missing OpenRouter API key');

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': `chrome-extension://${extensionId}`,
      'X-Title': 'Obsidian Clipper',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`OpenRouter error ${response.status}: ${text || response.statusText}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('OpenRouter returned no summary content');
  return content;
}

export async function testOpenRouter({ apiKey }) {
  if (!apiKey) throw new Error('Missing OpenRouter API key');
  const response = await fetch('https://openrouter.ai/api/v1/models', {
    headers: { Authorization: `Bearer ${apiKey}` }
  });
  if (!response.ok) throw new Error(`OpenRouter test failed: ${response.status}`);
  return response.json();
}
