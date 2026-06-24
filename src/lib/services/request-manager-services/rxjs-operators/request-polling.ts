import { Observable, interval } from 'rxjs';
import { mergeMap, startWith, takeUntil, tap } from 'rxjs/operators';

export function requestPolling<T>(pollInterval: number, stopCondition$: Observable<any>, isPending$: any) {
  return (source: Observable<T>): Observable<T> => {
    return interval(pollInterval * 1000)
    .pipe(
      startWith(0),
      tap(() => {
        try {
          if (isPending$ && typeof isPending$.next === 'function') {
            isPending$.next(true);
          } else if (isPending$ && typeof isPending$.set === 'function') {
            isPending$.set(true);
          }
        } catch (e) {
          // no-op if setting fails
        }
      }),
      mergeMap(() => source),
      tap(() => {
        try {
          if (isPending$ && typeof isPending$.next === 'function') {
            isPending$.next(false);
          } else if (isPending$ && typeof isPending$.set === 'function') {
            isPending$.set(false);
          }
        } catch (e) {
          // no-op if setting fails
        }
      }),
      takeUntil(stopCondition$),
    );
  };
}
