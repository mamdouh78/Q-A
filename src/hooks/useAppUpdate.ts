import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import {
  APP_VERSION,
  DIRECT_APK_DOWNLOAD_URL,
  DIRECT_EXE_PORTABLE_URL,
  DIRECT_EXE_SETUP_URL,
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
  directDownloadUrl: string;
  apkDownloadUrl: string;
  exeDownloadUrl: string;
  exePortableUrl: string;
  isAndroid: boolean;
  isWindows: boolean;
  checking: boolean;
  status: UpdateCheckStatus;
  checkForUpdates: () => Promise<void>;
  applySwUpdate: () => Promise<void>;
  dismissBanner: () => void;
  bannerVisible: boolean;
}

interface GitHubAsset {
  name?: string;
  browser_download_url?: string;
}

function detectPlatform(): { isAndroid: boolean; isWindows: boolean } {
  if (typeof navigator === 'undefined') {
    return { isAndroid: false, isWindows: false };
  }
  const ua = navigator.userAgent || '';
  return {
    isAndroid: /Android/i.test(ua),
    isWindows: /Windows/i.test(ua),
  };
}

export function useAppUpdate(): AppUpdateState {
  const { isAndroid, isWindows } = detectPlatform();
  const [swUpdateReady, setSwUpdateReady] = useState(false);
  const [remoteUpdateAvailable, setRemoteUpdateAvailable] = useState(false);
  const [latestVersion, setLatestVersion] = useState<string | null>(null);
  const [releaseNotes, setReleaseNotes] = useState<string | null>(null);
  const [releaseUrl, setReleaseUrl] = useState<string>(GITHUB_RELEASES_URL);
  const [apkDownloadUrl, setApkDownloadUrl] = useState<string>(DIRECT_APK_DOWNLOAD_URL);
  const [exeDownloadUrl, setExeDownloadUrl] = useState<string>(DIRECT_EXE_SETUP_URL);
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
          // Web / PWA auto-updates silently with skipWaiting + clientsClaim.
          setSwUpdateReady(true);
          updateSW(true).catch(() => {
            setStatus('update_found');
            setDismissed(false);
          });
        },
        onRegisteredSW(_swUrl, registration) {
          swRegRef.current = registration ?? null;
          if (registration) {
            // Check silently every 2 hours while the app remains open online
            window.setInterval(() => {
              if (navigator.onLine) {
                registration.update().catch(() => {});
              }
            }, 2 * 60 * 60 * 1000);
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
      // 1. Trigger silent service worker update check (PWA / Web)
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

      // 2b. Check GitHub main/public/version.json (works even before Release assets finish uploading)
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

      // 3. Check latest GitHub Release & resolve direct binary download URLs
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
            assets?: GitHubAsset[];
          };
          const assets = Array.isArray(rel.assets) ? rel.assets : [];
          const fixedApk = assets.find((a) => a.name === 'AlIdrisi-QA-Android.apk')?.browser_download_url;
          const anyApk = assets.find((a) => a.name?.toLowerCase().endsWith('.apk'))?.browser_download_url;
          const fixedExe = assets.find((a) => a.name === 'AlIdrisi-QA-Windows-Setup.exe')?.browser_download_url;
          const setupExe = assets.find(
            (a) => a.name?.toLowerCase().includes('setup') && a.name.toLowerCase().endsWith('.exe'),
          )?.browser_download_url;
          const anyExe = assets.find((a) => a.name?.toLowerCase().endsWith('.exe'))?.browser_download_url;

          if (fixedApk || anyApk) setApkDownloadUrl(fixedApk || anyApk || DIRECT_APK_DOWNLOAD_URL);
          if (fixedExe || setupExe || anyExe) {
            setExeDownloadUrl(fixedExe || setupExe || anyExe || DIRECT_EXE_SETUP_URL);
          }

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

  // Silent automatic check shortly after app boot when online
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

  const directDownloadUrl = isWindows ? exeDownloadUrl : apkDownloadUrl;

  return {
    currentVersion: APP_VERSION,
    swUpdateReady,
    remoteUpdateAvailable,
    latestVersion,
    releaseNotes,
    releaseUrl,
    directDownloadUrl,
    apkDownloadUrl,
    exeDownloadUrl,
    exePortableUrl: DIRECT_EXE_PORTABLE_URL,
    isAndroid,
    isWindows,
    checking,
    status,
    checkForUpdates,
    applySwUpdate,
    dismissBanner,
    bannerVisible: (swUpdateReady || remoteUpdateAvailable) && !dismissed,
  };
}
