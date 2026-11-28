export type Tone = 'ok' | 'warn' | 'bad' | 'neutral' | 'info';

const OK = ['up', 'ok', 'healthy', 'connected', 'ready', 'available', 'pass'];
const BAD = ['down', 'error', 'failed', 'unavailable', 'disconnected'];

/** Maps a raw backend status word to a visual tone. Unknown words stay neutral rather than implying success. */
export function toneFor(value: string | null | undefined): Tone {
  const v = (value ?? '').trim().toLowerCase();
  if (OK.includes(v)) return 'ok';
  if (BAD.includes(v)) return 'bad';
  return 'neutral';
}
