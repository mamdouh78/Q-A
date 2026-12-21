import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import {
  APP_VERSION,
  GITHUB_LATEST_API_URL,
  GITHUB_RAW_VERSION_URL,
  GITHUB_RELEASES_LIST_URL,
  GITHUB_RELEASES_URL,
  type AppVersionInfo,
  compareVersions,
} from '../lib/version';

export type UpdateCheckStatus = 'idle' | 'checking' | 'up_to_date' | 'update_found' | 'offline' | 'error';

export interface AppUpdateState {
  currentVersion: string;
  swUpdateReady: boolean;
  remoteUpdateAvailable: boolean;
  latestVersion: string | null;
  releaseNotes: string | null;
  releaseUrl: string;
  checking: boolean;
  status: UpdateCheckStatus;
  checkForUpdates: () => Promise<void>;
  applySwUpdate: () => Promise<void>;
  dismissBanner: () => void;
  bannerVisible: boolean;
}

export function useAppUpdate(): AppUpdateState {
  const [swUpdateReady, setSwUpdateReady] = useState(false);
  const [remoteUpdateAvailable, setRemoteUpdateAvailable] = useState(false);
  const [latestVersion, setLatestVersion] = useState<string | null>(null);
  const [releaseNotes, setReleaseNotes] = useState<string | null>(null);
  const [releaseUrl, setReleaseUrl] = useState<string>(GITHUB_RELEASES_URL);
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<UpdateCheckStatus>('idle');
  const [dismissed, setDismissed] = useState(false);

  const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const swRegRef = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (!import.meta.env.PROD) return;
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setSwUpdateReady(true);
          setStatus('update_found');
          setDismissed(false);
        },
        onRegisteredSW(_swUrl, registration) {
          swRegRef.current = registration ?? null;
          if (registration) {
            // Check for updates every 6 hours while the app remains open online
            window.setInterval(() => {
              if (navigator.onLine) {
                registration.update().catch(() => {});
              }
            }, 6 * 60 * 60 * 1000);
          }
        },
      });
      updateSwRef.current = updateSW;
    } catch {
      // ignore SW registration failures inside restricted environments
    }
  }, []);

  const checkForUpdates = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setStatus('offline');
      return;
    }

    setChecking(true);
    setStatus('checking');
    let foundUpdate = swUpdateReady;

    try {
      // 1. Trigger service worker update check (PWA / Web)
      if (swRegRef.current) {
        try {
          await swRegRef.current.update();
          if (swRegRef.current.waiting) {
            setSwUpdateReady(true);
            foundUpdate = true;
          }
        } catch {
          // continue to version.json & GitHub check
        }
      }

      // 2. Check live hosted /version.json
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const info = (await res.json()) as Partial<AppVersionInfo>;
          if (typeof info.version === 'string' && compareVersions(info.version, APP_VERSION) > 0) {
            setLatestVersion(info.version);
            setReleaseNotes(info.releaseNotes || null);
            setRemoteUpdateAvailable(true);
            foundUpdate = true;
          }
        }
      } catch {
        // ignore if offline or blocked
      }

      // 2b. Check GitHub main/public/version.json (works even before a GitHub Release tag exists)
      try {
        const rawRes = await fetch(`${GITHUB_RAW_VERSION_URL}?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (rawRes.ok) {
          const info = (await rawRes.json()) as Partial<AppVersionInfo>;
          if (typeof info.version === 'string' && compareVersions(info.version, APP_VERSION) > 0) {
            setLatestVersion(info.version);
            if (info.releaseNotes) setReleaseNotes(info.releaseNotes);
            setReleaseUrl(GITHUB_RELEASES_LIST_URL);
            setRemoteUpdateAvailable(true);
            foundUpdate = true;
          }
        }
      } catch {
        // ignore if offline or blocked
      }

      // 3. Check latest GitHub Release (for Android APK / Windows EXE updates)
      try {
        const ghRes = await fetch(GITHUB_LATEST_API_URL, {
          headers: { Accept: 'application/vnd.github+json' },
          cache: 'no-store',
        });
        if (ghRes.ok) {
          const rel = (await ghRes.json()) as {
            tag_name?: string;
            html_url?: string;
            body?: string;
          };
          if (rel.tag_name && compareVersions(rel.tag_name, APP_VERSION) > 0) {
            setLatestVersion(rel.tag_name.replace(/^v/i, ''));
            if (rel.html_url) setReleaseUrl(rel.html_url);
            if (rel.body) setReleaseNotes(rel.body.slice(0, 260));
            setRemoteUpdateAvailable(true);
            foundUpdate = true;
          }
        }
      } catch {
        // 404 when no release is published yet is normal
      }

      if (foundUpdate) {
        setStatus('update_found');
        setDismissed(false);
      } else {
        setStatus('up_to_date');
      }
    } catch {
      setStatus('error');
    } finally {
      setChecking(false);
    }
  }, [swUpdateReady]);

  // Silent automatic check once shortly after app boot when online
  useEffect(() => {
    if (typeof window === 'undefined' || !navigator.onLine) return;
    const timer = window.setTimeout(() => {
      checkForUpdates().catch(() => {});
    }, 3000);
    return () => window.clearTimeout(timer);
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applySwUpdate = useCallback(async () => {
    if (updateSwRef.current) {
      await updateSwRef.current(true);
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }, []);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
  }, []);

  return {
    currentVersion: APP_VERSION,
    swUpdateReady,
    remoteUpdateAvailable,
    latestVersion,
    releaseNotes,
    releaseUrl,
    checking,
    status,
    checkForUpdates,
    applySwUpdate,
    dismissBanner,
    bannerVisible: (swUpdateReady || remoteUpdateAvailable) && !dismissed,
  };
}
