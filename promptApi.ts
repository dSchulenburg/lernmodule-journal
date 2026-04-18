import { pickFallbackPrompt } from './fallbackPrompts';
import type { JournalContext } from './types';

export const DEFAULT_TIMEOUT_MS = 1500;

export interface PromptRequest {
  moduleId: string;
  sectionId: string;
  context: JournalContext;
}

export interface PromptResult {
  prompt: string;
  source: 'server' | 'fallback';
}

export interface FetchOptions {
  baseUrl?: string;
  timeoutMs?: number;
  recentPrompts?: readonly string[];
}

export async function fetchMikroPrompt(
  req: PromptRequest,
  opts: FetchOptions = {}
): Promise<PromptResult> {
  const baseUrl = opts.baseUrl ?? '/api/journal';
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);

  try {
    const resp = await fetch(`${baseUrl}/prompt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) throw new Error(`server ${resp.status}`);
    const data = await resp.json();
    if (typeof data.prompt !== 'string' || !data.prompt) throw new Error('no prompt');
    return { prompt: data.prompt, source: 'server' };
  } catch {
    clearTimeout(timer);
    return {
      prompt: pickFallbackPrompt(opts.recentPrompts ?? []),
      source: 'fallback',
    };
  }
}
