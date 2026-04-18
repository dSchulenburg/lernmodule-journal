export const FALLBACK_PROMPTS: readonly string[] = [
  'Welche Idee hat dich überrascht?',
  'Wo warst du kurz davor, den Faden zu verlieren?',
  'Was würdest du jetzt einer Freundin erklären?',
  'Welche Frage bleibt offen?',
  'Was hast du heute anders verstanden als gestern?',
  'Wo warst du am meisten konzentriert?',
  'Welches Wort aus dem Abschnitt ist dir im Kopf geblieben?',
  'Was war die leichteste Stelle — und warum eigentlich?',
  'Welcher Moment würde dir morgen fehlen, wenn du ihn vergessen hättest?',
  'Wenn du nur eine Sache behalten dürftest — welche?',
  'Wann hast du dich heute klug gefühlt?',
  'Was war eigentlich nicht logisch, obwohl die Regel es behauptet?',
];

export function pickFallbackPrompt(recent: readonly string[]): string {
  const available = FALLBACK_PROMPTS.filter(p => !recent.includes(p));
  const pool = available.length > 0 ? available : FALLBACK_PROMPTS;
  return pool[Math.floor(Math.random() * pool.length)]!;
}
