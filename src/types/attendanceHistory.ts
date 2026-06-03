export type JustificationState = 'n/a' | 'none' | 'pending' | 'approved' | 'rejected';

export interface AttendanceHistoryRow {
  presenceId: string;
  stagiaireId: string;
  stagiaireName: string;
  sessionId: string;
  moduleName: string;
  sessionDate: Date;
  weekKey: string;
  groupe: string;
  poleId?: string;
  status: 'présent' | 'absent';
  method: string;
  justificationStatus: JustificationState;
  confirmedAt: Date;
}

export interface SessionAttendanceGroup {
  sessionId: string;
  moduleName: string;
  sessionDate: Date;
  weekKey: string;
  groupe: string;
  rows: AttendanceHistoryRow[];
  presentCount: number;
  absentCount: number;
}

export interface StudentAbsenceSummary {
  stagiaireId: string;
  name: string;
  groupe: string;
  /** Cumul année / semestre (Firestore students) */
  totalAbsences: number;
  absencesNonJustifiees: number;
  /** Absences sur la semaine sélectionnée */
  weekAbsences: number;
  weekJustified: number;
  weekPending: number;
}
