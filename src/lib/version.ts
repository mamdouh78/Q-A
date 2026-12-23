export const APP_VERSION = '1.8.1';
export const GITHUB_REPO_OWNER = 'mamdouh78';
export const GITHUB_REPO_NAME = 'Q-A';
export const GITHUB_RELEASES_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`;
export const GITHUB_RELEASES_LIST_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases`;
export const GITHUB_LATEST_API_URL = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`;
export const GITHUB_RAW_VERSION_URL = `https://raw.githubusercontent.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/main/public/version.json`;

// Fixed, permanent direct-download links (never change between versions)
export const DIRECT_APK_DOWNLOAD_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest/download/AlIdrisi-QA-Android.apk`;
export const DIRECT_EXE_SETUP_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest/download/AlIdrisi-QA-Windows-Setup.exe`;
export const DIRECT_EXE_PORTABLE_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest/download/AlIdrisi-QA-Windows-Portable.exe`;

export interface AppVersionInfo {
  version: string;
  buildDate?: string;
  releaseNotes?: string;
}

/**
 * Compares two semantic version strings (e.g. "1.2.0" vs "1.1.0").
 * Returns > 0 if `a` is newer than `b`, < 0 if older, 0 if equal.
 */
export function compareVersions(a: string, b: string): number {
  const cleanA = a.replace(/^v/i, '').split(/[-+]/)[0].split('.').map((n) => parseInt(n, 10) || 0);
  const cleanB = b.replace(/^v/i, '').split(/[-+]/)[0].split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(cleanA.length, cleanB.length);
  for (let i = 0; i < len; i += 1) {
    const numA = cleanA[i] ?? 0;
    const numB = cleanB[i] ?? 0;
    if (numA !== numB) return numA - numB;
  }
  return 0;
}
