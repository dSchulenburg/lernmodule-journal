export type ModalityType = 'voice' | 'text' | 'skip';
export type MoodColor = 0 | 1 | 2 | 3 | 4;

export interface JournalContext {
  concepts: string[];
  character?: string;
}

export interface JournalEntry {
  id: string;
  timestamp: number;
  moduleId: string;
  sectionId: string;
  context: JournalContext;
  prompt: string;
  modality: ModalityType;
  transcript?: string;
  audioBlobId?: string;
  moodColor?: MoodColor;
  durationMs?: number;
}

export interface Cluster {
  theme: string;
  count: number;
  sampleEntryIds: string[];
}

export interface WeeklyReview {
  weekIso: string;
  generatedAt: number;
  narrative: string;
  clusters: Cluster[];
  patternNote: string;
}

export interface JournalSettings {
  enabled: boolean;
  swarmOptedIn: boolean;
  swarmAnonId?: string;
  lastWeekReviewed?: string;
}

export const DEFAULT_SETTINGS: JournalSettings = {
  enabled: true,
  swarmOptedIn: false,
};
