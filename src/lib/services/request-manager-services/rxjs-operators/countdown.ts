import { Observable, defer, interval } from 'rxjs';
import { takeWhile, map, tap } from 'rxjs/operators';

export function countdown(duration: number): Observable<number> {

  return defer(() => {

    const currentCount = { current: duration }

    return interval(1000).pipe(
      map(() => --currentCount.current),
      takeWhile(count => count >= 0)
    )

  })

}
