import { createStore, set, get, del, keys } from 'idb-keyval';

const store = createStore('journal-audio-db', 'audio');

function uuid(): string {
  return 'audio-' + crypto.randomUUID();
}

export async function saveAudioBlob(blob: Blob): Promise<string> {
  const id = uuid();
  await set(id, blob, store);
  return id;
}

export async function getAudioBlob(id: string): Promise<Blob | null> {
  const raw = await get(id, store);
  if (raw == null) return null;
  if (raw instanceof Blob) return raw;
  return new Blob([raw as BlobPart]);
}

export async function deleteAudioBlob(id: string): Promise<void> {
  await del(id, store);
}

export async function listAudioIds(): Promise<string[]> {
  return (await keys(store)) as string[];
}

export async function cleanupOldAudios(maxAgeDays = 90): Promise<number> {
  const cutoff = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;
  const all = await listAudioIds();
  let removed = 0;
  for (const id of all) {
    const blob = await get(id, store);
    const lm = blob && (blob as unknown as { lastModified?: number }).lastModified;
    if (lm && lm < cutoff) {
      await del(id, store);
      removed++;
    }
  }
  return removed;
}
