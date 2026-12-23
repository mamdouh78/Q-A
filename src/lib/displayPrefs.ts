export type DeviceFitMode = 'auto' | 'mobile' | 'desktop';
export type ReadingTheme = 'light' | 'warm' | 'dark';
export type FontScale = 'normal' | 'large' | 'xlarge';
export type ReligionTrack = 'both' | 'islam' | 'christian';

export interface DisplayPrefs {
  deviceFit: DeviceFitMode;
  theme: ReadingTheme;
  fontScale: FontScale;
  religionTrack: ReligionTrack;
}

const STORAGE_KEY = 'alidrisi_display_prefs_v1';

export const DEFAULT_DISPLAY_PREFS: DisplayPrefs = {
  deviceFit: 'auto',
  theme: 'light',
  fontScale: 'normal',
  religionTrack: 'both',
};

export function loadDisplayPrefs(): DisplayPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DISPLAY_PREFS };
    const parsed = JSON.parse(raw) as Partial<DisplayPrefs>;
    const deviceFit: DeviceFitMode =
      parsed.deviceFit === 'mobile' || parsed.deviceFit === 'desktop' ? parsed.deviceFit : 'auto';
    const theme: ReadingTheme =
      parsed.theme === 'warm' || parsed.theme === 'dark' ? parsed.theme : 'light';
    const fontScale: FontScale =
      parsed.fontScale === 'large' || parsed.fontScale === 'xlarge' ? parsed.fontScale : 'normal';
    const religionTrack: ReligionTrack =
      parsed.religionTrack === 'islam' || parsed.religionTrack === 'christian'
        ? parsed.religionTrack
        : 'both';
    return { deviceFit, theme, fontScale, religionTrack };
  } catch {
    return { ...DEFAULT_DISPLAY_PREFS };
  }
}

export function saveDisplayPrefs(prefs: DisplayPrefs): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function applyDisplayPrefs(prefs: DisplayPrefs): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.deviceFit = prefs.deviceFit;
  root.dataset.readingTheme = prefs.theme;
  root.dataset.fontScale = prefs.fontScale;
  root.dataset.religionTrack = prefs.religionTrack;
}
