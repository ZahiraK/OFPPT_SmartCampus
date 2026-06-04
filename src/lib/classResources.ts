import { getDemoCollection } from '@/lib/demoData';
import { COLLECTIONS } from '@/lib/constants';
import type { CoursFile, CoursResourceType } from '@/types';

function normalizeResourceType(type: string): CoursResourceType {
  if (type === 'tp' || type === 'cours' || type === 'announcement') return type;
  if (type === 'assignment') return 'tp';
  return 'cours';
}

function normalizeResource(item: CoursFile): CoursFile {
  return { ...item, type: normalizeResourceType(item.type as string) };
}

const STORAGE_KEY = 'cmc-class-resources';

const GROUPE_TO_CLASS: Record<string, string> = {
  'grp-digital-1': 'cls-dev101',
  'grp-fil-digital-dev-1': 'cls-digital-g1',
  'grp-fil-digital-dev-2': 'cls-digital-g1',
  'grp-fil-digital-dev-3': 'cls-digital-g1',
  'Digital-groupe1': 'cls-digital-g1',
};

export function getStagiaireClassId(groupeId?: string): string {
  if (!groupeId) return 'cls-digital-g1';
  if (GROUPE_TO_CLASS[groupeId]) return GROUPE_TO_CLASS[groupeId];
  return 'cls-dev101';
}

function readStored(): CoursFile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as CoursFile[]).map((r) =>
      normalizeResource({
        ...r,
        uploadDate: new Date(r.uploadDate),
      })
    );
  } catch {
    return [];
  }
}

function writeStored(items: CoursFile[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function notifyResourcesChanged() {
  window.dispatchEvent(new Event('cmc-resources-changed'));
}

export function getAllClassResources(): CoursFile[] {
  const demo = getDemoCollection<CoursFile>(COLLECTIONS.cours).map(normalizeResource);
  const stored = readStored();
  const demoIds = new Set(demo.map((d) => d.id));
  return [...demo, ...stored.filter((s) => !demoIds.has(s.id))];
}

export function getResourcesForClass(classId: string): CoursFile[] {
  return getAllClassResources()
    .filter((r) => r.classId === classId)
    .sort((a, b) => b.uploadDate.getTime() - a.uploadDate.getTime());
}

/** Encode small files for demo download (persisted in localStorage). */
export const MAX_STORED_FILE_BYTES = 2 * 1024 * 1024;

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function buildFileUrlForDemo(file: File): Promise<string | undefined> {
  if (file.size <= MAX_STORED_FILE_BYTES) {
    return readFileAsDataUrl(file);
  }
  return URL.createObjectURL(file);
}

export function addClassResource(
  resource: Omit<CoursFile, 'id' | 'uploadDate'>
): CoursFile {
  const item: CoursFile = {
    ...resource,
    id: `res-${Date.now()}`,
    uploadDate: new Date(),
  };
  writeStored([...readStored(), item]);
  notifyResourcesChanged();
  return item;
}
