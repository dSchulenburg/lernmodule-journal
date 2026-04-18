import type { Cluster } from './types';

export interface SynthesisInputEntry {
  ts: number;
  moduleId: string;
  sectionId: string;
  prompt: string;
  text: string;
  moodColor?: number;
}

export interface SynthesisResult {
  narrative: string;
  clusters: Cluster[];
  patternNote: string;
}

export async function fetchWeeklySynthesis(
  entries: SynthesisInputEntry[],
  opts: { baseUrl?: string } = {},
): Promise<SynthesisResult> {
  const baseUrl = opts.baseUrl ?? '/api/journal';
  const resp = await fetch(`${baseUrl}/weekly-synthesis`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ entries }),
  });
  if (!resp.ok) throw new Error(`synthesis failed: ${resp.status}`);
  const data = await resp.json();
  return data as SynthesisResult;
}
