import { createContext, useContext, useEffect, useReducer, useState, type ReactNode } from 'react';
import { assignmentId, eventSignature } from './domain/events';
import { planScheduleImport, type ScheduleData } from './domain/scheduleTransfer';
import { planImport } from './domain/transfer';
import type { AppData, PendingExport, ShiftTemplate } from './domain/types';
import type { Lang } from './i18n';
import { initialData, loadData, saveData } from './storage';

export type Action =
  | { type: 'template/save'; template: ShiftTemplate }
  | { type: 'template/delete'; id: string }
  /** Merges templates from a shifts file; removeMissing also deletes local ones not in it. */
  | { type: 'template/import'; templates: ShiftTemplate[]; removeMissing: boolean }
  /** Merges a schedule file; removeMissing also clears dates the file doesn't have. */
  | { type: 'schedule/import'; file: ScheduleData; removeMissing: boolean }
  | { type: 'assignment/toggle'; date: string; templateId: string }
  | { type: 'assignment/clearDay'; date: string }
  | { type: 'export/start'; assignmentIds: string[] }
  | { type: 'export/confirm' }
  | { type: 'export/dismiss' }
  /** Puts back the pending export from before a hand-off that was cancelled or failed. */
  | { type: 'export/restore'; pending: PendingExport | null }
  | { type: 'reset'; lang: Lang };

export function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'template/save': {
      const exists = state.templates.some((t) => t.id === action.template.id);
      return {
        ...state,
        templates: exists
          ? state.templates.map((t) => (t.id === action.template.id ? action.template : t))
          : [...state.templates, action.template],
      };
    }
    case 'template/delete':
      return {
        ...state,
        templates: state.templates.filter((t) => t.id !== action.id),
        assignments: state.assignments.filter((a) => a.templateId !== action.id),
      };
    case 'template/import': {
      const plan = planImport(state.templates, action.templates);
      const removed = new Set(action.removeMissing ? plan.missing.map((t) => t.id) : []);
      return {
        ...state,
        templates: plan.templates.filter((t) => !removed.has(t.id)),
        assignments: state.assignments.filter((a) => !removed.has(a.templateId)),
      };
    }
    case 'schedule/import': {
      const plan = planScheduleImport(state.templates, state.assignments, action.file);
      const removed = new Set(action.removeMissing ? plan.missing : []);
      return {
        ...state,
        templates: plan.templates,
        assignments: plan.assignments.filter((a) => !removed.has(a)),
      };
    }
    case 'assignment/toggle': {
      const id = assignmentId(action.date, action.templateId);
      if (state.assignments.some((a) => a.id === id)) {
        return { ...state, assignments: state.assignments.filter((a) => a.id !== id) };
      }
      return {
        ...state,
        assignments: [
          ...state.assignments,
          { id, date: action.date, templateId: action.templateId, exportedAt: null },
        ],
      };
    }
    case 'assignment/clearDay':
      return { ...state, assignments: state.assignments.filter((a) => a.date !== action.date) };
    case 'export/start': {
      // Merge with an unconfirmed earlier export so its shifts are not forgotten.
      const ids = new Set([...(state.pendingExport?.assignmentIds ?? []), ...action.assignmentIds]);
      const templates = new Map(state.templates.map((t) => [t.id, t]));
      const signatures = { ...state.pendingExport?.signatures };
      const uids = { ...state.pendingExport?.uids };
      for (const id of action.assignmentIds) {
        const assignment = state.assignments.find((a) => a.id === id);
        const template = templates.get(assignment?.templateId ?? '');
        // The newest file wins: it is what the calendar received last.
        if (template) signatures[id] = eventSignature(template);
        if (assignment) uids[id] = assignment.calendarUid ?? assignment.id;
      }
      return {
        ...state,
        pendingExport: {
          assignmentIds: [...ids],
          startedAt: state.pendingExport?.startedAt ?? new Date().toISOString(),
          signatures,
          uids,
        },
      };
    }
    case 'export/confirm': {
      if (!state.pendingExport) return state;
      const ids = new Set(state.pendingExport.assignmentIds);
      const signatures = state.pendingExport.signatures ?? {};
      const uids = state.pendingExport.uids ?? {};
      const at = new Date().toISOString();
      const templates = new Map(state.templates.map((t) => [t.id, t]));
      return {
        ...state,
        assignments: state.assignments.map((a) => {
          if (!ids.has(a.id)) return a;
          const template = templates.get(a.templateId);
          const signature = signatures[a.id] ?? (template && eventSignature(template));
          if (!signature) return a;
          const stamped = { ...a, exportedAt: at, exportedSignature: signature };
          const uid = uids[a.id];
          if (uid === undefined) return stamped;
          // The confirmed events carry the UID the file had.
          const { calendarUid: _, ...rest } = stamped;
          return uid === a.id ? rest : { ...rest, calendarUid: uid };
        }),
        pendingExport: null,
      };
    }
    case 'export/dismiss':
      return { ...state, pendingExport: null };
    case 'export/restore':
      return { ...state, pendingExport: action.pending };
    case 'reset':
      return initialData(action.lang);
  }
}

const StateContext = createContext<{
  state: AppData;
  dispatch: (action: Action) => void;
  /** The last save to device storage failed (quota, storage blocked). */
  saveFailed: boolean;
} | null>(null);

export function AppStateProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, lang, loadData);
  const [saveFailed, setSaveFailed] = useState(false);
  useEffect(() => {
    try {
      saveData(state);
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [state]);
  return <StateContext.Provider value={{ state, dispatch, saveFailed }}>{children}</StateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(StateContext);
  if (!ctx) throw new Error('useAppState outside AppStateProvider');
  return ctx;
}
