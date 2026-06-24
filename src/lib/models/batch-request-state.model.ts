export type BatchRequestState<T> = 
  | BatchPendingState
  | BatchSuccessState<T>
  | BatchErrorState;

export interface BatchPendingState {
  index: number;
  request: any;
  isPending: true;
  data?: undefined;
  error?: undefined;
}

export interface BatchSuccessState<T> {
  index: number;
  request: any;
  isPending: false;
  data: T;
  error?: undefined;
}

export interface BatchErrorState {
  index: number;
  request: any;
  isPending: false;
  data?: undefined;
  error: any;
}

export function isPendingState<T>(state: BatchRequestState<T>): state is BatchPendingState {
  return state.isPending === true;
}

export function isSuccessState<T>(state: BatchRequestState<T>): state is BatchSuccessState<T> {
  return state.isPending === false && state.data !== undefined;
}

export function isErrorState<T>(state: BatchRequestState<T>): state is BatchErrorState {
  return state.isPending === false && state.error !== undefined;
}
