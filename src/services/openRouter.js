/**
 * OpenRouter integration: 8 curated best models + live metadata sync from OpenRouter's public catalog.
 * API key is stored locally in the user's browser (or optional VITE_OPENROUTER_API_KEY env var).
 */

const KEY_STORAGE = 'nexora.openrouter.apiKey';
const MODEL_STORAGE = 'nexora.openrouter.model';
const MODELS_URL = 'https://openrouter.ai/api/v1/models';
const CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

export const BEST_OPENROUTER_MODELS = [
  {
    id: 'meta-llama/llama-3.3-70b-instruct:free',
    name: 'Llama 3.3 70B',
    provider: 'Meta',
    tier: 'Free',
    tagline: 'Best free all-round intelligence analyst',
    contextLength: 131072,
  },
  {
    id: 'deepseek/deepseek-chat-v3-0324:free',
    name: 'DeepSeek V3',
    provider: 'DeepSeek',
    tier: 'Free',
    tagline: 'Deep technical & vulnerability reasoning',
    contextLength: 163840,
  },
  {
    id: 'mistralai/mistral-small-3.1-24b-instruct:free',
    name: 'Mistral Small 3.1',
    provider: 'Mistral',
    tier: 'Free',
    tagline: 'Fast, crisp executive briefings',
    contextLength: 128000,
  },
  {
    id: 'google/gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    provider: 'Google',
    tier: 'Fast Pro',
    tagline: 'Ultra-fast multi-domain synthesis',
    contextLength: 1000000,
  },
  {
    id: 'openai/gpt-4o-mini',
    name: 'GPT-4o Mini',
    provider: 'OpenAI',
    tier: 'Fast Pro',
    tagline: 'Reliable, clear plain-English Q&A',
    contextLength: 128000,
  },
  {
    id: 'anthropic/claude-3.5-sonnet',
    name: 'Claude 3.5 Sonnet',
    provider: 'Anthropic',
    tier: 'Flagship',
    tagline: 'Client-ready executive reports & clarity',
    contextLength: 200000,
  },
  {
    id: 'qwen/qwen-2.5-72b-instruct',
    name: 'Qwen 2.5 72B',
    provider: 'Alibaba',
    tier: 'Pro',
    tagline: 'Strong structured tables & bilingual replies',
    contextLength: 131072,
  },
  {
    id: 'x-ai/grok-3-mini-beta',
    name: 'Grok 3 Mini',
    provider: 'xAI',
    tier: 'Fast Pro',
    tagline: 'Sharp real-time trend commentary',
    contextLength: 131072,
  },
];

let cachedCatalog = null;

export function getSavedApiKey() {
  try {
    const local = localStorage.getItem(KEY_STORAGE)?.trim();
    if (local) return local;
  } catch {
    // ignore storage errors
  }
  return (import.meta.env.VITE_OPENROUTER_API_KEY || '').trim();
}

export function saveApiKey(key) {
  try {
    const clean = (key || '').trim();
    if (clean) localStorage.setItem(KEY_STORAGE, clean);
    else localStorage.removeItem(KEY_STORAGE);
  } catch {
    // ignore storage errors
  }
}

export function getSavedModel() {
  try {
    const stored = localStorage.getItem(MODEL_STORAGE);
    if (stored && BEST_OPENROUTER_MODELS.some((m) => m.id === stored)) return stored;
  } catch {
    // ignore
  }
  return BEST_OPENROUTER_MODELS[0].id;
}

export function saveModel(modelId) {
  try {
    localStorage.setItem(MODEL_STORAGE, modelId);
  } catch {
    // ignore
  }
}

/**
 * Fetches live model metadata from OpenRouter's public directory (no key required)
 * and enriches our 8 curated best models with live context windows and availability.
 */
export async function fetchOpenRouterBestModels() {
  if (cachedCatalog) return cachedCatalog;
  try {
    const res = await fetch(MODELS_URL, { headers: { Accept: 'application/json' } });
    if (!res.ok) return BEST_OPENROUTER_MODELS;
    const json = await res.json();
    const byId = new Map((json.data || []).map((m) => [m.id, m]));
    cachedCatalog = BEST_OPENROUTER_MODELS.map((model) => {
      const live = byId.get(model.id) || byId.get(model.id.replace(':free', ''));
      if (!live) return { ...model, liveVerified: false };
      return {
        ...model,
        contextLength: live.context_length || model.contextLength,
        liveVerified: true,
        promptPrice: live.pricing?.prompt ?? null,
      };
    });
    return cachedCatalog;
  } catch {
    return BEST_OPENROUTER_MODELS;
  }
}

/** Sends a chat completion request to OpenRouter using the selected model and user's API key. */
export async function chatWithOpenRouter({ apiKey, model, systemPrompt, messages }) {
  const key = (apiKey || getSavedApiKey()).trim();
  if (!key) {
    throw new Error('NO_API_KEY');
  }

  const payload = {
    model: model || getSavedModel(),
    temperature: 0.35,
    max_tokens: 900,
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages.slice(-10).map((m) => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      })),
    ],
  };

  const res = await fetch(CHAT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://nexora.local',
      'X-Title': 'NEXORA Intelligence',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    let detail = `AI provider HTTP ${res.status}`;
    try {
      const errJson = await res.json();
      detail = errJson?.error?.message || detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }

  const data = await res.json();
  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error('AI model returned an empty response.');

  return {
    content: reply,
    model: data.model || payload.model,
    usage: data.usage || null,
  };
}
