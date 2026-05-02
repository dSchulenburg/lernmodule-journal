# @lernmodule/journal

> Voice-first Lerntagebuch für Lernmodul-Trainer.

Mikro-Reflexion direkt nach Abschnitts-Abschluss, Voice-First (mit Tipp-Fallback), Local-First (localStorage + IndexedDB), KI-gestützte Wochensynthese im Dashboard.

Verwendet in: [Buchführungstrainer](https://lernmodule.dirk-schulenburg.net/buchfuehrung/), [Mathe-Portal](https://lernmodule.dirk-schulenburg.net/mathe-portal/).

## Installation

```bash
npm install github:dSchulenburg/lernmodule-journal#v0.1.0
```

oder per Tag-Pinning in `package.json`:

```json
{
  "dependencies": {
    "@lernmodule/journal": "github:dSchulenburg/lernmodule-journal#v0.1.0"
  }
}
```

## Module

| Subpath | Inhalt |
|---------|--------|
| `@lernmodule/journal/types` | TS-Types: `JournalEntry`, `Cluster`, `WeeklyReview`, `JournalSettings` |
| `@lernmodule/journal/store` | localStorage-Wrapper mit ISO-Wochen-Indizierung |
| `@lernmodule/journal/MikroCard` | React-Komponente: Voice-First-Overlay |
| `@lernmodule/journal/speechRecognition` | Browser-SpeechRecognition + Fallback-Detection |
| `@lernmodule/journal/promptApi` | Claude-Prompt-Fetch (1.5s Timeout, AbortController) |
| `@lernmodule/journal/synthesisApi` | Wochensynthese-Client |
| `@lernmodule/journal/fallbackPrompts` | Statische Prompt-Library als Fallback |
| `@lernmodule/journal/indexedDBAudio` | Audio-Blob-Persistenz via idb-keyval |

## Datenmodell

```ts
interface JournalEntry {
  id: string;              // crypto.randomUUID()
  timestamp: number;
  moduleId: string;        // 'buchfuehrung' | 'mathe-portal' | ...
  sectionId: string;       // 'level-3' / 'topic-10-wahrscheinlichkeit'
  context: { concepts: string[]; character?: string };
  prompt: string;
  modality: 'voice' | 'text' | 'skip';
  transcript?: string;
  audioBlobId?: string;    // IndexedDB-Key
  moodColor?: 0 | 1 | 2 | 3 | 4;
  durationMs?: number;
}
```

## Integration in einen Trainer

Trigger das Event nach einem Lernabschnitt:

```ts
window.dispatchEvent(new CustomEvent('journal:section-complete', {
  detail: {
    moduleId: 'mathe-portal',
    sectionId: `topic-${topicId}`,
    concepts: [exercise.type],
    character: 'mia'
  }
}));
```

Mounte eine MikroCard-Komponente, die das Event abhört. Beispiel-Implementierung siehe Buchführungstrainer.

## Backend (für Wochensynthese)

`promptApi` und `synthesisApi` rufen ein Express-Backend an, das wiederum Anthropic Claude nutzt. Default-URL: `https://dashboard.dirk-schulenburg.net/api/journal`. Über `VITE_DASHBOARD_API_BASE` überschreibbar.

## Lizenz

MIT — siehe [LICENSE](LICENSE).
