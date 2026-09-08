import type { JournalEntry, JournalSettings, WeeklyReview } from './types';
import { DEFAULT_SETTINGS } from './types';

const KEY_SETTINGS = 'journal:settings';
const KEY_ENTRIES = (moduleId: string) => `journal:entries:${moduleId}`;
const KEY_REVIEW = (weekIso: string) => `journal:weekly-review:${weekIso}`;
const KEY_MODULE_IDS = 'journal:module-ids';

export function isoWeek(d: Date): string {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const diff = date.getTime() - firstThursday.getTime();
  const week = 1 + Math.round(diff / (7 * 24 * 60 * 60 * 1000));
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export interface JournalStore {
  addEntry(entry: JournalEntry): void;
  getEntriesForModule(moduleId: string): JournalEntry[];
  getEntriesForWeek(weekIso: string): JournalEntry[];
  getSettings(): JournalSettings;
  updateSettings(patch: Partial<JournalSettings>): void;
  getWeeklyReview(weekIso: string): WeeklyReview | null;
  cacheWeeklyReview(review: WeeklyReview): void;
  isSkippedThisSession(moduleId: string, sectionId: string): boolean;
  markSkippedThisSession(moduleId: string, sectionId: string): void;
  /**
   * Gab es heute schon einen Eintrag zu diesem Abschnitt?
   *
   * Verhindert, dass die MikroCard beim zweiten Durchgang durch denselben
   * Abschnitt erneut aufpoppt. Anders als isSkippedThisSession ueberlebt das
   * einen Seitenwechsel -- es liest die gespeicherten Eintraege, nicht den
   * Sitzungszustand.
   *
   * Bis zum 08.09.2026 fehlte die Methode hier und mathe-portal hat sie sich
   * lokal nachgebaut. Zwei Fassungen derselben Regel laufen auseinander.
   */
  hasEntryForSectionToday(moduleId: string, sectionId: string): boolean;
}

interface Options {
  storage?: Storage;
}

export function createJournalStore(opts: Options = {}): JournalStore {
  const storage = opts.storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!storage) throw new Error('No storage available');
  const skipSet = new Set<string>();

  const readJson = <T>(key: string, fallback: T): T => {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    try { return JSON.parse(raw) as T; } catch { return fallback; }
  };

  const writeJson = (key: string, value: unknown) => {
    storage.setItem(key, JSON.stringify(value));
  };

  const listModuleIds = (): string[] => readJson<string[]>(KEY_MODULE_IDS, []);
  const trackModuleId = (moduleId: string) => {
    const ids = listModuleIds();
    if (!ids.includes(moduleId)) writeJson(KEY_MODULE_IDS, [...ids, moduleId]);
  };

  const api: JournalStore = {
    hasEntryForSectionToday(moduleId, sectionId) {
      const heute = new Date().toDateString();
      return readJson<JournalEntry[]>(KEY_ENTRIES(moduleId), []).some(
        (e) => e.sectionId === sectionId && new Date(e.timestamp).toDateString() === heute,
      );
    },

    addEntry(entry) {
      trackModuleId(entry.moduleId);
      const existing = readJson<JournalEntry[]>(KEY_ENTRIES(entry.moduleId), []);
      writeJson(KEY_ENTRIES(entry.moduleId), [...existing, entry]);
    },
    getEntriesForModule(moduleId) {
      return readJson<JournalEntry[]>(KEY_ENTRIES(moduleId), []);
    },
    getEntriesForWeek(weekIso) {
      const all: JournalEntry[] = [];
      for (const mid of listModuleIds()) {
        all.push(...readJson<JournalEntry[]>(KEY_ENTRIES(mid), []));
      }
      return all.filter(e => isoWeek(new Date(e.timestamp)) === weekIso);
    },
    getSettings() {
      return readJson<JournalSettings>(KEY_SETTINGS, DEFAULT_SETTINGS);
    },
    updateSettings(patch) {
      writeJson(KEY_SETTINGS, { ...api.getSettings(), ...patch });
    },
    getWeeklyReview(weekIso) {
      return readJson<WeeklyReview | null>(KEY_REVIEW(weekIso), null);
    },
    cacheWeeklyReview(review) {
      writeJson(KEY_REVIEW(review.weekIso), review);
    },
    isSkippedThisSession(moduleId, sectionId) {
      return skipSet.has(`${moduleId}:${sectionId}`);
    },
    markSkippedThisSession(moduleId, sectionId) {
      skipSet.add(`${moduleId}:${sectionId}`);
    },
  };

  return api;
}
