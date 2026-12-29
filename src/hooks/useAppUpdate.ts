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

export type UpdateRuntime = 'electron' | 'android-native' | 'web';
export type UpdateCheckStatus =
  | 'idle'
  | 'checking'
  | 'up_to_date'
  | 'update_found'
  | 'downloading'
  | 'downloaded'
  | 'permission_required'
  | 'offline'
  | 'error';

interface ElectronUpdaterEvent {
  type: 'checking' | 'available' | 'not-available' | 'progress' | 'downloaded' | 'error';
  version?: string | null;
  releaseNotes?: string | null;
  percent?: number;
  transferred?: number;
  total?: number;
  message?: string;
}

interface ElectronUpdaterBridge {
  isElectron: boolean;
  getVersion: () => Promise<string>;
  checkForUpdates: () => Promise<{ ok: boolean; reason?: string }>;
  downloadUpdate: () => Promise<{ ok: boolean; reason?: string }>;
  installUpdate: () => Promise<{ ok: boolean }>;
  onEvent: (cb: (event: ElectronUpdaterEvent) => void) => () => void;
}

interface CapacitorProgressEvent {
  type: 'progress' | 'downloaded' | 'permission_required' | 'installer_opened' | 'cancelled' | 'error';
  percent?: number;
  downloaded?: number;
  total?: number;
  message?: string;
}

interface CapacitorInAppUpdaterPlugin {
  isAvailable: () => Promise<{ available: boolean }>;
  downloadAndInstall: (options: { url: string }) => Promise<{ status: string }>;
  installDownloaded: () => Promise<{ status: string }>;
  cancelDownload: () => Promise<void>;
  addListener: (
    eventName: 'updateProgress',
    listener: (event: CapacitorProgressEvent) => void,
  ) => Promise<{ remove: () => void }>;
}

declare global {
  interface Window {
    alidrisiUpdater?: ElectronUpdaterBridge;
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => string;
      Plugins?: {
        InAppUpdater?: CapacitorInAppUpdaterPlugin;
      };
    };
  }
}

export interface AppUpdateState {
  currentVersion: string;
  runtime: UpdateRuntime;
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
  downloading: boolean;
  downloadPercent: number;
  downloadedReady: boolean;
  permissionRequired: boolean;
  errorMessage: string | null;
  status: UpdateCheckStatus;
  checkForUpdates: () => Promise<void>;
  startInAppUpdate: () => Promise<void>;
  installDownloadedUpdate: () => Promise<void>;
  cancelInAppDownload: () => Promise<void>;
  applySwUpdate: () => Promise<void>;
  dismissBanner: () => void;
  bannerVisible: boolean;
}

interface GitHubAsset {
  name?: string;
  browser_download_url?: string;
}

function detectPlatform(): { isAndroid: boolean; isWindows: boolean; runtime: UpdateRuntime } {
  try {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      return { isAndroid: false, isWindows: false, runtime: 'web' };
    }
    const ua = navigator.userAgent || '';
    const isElectron = Boolean(window.alidrisiUpdater?.isElectron);
    const isCapacitorAndroid =
      Boolean(window.Capacitor?.Plugins?.InAppUpdater) ||
      (Boolean(window.Capacitor?.isNativePlatform?.()) &&
        window.Capacitor?.getPlatform?.() === 'android');

    return {
      isAndroid: isCapacitorAndroid || /Android/i.test(ua),
      isWindows: isElectron || /Windows/i.test(ua),
      runtime: isElectron ? 'electron' : isCapacitorAndroid ? 'android-native' : 'web',
    };
  } catch {
    return { isAndroid: false, isWindows: false, runtime: 'web' };
  }
}

export function useAppUpdate(): AppUpdateState {
  const { isAndroid, isWindows, runtime } = detectPlatform();
  const [swUpdateReady, setSwUpdateReady] = useState(false);
  const [remoteUpdateAvailable, setRemoteUpdateAvailable] = useState(false);
  const [latestVersion, setLatestVersion] = useState<string | null>(null);
  const [releaseNotes, setReleaseNotes] = useState<string | null>(null);
  const [releaseUrl, setReleaseUrl] = useState<string>(GITHUB_RELEASES_URL);
  const [apkDownloadUrl, setApkDownloadUrl] = useState<string>(DIRECT_APK_DOWNLOAD_URL);
  const [exeDownloadUrl, setExeDownloadUrl] = useState<string>(DIRECT_EXE_SETUP_URL);
  const [checking, setChecking] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadPercent, setDownloadPercent] = useState(0);
  const [downloadedReady, setDownloadedReady] = useState(false);
  const [permissionRequired, setPermissionRequired] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<UpdateCheckStatus>('idle');
  const [dismissed, setDismissed] = useState(false);

  const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const swRegRef = useRef<ServiceWorkerRegistration | null>(null);

  // 1. Electron native auto-updater IPC events
  useEffect(() => {
    try {
      const bridge = typeof window !== 'undefined' ? window.alidrisiUpdater : undefined;
      if (!bridge?.isElectron || typeof bridge.onEvent !== 'function') return;

      const unsubscribe = bridge.onEvent((evt) => {
        if (!evt || typeof evt !== 'object') return;
        switch (evt.type) {
          case 'checking':
            setChecking(true);
            setStatus('checking');
            break;
          case 'available':
            setChecking(false);
            if (evt.version) setLatestVersion(evt.version);
            if (evt.releaseNotes) setReleaseNotes(evt.releaseNotes.slice(0, 260));
            setRemoteUpdateAvailable(true);
            setStatus('update_found');
            setDismissed(false);
            break;
          case 'not-available':
            setChecking(false);
            setStatus('up_to_date');
            break;
          case 'progress':
            setChecking(false);
            setDownloading(true);
            setDownloadPercent(Math.max(0, Math.min(100, Math.round(evt.percent || 0))));
            setStatus('downloading');
            setDismissed(false);
            break;
          case 'downloaded':
            setChecking(false);
            setDownloading(false);
            setDownloadPercent(100);
            setDownloadedReady(true);
            if (evt.version) setLatestVersion(evt.version);
            setRemoteUpdateAvailable(true);
            setStatus('downloaded');
            setDismissed(false);
            break;
          case 'error':
            setChecking(false);
            setDownloading(false);
            setErrorMessage(evt.message || 'تعذّر إكمال التحديث تلقائياً.');
            setStatus('error');
            break;
        }
      });

      return () => {
        try {
          if (typeof unsubscribe === 'function') unsubscribe();
        } catch {
          // ignore cleanup failures
        }
      };
    } catch {
      return undefined;
    }
  }, []);

  // 2. Android native Capacitor InAppUpdater download progress events
  useEffect(() => {
    let removeListener: (() => void) | null = null;
    try {
      const plugin = typeof window !== 'undefined' ? window.Capacitor?.Plugins?.InAppUpdater : undefined;
      if (!plugin || typeof plugin.addListener !== 'function') return undefined;

      const maybePromise = plugin.addListener('updateProgress', (evt) => {
        if (!evt || typeof evt !== 'object') return;
        if (evt.type === 'progress') {
          setDownloading(true);
          setPermissionRequired(false);
          setErrorMessage(null);
          setDownloadPercent(Math.max(0, Math.min(100, Math.round(evt.percent || 0))));
          setStatus('downloading');
          setDismissed(false);
        } else if (evt.type === 'downloaded') {
          setDownloading(false);
          setDownloadPercent(100);
          setDownloadedReady(true);
          setStatus('downloaded');
        } else if (evt.type === 'permission_required') {
          setDownloading(false);
          setDownloadedReady(true);
          setPermissionRequired(true);
          setStatus('permission_required');
          setDismissed(false);
        } else if (evt.type === 'installer_opened') {
          setDownloading(false);
          setDownloadedReady(true);
          setPermissionRequired(false);
          setStatus('downloaded');
        } else if (evt.type === 'cancelled') {
          setDownloading(false);
          setDownloadPercent(0);
          setStatus('update_found');
        } else if (evt.type === 'error') {
          setDownloading(false);
          setErrorMessage(evt.message || 'تعذّر تحميل التحديث داخل التطبيق.');
          setStatus('error');
        }
      });

      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise
          .then((handle) => {
            if (handle && typeof handle.remove === 'function') {
              removeListener = () => {
                try {
                  handle.remove();
                } catch {
                  // ignore remove error
                }
              };
            }
          })
          .catch(() => {});
      }
    } catch {
      // Never crash app if native plugin bridge is unavailable on an older APK
    }

    return () => {
      removeListener?.();
    };
  }, []);

  // 3. Web / PWA Service Worker (disabled inside native Android APK / Electron so updates never serve stale chunks!)
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    if (runtime === 'android-native' || runtime === 'electron') {
      // Clean up any stale service worker from older builds WITHOUT touching localStorage/user data
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister().catch(() => false))))
        .catch(() => {});
      if ('caches' in window) {
        caches
          .keys()
          .then((keys) =>
            Promise.all(
              keys
                .filter((k) => k.includes('workbox') || k.includes('precache'))
                .map((k) => caches.delete(k).catch(() => false)),
            ),
          )
          .catch(() => {});
      }
      return;
    }

    if (!import.meta.env.PROD) return;

    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setSwUpdateReady(true);
          updateSW(true).catch(() => {
            setStatus('update_found');
            setDismissed(false);
          });
        },
        onRegisteredSW(_swUrl, registration) {
          swRegRef.current = registration ?? null;
          if (registration) {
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
  }, [runtime]);

  const checkForUpdates = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setStatus('offline');
      return;
    }

    setChecking(true);
    setErrorMessage(null);
    setStatus('checking');

    // Electron checks natively via electron-updater
    if (runtime === 'electron' && window.alidrisiUpdater) {
      try {
        const res = await window.alidrisiUpdater.checkForUpdates();
        if (!res.ok) {
          setChecking(false);
          setStatus('up_to_date');
        }
      } catch {
        setChecking(false);
        setStatus('error');
      }
      return;
    }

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

      // 2b. Check GitHub main/public/version.json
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

      // 3. Check latest GitHub Release & resolve direct binary asset URLs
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

          const isTrustedDownloadUrl = (raw?: string): raw is string => {
            if (!raw || typeof raw !== 'string') return false;
            try {
              const u = new URL(raw);
              return (
                u.protocol === 'https:' &&
                (u.hostname === 'github.com' ||
                  u.hostname.endsWith('.github.com') ||
                  u.hostname.endsWith('.githubusercontent.com'))
              );
            } catch {
              return false;
            }
          };

          const resolvedApk = [fixedApk, anyApk].find(isTrustedDownloadUrl);
          const resolvedExe = [fixedExe, setupExe, anyExe].find(isTrustedDownloadUrl);

          if (resolvedApk) setApkDownloadUrl(resolvedApk);
          if (resolvedExe) setExeDownloadUrl(resolvedExe);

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
        setStatus((prev) =>
          prev === 'downloading' || prev === 'downloaded' || prev === 'permission_required'
            ? prev
            : 'update_found',
        );
        setDismissed(false);
      } else {
        setStatus('up_to_date');
      }
    } catch {
      setStatus('error');
    } finally {
      setChecking(false);
    }
  }, [runtime, swUpdateReady]);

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
    try {
      setDownloading(true);
      setDownloadPercent(40);
      setStatus('downloading');
      if (swRegRef.current) {
        await swRegRef.current.update().catch(() => {});
      }
      if (updateSwRef.current) {
        await updateSwRef.current(true);
        return;
      }
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      setDownloadPercent(100);
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    } catch {
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    }
  }, []);

  const startInAppUpdate = useCallback(async () => {
    setErrorMessage(null);
    setPermissionRequired(false);

    if (runtime === 'electron' && window.alidrisiUpdater) {
      if (downloadedReady) {
        await window.alidrisiUpdater.installUpdate();
        return;
      }
      setDownloading(true);
      setDownloadPercent(0);
      setStatus('downloading');
      const res = await window.alidrisiUpdater.downloadUpdate();
      if (!res.ok) {
        setDownloading(false);
        setErrorMessage(res.reason || 'تعذّر بدء التحديث التلقائي.');
        setStatus('error');
      }
      return;
    }

    if (runtime === 'android-native' && window.Capacitor?.Plugins?.InAppUpdater) {
      const plugin = window.Capacitor.Plugins.InAppUpdater;
      if (downloadedReady) {
        try {
          await plugin.installDownloaded();
        } catch (err) {
          setErrorMessage(err instanceof Error ? err.message : 'تعذّر فتح مثبّت التحديث.');
          setStatus('error');
        }
        return;
      }
      setDownloading(true);
      setDownloadPercent(0);
      setStatus('downloading');
      try {
        await plugin.downloadAndInstall({ url: apkDownloadUrl });
      } catch (err) {
        setDownloading(false);
        setErrorMessage(err instanceof Error ? err.message : 'تعذّر تحميل التحديث داخل التطبيق.');
        setStatus('error');
      }
      return;
    }

    // Web / PWA: update and reload right inside the app (no external links!)
    await applySwUpdate();
  }, [runtime, downloadedReady, apkDownloadUrl, applySwUpdate]);

  const installDownloadedUpdate = useCallback(async () => {
    setErrorMessage(null);
    if (runtime === 'electron' && window.alidrisiUpdater) {
      await window.alidrisiUpdater.installUpdate();
      return;
    }
    if (runtime === 'android-native' && window.Capacitor?.Plugins?.InAppUpdater) {
      try {
        await window.Capacitor.Plugins.InAppUpdater.installDownloaded();
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'تعذّر فتح مثبّت التحديث.');
        setStatus('error');
      }
      return;
    }
    await applySwUpdate();
  }, [runtime, applySwUpdate]);

  const cancelInAppDownload = useCallback(async () => {
    if (runtime === 'android-native' && window.Capacitor?.Plugins?.InAppUpdater) {
      await window.Capacitor.Plugins.InAppUpdater.cancelDownload().catch(() => {});
    }
    setDownloading(false);
    setDownloadPercent(0);
    setStatus('update_found');
  }, [runtime]);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
  }, []);

  const directDownloadUrl = isWindows ? exeDownloadUrl : apkDownloadUrl;

  return {
    currentVersion: APP_VERSION,
    runtime,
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
    downloading,
    downloadPercent,
    downloadedReady,
    permissionRequired,
    errorMessage,
    status,
    checkForUpdates,
    startInAppUpdate,
    installDownloadedUpdate,
    cancelInAppDownload,
    applySwUpdate,
    dismissBanner,
    bannerVisible:
      (swUpdateReady || remoteUpdateAvailable || downloading || downloadedReady || permissionRequired) &&
      !dismissed,
  };
}
