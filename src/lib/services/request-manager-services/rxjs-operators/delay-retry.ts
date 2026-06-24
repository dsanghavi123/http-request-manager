import { Observable, timer } from 'rxjs';
import { retry } from 'rxjs/operators';

const DEFAULT_MAX_RETRIES = 3;

export function delayedRetry<T>(delayMs: number, maxRetry = DEFAULT_MAX_RETRIES) {
  return (src: Observable<T>) =>
    src.pipe(
      retry({
        count: maxRetry,
        delay: () => timer(delayMs)
      })
    );
}


