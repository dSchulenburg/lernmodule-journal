export interface RecognizerOptions {
  lang?: string;
  continuous?: boolean;
  interimResults?: boolean;
}

export interface RecognizerHandle {
  start(): void;
  stop(): void;
  onInterim(cb: (text: string) => void): void;
  onFinal(cb: (text: string) => void): void;
  onError(cb: (err: string) => void): void;
  onEnd(cb: () => void): void;
}

type SRWindow = Window & {
  SpeechRecognition?: new () => unknown;
  webkitSpeechRecognition?: new () => unknown;
};

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as SRWindow;
  return !!(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function createRecognizer(opts: RecognizerOptions): RecognizerHandle | null {
  if (!isSpeechRecognitionSupported()) return null;
  const w = window as SRWindow;
  const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition)!;
  const rec = new Ctor() as {
    lang: string;
    continuous: boolean;
    interimResults: boolean;
    start(): void;
    stop(): void;
    onresult: ((e: SpeechRecognitionLikeEvent) => void) | null;
    onerror: ((e: { error?: string }) => void) | null;
    onend: (() => void) | null;
  };
  rec.lang = opts.lang ?? 'de-DE';
  rec.continuous = opts.continuous ?? true;
  rec.interimResults = opts.interimResults ?? true;

  const handlers = {
    interim: (_: string) => { /* noop */ },
    final: (_: string) => { /* noop */ },
    error: (_: string) => { /* noop */ },
    end: () => { /* noop */ },
  };

  rec.onresult = (e) => {
    let interim = '';
    let final = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (!r) continue;
      const alt = r[0];
      if (!alt) continue;
      if (r.isFinal) final += alt.transcript;
      else interim += alt.transcript;
    }
    if (interim) handlers.interim(interim);
    if (final) handlers.final(final);
  };
  rec.onerror = (e) => handlers.error(e.error ?? 'unknown');
  rec.onend = () => handlers.end();

  return {
    start() { rec.start(); },
    stop() { rec.stop(); },
    onInterim(cb) { handlers.interim = cb; },
    onFinal(cb) { handlers.final = cb; },
    onError(cb) { handlers.error = cb; },
    onEnd(cb) { handlers.end = cb; },
  };
}

interface SpeechRecognitionLikeEvent {
  resultIndex: number;
  results: {
    length: number;
    [i: number]: {
      isFinal: boolean;
      [i: number]: { transcript: string };
    };
  };
}
