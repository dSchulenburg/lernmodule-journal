// @ts-nocheck -- shared React-Quelle ohne eigenes react (peer der Module).
// Konsumierende Module bundeln ihr eigenes React via Vite; tsc pruefen wir hier
// nicht, um React-18/19-Versionskonflikte ueber alle Consumer zu vermeiden.
import { useState, useRef, type CSSProperties } from 'react';
import type { JournalContext, JournalEntry } from './types';
import { createRecognizer, isSpeechRecognitionSupported } from './speechRecognition';

export interface MikroCardProps {
  prompt: string;
  moduleId: string;
  sectionId: string;
  context: JournalContext;
  onSave: (entry: JournalEntry) => void;
  onSkip: () => void;
}

type Mode = 'idle' | 'recording' | 'typing' | 'saved';

export function MikroCard(props: MikroCardProps) {
  const [mode, setMode] = useState<Mode>('idle');
  const [text, setText] = useState('');
  const recRef = useRef<ReturnType<typeof createRecognizer>>(null);
  const startTimeRef = useRef(0);
  const userStoppedRef = useRef(false);
  const restartCountRef = useRef(0);
  const watchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gotAnyTextRef = useRef(false);

  const makeEntry = (
    modality: 'voice' | 'text',
    transcript: string,
    audioBlobId?: string,
  ): JournalEntry => ({
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    moduleId: props.moduleId,
    sectionId: props.sectionId,
    context: props.context,
    prompt: props.prompt,
    modality,
    transcript,
    audioBlobId,
    durationMs: modality === 'voice' ? Date.now() - startTimeRef.current : undefined,
  });

  const startVoice = () => {
    const rec = createRecognizer({ lang: 'de-DE' });
    if (!rec) { setMode('typing'); return; }
    recRef.current = rec;
    userStoppedRef.current = false;
    restartCountRef.current = 0;
    gotAnyTextRef.current = false;
    let accumulated = '';

    // Watchdog: if no speech-text arrives within 4 s, the recognition
    // API is likely blocked (Brave's shields, corporate firewall,
    // offline mode). Bail out to text input so the user isn't stuck.
    if (watchdogRef.current) clearTimeout(watchdogRef.current);
    watchdogRef.current = setTimeout(() => {
      if (!gotAnyTextRef.current && !userStoppedRef.current) {
        try { rec.stop(); } catch { /* noop */ }
        setMode('typing');
      }
    }, 4000);

    rec.onFinal((t) => { gotAnyTextRef.current = true; accumulated += t; setText(accumulated); });
    rec.onInterim((t) => { gotAnyTextRef.current = true; setText(accumulated + t); });
    rec.onError(() => {
      if (watchdogRef.current) clearTimeout(watchdogRef.current);
      setMode('typing');
    });
    rec.onEnd(() => {
      if (watchdogRef.current) clearTimeout(watchdogRef.current);
      // Three cases:
      // 1. User explicitly clicked "fertig" → save what we have.
      // 2. Content exists (silence-timeout after speaking) → save.
      // 3. End fired almost immediately after start with no content —
      //    Chrome/Edge quirk: the browser ends the initial session
      //    once the permission prompt is answered. Retry up to 2×
      //    before falling back to idle state so the user can re-try
      //    (instead of the card closing silently).
      if (userStoppedRef.current || accumulated.trim()) {
        finishWithSave(makeEntry('voice', accumulated.trim()));
        return;
      }
      const elapsed = Date.now() - startTimeRef.current;
      if (elapsed < 800 && restartCountRef.current < 2) {
        restartCountRef.current++;
        startTimeRef.current = Date.now();
        try { rec.start(); } catch { setMode('typing'); }
        return;
      }
      // Voice never produced audio: the browser keeps ending the session
      // immediately (no error event) — speech service unreachable, an
      // already-granted permission that still aborts the first session, or a
      // flaky mic. Do NOT dead-end to 'idle' (same state → re-clicking just
      // loops). Fall back to typing so the reflection can always be written —
      // identical graceful degradation to the watchdog and onError paths.
      setMode('typing');
    });

    startTimeRef.current = Date.now();
    rec.start();
    setMode('recording');
  };

  const stopVoice = () => {
    userStoppedRef.current = true;
    recRef.current?.stop();
  };

  // Show a brief inline "Gespeichert" confirmation before handing the entry
  // to the parent (which closes the card). Without it the card vanishes on
  // save and the reflection is only visible later in the dashboard journal —
  // learners in the live test weren't sure it had been saved.
  const finishWithSave = (entry: JournalEntry) => {
    setMode('saved');
    setTimeout(() => props.onSave(entry), 1400);
  };

  const submitText = () => {
    const trimmed = text.trim();
    if (!trimmed) { props.onSkip(); return; }
    finishWithSave(makeEntry('text', trimmed));
  };

  return (
    <div role="dialog" aria-label="Mikro-Reflexion" style={styles.overlay}>
      <div style={styles.card}>
        <div style={styles.eyebrow}>Abschnitt geschafft ✨</div>
        <div style={styles.prompt}>{props.prompt}</div>

        {mode === 'idle' && (
          <>
            <button
              aria-label="Klicken zum Aufnehmen"
              style={styles.micButton}
              onClick={startVoice}
              onMouseDown={(e) => e.preventDefault()}
              disabled={!isSpeechRecognitionSupported()}
            >
              🎙️
            </button>
            <div style={styles.hint}>Klick zum Aufnehmen</div>
            <div style={styles.secondaryRow}>
              <button style={styles.linkish} onClick={() => setMode('typing')}>lieber tippen</button>
              <span style={styles.dot}>·</span>
              <button style={styles.linkish} onClick={props.onSkip}>jetzt nicht</button>
            </div>
          </>
        )}

        {mode === 'recording' && (
          <>
            <div style={styles.liveText}>{text || 'Sprich los — wenn du fertig bist, klick unten.'}</div>
            <button style={styles.stopButton} onClick={stopVoice}>fertig</button>
          </>
        )}

        {mode === 'typing' && (
          <>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              style={styles.textarea}
              autoFocus
            />
            <div style={styles.secondaryRow}>
              <button style={styles.primary} onClick={submitText}>absenden</button>
              <span style={styles.dot}>·</span>
              <button style={styles.linkish} onClick={props.onSkip}>jetzt nicht</button>
            </div>
          </>
        )}

        {mode === 'saved' && (
          <div style={styles.savedWrap} role="status" aria-live="polite">
            <style>{'@keyframes journalSavedPop{0%{transform:scale(0.4);opacity:0}60%{transform:scale(1.12)}100%{transform:scale(1);opacity:1}}'}</style>
            <div style={styles.savedCheck} aria-hidden="true">✓</div>
            <div style={styles.savedLabel}>Gespeichert</div>
            <div style={styles.savedHint}>Im Dashboard unter „Tagebuch“ sichtbar</div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 },
  card: { background: 'linear-gradient(135deg,#1a1a2e,#16213e)', color: '#e8e8e8', padding: 32, borderRadius: 16, maxWidth: 420, width: '90%', textAlign: 'center' },
  eyebrow: { fontSize: 12, opacity: 0.6, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 16 },
  prompt: { fontSize: 18, lineHeight: 1.4, marginBottom: 28 },
  micButton: { width: 88, height: 88, borderRadius: '50%', background: 'radial-gradient(circle,#d4af37,#8b7217)', border: 'none', fontSize: 36, cursor: 'pointer', boxShadow: '0 0 40px rgba(212,175,55,0.4)', userSelect: 'none', WebkitUserSelect: 'none' },
  stopButton: { marginTop: 20, padding: '10px 24px', borderRadius: 8, background: '#d4af37', color: '#1a1a2e', border: 'none', fontSize: 14, cursor: 'pointer' },
  hint: { fontSize: 11, opacity: 0.7, marginTop: 10 },
  secondaryRow: { marginTop: 20, display: 'flex', gap: 8, justifyContent: 'center', fontSize: 13 },
  linkish: { background: 'none', border: 'none', color: '#e8e8e8', borderBottom: '1px dotted rgba(255,255,255,0.4)', cursor: 'pointer', padding: 0 },
  primary: { background: '#d4af37', color: '#1a1a2e', border: 'none', padding: '6px 16px', borderRadius: 6, cursor: 'pointer' },
  dot: { opacity: 0.4 },
  liveText: { minHeight: 60, fontSize: 14, fontStyle: 'italic', opacity: 0.9, padding: '10px 14px', background: 'rgba(255,255,255,0.05)', borderRadius: 8, textAlign: 'left' },
  textarea: { width: '100%', padding: 10, borderRadius: 8, background: 'rgba(255,255,255,0.05)', color: '#e8e8e8', border: '1px solid rgba(255,255,255,0.2)', fontFamily: 'inherit', fontSize: 14 },
  savedWrap: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '8px 0 4px' },
  savedCheck: { width: 72, height: 72, borderRadius: '50%', background: 'radial-gradient(circle,#d4af37,#8b7217)', color: '#1a1a2e', fontSize: 38, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 32px rgba(212,175,55,0.45)', animation: 'journalSavedPop 380ms ease-out' },
  savedLabel: { fontSize: 17, fontWeight: 600, color: '#d4af37' },
  savedHint: { fontSize: 12, opacity: 0.6 },
};
