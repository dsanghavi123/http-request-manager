import { BatchRequestState } from './batch-request-state.model';

export interface BatchProgress {
  total: number;
  pending: number;
  completed: number;
  failed: number;
  percent: number;
}

export function calculateBatchProgress<T>(states: BatchRequestState<T>[]): BatchProgress {
  const total = states.length;
  const pending = states.filter(s => s.isPending).length;
  const completed = states.filter(s => !s.isPending && s.data !== undefined).length;
  const failed = states.filter(s => !s.isPending && s.error !== undefined).length;
  const percent = total > 0 ? Math.round(((completed + failed) / total) * 100) : 0;

  return { total, pending, completed, failed, percent };
}
