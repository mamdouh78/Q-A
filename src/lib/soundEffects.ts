const SOUND_MUTE_KEY = 'alidrisi_sound_muted_v1';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!sharedCtx) sharedCtx = new AudioCtx();
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function isSoundMuted(): boolean {
  try {
    return localStorage.getItem(SOUND_MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(SOUND_MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage quota errors
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + startOffset + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

/** Gentle rising chime for correct answers. */
export function playCorrectSound(): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.14, 0.12, 'triangle'); // C5
  playTone(ctx, 659.25, 0.09, 0.2, 0.12, 'triangle'); // E5
}

/** Soft low nudge for wrong answers (never harsh). */
export function playWrongSound(): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 293.66, 0, 0.16, 0.09, 'sine'); // D4
  playTone(ctx, 246.94, 0.11, 0.22, 0.08, 'sine'); // B3
}

/** Bright mini-fanfare for streaks, completed labs, or high exam scores. */
export function playCelebrationSound(): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.14, 0.11, 'triangle'); // C5
  playTone(ctx, 659.25, 0.1, 0.14, 0.11, 'triangle'); // E5
  playTone(ctx, 783.99, 0.2, 0.16, 0.12, 'triangle'); // G5
  playTone(ctx, 1046.5, 0.31, 0.34, 0.13, 'triangle'); // C6
}

/** Subtle tick warning for the last 10 seconds of a Speed Challenge. */
export function playTickSound(): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 880, 0, 0.045, 0.045, 'sine');
}
