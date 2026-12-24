import { speakSmart } from './speech';

const SOUND_MUTE_KEY = 'alidrisi_sound_muted_v1';

let sharedCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;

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

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

export function isSoundMuted(): boolean {
  try {
    return localStorage.getItem(SOUND_MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export const SOUND_MUTE_EVENT = 'alidrisi-sound-mute-changed';

export function setSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(SOUND_MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage quota errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<boolean>(SOUND_MUTE_EVENT, { detail: muted }));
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

function playClapBurst(
  ctx: AudioContext,
  buffer: AudioBuffer,
  startOffset: number,
  volume: number,
  centerFreq: number,
): void {
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(centerFreq, ctx.currentTime + startOffset);
  filter.Q.setValueAtTime(1.4, ctx.currentTime + startOffset);

  const gain = ctx.createGain();
  const t = ctx.currentTime + startOffset;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  source.start(t, Math.random() * 0.08, 0.11);
  source.stop(t + 0.12);
}

/** Synthesized warm applause clapping crowd effect (100% offline, instant). */
export function playApplauseSound(durationSeconds = 2.0): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const buffer = getNoiseBuffer(ctx);
    const totalClaps = Math.max(12, Math.round(durationSeconds * 22));
    for (let i = 0; i < totalClaps; i += 1) {
      const progress = i / totalClaps;
      // Natural swell in then gentle fade out
      const envelope = progress < 0.18 ? progress / 0.18 : 1 - (progress - 0.18) / 0.92;
      const offset = progress * durationSeconds + (Math.random() - 0.5) * 0.07;
      const vol = Math.max(0.02, Math.min(0.14, 0.085 * envelope * (0.65 + Math.random() * 0.6)));
      const freq = 950 + Math.random() * 1450;
      playClapBurst(ctx, buffer, Math.max(0, offset), vol, freq);
    }
  } catch {
    // ignore Web Audio issues cleanly
  }
}

/** Gentle rising chime for correct answers. */
export function playCorrectSound(): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.14, 0.12, 'triangle'); // C5
  playTone(ctx, 659.25, 0.09, 0.2, 0.12, 'triangle'); // E5
  playTone(ctx, 783.99, 0.17, 0.24, 0.11, 'triangle'); // G5
}

/** Soft low nudge for wrong answers (never harsh). */
export function playWrongSound(): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 293.66, 0, 0.16, 0.09, 'sine'); // D4
  playTone(ctx, 246.94, 0.11, 0.22, 0.08, 'sine'); // B3
}

/** Bright mini-fanfare + joyful applause for streaks, completed labs, or high exam scores. */
export function playCelebrationSound(withApplause = true): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.14, 0.11, 'triangle'); // C5
  playTone(ctx, 659.25, 0.1, 0.14, 0.11, 'triangle'); // E5
  playTone(ctx, 783.99, 0.2, 0.16, 0.12, 'triangle'); // G5
  playTone(ctx, 1046.5, 0.31, 0.36, 0.14, 'triangle'); // C6
  playTone(ctx, 783.99, 0.44, 0.14, 0.09, 'sine'); // harmonic sparkle
  playTone(ctx, 1318.5, 0.48, 0.36, 0.1, 'triangle'); // E6 sparkle
  if (withApplause) {
    playApplauseSound(2.2);
  }
}

const MINI_PRAISES = [
  'برافو يا بطل!',
  'أحسنت! إجابة صحيحة',
  'ممتاز! استمر',
  'رائع جداً!',
  'شاطر يا نجم!',
  'إجابة متفوقة!',
];

const BIG_PRAISES = [
  'ألف مبروك يا بطل! نتيجة رائعة!',
  'برافو! تصفيق حار لمجهودك الجميل!',
  'ممتاز جداً! فخورون بك!',
  'رائع يا نجم المستقبل!',
];

export function pickPraisePhrase(mode: 'mini' | 'big' = 'mini'): string {
  const list = mode === 'big' ? BIG_PRAISES : MINI_PRAISES;
  return list[Math.floor(Math.random() * list.length)];
}

/** Optional cheerful spoken encouragement when celebrating a finished exam or streak. */
export function speakEncouragement(phrase: string): void {
  if (isSoundMuted()) return;
  window.setTimeout(() => {
    speakSmart(phrase, { lang: 'ar', rate: 0.96, pitch: 1.08 });
  }, 260);
}

/** Subtle tick warning for the last 10 seconds of a Speed Challenge. */
export function playTickSound(): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 880, 0, 0.045, 0.045, 'sine');
}

/** Soft, crisp paper-turn rustle when flipping a page in the Study Book. */
export function playPageTurnSound(): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 420, 0, 0.04, 0.035, 'triangle');
  playTone(ctx, 630, 0.035, 0.05, 0.03, 'sine');
}
