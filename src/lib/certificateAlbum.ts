export interface SavedCertificateEntry {
  id: string;
  studentId?: string | null;
  studentName: string;
  gradeName: string;
  title: string;
  reason: string;
  levelTitle?: string;
  xp?: number;
  masteredCount?: number;
  scoreLabel?: string;
  kind: 'honor' | 'exam' | 'memorization' | 'tournament';
  createdAt: number;
}

const ALBUM_KEY = 'alidrisi_certificate_album_v1';
export const CERTIFICATE_ALBUM_EVENT = 'alidrisi:certificate-album-updated';

export function loadCertificateAlbum(): SavedCertificateEntry[] {
  try {
    const raw = localStorage.getItem(ALBUM_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is SavedCertificateEntry => Boolean(x && typeof x.id === 'string'))
      : [];
  } catch {
    return [];
  }
}

export function saveCertificateToAlbum(
  entry: Omit<SavedCertificateEntry, 'id' | 'createdAt'>,
): SavedCertificateEntry {
  const full: SavedCertificateEntry = {
    ...entry,
    id: `cert-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    createdAt: Date.now(),
  };
  const existing = loadCertificateAlbum();
  const next = [full, ...existing].slice(0, 60);
  try {
    localStorage.setItem(ALBUM_KEY, JSON.stringify(next));
  } catch {
    // ignore quota
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CERTIFICATE_ALBUM_EVENT));
  }
  return full;
}

export function deleteCertificateFromAlbum(id: string): void {
  const next = loadCertificateAlbum().filter((e) => e.id !== id);
  try {
    localStorage.setItem(ALBUM_KEY, JSON.stringify(next));
  } catch {
    // ignore quota
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CERTIFICATE_ALBUM_EVENT));
  }
}
