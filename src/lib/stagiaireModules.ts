import { getAssignmentForGroupe } from '@/lib/chefPoleAssignments';
import { MODULE_CATALOG } from '@/lib/constants';

export interface StagiaireModule {
  id: string;
  classId: string;
  name: string;
  shortLabel: string;
  color: string;
}

const MODULES_BY_CLASS: Record<string, StagiaireModule[]> = {
  'cls-dev101': [
    { id: 'mod-react', classId: 'cls-dev101', name: 'Développement Web — React', shortLabel: 'React', color: '#2BAABC' },
    { id: 'mod-db', classId: 'cls-dev101', name: 'Bases de données', shortLabel: 'BDD', color: '#6366f1' },
    { id: 'mod-english', classId: 'cls-dev101', name: 'Anglais technique', shortLabel: 'English', color: '#f59e0b' },
    { id: 'mod-lang', classId: 'cls-dev101', name: 'Langues & Soft Skills', shortLabel: 'Langues', color: '#8b5cf6' },
    { id: 'mod-ia', classId: 'cls-dev101', name: 'Intelligence Artificielle', shortLabel: 'IA', color: '#10b981' },
  ],
  'cls-dev202': [
    { id: 'mod-react-adv', classId: 'cls-dev202', name: 'React avancé', shortLabel: 'React', color: '#1e8fa0' },
    { id: 'mod-node', classId: 'cls-dev202', name: 'Node.js & API', shortLabel: 'Node', color: '#3b82f6' },
    { id: 'mod-english', classId: 'cls-dev202', name: 'Anglais professionnel', shortLabel: 'English', color: '#f59e0b' },
  ],
};

const DEFAULT_MODULE_ID = 'mod-react';

const MODULE_COLORS = ['#2BAABC', '#6366f1', '#f59e0b', '#8b5cf6', '#10b981'];

function modulesFromPoleAssignment(classId: string): StagiaireModule[] | null {
  const assignment = getAssignmentForGroupe(classId);
  if (!assignment?.moduleIds.length) return null;
  const list = assignment.moduleIds
    .map((id, i) => {
      const m = MODULE_CATALOG.find((x) => x.id === id);
      if (!m) return null;
      return {
        id: m.id,
        classId,
        name: m.name,
        shortLabel: m.code,
        color: MODULE_COLORS[i % MODULE_COLORS.length],
      };
    })
    .filter((x): x is StagiaireModule => x !== null);
  return list.length ? list : null;
}

export function getModulesForClass(classId: string): StagiaireModule[] {
  const fromPole = modulesFromPoleAssignment(classId);
  if (fromPole) return fromPole;
  return MODULES_BY_CLASS[classId] ?? MODULES_BY_CLASS['cls-dev101'];
}

export function getModuleById(moduleId: string): StagiaireModule | undefined {
  for (const list of Object.values(MODULES_BY_CLASS)) {
    const found = list.find((m) => m.id === moduleId);
    if (found) return found;
  }
  return undefined;
}

export function resolveResourceModuleId(moduleId?: string): string {
  return moduleId ?? DEFAULT_MODULE_ID;
}
