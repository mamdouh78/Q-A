/**
 * Unified, resilient Text-to-Speech helper for Web, Windows Electron, and Android Capacitor APK.
 *
 * Why speech often fails silently in apps/browsers:
 * 1. Android WebView frequently disables or ignores `window.speechSynthesis` -> solved via
 *    our native Capacitor plugin `NativeTts` registered in `MainActivity.java`.
 * 2. Chromium has a known bug where calling `speechSynthesis.cancel()` immediately followed
 *    synchronously by `.speak()` swallows the utterance -> solved via `resume()` + short delay.
 * 3. Missing matching voice or lazily-loaded `getVoices()` -> solved via smart voice selection
 *    and `voiceschanged` caching.
 */

export type SpeechLang = 'en' | 'ar';

export interface SpeakOptions {
  lang?: SpeechLang;
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (reason: 'unsupported' | 'failed') => void;
}

interface NativeTtsPlugin {
  speak(options: { text: string; lang: string; rate: number; pitch: number }): Promise<{ ok?: boolean }>;
  stop(): Promise<void>;
}

interface CapacitorBridge {
  isNativePlatform?: () => boolean;
  Plugins?: {
    NativeTts?: NativeTtsPlugin;
  };
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let pendingTimer: number | null = null;
let voicesInitDone = false;

function getNativeTts(): NativeTtsPlugin | null {
  try {
    const cap = (window as unknown as { Capacitor?: CapacitorBridge }).Capacitor;
    if (!cap || !cap.Plugins?.NativeTts) return null;
    if (typeof cap.isNativePlatform === 'function' && !cap.isNativePlatform()) return null;
    return cap.Plugins.NativeTts;
  } catch {
    return null;
  }
}

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    if (!voicesInitDone) {
      voicesInitDone = true;
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        try {
          cachedVoices = window.speechSynthesis.getVoices() || [];
        } catch {
          // ignore
        }
      });
    }
    const now = window.speechSynthesis.getVoices();
    if (now && now.length > 0) cachedVoices = now;
    return cachedVoices;
  } catch {
    return [];
  }
}

function pickBestVoice(voices: SpeechSynthesisVoice[], lang: SpeechLang): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const preferredPrefixes =
    lang === 'en'
      ? ['en-US', 'en-GB', 'en-AU', 'en']
      : ['ar-EG', 'ar-SA', 'ar-AE', 'ar'];

  for (const prefix of preferredPrefixes) {
    const exact = voices.find((v) => v.lang.toLowerCase().startsWith(prefix.toLowerCase()) && v.localService);
    if (exact) return exact;
    const anyMatch = voices.find((v) => v.lang.toLowerCase().startsWith(prefix.toLowerCase()));
    if (anyMatch) return anyMatch;
  }
  return null;
}

export function isSpeechAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  if (getNativeTts()) return true;
  return 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined';
}

export function stopAllSpeech(): void {
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  const native = getNativeTts();
  if (native) {
    native.stop().catch(() => {});
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

/**
 * Plays a short spoken text reliably across Android APK, Windows Electron, and browsers.
 * Returns `true` if a speech backend was invoked, `false` if unsupported.
 */
export function speakSmart(text: string, options: SpeakOptions = {}): boolean {
  const clean = (text || '').trim();
  if (!clean || typeof window === 'undefined') return false;

  const lang: SpeechLang = options.lang || 'en';
  const rate = options.rate ?? (lang === 'en' ? 0.92 : 0.92);
  const pitch = options.pitch ?? 1.0;

  // Layer 1: Native Android TextToSpeech plugin (works offline inside APK!)
  const native = getNativeTts();
  if (native) {
    options.onStart?.();
    native
      .speak({
        text: clean,
        lang: lang === 'en' ? 'en-US' : 'ar-EG',
        rate,
        pitch,
      })
      .then(() => {
        options.onEnd?.();
      })
      .catch(() => {
        // Fallback to WebView speechSynthesis just in case
        const ok = speakViaWebApi(clean, lang, rate, pitch, options);
        if (!ok) options.onError?.('failed');
      });
    return true;
  }

  // Layer 2: Browser / Electron Web Speech API
  return speakViaWebApi(clean, lang, rate, pitch, options);
}

function speakViaWebApi(
  text: string,
  lang: SpeechLang,
  rate: number,
  pitch: number,
  options: SpeakOptions,
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onError?.('unsupported');
    return false;
  }

  try {
    if (pendingTimer !== null) {
      window.clearTimeout(pendingTimer);
      pendingTimer = null;
    }

    const synth = window.speechSynthesis;
    synth.cancel();
    synth.resume?.();

    const doSpeak = () => {
      try {
        const utter = new SpeechSynthesisUtterance(text);
        const voices = loadVoices();
        const chosen = pickBestVoice(voices, lang);
        if (chosen) {
          utter.voice = chosen;
          utter.lang = chosen.lang;
        } else {
          utter.lang = lang === 'en' ? 'en-US' : 'ar-EG';
        }
        utter.rate = rate;
        utter.pitch = pitch;
        utter.volume = 1;

        utter.onstart = () => options.onStart?.();
        utter.onend = () => options.onEnd?.();
        utter.onerror = (ev) => {
          // Ignore intentional cancellations when switching words quickly
          const errName = (ev as SpeechSynthesisErrorEvent)?.error;
          if (errName === 'canceled' || errName === 'interrupted') {
            options.onEnd?.();
            return;
          }
          options.onError?.('failed');
        };

        options.onStart?.();
        synth.speak(utter);
        synth.resume?.();
      } catch {
        options.onError?.('failed');
      }
    };

    // Short delay works around Chrome/Edge dropping speak() right after cancel()
    pendingTimer = window.setTimeout(() => {
      pendingTimer = null;
      doSpeak();
    }, 45);

    return true;
  } catch {
    options.onError?.('failed');
    return false;
  }
}

// Pre-warm voices lazily when module loads in browser
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
}

export function detectSpeechLang(text: string): SpeechLang {
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  const arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;
  return latin > arabic * 1.4 && latin > 5 ? 'en' : 'ar';
}

export function readQuestionAloud(
  q: {
    prompt: string;
    type: string;
    options?: string[];
  },
  rate = 0.9,
): boolean {
  const lang = detectSpeechLang(q.prompt);
  const parts: string[] = [q.prompt];
  if (q.type === 'mcq' && Array.isArray(q.options) && q.options.length > 0) {
    if (lang === 'en') {
      q.options.forEach((opt, i) => parts.push(`Option ${i + 1}: ${opt}`));
    } else {
      const arNums = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'];
      parts.push('الاختيارات:');
      q.options.forEach((opt, i) => parts.push(`${arNums[i] || i + 1}: ${opt}`));
    }
  } else if (q.type === 'true_false') {
    parts.push(lang === 'en' ? 'True or false?' : 'صح أم خطأ؟');
  }
  return speakSmart(parts.join('. '), { lang, rate });
}
